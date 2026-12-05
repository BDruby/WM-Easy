/**
 * Compliant Lead Generation & Website Contact Enrichment Engine
 *
 * Security & Compliance Guardrails:
 * - Transparent bot User-Agent: ArmorThermBot/1.0 (+https://www.688299.xyz)
 * - Strict SSRF protection (blocks loopback, RFC1918, link-local, non-HTTP(S) & private DNS resolutions)
 * - Cached robots.txt Disallow enforcement
 * - Per-host >= 500ms rate limiting & bounded subpage crawl (max 2 pages)
 * - Schema.org JSON-LD (email, telephone, sameAs) + mailto/tel extraction + MX validation
 */

import dns from 'node:dns/promises';
import net from 'node:net';
import prisma from './prisma';
import {
  APP_USER_AGENT,
  DiscoveredLead,
  expandIndustryTerms,
  geocodeTargetRegion,
  searchBraveWeb,
  searchCompliantOpenDirectories,
  searchGooglePlacesAPI,
  searchSerpApiWeb,
  searchSerperPlaces,
  searchSerperWeb,
} from './compliant-lead-sources';
import {
  cleanAndQualifyLeads,
  normalizeDomain,
  sanitizeEmail,
} from './lead-ai';

export {
  APP_USER_AGENT,
  expandIndustryTerms,
  geocodeTargetRegion,
  sanitizeEmail,
  searchGooglePlacesAPI,
};
export type { DiscoveredLead };

const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/gi;

// Bounded in-memory caches (no unbounded memory retention)
const ROBOTS_CACHE_MAX = 200;
const ROBOTS_TTL_MS = 15 * 60 * 1000;
const robotsCache = new Map<string, { disallow: string[]; expiresAt: number }>();

const HOST_RATE_CACHE_MAX = 400;
const lastHostFetchAt = new Map<string, number>();

const MX_CACHE_MAX = 400;
const mxCache = new Map<string, boolean>();

function isPrivateOrReservedIp(ip: string): boolean {
  let clean = ip.replace(/^\[|\]$/g, '').trim();
  if (!clean) return true;

  // Handle IPv4-mapped IPv6 in dotted (::ffff:127.0.0.1) or hex (::ffff:7f00:1) form
  const lower = clean.toLowerCase();
  if (lower.startsWith('::ffff:')) {
    const tail = lower.slice(7);
    if (net.isIPv4(tail)) {
      clean = tail;
    } else {
      const parts = tail.split(':').filter(Boolean);
      if (parts.length === 2) {
        const g1 = parseInt(parts[0], 16);
        const g2 = parseInt(parts[1], 16);
        if (!Number.isNaN(g1) && !Number.isNaN(g2)) {
          clean = `${(g1 >> 8) & 0xff}.${g1 & 0xff}.${(g2 >> 8) & 0xff}.${g2 & 0xff}`;
        }
      }
    }
  } else if (lower.startsWith('0:0:0:0:0:ffff:')) {
    const tail = lower.slice('0:0:0:0:0:ffff:'.length);
    if (net.isIPv4(tail)) {
      clean = tail;
    } else {
      const parts = tail.split(':').filter(Boolean);
      if (parts.length === 2) {
        const g1 = parseInt(parts[0], 16);
        const g2 = parseInt(parts[1], 16);
        if (!Number.isNaN(g1) && !Number.isNaN(g2)) {
          clean = `${(g1 >> 8) & 0xff}.${g1 & 0xff}.${(g2 >> 8) & 0xff}.${g2 & 0xff}`;
        }
      }
    }
  }

  if (net.isIPv4(clean)) {
    const parts = clean.split('.').map((n) => parseInt(n, 10));
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
    const [a, b] = parts;
    if (a === 0) return true; // 0.0.0.0/8
    if (a === 10) return true; // 10.0.0.0/8
    if (a === 127) return true; // 127.0.0.0/8
    if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local
    if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
    if (a === 192 && b === 168) return true; // 192.168.0.0/16
    if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
    if (a >= 224) return true; // multicast & reserved (note: 198.18.0.0/15 NOT blocked for TUN fake-IP compat)
    return false;
  }

  if (net.isIPv6(clean)) {
    if (lower === '::' || lower === '::1') return true;
    if (/^fe[89ab][0-9a-f]:/.test(lower)) return true; // fe80::/10 link-local
    if (lower.startsWith('fc') || lower.startsWith('fd')) return true; // fc00::/7 ULA
    if (lower.startsWith('ff')) return true; // ff00::/8 multicast
    return false;
  }

  return true;
}

