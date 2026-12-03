import crypto from 'crypto';
import prisma from '@/lib/prisma';
import { getAllSettings } from '@/lib/settings';
import { getTransporter } from '@/lib/mailer';
import { computeHeuristicIcpProfile, generateLeadIcebreaker } from '@/lib/fb-lead-engine';
import { sanitizeEmail } from '@/lib/lead-scraper';

function sha256Normalized(value?: string | null): string | undefined {
  if (!value) return undefined;
  const clean = value.trim().toLowerCase();
  if (!clean) return undefined;
  return crypto.createHash('sha256').update(clean).digest('hex');
}

function sha256Phone(value?: string | null): string | undefined {
  if (!value) return undefined;
  const digits = value.replace(/\D/g, '');
  if (digits.length < 7) return undefined;
  return crypto.createHash('sha256').update(digits).digest('hex');
}

export interface MetaCapiEventInput {
  eventName: 'PageView' | 'ViewContent' | 'Lead' | 'Contact' | 'CustomizeProduct' | 'InitiateCheckout' | string;
  eventId?: string;
  eventSourceUrl?: string;
  clientIp?: string;
  userAgent?: string;
  fbp?: string;
  fbc?: string;
  email?: string;
  phone?: string;
  firstName?: string;
  country?: string;
  customData?: Record<string, unknown>;
}

/**
 * Dispatch a server-side event to Meta Conversions API (CAPI) v21.0.
 * Shares event_id with browser Pixel fbq() for 100% deduplication.
 */
export async function sendMetaCapiEvent(input: MetaCapiEventInput): Promise<{
  sent: boolean;
  skipped?: boolean;
  reason?: string;
  eventId: string;
  metaResponse?: unknown;
}> {
  const settings = await getAllSettings();
  const pixelId = (settings.metaPixelId || '').trim();
  const accessToken = (settings.metaCapiToken || '').trim();
  const testEventCode = (settings.metaTestEventCode || '').trim();
  const eventId = input.eventId || `at_${Date.now()}_${crypto.randomBytes(6).toString('hex')}`;

  if (!pixelId || !accessToken) {
    return {
      sent: false,
      skipped: true,
      reason: 'Meta Pixel ID or CAPI Access Token not configured',
      eventId,
    };
  }

  const userData: Record<string, unknown> = {};
  const em = sha256Normalized(input.email);
  const ph = sha256Phone(input.phone);
  const fn = sha256Normalized(input.firstName);
  const ct = sha256Normalized(input.country);

  if (em) userData.em = [em];
  if (ph) userData.ph = [ph];
  if (fn) userData.fn = [fn];
  if (ct && ct.length === 2) userData.country = [ct];
  if (input.clientIp) userData.client_ip_address = input.clientIp;
  if (input.userAgent) userData.client_user_agent = input.userAgent;
  if (input.fbp) userData.fbp = input.fbp;
  if (input.fbc) userData.fbc = input.fbc;

  const payload: Record<string, unknown> = {
    data: [
      {
        event_name: input.eventName,
        event_time: Math.floor(Date.now() / 1000),
        event_id: eventId,
        action_source: 'website',
        event_source_url: input.eventSourceUrl || settings.canonicalBaseUrl || 'https://www.armortherm.com',
        user_data: userData,
        custom_data: input.customData || {},
      },
    ],
  };

  if (testEventCode) {
    payload.test_event_code = testEventCode;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const resp = await fetch(
      `https://graph.facebook.com/v21.0/${encodeURIComponent(pixelId)}/events?access_token=${encodeURIComponent(accessToken)}`,
      {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }
    );
    clearTimeout(timer);
    const json = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      return {
        sent: false,
        reason: json?.error?.message || `HTTP ${resp.status}`,
        eventId,
        metaResponse: json,
      };
    }
    return { sent: true, eventId, metaResponse: json };
  } catch (err: any) {
    return {
      sent: false,
      reason: err?.message || 'CAPI network failure',
      eventId,
    };
  }
}

export interface InboundFacebookLeadPayload {
  name: string;
  email?: string;
  phone?: string;
  company?: string;
  country?: string;
  productInterest?: string;
  volumeTier?: string;
  notes?: string;
  leadgenId?: string;
  formName?: string;
  adName?: string;
  source?: string;
}

