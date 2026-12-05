/**
 * ArmorTherm Competitor Discovery & Comment-Section Buyer Interception Engine
 *
 * 1. Smart Competitor Discovery: Combines curated global thermal/acoustic insulation
 *    benchmark Facebook pages with live zero-ban public search discovery of regional
 *    manufacturers & wholesale distributors.
 * 2. AI Comment Qualification: Batch-analyzes visible public comments from a competitor
 *    post, filters out spam/noise, classifies genuine B2B procurement intent
 *    (PRICE_INQUIRY / CATALOG_SAMPLE / DISTRIBUTOR / PROJECT_RFQ / TECHNICAL_ASK),
 *    scores 0-100, and drafts a natural non-creepy icebreaker per buyer.
 * 3. Batch Dedupe Import: Upserts verified high-intent commenters into MarketingLead
 *    with source = 'FACEBOOK_COMMENT'.
 */

import prisma from './prisma';
import { getAllSettings } from './settings';
import { parseAiJsonSafely } from './ai';
import {
  buildMessengerUrl,
  normalizeFacebookPageUrl,
  parseSocialMeta,
  queryBraveSearch,
  querySerpApiGoogle,
  querySerperGoogle,
  LeadSocialMeta,
  RawSearchHit,
} from './fb-lead-engine';
import { sanitizeEmail } from './lead-scraper';

export type ProductLineKey = 'all' | 'rubber_foam' | 'glass_wool' | 'acoustic' | 'valve_jacket';

export interface CompetitorTarget {
  id: string;
  pageName: string;
  facebookUrl: string;
  tier: 'GLOBAL_BENCHMARK' | 'REGIONAL_PEER';
  productLines: ProductLineKey[];
  productFocusLabel: string;
  regions: string;
  whyTarget: string;
  watchKeywords: string[];
}

export interface RawCommentInput {
  authorName: string;
  profileUrl?: string;
  commentText: string;
  email?: string;
  phone?: string;
  whatsapp?: string;
}

export interface QualifiedCommentLead {
  id: string;
  authorName: string;
  profileUrl: string;
  commentText: string;
  email: string;
  phone: string;
  whatsapp: string;
  isBuyer: boolean;
  intentType: 'PRICE_INQUIRY' | 'CATALOG_SAMPLE' | 'DISTRIBUTOR' | 'PROJECT_RFQ' | 'TECHNICAL_ASK' | 'IGNORE';
  intentScore: number;
  extractedNeed: string;
  matchedProduct: string;
  suggestedIcebreaker: string;
}