/**
 * SSRF Guard: validates URL scheme, trailing-dot-stripped hostname, and resolved IP address (fail-closed).
 */
export async function isSafePublicHttpUrl(rawUrl: string): Promise<URL | null> {
  if (!rawUrl || !rawUrl.trim()) return null;
  let candidate = rawUrl.trim();
  if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(candidate)) {
    candidate = `https://${candidate}`;
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return null;
  }

  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '').replace(/\.+$/, '');
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    (!net.isIP(host) && !host.includes('.'))
  ) {
    return null;
  }

  if (net.isIP(host)) {
    return isPrivateOrReservedIp(host) ? null : parsed;
  }

  try {
    const lookupPromise = dns.lookup(host, { all: true });
    const timeoutPromise = new Promise<null>((resolve) => setTimeout(() => resolve(null), 1500));
    const records = await Promise.race([lookupPromise, timeoutPromise]);
    if (!Array.isArray(records) || records.length === 0) {
      return null; // Fail closed on empty/timed-out DNS
    }
    for (const rec of records) {
      if (isPrivateOrReservedIp(rec.address)) {
        return null;
      }
    }
  } catch {
    return null; // Fail closed on DNS error
  }

  return parsed;
}

/**
 * Fetch with manual redirect handling + SSRF re-validation on every hop (max 3 hops).
 */
export async function safeFetchWithRedirects(
  initialUrl: URL,
  options: { accept: string; timeoutMs?: number; maxHops?: number }
): Promise<Response | null> {
  let currentUrl = initialUrl;
  const maxHops = options.maxHops ?? 3;
  const timeoutMs = options.timeoutMs ?? 5000;

  for (let hop = 0; hop <= maxHops; hop++) {
    await waitForHostRateLimit(currentUrl.hostname);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    let resp: Response;
    try {
      resp = await fetch(currentUrl.toString(), {
        signal: controller.signal,
        headers: {
          'User-Agent': APP_USER_AGENT,
          Accept: options.accept,
          'Accept-Language': 'en-US,en;q=0.9',
        },
        redirect: 'manual',
      });
    } catch {
      clearTimeout(timer);
      return null;
    }
    clearTimeout(timer);

    if (
      resp.status === 301 ||
      resp.status === 302 ||
      resp.status === 303 ||
      resp.status === 307 ||
      resp.status === 308
    ) {
      if (hop >= maxHops) return null;
      const location = resp.headers.get('location');
      if (!location) return null;
      let resolvedTarget: string;
      try {
        resolvedTarget = new URL(location, currentUrl).toString();
      } catch {
        return null;
      }
      const nextSafeUrl = await isSafePublicHttpUrl(resolvedTarget);
      if (!nextSafeUrl) return null;
      currentUrl = nextSafeUrl;
      continue;
    }

    return resp;
  }

  return null;
}

async function waitForHostRateLimit(host: string): Promise<void> {
  const now = Date.now();
  const prev = lastHostFetchAt.get(host) || 0;
  const elapsed = now - prev;
  if (elapsed < 500) {
    await new Promise((resolve) => setTimeout(resolve, 500 - elapsed));
  }
  if (lastHostFetchAt.size >= HOST_RATE_CACHE_MAX) {
    const oldestKey = lastHostFetchAt.keys().next().value;
    if (oldestKey) lastHostFetchAt.delete(oldestKey);
  }
  lastHostFetchAt.set(host, Date.now());
}

