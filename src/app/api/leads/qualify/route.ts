import { NextRequest, NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { enrichLeadWithWebsite } from '@/lib/lead-scraper';
import { normalizeDomain, qualifyLeadBatch, sanitizeEmail } from '@/lib/lead-ai';

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  const session = getAdminSession(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const leadIds = Array.isArray(body?.leadIds) ? body.leadIds.map(String) : [];
    const enrichMissing = body?.enrichMissing !== false;
    const limit = Math.max(1, Math.min(25, Number(body?.limit) || 20));

    let targets = [];
    if (leadIds.length > 0) {
      targets = await prisma.marketingLead.findMany({
        where: { id: { in: leadIds.slice(0, 25) } },
      });
    } else {
      targets = await prisma.marketingLead.findMany({
        where: {
          OR: [{ icpScore: null }, { icpTier: null }, { domain: null }],
        },
        orderBy: { createdAt: 'desc' },
        take: limit,
      });

      if (targets.length === 0) {
        targets = await prisma.marketingLead.findMany({
          orderBy: { createdAt: 'desc' },
          take: limit,
        });
      }
    }

    if (targets.length === 0) {
      return NextResponse.json({
        success: true,
        processed: 0,
        qualifiedCount: 0,
        enrichedCount: 0,
        aiUsedCount: 0,
        message: '暂无需要清洗与评分的线索。',
        leads: [],
      });
    }

    // Optional bounded website enrichment for leads missing email (cap at 6 websites for gateway safety)
    let enrichedCount = 0;
    const enrichedData = new Map<
      string,
      { email?: string; phone?: string; socialLinks?: Record<string, string> }
    >();

    if (enrichMissing) {
      const toEnrich = targets.filter((t) => Boolean(t.website) && !t.email).slice(0, 6);
      await Promise.allSettled(
        toEnrich.map(async (lead) => {
          if (!lead.website) return;
          const res = await enrichLeadWithWebsite(lead.website);
          if (res.email || res.phone || Object.keys(res.socialLinks).length > 0) {
            if (res.email) enrichedCount++;
            enrichedData.set(lead.id, {
              email: res.email,
              phone: res.phone,
              socialLinks: res.socialLinks,
            });
          }
        })
      );
    }

    // Run AI / heuristic ICP batch qualification
    const qualResults = await qualifyLeadBatch(
      targets.map((lead) => {
        const extra = enrichedData.get(lead.id);
        return {
          leadId: lead.id,
          companyName: lead.companyName,
          industry: lead.industry,
          region: lead.region,
          address: lead.address,
          website: lead.website,
          domain: lead.domain || normalizeDomain(lead.website),
          email: extra?.email || sanitizeEmail(lead.email),
          phone: extra?.phone || lead.phone,
          notes: lead.notes,
          source: lead.source,
        };
      })
    );

    const qualById = new Map(qualResults.map((r) => [r.leadId, r]));
    const updatedLeads = [];
    let aiUsedCount = 0;

    for (const lead of targets) {
      const extra = enrichedData.get(lead.id);
      const q = qualById.get(lead.id);
      const cleanEmail = extra?.email || sanitizeEmail(lead.email) || lead.email;
      const cleanPhone = extra?.phone || lead.phone;
      const domain = lead.domain || normalizeDomain(lead.website);

      let prevSocial: Record<string, any> = {};
      try {
        prevSocial = lead.socialLinks ? JSON.parse(lead.socialLinks) : {};
      } catch {
        prevSocial = {};
      }

      if (q?.usedAi) aiUsedCount++;

      const mergedSocial = {
        ...prevSocial,
        ...(extra?.socialLinks || {}),
        ...(q
          ? {
              icpScore: q.icpScore,
              icpTier: q.icpTier,
              matchedProducts: q.matchedProducts,
              qualificationReason: q.qualificationReason,
            }
          : {}),
      };

      const updated = await prisma.marketingLead.update({
        where: { id: lead.id },
        data: {
          email: cleanEmail,
          phone: cleanPhone,
          domain,
          icpScore: q?.icpScore ?? lead.icpScore,
          icpTier: q?.icpTier ?? lead.icpTier,
          matchedProducts: q ? JSON.stringify(q.matchedProducts) : lead.matchedProducts,
          aiSummary: q?.qualificationReason ?? lead.aiSummary,
          socialLinks: JSON.stringify(mergedSocial),
        },
      });
      updatedLeads.push(updated);
    }

    return NextResponse.json({
      success: true,
      processed: updatedLeads.length,
      qualifiedCount: qualResults.length,
      enrichedCount,
      aiUsedCount,
      message: `已完成 ${updatedLeads.length} 条线索的 AI 清洗、域名归一化与 ICP 意向评分（新增官网邮箱 ${enrichedCount} 条，LLM 深度评估 ${aiUsedCount} 条）。`,
      leads: updatedLeads,
    });
  } catch (error: any) {
    console.error('[API /leads/qualify] Error:', error);
    return NextResponse.json(
      { error: error.message || 'Lead AI qualification failed' },
      { status: 500 }
    );
  }
}
