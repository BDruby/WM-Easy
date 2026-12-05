/**
 * ArmorTherm C+D Fusion Facebook B2B Lead Engine
 *
 * - Engine D (Zero-Ban Public Radar): Discovers public B2B Facebook Business Pages via
 *   public search index (no Facebook login required), extracts visible bio/contact signals,
 *   deduplicates into MarketingLead, enriches corporate websites, and scores ICP fit.
 * - AI Icebreaker & ICP Qualification: Generates 3 channel-tailored, non-spammy B2B
 *   icebreaker variants (Technical / Cost / Sample) + 0-100 ICP fit score.
 */

import prisma from './prisma';
import { getAllSettings } from './settings';
import { parseAiJsonSafely } from './ai';
import {
  RawSearchHit,
  expandIndustryTerms,
  searchBraveWeb,
  searchSerpApiWeb,
  searchSerperWeb,
} from './compliant-lead-sources';
import {
  computeHeuristicIcpProfile,
  normalizeDomain,
  sanitizeEmail,
} from './lead-ai';
import {
  enrichLeadWithWebsite,
  searchFreeOpenDirectory,
} from './lead-scraper';

export { computeHeuristicIcpProfile };
export type { RawSearchHit };

export interface LeadSocialMeta {
  facebook?: string;
  messenger?: string;
  whatsapp?: string;
  linkedin?: string;
  instagram?: string;
  twitter?: string;
  icpScore?: number;
  icpTier?: 'HIGH' | 'MEDIUM' | 'LOW';
  matchedProducts?: string[];
  qualificationReason?: string;
  recentContext?: string;
  pageCategory?: string;
  lastIcebreakerAt?: string;
  lastIcebreakerChannel?: string;
}

export interface IcebreakerVariant {
  angle: 'technical' | 'cost' | 'sample';
  label: string;
  subject?: string;
  message: string;
}

export interface IcebreakerResult {
  icpScore: number;
  icpTier: 'HIGH' | 'MEDIUM' | 'LOW';
  qualificationReason: string;
  matchedProducts: string[];
  variants: IcebreakerVariant[];
  usedAi: boolean;
}

const EXCLUDED_FB_SEGMENTS = new Set([
  'posts',
  'videos',
  'photos',
  'watch',
  'reel',
  'reels',
  'sharer',
  'sharer.php',
  'share.php',
  'login',
  'login.php',
  'help',
  'policies',
  'privacy',
  'marketplace',
  'events',
  'gaming',
  'groups',
  'hashtag',
  'search',
  'dialog',
  'plugins',
  'tr',
  'ads',
  'business',
]);

/**
 * Normalize a Facebook Page URL into a clean canonical URL and deterministic dedupe key.
 */