function parseRobotsDisallow(robotsText: string): string[] {
  const lines = robotsText.split(/\r?\n/);
  const disallowForAll: string[] = [];
  const disallowForBot: string[] = [];
  let activeGroup: 'none' | 'all' | 'bot' = 'none';

  for (const rawLine of lines) {
    const line = rawLine.split('#')[0].trim();
    if (!line) continue;
    const colon = line.indexOf(':');
    if (colon === -1) continue;
    const key = line.slice(0, colon).trim().toLowerCase();
    const val = line.slice(colon + 1).trim();

    if (key === 'user-agent') {
      const ua = val.toLowerCase();
      if (ua === '*') activeGroup = 'all';
      else if (ua.includes('armorthermbot')) activeGroup = 'bot';
      else activeGroup = 'none';
    } else if (key === 'disallow' && val) {
      if (activeGroup === 'bot') disallowForBot.push(val);
      else if (activeGroup === 'all') disallowForAll.push(val);
    }
  }

  return disallowForBot.length > 0 ? disallowForBot : disallowForAll;
}

async function isPathAllowedByRobots(targetUrl: URL): Promise<boolean> {
  const origin = targetUrl.origin;
  const now = Date.now();
  let cached = robotsCache.get(origin);

  if (!cached || cached.expiresAt < now) {
    let disallow: string[] = [];
    try {
      const robotsUrl = new URL(`${origin}/robots.txt`);
      const res = await safeFetchWithRedirects(robotsUrl, {
        accept: 'text/plain',
        timeoutMs: 3000,
        maxHops: 3,
      });
      if (res && res.ok) {
        const text = await res.text();
        disallow = parseRobotsDisallow(text.slice(0, 32768));
      }
    } catch {
      disallow = [];
    }

    if (robotsCache.size >= ROBOTS_CACHE_MAX) {
      const oldest = robotsCache.keys().next().value;
      if (oldest) robotsCache.delete(oldest);
    }
    cached = { disallow, expiresAt: now + ROBOTS_TTL_MS };
    robotsCache.set(origin, cached);
  }

  const pathname = targetUrl.pathname || '/';
  for (const rule of cached.disallow) {
    if (rule === '/') return false;
    if (rule.startsWith('/') && pathname.startsWith(rule)) return false;
  }
  return true;
}

/**
 * Optional DNS MX verification for extracted emails (rejects dead/NXDOMAIN domains cleanly).
 */
export async function verifyEmailMx(email: string): Promise<boolean> {
  const domain = email.split('@')[1]?.toLowerCase();
  if (!domain) return false;
  if (mxCache.has(domain)) return mxCache.get(domain)!;

  let valid = true;
  try {
    const mxPromise = dns.resolveMx(domain);
    const timeoutPromise = new Promise<'timeout'>((resolve) =>
      setTimeout(() => resolve('timeout'), 1500)
    );
    const res = await Promise.race([mxPromise, timeoutPromise]);
    if (res !== 'timeout') {
      valid = Array.isArray(res) && res.length > 0;
    }
  } catch (err: any) {
    if (err?.code === 'ENOTFOUND' || err?.code === 'ENODATA' || err?.code === 'NXDOMAIN') {
      valid = false;
    }
  }

  if (mxCache.size >= MX_CACHE_MAX) {
    const oldest = mxCache.keys().next().value;
    if (oldest) mxCache.delete(oldest);
  }
  mxCache.set(domain, valid);
  return valid;
}

