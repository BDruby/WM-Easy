import { NextRequest, NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/auth';
import { enrichLeadWithWebsite } from '@/lib/lead-scraper';
import { computeHeuristicIcpProfile, normalizeDomain } from '@/lib/lead-ai';
import prisma from '@/lib/prisma';

export async function POST(req: NextRequest) {
  const session = getAdminSession(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { leadId } = body;

    if (!leadId) {
      return NextResponse.json({ error: 'leadId is required' }, { status: 400 });
    }

    const lead = await prisma.marketingLead.findUnique({
      where: { id: leadId },
    });

    if (!lead) {
      return NextResponse.json({ error: 'Lead not found' }, { status: 404 });
    }

    if (!lead.website) {
      return NextResponse.json({ error: 'Target lead does not have a website URL to crawl' }, { status: 400 });
    }

    const enrichment = await enrichLeadWithWebsite(lead.website);
    const resolvedEmail = enrichment.email || lead.email;
    const resolvedPhone = enrichment.phone || lead.phone;
    const domain = lead.domain || normalizeDomain(lead.website);

    let prevSocial: Record<string, any> = {};
    try {
      prevSocial = lead.socialLinks ? JSON.parse(lead.socialLinks) : {};
    } catch {
      prevSocial = {};
    }

    const icp = computeHeuristicIcpProfile({
      companyName: lead.companyName,
      industry: lead.industry,
      region: lead.region,
      bio: lead.notes || lead.address,
      email: resolvedEmail,
      phone: resolvedPhone,
      website: lead.website,
    });

    const mergedSocial = {
      ...prevSocial,
      ...(enrichment.socialLinks || {}),
      icpScore: lead.icpScore ?? icp.icpScore,
      icpTier: lead.icpTier ?? icp.icpTier,
      matchedProducts: lead.matchedProducts ? JSON.parse(lead.matchedProducts) : icp.matchedProducts,
      qualificationReason: lead.aiSummary || icp.qualificationReason,
    };

    const updated = await prisma.marketingLead.update({
      where: { id: leadId },
      data: {
        email: resolvedEmail,
        phone: resolvedPhone,
        domain,
        icpScore: lead.icpScore ?? icp.icpScore,
        icpTier: lead.icpTier ?? icp.icpTier,
        matchedProducts: lead.matchedProducts || JSON.stringify(icp.matchedProducts),
        aiSummary: lead.aiSummary || icp.qualificationReason,
        socialLinks: JSON.stringify(mergedSocial),
      },
    });

    return NextResponse.json({
      success: true,
      lead: updated,
      foundEmail: enrichment.email,
      allEmails: enrichment.allEmails,
    });
  } catch (error: any) {
    console.error('[API /leads/enrich] Error:', error);
    return NextResponse.json({ error: error.message || 'Enrichment failed' }, { status: 500 });
  }
}
