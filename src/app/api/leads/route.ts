import { NextRequest, NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { normalizeDomain } from '@/lib/lead-ai';

export async function GET(req: NextRequest) {
  const session = getAdminSession(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const region = searchParams.get('region') || '';
  const industry = searchParams.get('industry') || '';
  const status = searchParams.get('status') || '';
  const source = searchParams.get('source') || '';
  const icpTier = (searchParams.get('icpTier') || '').toUpperCase();
  const sortBy = searchParams.get('sortBy') || 'createdAt';
  const hasEmail = searchParams.get('hasEmail');
  const q = searchParams.get('q') || '';
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
  const limit = Math.max(1, Math.min(100, parseInt(searchParams.get('limit') || '30', 10)));

  const where: any = {};

  if (region) {
    where.region = { contains: region, mode: 'insensitive' };
  }
  if (industry) {
    where.industry = { contains: industry, mode: 'insensitive' };
  }
  if (status) {
    where.status = status;
  }
  if (icpTier === 'HIGH' || icpTier === 'MEDIUM' || icpTier === 'LOW') {
    where.icpTier = icpTier;
  }
  if (source === 'FACEBOOK_ALL') {
    where.source = {
      in: ['FACEBOOK_PUBLIC', 'FACEBOOK_EXTENSION', 'FACEBOOK_COMMENT', 'FACEBOOK_LEAD_ADS'],
    };
  } else if (source) {
    where.source = source;
  }
  if (hasEmail === 'true') {
    where.email = { not: null };
  } else if (hasEmail === 'false') {
    where.email = null;
  }
  if (q) {
    where.OR = [
      { companyName: { contains: q, mode: 'insensitive' } },
      { email: { contains: q, mode: 'insensitive' } },
      { phone: { contains: q, mode: 'insensitive' } },
      { website: { contains: q, mode: 'insensitive' } },
      { domain: { contains: q, mode: 'insensitive' } },
      { address: { contains: q, mode: 'insensitive' } },
      { socialLinks: { contains: q, mode: 'insensitive' } },
    ];
  }

  const orderBy: any =
    sortBy === 'icpScore'
      ? [{ icpScore: { sort: 'desc', nulls: 'last' } }, { createdAt: 'desc' }]
      : { createdAt: 'desc' };

  try {
    const [leads, total, stats, sourceStats, tierStats] = await Promise.all([
      prisma.marketingLead.findMany({
        where,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.marketingLead.count({ where }),
      prisma.marketingLead.groupBy({
        by: ['status'],
        _count: { id: true },
      }),
      prisma.marketingLead.groupBy({
        by: ['source'],
        _count: { id: true },
      }),
      prisma.marketingLead.groupBy({
        by: ['icpTier'],
        _count: { id: true },
      }),
    ]);

    const emailCount = await prisma.marketingLead.count({
      where: { ...where, email: { not: null } },
    });

    return NextResponse.json({
      leads,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
      stats: {
        totalLeads: total,
        leadsWithEmail: emailCount,
        byStatus: stats.reduce((acc: any, curr) => {
          acc[curr.status] = curr._count.id;
          return acc;
        }, {}),
        bySource: sourceStats.reduce((acc: any, curr) => {
          acc[curr.source] = curr._count.id;
          return acc;
        }, {}),
        byTier: tierStats.reduce((acc: any, curr) => {
          if (curr.icpTier) acc[curr.icpTier] = curr._count.id;
          return acc;
        }, {}),
      },
    });
  } catch (error: any) {
    console.error('[API /leads GET] Error:', error);
    return NextResponse.json({ error: error.message || 'Failed to fetch leads' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = getAdminSession(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { companyName, industry, region, address, phone, website, email, notes } = body;

    if (!companyName) {
      return NextResponse.json({ error: 'Company name is required' }, { status: 400 });
    }

    const lead = await prisma.marketingLead.create({
      data: {
        companyName,
        industry,
        region,
        address,
        phone,
        website,
        domain: normalizeDomain(website),
        email: email || null,
        notes,
        source: 'MANUAL',
        status: 'PENDING',
      },
    });

    return NextResponse.json({ success: true, lead });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to create lead' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const session = getAdminSession(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { ids } = body;

    if (!Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json({ error: 'No lead IDs provided for deletion' }, { status: 400 });
    }

    const res = await prisma.marketingLead.deleteMany({
      where: { id: { in: ids } },
    });

    return NextResponse.json({ success: true, count: res.count });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to delete leads' }, { status: 500 });
  }
}