function scoreEmail(email: string): number {
  const prefix = email.split('@')[0].toLowerCase();
  if (
    prefix.includes('sales') ||
    prefix.includes('estimating') ||
    prefix.includes('quote') ||
    prefix.includes('bid') ||
    prefix.includes('procurement')
  )
    return 100;
  if (
    prefix.includes('info') ||
    prefix.includes('contact') ||
    prefix.includes('inquiry') ||
    prefix.includes('office')
  )
    return 90;
  if (
    prefix.includes('hello') ||
    prefix.includes('support') ||
    prefix.includes('admin') ||
    prefix.includes('team')
  )
    return 80;
  if (
    prefix.includes('noreply') ||
    prefix.includes('no-reply') ||
    prefix.includes('donotreply')
  )
    return 10;
  return 50;
}

/**
 * Compliant Website Contact & Schema.org Enrichment:
 * - SSRF-checked URL & DNS
 * - robots.txt checked
 * - >= 500ms per-host rate limit
 * - Bounded crawl (homepage + up to 2 contact/about pages)
 */
export async function enrichLeadWithWebsite(websiteUrl: string): Promise<{
  email?: string;
  allEmails: string[];
  phone?: string;
  socialLinks: Record<string, string>;
}> {
  const result: {
    email?: string;
    allEmails: string[];
    phone?: string;
    socialLinks: Record<string, string>;
  } = {
    allEmails: [],
    socialLinks: {},
  };

  const safeUrl = await isSafePublicHttpUrl(websiteUrl);
  if (!safeUrl) return result;

  const allowedRoot = await isPathAllowedByRobots(safeUrl);
  if (!allowedRoot) return result;

  const collectedEmails = new Set<string>();

  const fetchPage = async (urlObj: URL, timeoutMs = 5000): Promise<string | null> => {
    try {
      const resp = await safeFetchWithRedirects(urlObj, {
        accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        timeoutMs,
        maxHops: 3,
      });
      if (!resp || !resp.ok) return null;
      const contentType = resp.headers.get('content-type') || '';
      if (contentType && !contentType.includes('text/html') && !contentType.includes('application/xhtml')) {
        return null;
      }
      return (await resp.text()).slice(0, 350000);
    } catch {
      return null;
    }
  };

  const homeHtml = await fetchPage(safeUrl, 5000);
  if (!homeHtml) {
    return result;
  }

  extractDataFromHtml(homeHtml, collectedEmails, result);

  const contactUrls = discoverSubpageUrls(homeHtml, safeUrl.toString()).slice(0, 2);
  for (const contactUrlStr of contactUrls) {
    try {
      const subUrl = await isSafePublicHttpUrl(contactUrlStr);
      if (!subUrl || subUrl.origin !== safeUrl.origin) continue;
      if (!(await isPathAllowedByRobots(subUrl))) continue;
      const subHtml = await fetchPage(subUrl, 4000);
      if (subHtml) {
        extractDataFromHtml(subHtml, collectedEmails, result);
      }
    } catch {
      // ignore subpage failure
    }
  }

  const rawEmailList = Array.from(collectedEmails);
  const verifiedEmails: string[] = [];
  for (const em of rawEmailList.slice(0, 6)) {
    if (await verifyEmailMx(em)) {
      verifiedEmails.push(em);
    }
  }

  const finalList = verifiedEmails.length > 0 ? verifiedEmails : rawEmailList;
  result.allEmails = finalList;
  if (finalList.length > 0) {
    finalList.sort((a, b) => scoreEmail(b) - scoreEmail(a));
    result.email = finalList[0];
  }

  return result;
}

function discoverSubpageUrls(html: string, baseUrl: string): string[] {
  const discovered: string[] = [];
  try {
    const baseObj = new URL(baseUrl);
    const hrefRegex = /href=["']([^"']+)["']/gi;
    let match;
    while ((match = hrefRegex.exec(html)) !== null) {
      const href = match[1];
      if (/contact|about|touch|reach-us|reach_us|support|team/i.test(href)) {
        try {
          const resolved = new URL(href, baseObj.origin).href;
          if (
            resolved.startsWith(baseObj.origin) &&
            !discovered.includes(resolved) &&
            resolved !== baseUrl
          ) {
            discovered.push(resolved);
          }
        } catch {
          // Ignore invalid URL
        }
      }
    }
  } catch {
    // Ignore URL parse error
  }
  return discovered;
}