export const BENCHMARK_COMPETITORS: CompetitorTarget[] = [
  {
    id: 'armacell',
    pageName: 'Armacell',
    facebookUrl: 'https://www.facebook.com/armacell',
    tier: 'GLOBAL_BENCHMARK',
    productLines: ['rubber_foam'],
    productFocusLabel: '闭孔橡塑保温管板 (HVAC / Class 0)',
    regions: 'Global / Middle East / Europe / SEA',
    whyTarget: '全球橡塑保温第一品牌，评论区高频出现空调工程商、冷链承建商询价与找代理留言。',
    watchKeywords: ['price', 'distributor', 'catalog', 'Armaflex', 'thickness', 'Dubai', 'quote'],
  },
  {
    id: 'kflex',
    pageName: "L'ISOLANTE K-FLEX",
    facebookUrl: 'https://www.facebook.com/kflexinsulation',
    tier: 'GLOBAL_BENCHMARK',
    productLines: ['rubber_foam', 'acoustic'],
    productFocusLabel: '柔性橡塑绝热 & 声学隔音材料',
    regions: 'Europe / Middle East / North America',
    whyTarget: '欧洲与中东 HVAC 橡塑核心大厂，产品展示贴下常有采购商直接留邮箱和 WhatsApp 要报价。',
    watchKeywords: ['price', 'supply', 'WhatsApp', 'sheet', 'pipe', 'dealer'],
  },
  {
    id: 'aeroflex',
    pageName: 'Aeroflex EPDM Insulation',
    facebookUrl: 'https://www.facebook.com/AeroflexUSA',
    tier: 'GLOBAL_BENCHMARK',
    productLines: ['rubber_foam'],
    productFocusLabel: 'EPDM 闭孔橡塑管壳与风管保温',
    regions: 'North America / SEA / Middle East',
    whyTarget: '北美与东南亚空调暖通工程商高度聚集，适合切入高性价比替代与 40HQ 工厂直供。',
    watchKeywords: ['quote', 'contractor', 'tube', 'roll', 'chilled water', 'sample'],
  },
  {
    id: 'superlon',
    pageName: 'Superlon Worldwide',
    facebookUrl: 'https://www.facebook.com/superlonworldwide',
    tier: 'GLOBAL_BENCHMARK',
    productLines: ['rubber_foam'],
    productFocusLabel: 'NBR 闭孔橡塑发泡板材与管材',
    regions: 'Southeast Asia / Middle East / Oceania',
    whyTarget: '东南亚与澳洲 HVAC 批发商高频互动主页，评论区大量寻找工厂直供与 OEM 贴牌买家。',
    watchKeywords: ['price', 'container', 'OEM', 'Malaysia', 'Singapore', 'supplier'],
  },
  {
    id: 'rockwool',
    pageName: 'ROCKWOOL',
    facebookUrl: 'https://www.facebook.com/ROCKWOOLGroup',
    tier: 'GLOBAL_BENCHMARK',
    productLines: ['glass_wool', 'acoustic'],
    productFocusLabel: 'A1 防火矿物棉板毯与建筑声学隔热',
    regions: 'Europe / North America / Global',
    whyTarget: '全球防火保温标杆，建筑商与幕墙采购常在防火/隔音演示视频下咨询大宗供货与替代方案。',
    watchKeywords: ['A1', 'fireproof', 'density', 'sqm', 'price', 'where to buy', 'acoustic'],
  },
  {
    id: 'knauf-insulation',
    pageName: 'Knauf Insulation',
    facebookUrl: 'https://www.facebook.com/KnaufInsulation',
    tier: 'GLOBAL_BENCHMARK',
    productLines: ['glass_wool', 'acoustic'],
    productFocusLabel: '离心玻璃棉卷毡、板材与建筑保温系统',
    regions: 'Europe / UK / Middle East / Australia',
    whyTarget: '全球玻璃棉绝对主力品牌，评论区聚集大批钢结构屋面、墙体与吊顶工程采购商。',
    watchKeywords: ['glass wool', 'blanket', 'foil', 'R-value', 'thickness', 'distributor'],
  },
  {
    id: 'isover',
    pageName: 'Saint-Gobain ISOVER',
    facebookUrl: 'https://www.facebook.com/ISOVERInternational',
    tier: 'GLOBAL_BENCHMARK',
    productLines: ['glass_wool', 'acoustic'],
    productFocusLabel: '建筑玻璃棉、HVAC 风管棉与声学隔墙',
    regions: 'Europe / Latin America / Middle East',
    whyTarget: '圣戈班旗下全球玻璃棉品牌，商业建筑承包商与声学工程商活跃度极高。',
    watchKeywords: ['duct', 'acoustic', 'NRC', 'price', 'export', 'catalog'],
  },
  {
    id: 'kingspan',
    pageName: 'Kingspan Insulation',
    facebookUrl: 'https://www.facebook.com/KingspanInsulation',
    tier: 'GLOBAL_BENCHMARK',
    productLines: ['glass_wool', 'rubber_foam'],
    productFocusLabel: '高端建筑节能与风管保温系统',
    regions: 'UK / Europe / Middle East / Oceania',
    whyTarget: '高客单商业建筑与数据中心客户聚集，对节能参数与认证文档高度敏感。',
    watchKeywords: ['thermal', 'spec', 'data sheet', 'project', 'quote'],
  },
  {
    id: 'thermaxx',
    pageName: 'Thermaxx Jackets',
    facebookUrl: 'https://www.facebook.com/ThermaxxJackets',
    tier: 'GLOBAL_BENCHMARK',
    productLines: ['valve_jacket'],
    productFocusLabel: '工业可拆卸阀门/法兰/泵体保温套',
    regions: 'North America / Global EPC',
    whyTarget: '北美工业可拆卸保温套标杆，工厂维护经理与蒸汽管道 EPC 经常在节能对比贴下询价。',
    watchKeywords: ['valve', 'flange', 'steam', 'jacket', 'blanket', 'custom', 'quote'],
  },
  {
    id: 'firwin',
    pageName: 'Firwin Corp',
    facebookUrl: 'https://www.facebook.com/FirwinCorp',
    tier: 'GLOBAL_BENCHMARK',
    productLines: ['valve_jacket'],
    productFocusLabel: '高温排气管/阀门可拆卸隔热套 (1000°C)',
    regions: 'North America / Oil & Gas / Power Plants',
    whyTarget: '高温工业隔热套精准同行，评论区多为电厂、石化、柴油机排气隔热直采买家。',
    watchKeywords: ['exhaust', 'high temp', 'blanket', 'OEM', 'price', 'silicone'],
  },
];

