import { NextRequest, NextResponse } from 'next/server';
import { getAllSettings } from '@/lib/settings';
import { getAdminSession } from '@/lib/auth';
import { processInboundFacebookLead } from '@/lib/meta-capi';

export const maxDuration = 45;

/**
 * GET /api/meta/webhook
 * Official Meta App Webhook verification handshake (hub.mode, hub.verify_token, hub.challenge).
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const mode = searchParams.get('hub.mode');
  const token = searchParams.get('hub.verify_token');
  const challenge = searchParams.get('hub.challenge');

  const settings = await getAllSettings();
  const expected = (settings.metaWebhookVerifyToken || '').trim();

  if (mode === 'subscribe' && token && expected && token === expected && challenge) {
    return new NextResponse(challenge, {
      status: 200,
      headers: { 'Content-Type': 'text/plain' },
    });
  }

  return NextResponse.json({ error: 'Webhook verification failed' }, { status: 403 });
}

function extractFieldMap(fieldData: Array<{ name?: string; values?: string[] }>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const field of fieldData || []) {
    if (!field?.name) continue;
    const key = field.name.toLowerCase();
    const val = Array.isArray(field.values) ? field.values.join(', ').trim() : '';
    if (val) out[key] = val;
  }
  return out;
}

/**
 * Fetch full lead form answers from Meta Graph API using leadgen_id + Page Access Token.
 */
async function fetchMetaLeadgenDetails(leadgenId: string, pageAccessToken: string) {
  const resp = await fetch(
    `https://graph.facebook.com/v21.0/${encodeURIComponent(leadgenId)}?fields=created_time,field_data,ad_name,form_id&access_token=${encodeURIComponent(pageAccessToken)}`
  );
  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`Meta Graph API error (${resp.status}): ${errText}`);
  }
  return resp.json();
}

/**
 * POST /api/meta/webhook
 * Supports:
 * 1. Native Meta Lead Ads `leadgen` webhook notifications
 * 2. Direct JSON webhooks from ManyChat / Zapier / Make (authenticated via verify token)
 * 3. Admin 1-click end-to-end simulation test from /admin/settings
 */
export async function POST(req: NextRequest) {
  try {
    const settings = await getAllSettings();
    const body = await req.json();

    // Case 1: Native Meta Webhook (`object: "page"`, `entry[].changes[].field === "leadgen"`)
    if (body?.object === 'page' && Array.isArray(body.entry)) {
      const processed: any[] = [];
      const pageToken = (settings.metaPageAccessToken || '').trim();

      for (const entry of body.entry) {
        const changes = Array.isArray(entry.changes) ? entry.changes : [];
        for (const change of changes) {
          if (change?.field !== 'leadgen') continue;
          const leadgenId = String(change?.value?.leadgen_id || '');
          if (!leadgenId) continue;

          if (!pageToken) {
            // Still record raw notification so leadgen_id is never lost
            const res = await processInboundFacebookLead({
              name: `Meta Lead #${leadgenId.slice(-6)}`,
              notes: `Received leadgen_id=${leadgenId}. Configure metaPageAccessToken in Settings to auto-fetch full form answers.`,
              leadgenId,
              formName: String(change?.value?.form_id || 'Meta Instant Form'),
              source: 'FACEBOOK_LEAD_ADS',
            });
            processed.push({ leadgenId, inquiryId: res.inquiry.id, autoReplySent: res.autoReplySent });
            continue;
          }

          try {
            const detail = await fetchMetaLeadgenDetails(leadgenId, pageToken);
            const map = extractFieldMap(detail.field_data || []);
            const name =
              map.full_name ||
              [map.first_name, map.last_name].filter(Boolean).join(' ') ||
              `Meta Lead #${leadgenId.slice(-6)}`;
            const email = map.email || map.work_email || '';
            const phone = map.phone_number || map.whatsapp || map.phone || '';
            const company = map.company_name || map.company || map.organization || name;
            const country = map.country || map.city || map.location || 'Global';
            const productInterest =
              map.product ||
              map.application ||
              map.material ||
              map.what_insulation_do_you_need ||
              'Thermal Insulation Systems';
            const volumeTier =
              map.volume ||
              map.estimated_volume ||
              map.order_quantity ||
              map.container_size ||
              'Instant Form Lead';

            const res = await processInboundFacebookLead({
              name,
              email,
              phone,
              company,
              country,
              productInterest,
              volumeTier,
              notes: JSON.stringify(map),
              leadgenId,
              formName: String(detail.form_id || change?.value?.form_id || 'Meta Instant Form'),
              adName: detail.ad_name || undefined,
              source: 'FACEBOOK_LEAD_ADS',
            });

            processed.push({
              leadgenId,
              inquiryId: res.inquiry.id,
              leadId: res.marketingLead.id,
              autoReplySent: res.autoReplySent,
            });
          } catch (err: any) {
            console.error('[Meta Webhook] Failed to fetch leadgen detail:', leadgenId, err);
          }
        }
      }

      return NextResponse.json({ success: true, processedCount: processed.length, processed });
    }

    // Case 2 & 3: Direct JSON Webhook (ManyChat / Zapier / Make) OR Admin 1-Click Test
    const session = getAdminSession(req);
    const { searchParams } = new URL(req.url);
    const providedToken =
      req.headers.get('x-verify-token') ||
      searchParams.get('token') ||
      body?.verifyToken ||
      '';
    const expectedToken = (settings.metaWebhookVerifyToken || '').trim();

    if (!session && (!expectedToken || providedToken !== expectedToken)) {
      return NextResponse.json({ error: 'Unauthorized webhook token' }, { status: 401 });
    }

    const result = await processInboundFacebookLead({
      name: String(body.name || body.full_name || 'Facebook Inquiry'),
      email: body.email ? String(body.email) : undefined,
      phone: body.phone || body.whatsapp ? String(body.phone || body.whatsapp) : undefined,
      company: body.company || body.company_name ? String(body.company || body.company_name) : undefined,
      country: body.country || body.region ? String(body.country || body.region) : 'Global',
      productInterest: body.productInterest || body.product ? String(body.productInterest || body.product) : undefined,
      volumeTier: body.volumeTier || body.volume ? String(body.volumeTier || body.volume) : undefined,
      notes: body.notes || body.message ? String(body.notes || body.message) : undefined,
      leadgenId: body.leadgenId ? String(body.leadgenId) : undefined,
      formName: body.formName ? String(body.formName) : 'Direct Meta / ManyChat Webhook',
      adName: body.adName ? String(body.adName) : undefined,
      source: body.source ? String(body.source) : 'FACEBOOK_LEAD_ADS',
    });

    return NextResponse.json({
      success: true,
      inquiryId: result.inquiry.id,
      marketingLeadId: result.marketingLead.id,
      autoReplySent: result.autoReplySent,
      autoReplyNote: result.autoReplyNote,
      capiSent: result.capiResult?.sent || false,
    });
  } catch (error: any) {
    console.error('[API /meta/webhook] Error:', error);
    return NextResponse.json({ error: error.message || 'Webhook processing failed' }, { status: 500 });
  }
}