function recordSocialUrl(link: string, socialLinks: Record<string, string>) {
  const lower = link.toLowerCase();
  if (lower.includes('linkedin.com')) socialLinks.linkedin = link;
  else if (
    lower.includes('facebook.com') &&
    !/facebook\.com\/(sharer|share\.php|tr\b|plugins|dialog)/i.test(lower)
  ) {
    socialLinks.facebook = link;
  } else if (lower.includes('instagram.com')) socialLinks.instagram = link;
  else if (lower.includes('twitter.com') || lower.includes('x.com')) socialLinks.twitter = link;
  else if (lower.includes('wa.me')) socialLinks.whatsapp = link;
}

function walkJsonLdNode(
  node: any,
  collectedEmails: Set<string>,
  result: { phone?: string; socialLinks: Record<string, string> }
) {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    for (const item of node) walkJsonLdNode(item, collectedEmails, result);
    return;
  }

  if (typeof node.email === 'string') {
    const valid = sanitizeEmail(node.email);
    if (valid) collectedEmails.add(valid);
  }
  if (!result.phone && typeof node.telephone === 'string') {
    const digits = node.telephone.replace(/\D/g, '');
    if (digits.length >= 7 && digits.length <= 16) {
      result.phone = node.telephone.replace(/[^\d+()-\s]/g, '').trim();
    }
  }
  if (node.sameAs) {
    const arr = Array.isArray(node.sameAs) ? node.sameAs : [node.sameAs];
    for (const url of arr) {
      if (typeof url === 'string' && url.startsWith('http')) {
        recordSocialUrl(url, result.socialLinks);
      }
    }
  }

  for (const key of ['@graph', 'contactPoint', 'publisher', 'author', 'organization', 'mainEntity']) {
    if (node[key]) walkJsonLdNode(node[key], collectedEmails, result);
  }
}