export function normalizeFacebookPageUrl(rawUrl?: string | null): {
  canonicalUrl: string | null;
  placeId: string | null;
  handle: string | null;
} {
  if (!rawUrl || !rawUrl.trim()) {
    return { canonicalUrl: null, placeId: null, handle: null };
  }

  let candidate = rawUrl.trim();
  if (!/^https?:\/\//i.test(candidate)) {
    candidate = `https://${candidate}`;
  }

  try {
    const parsed = new URL(candidate);
    if (!parsed.hostname.toLowerCase().includes('facebook.com')) {
      return { canonicalUrl: null, placeId: null, handle: null };
    }

    // Handle profile.php?id=123456
    if (parsed.pathname.toLowerCase().includes('profile.php')) {
      const id = parsed.searchParams.get('id');
      if (id && /^\d+$/.test(id)) {
        return {
          canonicalUrl: `https://www.facebook.com/profile.php?id=${id}`,
          placeId: `fb:id:${id}`,
          handle: id,
        };
      }
      return { canonicalUrl: null, placeId: null, handle: null };
    }

    const segments = parsed.pathname
      .split('/')
      .map((s) => s.trim())
      .filter(Boolean);

    if (segments.length === 0) {
      return { canonicalUrl: null, placeId: null, handle: null };
    }

    // Support /p/Company-Name-1000637... or /pages/category/Name/12345
    if (segments[0].toLowerCase() === 'p' && segments[1]) {
      const slug = segments[1].replace(/[^\w.-]/g, '');
      return {
        canonicalUrl: `https://www.facebook.com/p/${slug}`,
        placeId: `fb:p:${slug.toLowerCase()}`,
        handle: slug,
      };
    }

    if (segments[0].toLowerCase() === 'pages' && segments.length >= 2) {
      const idOrSlug = segments[segments.length - 1].replace(/[^\w.-]/g, '');
      return {
        canonicalUrl: `https://www.facebook.com/${segments.slice(0, 3).join('/')}`,
        placeId: `fb:page:${idOrSlug.toLowerCase()}`,
        handle: idOrSlug,
      };
    }

    const first = segments[0];
    if (EXCLUDED_FB_SEGMENTS.has(first.toLowerCase())) {
      return { canonicalUrl: null, placeId: null, handle: null };
    }

    const cleanHandle = first.replace(/[^\w.-]/g, '');
    if (!cleanHandle || cleanHandle.length < 2) {
      return { canonicalUrl: null, placeId: null, handle: null };
    }

    return {
      canonicalUrl: `https://www.facebook.com/${cleanHandle}`,
      placeId: `fb:${cleanHandle.toLowerCase()}`,
      handle: cleanHandle,
    };
  } catch {
    return { canonicalUrl: null, placeId: null, handle: null };
  }
}

export function buildMessengerUrl(fbUrl?: string | null): string | null {
  const { handle } = normalizeFacebookPageUrl(fbUrl);
  if (!handle) return null;
  return `https://m.me/${handle}`;
}

export function parseSocialMeta(raw?: string | null): LeadSocialMeta {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return typeof parsed === 'object' && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}

function extractFirstEmail(text: string): string | null {
  const matches = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g);
  if (!matches) return null;
  for (const m of matches) {
    const clean = sanitizeEmail(m);
    if (clean) return clean;
  }
  return null;
}

function extractFirstPhone(text: string): string | null {
  const match = text.match(/(?:\+\d{1,3}[\s.-]?)?(?:\(?\d{2,4}\)?[\s.-]?)?\d{3,4}[\s.-]?\d{3,4}/);
  if (!match) return null;
  const digits = match[0].replace(/\D/g, '');
  if (digits.length < 8 || digits.length > 15) return null;
  return match[0].trim();
}

function cleanFacebookTitle(rawTitle: string): string {
  return rawTitle
    .replace(/\s*[-|–—]\s*Facebook.*$/i, '')
    .replace(/\s*\|\s*Home\s*$/i, '')
    .replace(/^Facebook\s*[-|:]\s*/i, '')
    .trim();
}

