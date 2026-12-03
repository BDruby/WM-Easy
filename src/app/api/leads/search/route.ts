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
      serperApiKey,
    } = body;

    if (!region || !industry) {
      return NextResponse.json(
        { error: '请先选择目标国家/城市以及行业关键词。' },
        { status: 400 }
      );
    }

    // Read configured keys from DB Settings as defaults
    const dbKeys = await prisma.setting.findMany({
      where: {
        key: { in: ['serpapi_key', 'serper_api_key', 'google_places_api_key'] },
      },
    });
    const keyMap: Record<string, string> = {};
    for (const row of dbKeys) {
      if (row.value) keyMap[row.key] = row.value.trim();
    }

    // Persist newly supplied Serper / SerpApi / Google Places key if user entered one in UI
    const rawSearchKey = String(serperApiKey || serpApiKey || '').trim();
    let resolvedSerperKey = String(serperApiKey || keyMap.serper_api_key || '').trim();
    let resolvedSerpKey = String(serpApiKey || keyMap.serpapi_key || '').trim();

    // Auto-detect Serper vs SerpApi if pasted in unified key box (SerpApi keys are 64-hex, Serper keys ~40-char hex/alphanum)
    if (rawSearchKey && !serperApiKey) {
      if (rawSearchKey.length === 64 && /^[a-f0-9]+$/i.test(rawSearchKey)) {
        resolvedSerpKey = rawSearchKey;
        await prisma.setting.upsert({
          where: { key: 'serpapi_key' },
          update: { value: rawSearchKey },
          create: { key: 'serpapi_key', value: rawSearchKey },
        });
      } else {
        resolvedSerperKey = rawSearchKey;
        await prisma.setting.upsert({
          where: { key: 'serper_api_key' },
          update: { value: rawSearchKey },
          create: { key: 'serper_api_key', value: rawSearchKey },
        });
      }
    }

    // Engine D: Facebook Public Business Page Radar
    if (mode === 'facebook_public') {
      const result = await executeFacebookPublicRadar({
        region: region.trim(),
        industry: industry.trim(),
        extraKeywords: String(extraKeywords || '').trim(),
        serpApiKey: resolvedSerpKey || undefined,
        serperApiKey: resolvedSerperKey || undefined,
        enrichEmails: Boolean(enrichEmails),
      });

      return NextResponse.json({
        success: true,
        mode: 'facebook_public',
        message:
          result.engineNote ||
          `Facebook 公网雷达扫描完成：发现 ${result.totalFound} 家目标线索（含 ${result.fbPagesFound} 个 FB 主页），新增入库 ${result.newAdded} 条，官网补全邮箱 ${result.enrichedCount} 条。`,
        ...result,
      });
    }

    // Places / Multi-Source Open Directory Engine
    let resolvedPlacesKey = String(apiKey || keyMap.google_places_api_key || '').trim();
    if (apiKey && String(apiKey).trim().length > 10) {
      await prisma.setting.upsert({
        where: { key: 'google_places_api_key' },
        update: { value: String(apiKey).trim() },
        create: { key: 'google_places_api_key', value: String(apiKey).trim() },
      });
    }

    const result = await executeLeadScrape({
      region: region.trim(),
      industry: industry.trim(),
      apiKey: resolvedPlacesKey || undefined,
      serperApiKey: resolvedSerperKey || undefined,
      enrichEmails: Boolean(enrichEmails),
    });

    return NextResponse.json({
      success: true,
      message:
        result.totalFound > 0
          ? `全球目录采集完成：共发现 ${result.totalFound} 家工程/建材企业，新增入库 ${result.newAdded} 条，官网补全企业邮箱 ${result.enrichedCount} 条。`
          : '当前筛选词在免费开源目录暂未命中新公司，建议改用智能行业词库中的英文短词（如 HVAC / Insulation）或配置 Google Places / Serper Key 获取更全地图结果。',
      ...result,
    });
  } catch (error: any) {
    console.error('[API /leads/search] Error:', error);
    return NextResponse.json(
      { error: error.message || '采集任务执行失败' },
      { status: 500 }
    );
  }
}