function extractDataFromHtml(
  html: string,
  collectedEmails: Set<string>,
  result: { phone?: string; socialLinks: Record<string, string> }
) {
  // 1. Parse JSON-LD Schema.org blocks
  const jsonLdRegex = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let ldMatch;
  while ((ldMatch = jsonLdRegex.exec(html)) !== null) {
    try {
      const parsed = JSON.parse(ldMatch[1].trim());
      walkJsonLdNode(parsed, collectedEmails, result);
    } catch {
      // ignore malformed JSON-LD
    }
  }

  // 2. mailto: links
  const mailtoRegex = /mailto:([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/gi;
  let match;
  while ((match = mailtoRegex.exec(html)) !== null) {
    const valid = sanitizeEmail(match[1]);
    if (valid) collectedEmails.add(valid);
  }

  // 3. Plain-text emails
  const allEmailMatches = html.match(EMAIL_REGEX);
  if (allEmailMatches) {
    for (const raw of allEmailMatches) {
      const valid = sanitizeEmail(raw);
      if (valid) collectedEmails.add(valid);
    }
  }

  // 4. Phone extraction
  if (!result.phone) {
    const telMatch = /href=["']tel:([^"']+)["']/i.exec(html);
    if (telMatch && telMatch[1]) {
      const cleaned = telMatch[1].replace(/[^\d+()-\s]/g, '').trim();
      if (cleaned.replace(/\D/g, '').length >= 7) {
        result.phone = cleaned;
      }
    } else {
      const phoneRegex = /(?:\+?\d{1,3}[-.\s]?)?\(?[2-9]\d{2}\)?[-.\s]?\d{3}[-.\s]?\d{4}/;
      const bodyPhoneMatch = phoneRegex.exec(html);
      if (bodyPhoneMatch) {
        const digits = bodyPhoneMatch[0].replace(/\D/g, '');
        if (digits.length >= 8 && digits.length <= 15) {
          result.phone = bodyPhoneMatch[0].trim();
        }
      }
    }
  }

  // 5. Social links
  const socialRegex =
    /href=["'](https?:\/\/(?:www\.)?(linkedin\.com\/(?:company|in)\/[^"'\s]+|facebook\.com\/(?!sharer|share\.php|tr\b|plugins)[^"'\s]+|instagram\.com\/[^"'\s]+|twitter\.com\/[^"'\s]+|x\.com\/[^"'\s]+|wa\.me\/[^"'\s]+))["']/gi;
  let socialMatch;
  while ((socialMatch = socialRegex.exec(html)) !== null) {
    recordSocialUrl(socialMatch[1], result.socialLinks);
  }
}

/**
 * Backwards-compatible wrapper over compliant zero-key open directories.
 */
export async function searchFreeOpenDirectory(params: {
  region: string;
  industry: string;
  maxLeads?: number;
}): Promise<DiscoveredLead[]> {
  const { leads } = await searchCompliantOpenDirectories(params);
  return leads;
}

/**
 * Main Compliant Discovery + Enrichment + AI Qualification Orchestrator.
 * Enforces <= 25-30s total execution budget so gateway timeouts never trigger.
 */
export async function executeLeadScrape(params: {
  region: string;
  industry: string;
  apiKey?: string;
  serperApiKey?: string;
  serpApiKey?: string;
  braveApiKey?: string;
  enrichEmails?: boolean;
  autoQualify?: boolean;
  maxLeads?: number;
}): Promise<{
  totalFound: number;
  newAdded: number;
  enrichedCount: number;
  qualifiedCount: number;
  sourcesUsed: string[];
  leads: any[];
}> {
  const {
    region,
    industry,
    apiKey,
    serperApiKey,
    serpApiKey,
    braveApiKey,
    enrichEmails = true,
    autoQualify = true,
    maxLeads = 25,
  } = params;

  const startMs = Date.now();
  const cappedMax = Math.max(1, Math.min(25, maxLeads));
  const sourcesUsed = new Set<string>();
  let rawLeads: DiscoveredLead[] = [];

  // Priority 1: Official Google Places API
  if (apiKey && apiKey.trim().length > 10) {
    try {
      const places = await searchGooglePlacesAPI({ region, industry, apiKey: apiKey.trim() });
      if (places.length > 0) {
        rawLeads = places;
        sourcesUsed.add('GOOGLE_PLACES');
      }
    } catch (err) {
      console.warn('[LeadScraper] Google Places API warning:', err);
    }
  }

  // Priority 2: Official Serper Places API
  if (rawLeads.length === 0 && serperApiKey && serperApiKey.trim().length > 10) {
    const serperPlaces = await searchSerperPlaces({
      region,
      industry,
      serperKey: serperApiKey.trim(),
    });
    if (serperPlaces.length > 0) {
      rawLeads = serperPlaces;
      sourcesUsed.add('SERPER_PLACES');
    } else {
      const webHits = await searchSerperWeb(`${industry} "${region}" contact email`, serperApiKey.trim());
      for (const h of webHits.slice(0, cappedMax)) {
        rawLeads.push({
          companyName: h.title.split(/[-|–]/)[0].trim() || h.title,
          industry,
          region,
          website: h.url,
          domain: normalizeDomain(h.url),
          source: 'SERPER_WEB',
          notes: h.snippet,
        });
      }
      if (rawLeads.length > 0) sourcesUsed.add('SERPER_WEB');
    }
  }

  // Priority 3: Official Brave Search API or SerpApi if configured
  if (rawLeads.length === 0 && braveApiKey && braveApiKey.trim().length > 10) {
    const braveHits = await searchBraveWeb(`${industry} "${region}" company`, braveApiKey.trim());
    for (const h of braveHits.slice(0, cappedMax)) {
      rawLeads.push({
        companyName: h.title.split(/[-|–]/)[0].trim() || h.title,
        industry,
        region,
        website: h.url,
        domain: normalizeDomain(h.url),
        source: 'BRAVE_SEARCH',
        notes: h.snippet,
      });
    }
    if (rawLeads.length > 0) sourcesUsed.add('BRAVE_SEARCH');
  }

  if (rawLeads.length === 0 && serpApiKey && serpApiKey.trim().length > 10) {
    const serpHits = await searchSerpApiWeb(`${industry} "${region}" company`, serpApiKey.trim());
    for (const h of serpHits.slice(0, cappedMax)) {
      rawLeads.push({
        companyName: h.title.split(/[-|–]/)[0].trim() || h.title,
        industry,
        region,
        website: h.url,
        domain: normalizeDomain(h.url),
        source: 'SERPAPI_WEB',
        notes: h.snippet,
      });
    }
    if (rawLeads.length > 0) sourcesUsed.add('SERPAPI_WEB');
  }

  // Priority 4: Zero-key Compliant Open Directories (Photon + OSM Overpass Multi-Mirror + GLEIF + Wikidata)
  if (rawLeads.length === 0) {
    const openResult = await searchCompliantOpenDirectories({
      region,
      industry,
      maxLeads: cappedMax,
    });
    rawLeads = openResult.leads;
    for (const s of openResult.sourcesUsed) sourcesUsed.add(s);
  }

  rawLeads = rawLeads.slice(0, cappedMax);

  if (rawLeads.length === 0) {
    return {
      totalFound: 0,
      newAdded: 0,
      enrichedCount: 0,
      qualifiedCount: 0,
      sourcesUsed: Array.from(sourcesUsed),
      leads: [],
    };
  }

  // Bounded concurrent website enrichment (within 18s elapsed budget)
  let enrichedCount = 0;
  if (enrichEmails) {
    const candidatesToEnrich = rawLeads.filter((l) => Boolean(l.website)).slice(0, 12);
    const batchSize = 4;
    for (let i = 0; i < candidatesToEnrich.length; i += batchSize) {
      if (Date.now() - startMs > 18000) break;
      const batch = candidatesToEnrich.slice(i, i + batchSize);
      await Promise.allSettled(
        batch.map(async (lead) => {
          if (!lead.website) return;
          const enrichment = await enrichLeadWithWebsite(lead.website);
          if (enrichment.email && !lead.email) {
            lead.email = enrichment.email;
            enrichedCount++;
          }
          if (!lead.phone && enrichment.phone) {
            lead.phone = enrichment.phone;
          }
          if (Object.keys(enrichment.socialLinks).length > 0) {
            lead.socialLinks = {
              ...(lead.socialLinks || {}),
              ...enrichment.socialLinks,
            };
          }
        })
      );
    }
  }

  // AI cleaning, deduplication & ICP qualification
  const processedLeads = autoQualify
    ? await cleanAndQualifyLeads(rawLeads, { region, industry })
    : rawLeads.map((l) => ({
        ...l,
        domain: l.domain || normalizeDomain(l.website),
      }));

  let qualifiedCount = 0;
  let newAdded = 0;
  const savedLeads = [];

  for (const lead of processedLeads) {
    if (typeof lead.icpScore === 'number') qualifiedCount++;

    try {
      const resolvedDomain = lead.domain || normalizeDomain(lead.website);
      let existing = null;

      if (lead.placeId) {
        existing = await prisma.marketingLead.findUnique({ where: { placeId: lead.placeId } });
      }
      if (!existing && resolvedDomain) {
        existing = await prisma.marketingLead.findFirst({ where: { domain: resolvedDomain } });
      }
      if (!existing && lead.email) {
        existing = await prisma.marketingLead.findFirst({ where: { email: lead.email } });
      }
      if (!existing) {
        existing = await prisma.marketingLead.findFirst({
          where: {
            companyName: { equals: lead.companyName, mode: 'insensitive' },
            region: { contains: region.split(',')[0].trim(), mode: 'insensitive' },
          },
        });
      }

      const matchedProductsStr =
        Array.isArray(lead.matchedProducts) && lead.matchedProducts.length > 0
          ? JSON.stringify(lead.matchedProducts)
          : undefined;

      if (existing) {
        let prevSocial: Record<string, any> = {};
        try {
          prevSocial = existing.socialLinks ? JSON.parse(existing.socialLinks) : {};
        } catch {
          prevSocial = {};
        }
        const mergedSocial = {
          ...prevSocial,
          ...(lead.socialLinks || {}),
          ...(typeof lead.icpScore === 'number' ? { icpScore: lead.icpScore } : {}),
          ...(lead.icpTier ? { icpTier: lead.icpTier } : {}),
          ...(lead.matchedProducts ? { matchedProducts: lead.matchedProducts } : {}),
          ...(lead.aiSummary ? { qualificationReason: lead.aiSummary } : {}),
        };

        const updated = await prisma.marketingLead.update({
          where: { id: existing.id },
          data: {
            email: lead.email || existing.email,
            phone: lead.phone || existing.phone,
            website: lead.website || existing.website,
            domain: resolvedDomain || existing.domain,
            address: lead.address || existing.address,
            rating: lead.rating ?? existing.rating,
            reviewCount: lead.reviewCount ?? existing.reviewCount,
            icpScore: lead.icpScore ?? existing.icpScore,
            icpTier: lead.icpTier ?? existing.icpTier,
            matchedProducts: matchedProductsStr || existing.matchedProducts,
            aiSummary: lead.aiSummary || existing.aiSummary,
            socialLinks:
              Object.keys(mergedSocial).length > 0 ? JSON.stringify(mergedSocial) : existing.socialLinks,
            notes: existing.notes || lead.notes || null,
          },
        });
        savedLeads.push(updated);
      } else {
        const socialPayload = {
          ...(lead.socialLinks || {}),
          ...(typeof lead.icpScore === 'number' ? { icpScore: lead.icpScore } : {}),
          ...(lead.icpTier ? { icpTier: lead.icpTier } : {}),
          ...(lead.matchedProducts ? { matchedProducts: lead.matchedProducts } : {}),
          ...(lead.aiSummary ? { qualificationReason: lead.aiSummary } : {}),
        };

        const created = await prisma.marketingLead.create({
          data: {
            companyName: lead.companyName,
            industry: lead.industry || industry,
            region: lead.region || region,
            address: lead.address || '',
            phone: lead.phone || '',
            website: lead.website || '',
            domain: resolvedDomain,
            email: lead.email || null,
            rating: lead.rating ?? null,
            reviewCount: lead.reviewCount ?? null,
            source: lead.source || 'OPENSTREETMAP',
            placeId: lead.placeId || undefined,
            status: 'PENDING',
            icpScore: lead.icpScore ?? null,
            icpTier: lead.icpTier ?? null,
            matchedProducts: matchedProductsStr || null,
            aiSummary: lead.aiSummary || null,
            socialLinks: Object.keys(socialPayload).length > 0 ? JSON.stringify(socialPayload) : null,
            notes: lead.notes || null,
          },
        });
        savedLeads.push(created);
        newAdded++;
      }
    } catch (err) {
      console.error('[LeadScraper] Database save error for lead:', lead.companyName, err);
    }
  }

  return {
    totalFound: processedLeads.length,
    newAdded,
    enrichedCount,
    qualifiedCount,
    sourcesUsed: Array.from(sourcesUsed),
    leads: savedLeads,
  };
}
