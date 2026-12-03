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
import {
  enrichLeadWithWebsite,
  expandIndustryTerms,
  sanitizeEmail,
  searchFreeOpenDirectory,
} from './lead-scraper';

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

/**
 * Deterministic ICP fit scorer (0-100) tailored to ArmorTherm's 4 core insulation product lines.
 */
export function computeHeuristicIcpProfile(input: {
  companyName?: string;
  industry?: string;
  region?: string;
  bio?: string;
  email?: string | null;
  phone?: string | null;
  website?: string | null;
}): {
  icpScore: number;
  icpTier: 'HIGH' | 'MEDIUM' | 'LOW';
  matchedProducts: string[];
  qualificationReason: string;
} {
  const haystack = [
    input.companyName || '',
    input.industry || '',
    input.region || '',
    input.bio || '',
  ]
    .join(' ')
    .toLowerCase();

  let score = 48;
  const matchedProducts: string[] = [];

  if (/hvac|air condition|chiller|duct|refrigerat|cold chain|cold room|mep/.test(haystack)) {
    score += 22;
    matchedProducts.push('Closed-Cell Elastomeric Rubber Foam (Class 0)');
  }
  if (/insulat|building material|construction|facade|curtain wall|steel structure|drywall|roofing|contractor|builder/.test(haystack)) {
    score += 18;
    matchedProducts.push('Euroclass A1 Glass Wool Boards & Blankets');
  }
  if (/acoustic|soundproof|studio|cinema|auditorium|interior|ceiling/.test(haystack)) {
    score += 16;
    matchedProducts.push('NRC 0.95 Fabric-Wrapped Acoustic Panels');
  }
  if (/valve|steam|boiler|petrochemical|refinery|industrial pipe|thermal oil|epc|plant/.test(haystack)) {
    score += 20;
    matchedProducts.push('Custom Removable Valve Insulation Jackets (Up to 1000°C)');
  }
  if (/distributor|wholesale|supplier|trading|import|supply/.test(haystack)) {
    score += 10;
  }

  // Contactability bonus
  if (input.email) score += 8;
  if (input.phone) score += 5;
  if (input.website) score += 5;

  const clamped = Math.max(25, Math.min(98, score));
  const icpTier: 'HIGH' | 'MEDIUM' | 'LOW' =
    clamped >= 75 ? 'HIGH' : clamped >= 55 ? 'MEDIUM' : 'LOW';

  if (matchedProducts.length === 0) {
    matchedProducts.push(
      'Euroclass A1 Glass Wool Boards & Blankets',
      'Closed-Cell Elastomeric Rubber Foam (Class 0)'
    );
  }

  const regionText = input.region ? ` in ${input.region}` : '';
  const qualificationReason =
    icpTier === 'HIGH'
      ? `Strong commercial/engineering fit${regionText} directly aligned with ${matchedProducts[0]}.`
      : icpTier === 'MEDIUM'
        ? `Relevant building/industrial profile${regionText} suitable for direct factory catalog & sample introduction.`
        : `General business profile${regionText}; verify active procurement scope via quick sample outreach.`;

  return {
    icpScore: clamped,
    icpTier,
    matchedProducts: matchedProducts.slice(0, 3),
    qualificationReason,
  };
}

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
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

export interface RawSearchHit {
  url: string;
  title: string;
  snippet: string;
}

const BING_DECOY_HOSTS = new Set([
  'en.m.wikipedia.org',
  'en.wikipedia.org',
  'www.hvac.com',
  'www.thisoldhouse.com',
  'www.carrier.com',
]);

function decodeBingRedirectUrl(rawHref: string): string {
  const cleaned = rawHref.replace(/&amp;/g, '&').trim();
  try {
    const parsed = new URL(cleaned);
    if (parsed.hostname.endsWith('bing.com') && parsed.pathname.includes('/ck/a')) {
      const u = parsed.searchParams.get('u');
      if (u && u.startsWith('a1')) {
        const b64 = u.slice(2).replace(/-/g, '+').replace(/_/g, '/');
        const decoded = Buffer.from(b64, 'base64').toString('utf8');
        if (decoded.startsWith('http')) return decoded;
      }
    }
  } catch {
    // keep raw cleaned
  }
  return cleaned;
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

/**
 * Serper.dev Google Search API (2,500 free Google queries with instant signup).
 */
export async function querySerperGoogle(query: string, serperKey: string): Promise<RawSearchHit[]> {
  const hits: RawSearchHit[] = [];
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    const resp = await fetch('https://google.serper.dev/search', {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'X-API-KEY': serperKey.trim(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ q: query, num: 20 }),
    });
    clearTimeout(timer);
    if (!resp.ok) return hits;

    const data = await resp.json();
    const organic = Array.isArray(data?.organic) ? data.organic : [];
    for (const item of organic) {
      if (item?.link && item?.title) {
        hits.push({
          url: String(item.link),
          title: String(item.title),
          snippet: String(item.snippet || ''),
        });
      }
    }
  } catch (err) {
    console.warn('[FB Public Radar] Serper query failed:', err);
  }
  return hits;
}