const PRODUCT_LINE_TERMS: Record<ProductLineKey, string> = {
  all: 'thermal insulation manufacturer OR distributor',
  rubber_foam: '"rubber foam" OR "elastomeric insulation" OR "HVAC insulation"',
  glass_wool: '"glass wool" OR "mineral wool" OR "rock wool insulation"',
  acoustic: '"acoustic panel" OR "soundproofing" OR "acoustic insulation"',
  valve_jacket: '"insulation jacket" OR "removable insulation" OR "valve insulation"',
};

/**
 * Discover curated global benchmarks + regional competitor Facebook pages
 * via official Search APIs (Serper / Brave / SerpApi) when configured, or existing
 * compliant DB leads with Facebook links.
 */
export async function discoverCompetitorPages(params: {
  productLine: ProductLineKey;
  region?: string;
  customKeyword?: string;
}): Promise<{
  competitors: CompetitorTarget[];
  queryUsed: string;
}> {
  const { productLine = 'all', region = '', customKeyword = '' } = params;

  // 1. Start with curated global benchmarks matching productLine
  const curated = BENCHMARK_COMPETITORS.filter((c) => {
    if (productLine !== 'all' && !c.productLines.includes(productLine)) return false;
    return true;
  });

  // 2. Discover regional active peers via official Search APIs (Serper / Brave / SerpApi)
  const term = customKeyword.trim() || PRODUCT_LINE_TERMS[productLine] || PRODUCT_LINE_TERMS.all;
  const cleanCity = region.split(',')[0].replace(/["']/g, '').trim();
  const regionPart = cleanCity ? ` "${cleanCity}"` : '';
  const query = `site:facebook.com (${term})${regionPart}`;

  const regionalPeers: CompetitorTarget[] = [];
  const seenUrls = new Set(curated.map((c) => c.facebookUrl.toLowerCase()));

  try {
    const dbKeys = await prisma.setting.findMany({
      where: { key: { in: ['serper_api_key', 'serpapi_key', 'brave_search_api_key'] } },
    });
    const keyMap: Record<string, string> = {};
    for (const k of dbKeys) keyMap[k.key] = k.value;

    let hits: RawSearchHit[] = [];
    if (keyMap.serper_api_key) {
      hits = await querySerperGoogle(query, keyMap.serper_api_key);
    }
    if (hits.length === 0 && keyMap.brave_search_api_key) {
      hits = await queryBraveSearch(query, keyMap.brave_search_api_key);
    }
    if (hits.length === 0 && keyMap.serpapi_key) {
      hits = await querySerpApiGoogle(query, keyMap.serpapi_key);
    }

    for (const hit of hits) {
      if (regionalPeers.length >= 10) break;
      const { canonicalUrl, placeId } = normalizeFacebookPageUrl(hit.url);
      if (!canonicalUrl || !placeId || seenUrls.has(canonicalUrl.toLowerCase())) continue;
      seenUrls.add(canonicalUrl.toLowerCase());

      const title = hit.title
        .replace(/\s*[-|–—]\s*Facebook.*$/i, '')
        .replace(/\s*\|\s*Home\s*$/i, '')
        .trim();
      if (!title || title.length < 2) continue;

      regionalPeers.push({
        id: placeId,
        pageName: title,
        facebookUrl: canonicalUrl,
        tier: 'REGIONAL_PEER',
        productLines: [productLine],
        productFocusLabel: cleanCity ? `${cleanCity} 区域活跃同行` : '区域保温同行主页',
        regions: region.trim() || 'Global',
        whyTarget: hit.snippet
          ? hit.snippet.slice(0, 120)
          : '官方搜索 API 发现的区域保温/暖通同行商业主页，建议打开其热门产品贴查看评论区。',
        watchKeywords: ['price', 'quote', 'catalog', 'WhatsApp', 'interested', 'DM'],
      });
    }
  } catch (err) {
    console.warn('[Competitor Radar] Official discovery warning:', err);
  }

  return {
    competitors: [...regionalPeers, ...curated],
    queryUsed: query,
  };
}

function extractEmailFromText(text: string): string {
  const m = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  return m ? sanitizeEmail(m[0]) || '' : '';
}

function extractPhoneFromText(text: string): string {
  const m = text.match(/(?:\+\d{1,3}[\s.-]?)?(?:\(?\d{2,4}\)?[\s.-]?)?\d{3,4}[\s.-]?\d{3,4}/);
  if (!m) return '';
  const digits = m[0].replace(/\D/g, '');
  return digits.length >= 8 && digits.length <= 15 ? m[0].trim() : '';
}

/**
 * Deterministic B2B buying-intent classifier (fallback when OpenAI key is not set or fails).
 */
function heuristicAnalyzeComment(
  c: RawCommentInput,
  idx: number,
  productLine: ProductLineKey
): QualifiedCommentLead {
  const text = (c.commentText || '').trim();
  const lower = text.toLowerCase();
  const email = sanitizeEmail(c.email || '') || extractEmailFromText(text);
  const phone = (c.phone || '').trim() || extractPhoneFromText(text);
  const whatsapp = (c.whatsapp || '').trim() || (/whatsapp|wa\.me/i.test(lower) ? phone : '');

  let intentType: QualifiedCommentLead['intentType'] = 'IGNORE';
  let score = 20;
  let need = 'General comment';

  const isSpam =
    /we are a factory|we manufacture|contact us for best price|cheap factory in china|click my profile|forex|crypto|hiring|job vacancy/i.test(
      lower
    );

  if (!isSpam && text.length >= 3) {
    if (/distribut|dealer|agent|wholesale|bulk|container|40hq|20gp|resell|import|oem/i.test(lower)) {
      intentType = 'DISTRIBUTOR';
      score = 92;
      need = 'Seeking distributor / bulk wholesale supply partnership.';
    } else if (/quote|rfq|project|tender|bid|sqm|m2|meters|tons|rolls|sheets|site|need \d+/i.test(lower)) {
      intentType = 'PROJECT_RFQ';
      score = 90;
      need = 'Active engineering project / quantity quotation request.';
    } else if (/price|how much|cost|rate|pm price|dm price|send price|pp\b|hm\b|السعر|precio|preis/i.test(lower)) {
      intentType = 'PRICE_INQUIRY';
      score = 84;
      need = 'Directly requesting product pricing / quotation.';
    } else if (/catalog|catalogue|brochure|sample|datasheet|tds|spec|details|info|interested|send me|inbox/i.test(lower)) {
      intentType = 'CATALOG_SAMPLE';
      score = 78;
      need = 'Requesting product catalog, technical datasheet, or physical samples.';
    } else if (/thickness|density|fire|class 0|class a1|nrc|thermal|condensation|install|temperature|available in/i.test(lower)) {
      intentType = 'TECHNICAL_ASK';
      score = 72;
      need = 'Asking engineering specification or local supply availability.';
    } else if (email || phone) {
      intentType = 'CATALOG_SAMPLE';
      score = 80;
      need = 'Left direct contact info requesting product follow-up.';
    }
  }

  if (!isSpam && (email || phone) && score >= 60) {
    score = Math.min(98, score + 8);
  }

  let matchedProduct = 'Euroclass A1 Glass Wool Boards & Blankets';
  if (/rubber|foam|hvac|duct|chiller|pipe|condens|class 0|epdm|nbr/i.test(lower) || productLine === 'rubber_foam') {
    matchedProduct = 'Closed-Cell Elastomeric Rubber Foam (BS 476 Class 0)';
  } else if (/acoustic|sound|noise|studio|nrc|wall panel/i.test(lower) || productLine === 'acoustic') {
    matchedProduct = 'NRC 0.95 Fabric-Wrapped Acoustic Panels';
  } else if (/valve|flange|jacket|steam|boiler|high temp|exhaust/i.test(lower) || productLine === 'valve_jacket') {
    matchedProduct = 'Custom Removable Valve Insulation Jackets (Up to 1000°C)';
  }

  const isBuyer = !isSpam && intentType !== 'IGNORE' && score >= 60;

  const firstName = (c.authorName || 'there').split(/\s+/)[0];
  const suggestedIcebreaker = isBuyer
    ? `Hi ${firstName}, we are ArmorTherm, a factory-direct ISO 9001 & CE certified manufacturer of ${matchedProduct} with EN 13501-1 / ASTM C518 reports and 40HQ vacuum export loading. Happy to send over our 2026 TDS datasheet and factory price list or arrange a free sample swatch box — what thicknesses or specs are you looking for?`
    : '';

  return {
    id: `cmt-${idx}-${Date.now()}`,
    authorName: (c.authorName || `Prospect #${idx + 1}`).trim(),
    profileUrl: (c.profileUrl || '').trim(),
    commentText: text,
    email,
    phone,
    whatsapp,
    isBuyer,
    intentType,
    intentScore: score,
    extractedNeed: need,
    matchedProduct,
    suggestedIcebreaker,
  };
}

/**
 * Batch AI analysis of extracted comments from a competitor's Facebook post.
 */
export async function analyzeCompetitorComments(params: {
  competitorName: string;
  productLine?: ProductLineKey;
  comments: RawCommentInput[];
}): Promise<{
  analyzed: QualifiedCommentLead[];
  buyerCount: number;
  usedAi: boolean;
}> {
  const { competitorName, productLine = 'all', comments } = params;
  const cleaned = comments
    .filter((c) => c && (c.commentText || '').trim().length >= 2)
    .filter(
      (c) =>
        !competitorName ||
        (c.authorName || '').trim().toLowerCase() !== competitorName.trim().toLowerCase()
    )
    .slice(0, 35);

  if (cleaned.length === 0) {
    return { analyzed: [], buyerCount: 0, usedAi: false };
  }

  const fallbackAnalyzed = cleaned.map((c, idx) => heuristicAnalyzeComment(c, idx, productLine));
  const settings = await getAllSettings();

  if (!settings.openaiApiKey) {
    fallbackAnalyzed.sort((a, b) => b.intentScore - a.intentScore);
    return {
      analyzed: fallbackAnalyzed,
      buyerCount: fallbackAnalyzed.filter((x) => x.isBuyer).length,
      usedAi: false,
    };
  }

  const baseUrl = (settings.openaiBaseUrl || 'https://api.openai.com/v1').replace(/\/+$/, '');
  const model = settings.openaiModel || 'gpt-4o';

  const systemPrompt = `You are an expert B2B Industrial Insulation Sales Qualification AI for ArmorTherm (factory-direct manufacturer of Euroclass A1 Glass Wool, BS 476 Class 0 Closed-Cell Elastomeric Rubber Foam, NRC 0.95 Acoustic Panels, and Custom Removable Valve Jackets up to 1000°C).

You are given raw public comments left on an insulation industry post ("${competitorName}").
For EACH comment index, classify whether the commenter is a genuine potential B2B buyer/contractor/distributor/specifier (NOT spam, NOT another Chinese factory self-promoting, NOT a job seeker, NOT an empty emoji/praise).

Return STRICT JSON only:
{
  "results": [
    {
      "index": 0,
      "isBuyer": true,
      "intentType": "PRICE_INQUIRY" | "CATALOG_SAMPLE" | "DISTRIBUTOR" | "PROJECT_RFQ" | "TECHNICAL_ASK" | "IGNORE",
      "intentScore": 88,
      "extractedNeed": "Concise 1-sentence summary in Chinese/English of what the buyer wants",
      "matchedProduct": "Best matching ArmorTherm product",
      "suggestedIcebreaker": "Short natural 55-75 word English outreach message tailored to their exact need, NEVER mentioning competitor name or spying on comments, ending with a low-friction question offering TDS or free sample box."
    }
  ]
}`;

  const compactInput = cleaned.map((c, index) => ({
    index,
    author: c.authorName,
    comment: c.commentText.slice(0, 350),
  }));

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30000);
    const resp = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${settings.openaiApiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: JSON.stringify(compactInput) },
        ],
        temperature: 0.3,
        response_format: { type: 'json_object' },
      }),
    });
    clearTimeout(timer);

    if (!resp.ok) throw new Error(`LLM HTTP ${resp.status}`);
    const data = await resp.json();
    const parsed = parseAiJsonSafely(data.choices?.[0]?.message?.content || '{}');
    const results: any[] = Array.isArray(parsed.results) ? parsed.results : [];

    const byIndex = new Map<number, any>();
    for (const r of results) {
      if (typeof r.index === 'number') byIndex.set(r.index, r);
    }

    const merged = fallbackAnalyzed.map((base, idx) => {
      const ai = byIndex.get(idx);
      if (!ai) return base;
      const rawAiScore = Number(ai.intentScore);
      const score = Math.max(
        0,
        Math.min(100, Number.isFinite(rawAiScore) ? rawAiScore : base.intentScore)
      );
      const validTypes = new Set([
        'PRICE_INQUIRY',
        'CATALOG_SAMPLE',
        'DISTRIBUTOR',
        'PROJECT_RFQ',
        'TECHNICAL_ASK',
        'IGNORE',
      ]);
      const intentType = validTypes.has(ai.intentType) ? ai.intentType : base.intentType;
      const isBuyer = Boolean(ai.isBuyer) && intentType !== 'IGNORE' && score >= 55;
      return {
        ...base,
        isBuyer,
        intentType,
        intentScore: score,
        extractedNeed: ai.extractedNeed ? String(ai.extractedNeed) : base.extractedNeed,
        matchedProduct: ai.matchedProduct ? String(ai.matchedProduct) : base.matchedProduct,
        suggestedIcebreaker: ai.suggestedIcebreaker
          ? String(ai.suggestedIcebreaker)
          : base.suggestedIcebreaker,
      };
    });

    merged.sort((a, b) => b.intentScore - a.intentScore);
    return {
      analyzed: merged,
      buyerCount: merged.filter((x) => x.isBuyer).length,
      usedAi: true,
    };
  } catch (err) {
    console.warn('[Comment AI] Fallback to heuristic qualification:', err);
    fallbackAnalyzed.sort((a, b) => b.intentScore - a.intentScore);
    return {
      analyzed: fallbackAnalyzed,
      buyerCount: fallbackAnalyzed.filter((x) => x.isBuyer).length,
      usedAi: false,
    };
  }
}

