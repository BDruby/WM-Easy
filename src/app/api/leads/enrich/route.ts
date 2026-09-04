import { NextRequest, NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/auth';
import { enrichLeadWithWebsite } from '@/lib/lead-scraper';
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

    const updated = await prisma.marketingLead.update({
      where: { id: leadId },
      data: {
        email: enrichment.email || lead.email,
        phone: enrichment.phone || lead.phone,
        socialLinks: Object.keys(enrichment.socialLinks).length > 0
          ? JSON.stringify(enrichment.socialLinks)
          : lead.socialLinks,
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
