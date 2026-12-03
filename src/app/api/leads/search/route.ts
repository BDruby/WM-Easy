import { NextRequest, NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/auth';
import { executeLeadScrape } from '@/lib/lead-scraper';
import { executeFacebookPublicRadar } from '@/lib/fb-lead-engine';
import prisma from '@/lib/prisma';

export const maxDuration = 60; // Allow long run for multi-site web crawling

export async function POST(req: NextRequest) {
  const session = getAdminSession(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const {
      region,
      industry,
      apiKey,
      enrichEmails = true,
      mode = 'places',
      extraKeywords = '',
      serpApiKey,
    } = body;

    if (!region || !industry) {
      return NextResponse.json({ error: 'Region and Company Type/Industry are required.' }, { status: 400 });
    }

    // Engine D: Zero-ban Facebook Public Business Page Radar
    if (mode === 'facebook_public') {
      let resolvedSerpKey = serpApiKey;
      if (!resolvedSerpKey) {
        const setting = await prisma.setting.findUnique({
          where: { key: 'serpapi_key' },
        });
        if (setting?.value) {
          resolvedSerpKey = setting.value;
        }
      }

      const result = await executeFacebookPublicRadar({
        region: region.trim(),
        industry: industry.trim(),
        extraKeywords: String(extraKeywords || '').trim(),
        serpApiKey: resolvedSerpKey,
        enrichEmails: Boolean(enrichEmails),
      });

      return NextResponse.json({
        success: true,
        mode: 'facebook_public',
        message: `Facebook 公网雷达扫描完成：发现 ${result.totalFound} 个商业主页，新增入库 ${result.newAdded} 条，官网补全邮箱 ${result.enrichedCount} 条。`,
        ...result,
      });
    }

    // If apiKey not passed directly, check database Setting for google_places_api_key
    let resolvedApiKey = apiKey;
    if (!resolvedApiKey) {
      const setting = await prisma.setting.findUnique({
        where: { key: 'google_places_api_key' },
      });
      if (setting?.value) {
        resolvedApiKey = setting.value;
      }
    }

    const result = await executeLeadScrape({
      region: region.trim(),
      industry: industry.trim(),
      apiKey: resolvedApiKey,
      enrichEmails: Boolean(enrichEmails),
    });

    return NextResponse.json({
      success: true,
      message: `Scrape complete: Found ${result.totalFound} companies, added ${result.newAdded} new records, enriched ${result.enrichedCount} corporate emails.`,
      ...result,
    });
  } catch (error: any) {
    console.error('[API /leads/search] Error:', error);
    return NextResponse.json({ error: error.message || 'Scraping task failed' }, { status: 500 });
  }
}