/**
 * Fetch public search results via DuckDuckGo HTML endpoint (returns empty cleanly on HTTP 202 bot challenge).
 */
export async function queryPublicDuckDuckGo(query: string): Promise<{
  hits: RawSearchHit[];
  blocked: boolean;
}> {
  const hits: RawSearchHit[] = [];
  let blocked = false;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);

    const resp = await fetch(`https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`, {
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml',
        'Accept-Language': 'en-US,en;q=0.9',
      },
    });
    clearTimeout(timer);

    if (resp.status === 202 || resp.status === 403 || resp.status === 429) {
      return { hits, blocked: true };
    }
    if (!resp.ok) return { hits, blocked: true };
    const html = await resp.text();
    if (html.includes('anomaly-modal') || html.includes('challenge-form')) {
      return { hits, blocked: true };
    }

    const blockRegex = /<div[^>]*class="[^"]*result[^"]*"[^>]*>([\s\S]*?)<\/div>\s*<\/div>/gi;
    let blockMatch;
    while ((blockMatch = blockRegex.exec(html)) !== null && hits.length < 25) {
      const block = blockMatch[1];
      const linkMatch = /<a[^>]*class="[^"]*result__a[^"]*"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i.exec(
        block
      );
      if (!linkMatch) continue;

      let href = linkMatch[1];
      if (href.includes('uddg=')) {
        try {
          const parsedHref = new URL(
            href.startsWith('//') ? `https:${href}` : href,
            'https://duckduckgo.com'
          );
          const uddg = parsedHref.searchParams.get('uddg');
          if (uddg) href = decodeURIComponent(uddg);
        } catch {
          // keep original href
        }
      }

      const title = stripHtml(linkMatch[2]);
      const snippetMatch =
        /<a[^>]*class="[^"]*result__snippet[^"]*"[^>]*>([\s\S]*?)<\/a>|<div[^>]*class="[^"]*result__snippet[^"]*"[^>]*>([\s\S]*?)<\/div>/i.exec(
          block
        );
      const snippet = stripHtml(snippetMatch?.[1] || snippetMatch?.[2] || '');

      if (href && title) {
        hits.push({ url: href, title, snippet });
      }
    }
  } catch (err) {
    console.warn('[FB Public Radar] DuckDuckGo query failed:', err);
  }
  return { hits, blocked };
}

/**
 * Fallback public web query via Bing HTML + RSS search with ck/a base64 unwrapping & decoy filtering.
 */
export async function queryPublicBing(query: string): Promise<{
  hits: RawSearchHit[];
  decoyed: boolean;
}> {
  const hits: RawSearchHit[] = [];
  let decoyed = false;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);

    const resp = await fetch(
      `https://www.bing.com/search?q=${encodeURIComponent(query)}&count=20&mkt=en-US&setlang=en-us`,
      {
        signal: controller.signal,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36',
          Accept: 'text/html',
          'Accept-Language': 'en-US,en;q=0.9',
        },
      }
    );
    clearTimeout(timer);

    if (!resp.ok) return { hits, decoyed };
    const html = await resp.text();

    const algoRegex = /<li[^>]*class="b_algo"[^>]*>([\s\S]*?)<\/li>/gi;
    let match;
    let decoyMatches = 0;
    while ((match = algoRegex.exec(html)) !== null && hits.length < 20) {
      const block = match[1];
      const linkMatch = /<h2[^>]*>[\s\S]*?<a[^>]*href="(https?:\/\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/i.exec(
        block
      );
      if (!linkMatch) continue;
      const resolvedUrl = decodeBingRedirectUrl(linkMatch[1]);
      try {
        const h = new URL(resolvedUrl).hostname.toLowerCase();
        if (BING_DECOY_HOSTS.has(h) || resolvedUrl.includes('find_loc=Los+Angeles')) {
          decoyMatches++;
          continue;
        }
      } catch {
        continue;
      }

      const snippetMatch = /<p[^>]*>([\s\S]*?)<\/p>/i.exec(block);
      hits.push({
        url: resolvedUrl,
        title: stripHtml(linkMatch[2]),
        snippet: stripHtml(snippetMatch?.[1] || ''),
      });
    }

    if (decoyMatches >= 2 && hits.length === 0) {
      decoyed = true;
    }
  } catch (err) {
    console.warn('[FB Public Radar] Bing query failed:', err);
  }
  return { hits, decoyed };
}