/**
 * One-click batch dedupe import of qualified competitor-comment buyers into MarketingLead.
 */
export async function batchImportCommentLeads(params: {
  source?: string;
  competitorName?: string;
  competitorUrl?: string;
  region?: string;
  leads: Array<{
    authorName: string;
    profileUrl?: string;
    commentText?: string;
    email?: string;
    phone?: string;
    whatsapp?: string;
    intentType?: string;
    intentScore?: number;
    extractedNeed?: string;
    matchedProduct?: string;
    suggestedIcebreaker?: string;
  }>;
}): Promise<{
  totalSubmitted: number;
  createdCount: number;
  updatedCount: number;
  savedLeads: any[];
}> {
  const {
    source = 'FACEBOOK_COMMENT',
    competitorName = 'Competitor Post',
    competitorUrl = '',
    region = 'Global',
    leads,
  } = params;
  const resolvedSource = source === 'FACEBOOK_PUBLIC' ? 'FACEBOOK_PUBLIC' : 'FACEBOOK_COMMENT';
  let createdCount = 0;
  let updatedCount = 0;
  const savedLeads = [];

  for (const item of leads) {
    const cleanName = (item.authorName || '').trim();
    if (!cleanName) continue;

    const { canonicalUrl, placeId } = normalizeFacebookPageUrl(item.profileUrl);
    const dedupePlaceId =
      placeId || `fb:cmt:${cleanName.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-').slice(0, 48)}`;

    const cleanEmail = sanitizeEmail(item.email || '') || null;
    const cleanPhone = (item.phone || item.whatsapp || '').trim();
    const rawItemScore = Number(item.intentScore);
    const score = Math.max(0, Math.min(100, Number.isFinite(rawItemScore) ? rawItemScore : 75));
    const icpTier: 'HIGH' | 'MEDIUM' | 'LOW' = score >= 75 ? 'HIGH' : score >= 55 ? 'MEDIUM' : 'LOW';

    const meta: LeadSocialMeta & {
      competitorSource?: string;
      competitorUrl?: string;
      intentType?: string;
      suggestedIcebreaker?: string;
    } = {
      facebook: canonicalUrl || item.profileUrl || undefined,
      messenger: buildMessengerUrl(canonicalUrl || item.profileUrl) || undefined,
      whatsapp: item.whatsapp || cleanPhone || undefined,
      icpScore: score,
      icpTier,
      matchedProducts: item.matchedProduct ? [item.matchedProduct] : undefined,
      qualificationReason: item.extractedNeed || `Captured from ${competitorName} comment section`,
      recentContext: (item.commentText || '').slice(0, 400) || undefined,
      competitorSource: competitorName,
      competitorUrl,
      intentType: item.intentType || 'PRICE_INQUIRY',
      suggestedIcebreaker: item.suggestedIcebreaker || undefined,
    };

    const notesText = [
      resolvedSource === 'FACEBOOK_PUBLIC'
        ? `[Chrome 免 Key 批量采集 · 来源: ${competitorName}]`
        : `[同行评论区截流 · 来源: ${competitorName}]`,
      item.intentType ? `意向分类: ${item.intentType} (${score}分)` : '',
      item.extractedNeed ? `需求摘要: ${item.extractedNeed}` : '',
      item.commentText ? `摘要/评论: ${item.commentText}` : '',
    ]
      .filter(Boolean)
      .join('\n')
      .slice(0, 1200);

    try {
      let existing = await prisma.marketingLead.findUnique({ where: { placeId: dedupePlaceId } });
      if (!existing && cleanEmail) {
        existing = await prisma.marketingLead.findFirst({ where: { email: cleanEmail } });
      }

      if (existing) {
        const mergedMeta = { ...parseSocialMeta(existing.socialLinks), ...meta };
        const updated = await prisma.marketingLead.update({
          where: { id: existing.id },
          data: {
            email: cleanEmail || existing.email,
            phone: cleanPhone || existing.phone,
            icpScore: score,
            icpTier,
            matchedProducts: item.matchedProduct ? JSON.stringify([item.matchedProduct]) : existing.matchedProducts,
            aiSummary: item.extractedNeed || existing.aiSummary,
            socialLinks: JSON.stringify(mergedMeta),
            notes: notesText || existing.notes,
          },
        });
        savedLeads.push(updated);
        updatedCount++;
      } else {
        const created = await prisma.marketingLead.create({
          data: {
            companyName: cleanName,
            industry: item.matchedProduct || 'Competitor Comment Buyer',
            region: region || 'Global',
            phone: cleanPhone,
            website: '',
            email: cleanEmail,
            source: resolvedSource,
            placeId: dedupePlaceId,
            status: 'PENDING',
            icpScore: score,
            icpTier,
            matchedProducts: item.matchedProduct ? JSON.stringify([item.matchedProduct]) : null,
            aiSummary: item.extractedNeed || `Captured from ${competitorName} comment section`,
            socialLinks: JSON.stringify(meta),
            notes: notesText,
          },
        });
        savedLeads.push(created);
        createdCount++;
      }
    } catch (err) {
      console.error('[Batch Comment Import] Save error:', cleanName, err);
    }
  }

  return {
    totalSubmitted: leads.length,
    createdCount,
    updatedCount,
    savedLeads,
  };
}