export function buildFacebookSearchQuery(params: {
  region: string;
  industry: string;
  extraKeywords?: string;
  relaxed?: boolean;
}): string {
  const cleanCity = params.region.split(',')[0].replace(/["']/g, '').trim();
  const cleanCountry = params.region.includes(',')
    ? params.region.split(',').slice(1).join(' ').replace(/["']/g, '').trim()
    : '';

  const coreIndustry = params.relaxed
    ? expandIndustryTerms(params.industry)[0] || params.industry
    : params.industry.replace(/["']/g, '').trim();

  const rawExtra = (params.extraKeywords || '').trim();
  const groupedExtra =
    rawExtra && !params.relaxed
      ? rawExtra.includes(' OR ') && !rawExtra.startsWith('(')
        ? ` (${rawExtra})`
        : ` ${rawExtra}`
      : '';

  const cityPart = cleanCity ? ` "${cleanCity}"` : '';
  const countryPart = !params.relaxed && cleanCountry ? ` ${cleanCountry}` : '';
  return `site:facebook.com "${coreIndustry}"${cityPart}${countryPart}${groupedExtra}`;
}

export async function querySerperGoogle(query: string, serperKey: string): Promise<RawSearchHit[]> {
  return searchSerperWeb(query, serperKey);
}

export async function querySerpApiGoogle(query: string, serpApiKey: string): Promise<RawSearchHit[]> {
  return searchSerpApiWeb(query, serpApiKey);
}

export async function queryBraveSearch(query: string, braveApiKey: string): Promise<RawSearchHit[]> {
  return searchBraveWeb(query, braveApiKey);
}

/**
 * Compliant Facebook & B2B Public Discovery Radar:
 * - When official Search API keys (Serper, SerpApi, Brave) are configured, queries official APIs.
 * - When unconfigured, strictly avoids unauthorized HTML SERP scraping and runs compliant
 *   Open Directory + Website `sameAs` Facebook Link Discovery within <= 25s budget.
 */
export async function executeFacebookPublicRadar(params: {
  region: string;
  industry: string;
  extraKeywords?: string;
  serpApiKey?: string;
  serperApiKey?: string;
  braveApiKey?: string;
  enrichEmails?: boolean;
}): Promise<{
  totalFound: number;
  fbPagesFound: number;
  directoryFallbackCount: number;
  newAdded: number;
  enrichedCount: number;
  queryUsed: string;
  engineNote: string;
  needsKeyOrExtension: boolean;
  leads: any[];
}> {
  const {
    region,
    industry,
    extraKeywords,
    serpApiKey,
    serperApiKey,
    braveApiKey,
    enrichEmails = true,
  } = params;
  const query = buildFacebookSearchQuery({ region, industry, extraKeywords, relaxed: false });
  const relaxedQuery = buildFacebookSearchQuery({ region, industry, extraKeywords, relaxed: true });

  let hits: RawSearchHit[] = [];
  const hasOfficialKey = Boolean(
    (serperApiKey && serperApiKey.trim().length > 10) ||
      (serpApiKey && serpApiKey.trim().length > 10) ||
      (braveApiKey && braveApiKey.trim().length > 10)
  );

  // 1. Official Search APIs only (Serper.dev, SerpApi, Brave Search API)
  if (serperApiKey && serperApiKey.trim().length > 10) {
    hits = await querySerperGoogle(query, serperApiKey);
    if (hits.length < 5) {
      const more = await querySerperGoogle(relaxedQuery, serperApiKey);
      hits = [...hits, ...more];
    }
  }

  if (hits.length === 0 && braveApiKey && braveApiKey.trim().length > 10) {
    hits = await queryBraveSearch(query, braveApiKey);
    if (hits.length < 5) {
      const more = await queryBraveSearch(relaxedQuery, braveApiKey);
      hits = [...hits, ...more];
    }
  }

  if (hits.length === 0 && serpApiKey && serpApiKey.trim().length > 10) {
    hits = await querySerpApiGoogle(query, serpApiKey);
    if (hits.length < 5) {
      const more = await querySerpApiGoogle(relaxedQuery, serpApiKey);
      hits = [...hits, ...more];
    }
  }

  // Deduplicate canonical Facebook Page hits
  const seenPlaceIds = new Set<string>();
  const candidates: Array<{
    companyName: string;
    fbUrl: string;
    placeId: string;
    email: string | null;
    phone: string | null;
    website: string | null;
    snippet: string;
    source: string;
  }> = [];

  for (const hit of hits) {
    const { canonicalUrl, placeId } = normalizeFacebookPageUrl(hit.url);
    if (!canonicalUrl || !placeId || seenPlaceIds.has(placeId)) continue;
    seenPlaceIds.add(placeId);

    const companyName = cleanFacebookTitle(hit.title);
    if (!companyName || companyName.length < 2) continue;

    const email = extractFirstEmail(`${hit.title} ${hit.snippet}`);
    const phone = extractFirstPhone(hit.snippet);
    const websiteMatch = hit.snippet.match(
      /https?:\/\/(?!(?:www\.)?facebook\.com)[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}[^\s,)]*/i
    );
    const website = websiteMatch ? websiteMatch[0] : null;

    candidates.push({
      companyName,
      fbUrl: canonicalUrl,
      placeId,
      email,
      phone,
      website,
      snippet: hit.snippet,
      source: 'FACEBOOK_PUBLIC',
    });
  }

  let newAdded = 0;
  let enrichedCount = 0;
  let fbPagesFound = candidates.length;
  let directoryFallbackCount = 0;
  const savedLeads = [];

  // Process official Search API Facebook hits
  for (const c of candidates) {
    let resolvedEmail = c.email;
    let resolvedPhone = c.phone;
    let extraSocials: Record<string, string> = {};

    if (enrichEmails && c.website && !resolvedEmail) {
      try {
        const enriched = await enrichLeadWithWebsite(c.website);
        if (enriched.email) {
          resolvedEmail = enriched.email;
          enrichedCount++;
        }
        if (!resolvedPhone && enriched.phone) {
          resolvedPhone = enriched.phone;
        }
        extraSocials = enriched.socialLinks || {};
      } catch {
        // non-blocking enrichment error
      }
    }

    const icp = computeHeuristicIcpProfile({
      companyName: c.companyName,
      industry,
      region,
      bio: c.snippet,
      email: resolvedEmail,
      phone: resolvedPhone,
      website: c.website,
    });

    const domain = normalizeDomain(c.website);
    const messenger = buildMessengerUrl(c.fbUrl) || undefined;
    const socialMeta: LeadSocialMeta = {
      ...extraSocials,
      facebook: c.fbUrl,
      messenger,
      icpScore: icp.icpScore,
      icpTier: icp.icpTier,
      matchedProducts: icp.matchedProducts,
      qualificationReason: icp.qualificationReason,
      recentContext: c.snippet.slice(0, 320),
    };

    try {
      let existing = await prisma.marketingLead.findUnique({
        where: { placeId: c.placeId },
      });
      if (!existing && domain) {
        existing = await prisma.marketingLead.findFirst({ where: { domain } });
      }
      if (!existing) {
        existing = await prisma.marketingLead.findFirst({
          where: {
            companyName: { equals: c.companyName, mode: 'insensitive' },
            region: { contains: region.split(',')[0].trim(), mode: 'insensitive' },
          },
        });
      }

      if (existing) {
        const prevMeta = parseSocialMeta(existing.socialLinks);
        const hasExistingQual = existing.icpScore !== null && existing.icpScore !== undefined;
        const mergedMeta = {
          ...prevMeta,
          ...socialMeta,
          ...(hasExistingQual
            ? {
                icpScore: existing.icpScore ?? prevMeta.icpScore,
                icpTier: (existing.icpTier as any) || prevMeta.icpTier,
                matchedProducts: prevMeta.matchedProducts || socialMeta.matchedProducts,
                qualificationReason: existing.aiSummary || prevMeta.qualificationReason,
              }
            : {}),
        };
        const updated = await prisma.marketingLead.update({
          where: { id: existing.id },
          data: {
            email: resolvedEmail || existing.email,
            phone: resolvedPhone || existing.phone,
            website: c.website || existing.website,
            domain: domain || existing.domain,
            icpScore: existing.icpScore ?? icp.icpScore,
            icpTier: existing.icpTier ?? icp.icpTier,
            matchedProducts: existing.matchedProducts || JSON.stringify(icp.matchedProducts),
            aiSummary: existing.aiSummary || icp.qualificationReason,
            socialLinks: JSON.stringify(mergedMeta),
            notes: existing.notes || c.snippet.slice(0, 400),
          },
        });
        savedLeads.push(updated);
      } else {
        const created = await prisma.marketingLead.create({
          data: {
            companyName: c.companyName,
            industry,
            region,
            phone: resolvedPhone || '',
            website: c.website || '',
            domain,
            email: resolvedEmail,
            source: 'FACEBOOK_PUBLIC',
            placeId: c.placeId,
            status: 'PENDING',
            icpScore: icp.icpScore,
            icpTier: icp.icpTier,
            matchedProducts: JSON.stringify(icp.matchedProducts),
            aiSummary: icp.qualificationReason,
            socialLinks: JSON.stringify(socialMeta),
            notes: c.snippet.slice(0, 400),
          },
        });
        savedLeads.push(created);
        newAdded++;
      }
    } catch (err) {
      console.error('[FB Public Radar] Save error:', c.companyName, err);
    }
  }

  // 2. Compliant Open Directory + Website `sameAs` Facebook Link Discovery (when no search key or 0 SERP hits)
  if (candidates.length === 0) {
    try {
      const openLeads = await searchFreeOpenDirectory({ region, industry, maxLeads: 15 });
      const enrichSlice = openLeads.filter((ol) => Boolean(ol.website)).slice(0, 10);

      if (enrichEmails) {
        await Promise.allSettled(
          enrichSlice.map(async (ol) => {
            if (!ol.website) return;
            const enriched = await enrichLeadWithWebsite(ol.website);
            if (enriched.email && !ol.email) {
              ol.email = enriched.email;
              enrichedCount++;
            }
            if (!ol.phone && enriched.phone) {
              ol.phone = enriched.phone;
            }
            if (Object.keys(enriched.socialLinks).length > 0) {
              ol.socialLinks = {
                ...(ol.socialLinks || {}),
                ...enriched.socialLinks,
              };
            }
          })
        );
      }

      for (const ol of openLeads) {
        const fbUrl = ol.socialLinks?.facebook || '';
        const normFb = normalizeFacebookPageUrl(fbUrl);
        const hasFb = Boolean(normFb.canonicalUrl);
        if (hasFb) fbPagesFound++;
        directoryFallbackCount++;

        const domain = ol.domain || normalizeDomain(ol.website);
        const placeId =
          normFb.placeId ||
          ol.placeId ||
          `dir_${ol.companyName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 24)}`;

        const icp = computeHeuristicIcpProfile({
          companyName: ol.companyName,
          industry: ol.industry || industry,
          region: ol.region || region,
          bio: ol.address || ol.notes || '',
          email: ol.email,
          phone: ol.phone,
          website: ol.website,
        });

        const socialMeta: LeadSocialMeta = {
          ...(ol.socialLinks || {}),
          ...(normFb.canonicalUrl ? { facebook: normFb.canonicalUrl } : {}),
          ...(normFb.canonicalUrl
            ? { messenger: buildMessengerUrl(normFb.canonicalUrl) || undefined }
            : {}),
          icpScore: icp.icpScore,
          icpTier: icp.icpTier,
          matchedProducts: icp.matchedProducts,
          qualificationReason: icp.qualificationReason,
        };

        try {
          let existing = await prisma.marketingLead.findUnique({ where: { placeId } });
          if (!existing && domain) {
            existing = await prisma.marketingLead.findFirst({ where: { domain } });
          }
          if (!existing) {
            existing = await prisma.marketingLead.findFirst({
              where: {
                companyName: { equals: ol.companyName, mode: 'insensitive' },
                region: { contains: region.split(',')[0].trim(), mode: 'insensitive' },
              },
            });
          }

          if (existing) {
            const prevMeta = parseSocialMeta(existing.socialLinks);
            const hasExistingQual = existing.icpScore !== null && existing.icpScore !== undefined;
            const mergedMeta = {
              ...prevMeta,
              ...socialMeta,
              ...(hasExistingQual
                ? {
                    icpScore: existing.icpScore ?? prevMeta.icpScore,
                    icpTier: (existing.icpTier as any) || prevMeta.icpTier,
                    matchedProducts: prevMeta.matchedProducts || socialMeta.matchedProducts,
                    qualificationReason: existing.aiSummary || prevMeta.qualificationReason,
                  }
                : {}),
            };
            const updated = await prisma.marketingLead.update({
              where: { id: existing.id },
              data: {
                email: ol.email || existing.email,
                phone: ol.phone || existing.phone,
                website: ol.website || existing.website,
                domain: domain || existing.domain,
                icpScore: existing.icpScore ?? icp.icpScore,
                icpTier: existing.icpTier ?? icp.icpTier,
                matchedProducts: existing.matchedProducts || JSON.stringify(icp.matchedProducts),
                aiSummary: existing.aiSummary || icp.qualificationReason,
                socialLinks: JSON.stringify(mergedMeta),
              },
            });
            savedLeads.push(updated);
          } else {
            const created = await prisma.marketingLead.create({
              data: {
                companyName: ol.companyName,
                industry: ol.industry || industry,
                region: ol.region || region,
                address: ol.address || '',
                phone: ol.phone || '',
                website: ol.website || '',
                domain,
                email: ol.email || null,
                source: hasFb ? 'FACEBOOK_PUBLIC' : ol.source || 'OPENSTREETMAP',
                placeId,
                status: 'PENDING',
                icpScore: icp.icpScore,
                icpTier: icp.icpTier,
                matchedProducts: JSON.stringify(icp.matchedProducts),
                aiSummary: icp.qualificationReason,
                socialLinks: JSON.stringify(socialMeta),
                notes: ol.notes || '通过合规开源商业目录 + 官网 Schema.org/社交链接反查发现',
              },
            });
            savedLeads.push(created);
            newAdded++;
          }
        } catch {
          // ignore duplicate key race
        }
      }
    } catch (err) {
      console.warn('[FB Public Radar] Compliant open directory discovery failed:', err);
    }
  }

  const needsKeyOrExtension = !hasOfficialKey && candidates.length === 0;
  let engineNote = '';
  if (candidates.length > 0) {
    engineNote = `已通过官方 Search API 捕获 ${candidates.length} 个 Facebook 商业主页（新增 ${newAdded} 条，官网补全邮箱 ${enrichedCount} 条）。`;
  } else if (savedLeads.length > 0) {
    engineNote = `未配置 Serper / SerpApi / Brave 官方 Search Key，系统已自动采用「合规开源目录 + 企业官网 Schema.org sameAs 社交反查」发现 ${savedLeads.length} 家当地目标企业（新增 ${newAdded} 条，反查出 ${fbPagesFound} 个 FB 主页 / ${enrichedCount} 个企业邮箱）。如需直接检索更多 Facebook 公开主页，请填入 Serper / Brave Key 或使用 Chrome 人机协同侧边栏插件。`;
  } else {
    engineNote = `当前关键词在合规开源目录暂无更多匹配企业；建议切换简短英文行业词（如 HVAC / Insulation），或填入 Serper / Brave Search API Key 或使用 Chrome 人机协同侧边栏插件。`;
  }

  return {
    totalFound: savedLeads.length,
    fbPagesFound,
    directoryFallbackCount,
    newAdded,
    enrichedCount,
    queryUsed: query,
    engineNote,
    needsKeyOrExtension,
    leads: savedLeads,
  };
}

/**
 * AI Icebreaker Generator (3 angles + ICP qualification) for Messenger, WhatsApp, and Email.
 */
export async function generateLeadIcebreaker(params: {
  companyName: string;
  industry?: string;
  region?: string;
  bio?: string;
  recentPost?: string;
  website?: string;
  email?: string | null;
  phone?: string | null;
  channel: 'messenger' | 'whatsapp' | 'email';
  language?: string;
}): Promise<IcebreakerResult> {
  const settings = await getAllSettings();
  const heuristic = computeHeuristicIcpProfile({
    companyName: params.companyName,
    industry: params.industry,
    region: params.region,
    bio: `${params.bio || ''} ${params.recentPost || ''}`,
    email: params.email,
    phone: params.phone,
    website: params.website,
  });

  const language = params.language || 'English';
  const channel = params.channel || 'messenger';
  const isChat = channel === 'messenger' || channel === 'whatsapp';

  const fallbackResult: IcebreakerResult = {
    ...heuristic,
    usedAi: false,
    variants: buildFallbackIcebreakers({
      companyName: params.companyName,
      industry: params.industry || 'thermal & HVAC projects',
      region: params.region || 'your market',
      matchedProduct: heuristic.matchedProducts[0],
      channel,
      language,
      siteUrl: settings.canonicalBaseUrl || 'https://www.688299.xyz',
    }),
  };

  if (!settings.openaiApiKey) {
    return fallbackResult;
  }

  const baseUrl = (settings.openaiBaseUrl || 'https://api.openai.com/v1').replace(/\/+$/, '');
  const model = settings.openaiModel || 'gpt-4o';

  const systemPrompt = `You are a Senior International B2B Export Sales Engineer for ArmorTherm (factory-direct manufacturer of Euroclass A1 Glass Wool, BS 476 Class 0 Closed-Cell Elastomeric Rubber Foam, NRC 0.95 Acoustic Panels, and Custom Removable Valve Insulation Jackets up to 1000°C; ISO 9001:2015 & CE certified, 40HQ vacuum-compressed export loading).

Your task:
1. Evaluate the prospect's ICP fit score (0-100) for ArmorTherm insulation systems.
2. Identify the top 2 matched ArmorTherm products and a crisp 1-sentence qualification reason.
3. Write 3 distinct, natural, human-sounding B2B icebreaker messages in ${language} optimized for "${channel}":
   - If channel is "messenger" or "whatsapp": keep each message concise (55-85 words), conversational, zero spammy hype, zero emojis, zero raw URLs if avoidable, ending with a low-friction yes/no question (e.g., offering TDS datasheet or a free sample swatch box).
   - If channel is "email": include a sharp non-spammy "subject" line (<60 chars) and a clean 90-130 word plain-text engineering email body.

Return STRICT JSON only (no markdown fences):
{
  "icpScore": 85,
  "icpTier": "HIGH",
  "qualificationReason": "One crisp sentence.",
  "matchedProducts": ["Product 1", "Product 2"],
  "variants": [
    {
      "angle": "technical",
      "label": "Technical Standards Hook",
      "subject": "Optional email subject",
      "message": "..."
    },
    {
      "angle": "cost",
      "label": "Factory-Direct & 40HQ Freight Hook",
      "subject": "Optional email subject",
      "message": "..."
    },
    {
      "angle": "sample",
      "label": "Free Physical Sample Swatch Hook",
      "subject": "Optional email subject",
      "message": "..."
    }
  ]
}`;

  const userPrompt = `Prospect Profile:
- Company / Page Name: ${params.companyName}
- Industry / Category: ${params.industry || 'Building / HVAC / Industrial'}
- Region / Location: ${params.region || 'International'}
- Public Bio / About: ${params.bio || 'Not provided'}
- Recent Post / Project Context: ${params.recentPost || 'Not provided'}
- Website: ${params.website || 'Not provided'}
- Target Outreach Channel: ${channel} (${isChat ? 'Short direct chat message' : 'B2B cold email'})
- Output Language: ${language}
- Sender Company: ${settings.companyName} (${settings.canonicalBaseUrl})`;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 25000);

    const response = await fetch(`${baseUrl}/chat/completions`, {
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
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.65,
        response_format: { type: 'json_object' },
      }),
    });
    clearTimeout(timer);

    if (!response.ok) {
      throw new Error(`LLM HTTP ${response.status}`);
    }

    const data = await response.json();
    const raw = data.choices?.[0]?.message?.content || '{}';
    const parsed = parseAiJsonSafely(raw);

    if (!Array.isArray(parsed.variants) || parsed.variants.length === 0) {
      return fallbackResult;
    }

    const score = Math.max(10, Math.min(100, Number(parsed.icpScore) || heuristic.icpScore));
    const tier: 'HIGH' | 'MEDIUM' | 'LOW' =
      score >= 75 ? 'HIGH' : score >= 55 ? 'MEDIUM' : 'LOW';

    return {
      icpScore: score,
      icpTier: tier,
      qualificationReason: parsed.qualificationReason || heuristic.qualificationReason,
      matchedProducts:
        Array.isArray(parsed.matchedProducts) && parsed.matchedProducts.length > 0
          ? parsed.matchedProducts.slice(0, 3)
          : heuristic.matchedProducts,
      variants: parsed.variants.slice(0, 3).map((v: any, idx: number) => ({
        angle:
          v.angle === 'technical' || v.angle === 'cost' || v.angle === 'sample'
            ? v.angle
            : (['technical', 'cost', 'sample'][idx] as 'technical' | 'cost' | 'sample'),
        label: String(v.label || ['Technical Hook', 'Factory Cost Hook', 'Free Sample Hook'][idx]),
        subject: v.subject ? String(v.subject) : undefined,
        message: String(v.message || ''),
      })),
      usedAi: true,
    };
  } catch (err) {
    console.warn('[AI Icebreaker] Falling back to structured B2B template:', err);
    return fallbackResult;
  }
}

function buildFallbackIcebreakers(ctx: {
  companyName: string;
  industry: string;
  region: string;
  matchedProduct: string;
  channel: 'messenger' | 'whatsapp' | 'email';
  language: string;
  siteUrl: string;
}): IcebreakerVariant[] {
  const isZh = ctx.language.toLowerCase().includes('zh') || ctx.language.includes('中文');
  if (isZh) {
    return [
      {
        angle: 'technical',
        label: '技术标准切入',
        subject: `${ctx.companyName} 保温隔热材料工厂直供与检测报告`,
        message: `您好 ${ctx.companyName} 团队，看到贵司在 ${ctx.region} 深耕 ${ctx.industry} 项目。我们是 ArmorTherm 源头保温工厂，主营 ${ctx.matchedProduct}，均具备 EN 13501-1 A1 / BS 476 Class 0 与 ASTM C518 检测报告。方便发一份最新技术参数表（TDS）给贵司工程/采购参考吗？`,
      },
      {
        angle: 'cost',
        label: '40HQ 降本切入',
        subject: `帮助 ${ctx.companyName} 降低 30% 保温材料采购与海运成本`,
        message: `您好 ${ctx.companyName}，我们在 ${ctx.region} 服务多家同类工程商，直接提供工厂出厂价与真空压缩 40HQ 装柜方案（可省约 40%-50% 海运体积）。如果贵司近期有 ${ctx.matchedProduct} 备货或投标计划，是否方便发一个对比报价单？`,
      },
      {
        angle: 'sample',
        label: '免费样盒切入',
        subject: `为 ${ctx.companyName} 免费寄送保温材料实样盒`,
        message: `您好 ${ctx.companyName}，关注到贵司在 ${ctx.region} 的工程案例非常专业。ArmorTherm 专供 ${ctx.matchedProduct}，我们可以免费寄送一套实样盒（含不同密度与贴面）供贵司现场测试手感与防火性能，需要给您安排一份吗？`,
      },
    ];
  }

  return [
    {
      angle: 'technical',
      label: 'Technical Standards Hook',
      subject: `${ctx.matchedProduct} TDS & EN/ASTM Specs for ${ctx.companyName}`,
      message: `Hi ${ctx.companyName} team — noticed your ${ctx.industry} work in ${ctx.region}. We manufacture ${ctx.matchedProduct} factory-direct at ArmorTherm with full EN 13501-1 Class A1 / BS 476 Class 0 and ASTM C518 test reports. Would it be helpful if I share our 2026 technical datasheet (TDS) for your upcoming bids?`,
    },
    {
      angle: 'cost',
      label: 'Factory-Direct & 40HQ Freight Hook',
      subject: `Direct Factory Supply & 40HQ Freight Savings for ${ctx.companyName}`,
      message: `Hi ${ctx.companyName} — we supply ${ctx.matchedProduct} directly from our automated lines to contractors and distributors in ${ctx.region}, using vacuum-compressed roll packing that cuts 40HQ ocean freight volume by up to 50%. Open to comparing a factory-direct quote against your current supplier on your next order?`,
    },
    {
      angle: 'sample',
      label: 'Free Physical Sample Swatch Hook',
      subject: `Complimentary Insulation Sample Swatch Box for ${ctx.companyName}`,
      message: `Hello ${ctx.companyName} team — came across your projects in ${ctx.region} and wanted to reach out from ArmorTherm. We produce ${ctx.matchedProduct} with custom OEM foil facings and densities. Happy to send over a free physical sample swatch box so your engineers can check the quality firsthand — shall I arrange one?`,
    },
  ];
}