/**
 * Optional SerpApi Google Search (when user configures a SerpApi key).
 */
export async function querySerpApiGoogle(query: string, serpApiKey: string): Promise<RawSearchHit[]> {
  const hits: RawSearchHit[] = [];
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 14000);

    const url = `https://serpapi.com/search.json?engine=google&q=${encodeURIComponent(query)}&num=20&api_key=${encodeURIComponent(serpApiKey.trim())}`;
    const resp = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!resp.ok) return hits;

    const data = await resp.json();
    const organic = Array.isArray(data.organic_results) ? data.organic_results : [];
    for (const item of organic) {
      if (item.link && item.title) {
        hits.push({
          url: String(item.link),
          title: String(item.title),
          snippet: String(item.snippet || ''),
        });
      }
    }
  } catch (err) {
    console.warn('[FB Public Radar] SerpApi query failed:', err);
  }
  return hits;
}

/**
 * Engine D: Zero-ban public search discovery of B2B Facebook Business Pages,
 * supporting Serper.dev, SerpApi, DuckDuckGo/Bing (when unblocked), AND automatic
 * Open Directory + Corporate Website FB Page discovery fallback when headless search is blocked.
 */
export async function executeFacebookPublicRadar(params: {
  region: string;
  industry: string;
  extraKeywords?: string;
  serpApiKey?: string;
  serperApiKey?: string;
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
  const { region, industry, extraKeywords, serpApiKey, serperApiKey, enrichEmails = true } = params;
  const query = buildFacebookSearchQuery({ region, industry, extraKeywords, relaxed: false });
  const relaxedQuery = buildFacebookSearchQuery({ region, industry, extraKeywords, relaxed: true });

  let hits: RawSearchHit[] = [];
  let ddgBlocked = false;
  let bingDecoyed = false;
  const usedKey = Boolean(
    (serperApiKey && serperApiKey.trim().length > 10) ||
      (serpApiKey && serpApiKey.trim().length > 10)
  );

  // 1. Official Google Search APIs (Serper.dev or SerpApi)
  if (serperApiKey && serperApiKey.trim().length > 10) {
    hits = await querySerperGoogle(query, serperApiKey);
    if (hits.length < 5) {
      const more = await querySerperGoogle(relaxedQuery, serperApiKey);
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

  // 2. Unauthenticated public web search (only works on unblocked residential/clean VPS IPs)
  if (hits.length === 0) {
    const ddg = await queryPublicDuckDuckGo(query);
    ddgBlocked = ddg.blocked;
    hits = ddg.hits;
    if (hits.length === 0 && !ddgBlocked) {
      const ddg2 = await queryPublicDuckDuckGo(relaxedQuery);
      ddgBlocked = ddg2.blocked;
      hits = ddg2.hits;
    }
  }

  if (hits.length < 5) {
    const bing = await queryPublicBing(relaxedQuery);
    bingDecoyed = bing.decoyed;
    hits = [...hits, ...bing.hits];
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

  // Process direct Facebook SERP hits first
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

      if (!existing) {
        existing = await prisma.marketingLead.findFirst({
          where: {
            companyName: { equals: c.companyName, mode: 'insensitive' },
            region: { contains: region.split(',')[0].trim(), mode: 'insensitive' },
          },
        });
      }

      if (existing) {
        const mergedMeta = {
          ...parseSocialMeta(existing.socialLinks),
          ...socialMeta,
        };
        const updated = await prisma.marketingLead.update({
          where: { id: existing.id },
          data: {
            email: resolvedEmail || existing.email,
            phone: resolvedPhone || existing.phone,
            website: c.website || existing.website,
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
            email: resolvedEmail,
            source: 'FACEBOOK_PUBLIC',
            placeId: c.placeId,
            status: 'PENDING',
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

  // 3. Automatic Open Directory + Website Facebook Link Rescue when search engine returned 0 Facebook pages
  if (candidates.length === 0) {
    try {
      const openLeads = await searchFreeOpenDirectory({ region, industry });
      for (const ol of openLeads.slice(0, 15)) {
        let fbUrl = ol.socialLinks?.facebook || '';
        let resolvedEmail = ol.email || null;
        let resolvedPhone = ol.phone || '';
        let extraSocials: Record<string, string> = { ...(ol.socialLinks || {}) };

        if (enrichEmails && ol.website) {
          try {
            const enriched = await enrichLeadWithWebsite(ol.website);
            if (enriched.email && !resolvedEmail) {
              resolvedEmail = enriched.email;
              enrichedCount++;
            }
            if (!resolvedPhone && enriched.phone) {
              resolvedPhone = enriched.phone;
            }
            if (enriched.socialLinks?.facebook && !fbUrl) {
              fbUrl = enriched.socialLinks.facebook;
            }
            extraSocials = { ...extraSocials, ...(enriched.socialLinks || {}) };
          } catch {
            // non-fatal
          }
        }

        const normFb = normalizeFacebookPageUrl(fbUrl);
        const hasFb = Boolean(normFb.canonicalUrl);
        if (hasFb) fbPagesFound++;
        directoryFallbackCount++;

        const placeId = normFb.placeId || ol.placeId || `dir_${ol.companyName.toLowerCase().slice(0, 30)}`;
        const icp = computeHeuristicIcpProfile({
          companyName: ol.companyName,
          industry: ol.industry || industry,
          region,
          bio: ol.address || '',
          email: resolvedEmail,
          phone: resolvedPhone,
          website: ol.website,
        });

        const socialMeta: LeadSocialMeta = {
          ...extraSocials,
          ...(normFb.canonicalUrl ? { facebook: normFb.canonicalUrl } : {}),
          ...(normFb.canonicalUrl ? { messenger: buildMessengerUrl(normFb.canonicalUrl) || undefined } : {}),
          icpScore: icp.icpScore,
          icpTier: icp.icpTier,
          matchedProducts: icp.matchedProducts,
          qualificationReason: icp.qualificationReason,
        };

        try {
          let existing = await prisma.marketingLead.findUnique({ where: { placeId } });
          if (!existing) {
            existing = await prisma.marketingLead.findFirst({
              where: {
                companyName: { equals: ol.companyName, mode: 'insensitive' },
                region: { contains: region.split(',')[0].trim(), mode: 'insensitive' },
              },
            });
          }
          if (existing) {
            const updated = await prisma.marketingLead.update({
              where: { id: existing.id },
              data: {
                email: resolvedEmail || existing.email,
                phone: resolvedPhone || existing.phone,
                website: ol.website || existing.website,
                socialLinks: JSON.stringify({
                  ...parseSocialMeta(existing.socialLinks),
                  ...socialMeta,
                }),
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
                phone: resolvedPhone,
                website: ol.website || '',
                email: resolvedEmail,
                source: hasFb ? 'FACEBOOK_PUBLIC' : ol.source || 'OPENSTREETMAP',
                placeId,
                status: 'PENDING',
                socialLinks: JSON.stringify(socialMeta),
                notes: ol.notes || '通过开源商业目录自动补位发现（含企业官网/FB 反查）',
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
      console.warn('[FB Public Radar] Open directory fallback failed:', err);
    }
  }

  const needsKeyOrExtension = candidates.length === 0;
  let engineNote = '';
  if (candidates.length > 0) {
    engineNote = `已通过搜索引擎索引直接捕获 ${candidates.length} 个 Facebook 商业主页（新增入库 ${newAdded} 条，官网补全邮箱 ${enrichedCount} 条）。`;
  } else if (savedLeads.length > 0) {
    engineNote = `公网搜索引擎对无 Key 服务器端请求触发了反爬拦截（${
      ddgBlocked ? 'DuckDuckGo 返回 202 验证码' : bingDecoyed ? 'Bing 返回泛结果混淆页' : '需要 Google 搜索 API Key'
    }）；系统已自动切换「开源商业目录 + 官网反查」为您抢救采回 ${savedLeads.length} 家当地目标企业（新增 ${newAdded} 条，含 ${fbPagesFound} 个 FB 主页 / ${enrichedCount} 个官网邮箱）。若需直接批量抓取大量 FB 主页，推荐点击下方「本机 Chrome 免 Key 直采」或填入免费 Serper Key。`;
  } else {
    engineNote = `公网搜索引擎拦截了服务器端无 Key 检索，且当前城市开源目录暂无更多匹配企业。请点击下方「用本机 Chrome 免 Key 直采 Google / FB 搜索页」（0 费用 100% 穿透）或配置免费 Serper Key（2500 次/月免费）。`;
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
      siteUrl: settings.canonicalBaseUrl || 'https://www.armortherm.com',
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
    const parsed = JSON.parse(raw);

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