/**
 * Ingest a Facebook Lead Ads / ManyChat / Zapier lead directly into Inquiry + MarketingLead,
 * fire CAPI Lead confirmation, and optionally send an instant AI-personalized welcome email (<5 min SLA).
 */
export async function processInboundFacebookLead(payload: InboundFacebookLeadPayload): Promise<{
  inquiry: any;
  marketingLead: any;
  autoReplySent: boolean;
  autoReplyNote: string;
  capiResult: any;
}> {
  const settings = await getAllSettings();
  const cleanName = (payload.name || 'Facebook Prospect').trim();
  const cleanEmail = sanitizeEmail(payload.email || '') || '';
  const cleanPhone = (payload.phone || '').trim();
  const cleanCompany = (payload.company || cleanName).trim();
  const cleanCountry = (payload.country || 'Global').trim();
  const cleanProduct = (payload.productInterest || 'Thermal Insulation Inquiry').trim();
  const cleanVolume = (payload.volumeTier || 'Project / Wholesale').trim();
  const sourceLabel = payload.source || 'FACEBOOK_LEAD_ADS';

  const structuredMessage = [
    `[Meta Lead Ads 自动同步 · ${payload.formName || 'Instant Form'}]`,
    payload.adName ? `广告素材: ${payload.adName}` : '',
    `意向产品: ${cleanProduct}`,
    `采购体量: ${cleanVolume}`,
    payload.notes ? `买家补充: ${payload.notes}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  // 1. Create Inquiry record (appears immediately in /admin/inquiries & Dashboard)
  const inquiry = await prisma.inquiry.create({
    data: {
      name: cleanName,
      email: cleanEmail || `fb-lead-${Date.now()}@placeholder.local`,
      phone: cleanPhone || null,
      company: cleanCompany,
      country: cleanCountry,
      productName: `${cleanProduct} (${cleanVolume})`,
      message: structuredMessage,
      notes: payload.leadgenId ? `Meta Leadgen ID: ${payload.leadgenId}` : 'Meta Lead Ads Webhook',
      status: 'NEW',
      isRead: false,
    },
  });

  // 2. Upsert into MarketingLead CRM for unified follow-up & ICP scoring
  const icp = computeHeuristicIcpProfile({
    companyName: cleanCompany,
    industry: cleanProduct,
    region: cleanCountry,
    bio: structuredMessage,
    email: cleanEmail || null,
    phone: cleanPhone || null,
  });

  const placeId = payload.leadgenId
    ? `fb:leadgen:${payload.leadgenId}`
    : `fb:lead:${Date.now()}:${cleanCompany.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 32)}`;

  const socialMeta = {
    whatsapp: cleanPhone || undefined,
    icpScore: icp.icpScore,
    icpTier: icp.icpTier,
    matchedProducts: icp.matchedProducts,
    qualificationReason: icp.qualificationReason,
    recentContext: structuredMessage.slice(0, 400),
    leadFormName: payload.formName || 'Facebook Instant Form',
    adName: payload.adName || undefined,
  };

  let marketingLead = await prisma.marketingLead.findUnique({ where: { placeId } }).catch(() => null);
  if (!marketingLead && cleanEmail) {
    marketingLead = await prisma.marketingLead.findFirst({ where: { email: cleanEmail } }).catch(() => null);
  }

  if (marketingLead) {
    marketingLead = await prisma.marketingLead.update({
      where: { id: marketingLead.id },
      data: {
        phone: cleanPhone || marketingLead.phone,
        region: cleanCountry || marketingLead.region,
        socialLinks: JSON.stringify(socialMeta),
        notes: structuredMessage,
      },
    });
  } else {
    marketingLead = await prisma.marketingLead.create({
      data: {
        companyName: cleanCompany,
        industry: cleanProduct,
        region: cleanCountry,
        phone: cleanPhone,
        email: cleanEmail || null,
        source: sourceLabel,
        placeId,
        status: 'PENDING',
        socialLinks: JSON.stringify(socialMeta),
        notes: structuredMessage,
      },
    });
  }

  // 3. Fire server-side CAPI Lead confirmation
  const capiResult = await sendMetaCapiEvent({
    eventName: 'Lead',
    eventId: `fb_lead_${inquiry.id}`,
    email: cleanEmail || undefined,
    phone: cleanPhone || undefined,
    firstName: cleanName.split(/\s+/)[0],
    customData: {
      content_name: cleanProduct,
      content_category: cleanVolume,
      source: sourceLabel,
    },
  });

  // 4. Instant 5-Minute AI Welcome Auto-Reply via SMTP (when enabled + valid email + SMTP configured)
  let autoReplySent = false;
  let autoReplyNote = 'Auto-reply skipped';

  if (settings.metaAutoReplyEnabled === 'true' && cleanEmail) {
    const mailConfig = await getTransporter();
    if (!mailConfig) {
      autoReplyNote = 'SMTP not configured in Admin Settings; lead saved without auto-reply email.';
    } else {
      try {
        const ai = await generateLeadIcebreaker({
          companyName: cleanCompany,
          industry: cleanProduct,
          region: cleanCountry,
          bio: structuredMessage,
          email: cleanEmail,
          phone: cleanPhone || null,
          channel: 'email',
          language: 'English',
        });

        const topVariant = ai.variants[0];
        const baseUrl = (settings.canonicalBaseUrl || 'https://www.armortherm.com').replace(/\/+$/, '');
        const subject =
          topVariant?.subject || `Your ${cleanProduct} Spec Sheet & Factory Quote — ArmorTherm`;
        const paragraphs = (topVariant?.message || '')
          .split('\n')
          .filter((line) => line.trim())
          .map((line) => `<p style="margin:0 0 12px;line-height:1.6;color:#16181A;">${line}</p>`)
          .join('');

        const html = `
          <div style="font-family:Arial,Helvetica,sans-serif;max-width:620px;margin:0 auto;padding:24px;background:#F6F5F1;border:1px solid #DDDAD2;">
            <div style="background:#FFFFFF;padding:28px;border:1px solid #DDDAD2;">
              <div style="font-size:11px;letter-spacing:0.08em;text-transform:uppercase;color:#C83E1B;font-weight:700;margin-bottom:10px;">
                ARMORTHERM · DIRECT EXPORT ENGINEERING DESK
              </div>
              <h2 style="margin:0 0 16px;font-size:20px;color:#16181A;">Hello ${cleanName},</h2>
              ${paragraphs}
              <div style="margin:20px 0;padding:14px 16px;background:#F6F5F1;border-left:3px solid #C83E1B;font-size:13px;">
                <strong>Instant Engineering Resources (No Login Required):</strong><br/>
                • <a href="${baseUrl}/products" style="color:#C83E1B;">Full Insulation Catalog & Ungated TDS Specs</a><br/>
                • <a href="${baseUrl}/tools/container-calculator" style="color:#C83E1B;">40HQ Vacuum-Compressed Container Loading Calculator</a>
              </div>
              <p style="margin:16px 0 0;font-size:12px;color:#525860;">
                Need urgent WhatsApp support? Reach our factory desk directly: <strong>${settings.whatsapp || settings.companyPhone}</strong><br/>
                ${settings.companyName} · ISO 9001:2015 &amp; CE Certified Manufacturer
              </p>
            </div>
          </div>
        `;

        await mailConfig.transporter.sendMail({
          from: `"${settings.companyName}" <${settings.smtpFrom}>`,
          to: cleanEmail,
          subject,
          html,
        });

        await prisma.marketingLead.update({
          where: { id: marketingLead.id },
          data: { status: 'EMAILED', lastEmailedAt: new Date() },
        });

        autoReplySent = true;
        autoReplyNote = `AI welcome email + TDS links dispatched to ${cleanEmail}`;
      } catch (err: any) {
        autoReplyNote = `SMTP send failed: ${err?.message || 'unknown error'}`;
      }
    }
  } else if (!cleanEmail) {
    autoReplyNote = 'No email in Facebook lead payload; saved for WhatsApp/phone follow-up.';
  }

  return {
    inquiry,
    marketingLead,
    autoReplySent,
    autoReplyNote,
    capiResult,
  };
}
