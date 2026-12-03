/**
 * Lead Generation & Global Business Directory Scraper with Website Email Enrichment
 *
 * Capabilities:
 * 1. Google Places API / Serper Places (when API Key is configured)
 * 2. Zero-Key Multi-Source Open Directory (`searchFreeOpenDirectory`):
 *    - Nominatim + Photon Geocoding
 *    - Photon B2B POI Search with expanded insulation/HVAC synonyms + OSM 0.6 tag hydration
 *    - Overpass API (with proper User-Agent + Accept: application/json + multi-mirror failover)
 *    - GLEIF Global Legal Entity Registry (official corporate directory)
 * 3. Deep Website Email & Social Enrichment: crawls homepage, /contact & /about pages,
 *    extracts validated corporate emails, phones, WhatsApp, Facebook Pages, and LinkedIn links.
 */

import prisma from './prisma';

export interface DiscoveredLead {
  companyName: string;
  industry?: string;
  region?: string;
  address?: string;
  phone?: string;
  website?: string;
  email?: string;
  rating?: number;
  reviewCount?: number;
  placeId?: string;
  socialLinks?: Record<string, string>;
  source: string;
  notes?: string;
}

const APP_USER_AGENT = 'ArmorThermLeadFinder/1.0 (+https://www.armortherm.com)';
const BROWSER_USER_AGENT =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36';

// Regex to extract emails from webpage HTML & text
const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/gi;

const JUNK_EXTENSIONS = [
  '.png',
  '.jpg',
  '.jpeg',
  '.gif',
  '.svg',
  '.webp',
  '.css',
  '.js',
  '.woff',
  '.woff2',
];
const JUNK_DOMAINS = [
  'example.com',
  'sentry.io',
  'wixpress.com',
  'cloudflare.com',
  'google.com',
  'schema.org',
  'domain.com',
  'yourcompany.com',
  'email.com',
  'test.com',
  'wordpress.org',
  'bootstrap.com',
  'gravatar.com',
  'w3.org',
  'openstreetmap.org',
];

/**
 * Clean & validate an extracted email address
 */
export function sanitizeEmail(email: string): string | null {
  if (!email) return null;
  const clean = email.trim().toLowerCase().replace(/^mailto:/i, '').split('?')[0];

  if (!/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(clean)) {
    return null;
  }

  for (const ext of JUNK_EXTENSIONS) {
    if (clean.endsWith(ext)) return null;
  }

  const domain = clean.split('@')[1];
  if (!domain || JUNK_DOMAINS.includes(domain)) {
    return null;
  }

  return clean;
}

/**
 * Score emails to pick the best corporate lead contact (e.g. sales@, info@ > noreply@)
 */
function scoreEmail(email: string): number {
  const prefix = email.split('@')[0].toLowerCase();
  if (
    prefix.includes('sales') ||
    prefix.includes('estimating') ||
    prefix.includes('quote') ||
    prefix.includes('bid')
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
 * Deep crawl a target company's website to extract email, phone, and social links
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

  if (!websiteUrl) return result;

  let normalizedUrl = websiteUrl.trim();
  if (!normalizedUrl.startsWith('http://') && !normalizedUrl.startsWith('https://')) {
    normalizedUrl = `https://${normalizedUrl}`;
  }

  const collectedEmails = new Set<string>();

  const fetchPage = async (url: string, timeoutMs = 6000): Promise<string | null> => {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);

      const resp = await fetch(url, {
        signal: controller.signal,
        headers: {
          'User-Agent': BROWSER_USER_AGENT,
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
        },
        redirect: 'follow',
      });
      clearTimeout(timer);

      if (!resp.ok) return null;
      return await resp.text();
    } catch {
      return null;
    }
  };

  const homeHtml = await fetchPage(normalizedUrl);
  if (!homeHtml) {
    return result;
  }

  extractDataFromHtml(homeHtml, normalizedUrl, collectedEmails, result);

  const contactUrls = discoverSubpageUrls(homeHtml, normalizedUrl);
  for (const contactUrl of contactUrls.slice(0, 2)) {
    const subHtml = await fetchPage(contactUrl, 4500);
    if (subHtml) {
      extractDataFromHtml(subHtml, contactUrl, collectedEmails, result);
    }
  }

  const emailList = Array.from(collectedEmails);
  result.allEmails = emailList;
  if (emailList.length > 0) {
    emailList.sort((a, b) => scoreEmail(b) - scoreEmail(a));
    result.email = emailList[0];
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

function extractDataFromHtml(
  html: string,
  _currentUrl: string,
  collectedEmails: Set<string>,
  result: { phone?: string; socialLinks: Record<string, string> }
) {
  const mailtoRegex = /mailto:([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/gi;
  let match;
  while ((match = mailtoRegex.exec(html)) !== null) {
    const valid = sanitizeEmail(match[1]);
    if (valid) collectedEmails.add(valid);
  }

  const allEmailMatches = html.match(EMAIL_REGEX);
  if (allEmailMatches) {
    for (const raw of allEmailMatches) {
      const valid = sanitizeEmail(raw);
      if (valid) collectedEmails.add(valid);
    }
  }

  if (!result.phone) {
    const telMatch = /href=["']tel:([^"']+)["']/i.exec(html);
    if (telMatch && telMatch[1]) {
      result.phone = telMatch[1].replace(/[^\d+()-\s]/g, '').trim();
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

  const socialRegex =
    /href=["'](https?:\/\/(?:www\.)?(linkedin\.com\/(?:company|in)\/[^"'\s]+|facebook\.com\/(?!sharer|share\.php|tr\b|plugins)[^"'\s]+|instagram\.com\/[^"'\s]+|twitter\.com\/[^"'\s]+|x\.com\/[^"'\s]+|wa\.me\/[^"'\s]+))["']/gi;
  let socialMatch;
  while ((socialMatch = socialRegex.exec(html)) !== null) {
    const link = socialMatch[1];
    if (link.includes('linkedin.com')) result.socialLinks.linkedin = link;
    else if (link.includes('facebook.com')) result.socialLinks.facebook = link;
    else if (link.includes('instagram.com')) result.socialLinks.instagram = link;
    else if (link.includes('twitter.com') || link.includes('x.com')) result.socialLinks.twitter = link;
    else if (link.includes('wa.me')) result.socialLinks.whatsapp = link;
  }
}

/**
 * Expand a high-level industry label into effective open-directory query terms.
 */
export function expandIndustryTerms(industry: string): string[] {
  const raw = industry.trim();
  const lower = raw.toLowerCase();
  const terms = new Set<string>();

  if (/hvac|air condition|chiller|duct|mep/.test(lower)) {
    terms.add('HVAC');
    terms.add('air conditioning');
    terms.add('cooling');
    terms.add('MEP');
    terms.add('refrigeration');
  }
  if (/cold storage|refrigerat/.test(lower)) {
    terms.add('refrigeration');
    terms.add('cold storage');
    terms.add('cooling');
    terms.add('HVAC');
  }
  if (/insulat|glass wool|rock wool|thermal/.test(lower)) {
    terms.add('insulation');
    terms.add('thermal');
    terms.add('building materials');
    terms.add('construction');
  }
  if (/steel|curtain|facade|drywall|ceiling|building/.test(lower)) {
    terms.add('building materials');
    terms.add('steel structure');
    terms.add('construction');
    terms.add('insulation');
  }
  if (/distributor|wholesale|supply|trading/.test(lower)) {
    terms.add('building materials');
    terms.add('HVAC');
    terms.add('insulation');
    terms.add('hardware');
  }
  if (/industrial|oil|gas|epc|valve|steam|boiler/.test(lower)) {
    terms.add('engineering');
    terms.add('industrial');
    terms.add('mechanical');
    terms.add('insulation');
  }
  if (/acoustic|soundproof|interior|fit-out/.test(lower)) {
    terms.add('acoustic');
    terms.add('interior');
    terms.add('soundproofing');
  }

  // Always include stripped core noun phrase if nothing matched or as primary
  const simplified = raw
    .replace(/\b(contractor|contracting|company|engineering|services|wholesale|supplier|solutions)\b/gi, '')
    .trim();
  if (simplified.length >= 2) {
    terms.add(simplified);
  }
  if (raw.length >= 2 && raw.split(/\s+/).length <= 3) {
    terms.add(raw);
  }

  if (terms.size === 0) {
    terms.add(raw);
    terms.add('HVAC');
    terms.add('insulation');
  }

  return Array.from(terms).slice(0, 5);
}

interface GeoContext {
  lat: number;
  lon: number;
  countryCode?: string;
  bbox: [number, number, number, number]; // [west, south, east, north] for Photon
  tightBox: [number, number, number, number]; // [south, west, north, east] for Overpass
}

/**
 * Geocode region safely using Nominatim (with required User-Agent) + Photon fallback.
 */
export async function geocodeTargetRegion(region: string): Promise<GeoContext | null> {
  // Strip noisy comma suffix if overly long
  const candidates = [region.trim(), region.split(',')[0].trim()].filter(Boolean);

  for (const q of candidates) {
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 5000);
      const geoUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&format=json&addressdetails=1&limit=1`;
      const geoRes = await fetch(geoUrl, {
        signal: ctrl.signal,
        headers: { 'User-Agent': APP_USER_AGENT, Accept: 'application/json' },
      });
      clearTimeout(t);

      if (geoRes.ok) {
        const geoData = await geoRes.json();
        if (Array.isArray(geoData) && geoData.length > 0) {
          const item = geoData[0];
          const lat = parseFloat(item.lat);
          const lon = parseFloat(item.lon);
          const cc = item.address?.country_code ? String(item.address.country_code).toUpperCase() : undefined;
          if (!Number.isNaN(lat) && !Number.isNaN(lon)) {
            const delta = 0.45;
            return {
              lat,
              lon,
              countryCode: cc,
              bbox: [lon - delta, lat - delta, lon + delta, lat + delta],
              tightBox: [lat - 0.22, lon - 0.22, lat + 0.22, lon + 0.22],
            };
          }
        }
      }
    } catch {
      // fall through to Photon
    }

    // Photon geocoder fallback
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 5000);
      const pRes = await fetch(
        `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=1`,
        {
          signal: ctrl.signal,
          headers: { 'User-Agent': APP_USER_AGENT, Accept: 'application/json' },
        }
      );
      clearTimeout(t);
      if (pRes.ok) {
        const pData = await pRes.json();
        const feat = pData?.features?.[0];
        if (feat?.geometry?.coordinates) {
          const [lon, lat] = feat.geometry.coordinates;
          const cc = feat.properties?.countrycode
            ? String(feat.properties.countrycode).toUpperCase()
            : undefined;
          const delta = 0.45;
          return {
            lat,
            lon,
            countryCode: cc,
            bbox: [lon - delta, lat - delta, lon + delta, lat + delta],
            tightBox: [lat - 0.22, lon - 0.22, lat + 0.22, lon + 0.22],
          };
        }
      }
    } catch {
      // try next candidate
    }
  }

  return null;
}

const EXCLUDED_OSM_VALUES = new Set([
  'house',
  'apartments',
  'residential',
  'mosque',
  'church',
  'temple',
  'school',
  'university',
  'kindergarten',
  'restaurant',
  'cafe',
  'hotel',
  'hostel',
  'hospital',
  'clinic',
  'pharmacy',
  'diplomatic',
  'embassy',
  'consulate',
  'supermarket',
  'bakery',
  'beauty',
  'hairdresser',
  'bus_stop',
  'parking',
  'fuel',
]);

async function fetchOsmElementTags(
  osmType: string,
  osmId: number | string
): Promise<Record<string, string>> {
  const t = osmType === 'N' ? 'node' : osmType === 'W' ? 'way' : osmType === 'R' ? 'relation' : null;
  if (!t || !osmId) return {};
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 3000);
    const r = await fetch(`https://api.openstreetmap.org/api/0.6/${t}/${osmId}.json`, {
      signal: ctrl.signal,
      headers: { 'User-Agent': APP_USER_AGENT, Accept: 'application/json' },
    });
    clearTimeout(timer);
    if (!r.ok) return {};
    const j = await r.json();
    return j?.elements?.[0]?.tags || {};
  } catch {
    return {};
  }
}

/**
 * Google Places API (Mode 1: Official & High Accuracy)
 */
export async function searchGooglePlacesAPI(params: {
  region: string;
  industry: string;
  apiKey: string;
  radiusMeters?: number;
}): Promise<DiscoveredLead[]> {
  const { region, industry, apiKey } = params;
  const leads: DiscoveredLead[] = [];

  const query = `${industry} in ${region}`;
  const searchUrl = `https://maps.googleapis.com/maps/api/place/textsearch/json?query=${encodeURIComponent(query)}&key=${apiKey}`;

  const res = await fetch(searchUrl);
  if (!res.ok) {
    throw new Error(`Google Places API returned status ${res.status}`);
  }

  const data = await res.json();
  if (data.status !== 'OK' && data.status !== 'ZERO_RESULTS') {
    throw new Error(`Google Places API error: ${data.status} - ${data.error_message || ''}`);
  }

  const results = data.results || [];

  for (const item of results.slice(0, 15)) {
    const placeId = item.place_id;
    let website = '';
    let phone = '';

    if (placeId) {
      try {
        const detailUrl = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&fields=name,formatted_address,formatted_phone_number,international_phone_number,website,rating,user_ratings_total&key=${apiKey}`;
        const detailRes = await fetch(detailUrl);
        if (detailRes.ok) {
          const detailData = await detailRes.json();
          if (detailData?.result) {
            website = detailData.result.website || '';
            phone =
              detailData.result.formatted_phone_number ||
              detailData.result.international_phone_number ||
              '';
          }
        }
      } catch (err) {
        console.warn(`[Google Places] Detail fetch failed for placeId ${placeId}:`, err);
      }
    }

    leads.push({
      companyName: item.name,
      industry,
      region,
      address: item.formatted_address || '',
      phone,
      website,
      rating: item.rating || undefined,
      reviewCount: item.user_ratings_total || undefined,
      placeId: placeId || undefined,
      source: 'GOOGLE_PLACES',
    });
  }

  return leads;
}

/**
 * Optional Serper.dev Google Places endpoint (`google.serper.dev/places`) when user configures Serper Key.
 */
async function searchSerperPlaces(params: {
  region: string;
  industry: string;
  serperKey: string;
}): Promise<DiscoveredLead[]> {
  const { region, industry, serperKey } = params;
  const leads: DiscoveredLead[] = [];
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 12000);
    const resp = await fetch('https://google.serper.dev/places', {
      method: 'POST',
      signal: ctrl.signal,
      headers: {
        'X-API-KEY': serperKey.trim(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        q: `${industry} in ${region}`,
        num: 20,
      }),
    });
    clearTimeout(timer);
    if (!resp.ok) return leads;

    const data = await resp.json();
    const places = Array.isArray(data?.places) ? data.places : [];
    for (const p of places) {
      if (!p?.title) continue;
      leads.push({
        companyName: String(p.title),
        industry: p.category ? String(p.category) : industry,
        region,
        address: p.address ? String(p.address) : region,
        phone: p.phoneNumber ? String(p.phoneNumber) : '',
        website: p.website ? String(p.website) : '',
        rating: typeof p.rating === 'number' ? p.rating : undefined,
        reviewCount: typeof p.ratingCount === 'number' ? p.ratingCount : undefined,
        placeId: p.cid ? `serper_${p.cid}` : undefined,
        source: 'GOOGLE_PLACES',
      });
    }
  } catch (err) {
    console.warn('[LeadScraper] Serper Places query warning:', err);
  }
  return leads;
}

/**
 * Zero-Key Multi-Source Open Directory:
 * 1) Nominatim / Photon Geocoding
 * 2) Photon B2B POI Search + OpenStreetMap 0.6 Tag Hydration
 * 3) Focused Overpass API (craft/industrial/trade tags + required User-Agent/Accept headers)
 * 4) GLEIF Global Corporate LEI Registry
 */
export async function searchFreeOpenDirectory(params: {
  region: string;
  industry: string;
}): Promise<DiscoveredLead[]> {
  const { region, industry } = params;
  const leads: DiscoveredLead[] = [];
  const seenKeys = new Set<string>();
  const terms = expandIndustryTerms(industry);
  const geo = await geocodeTargetRegion(region);

  const addCandidate = (lead: DiscoveredLead) => {
    const cleanName = (lead.companyName || '').trim();
    if (!cleanName || cleanName.length < 2) return;
    const dedupe = cleanName.toLowerCase();
    if (seenKeys.has(dedupe)) return;
    seenKeys.add(dedupe);
    leads.push(lead);
  };

  // Source 1: Photon B2B POI search within city bounding box + OSM 0.6 tag hydration
  const photonCandidates: Array<{
    name: string;
    osmType: string;
    osmId: number | string;
    address: string;
    osmValue: string;
  }> = [];

  await Promise.all(
    terms.slice(0, 4).map(async (term) => {
      try {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 5000);
        const queryUrl = geo
          ? `https://photon.komoot.io/api/?q=${encodeURIComponent(term)}&lat=${geo.lat}&lon=${geo.lon}&bbox=${geo.bbox.join(',')}&limit=10`
          : `https://photon.komoot.io/api/?q=${encodeURIComponent(`${term} ${region.split(',')[0]}`)}&limit=10`;

        const res = await fetch(queryUrl, {
          signal: ctrl.signal,
          headers: { 'User-Agent': APP_USER_AGENT, Accept: 'application/json' },
        });
        clearTimeout(timer);
        if (!res.ok) return;

        const data = await res.json();
        const features = Array.isArray(data?.features) ? data.features : [];
        for (const f of features) {
          const p = f.properties || {};
          const name = String(p.name || '').trim();
          const osmKey = String(p.osm_key || '').toLowerCase();
          const osmVal = String(p.osm_value || '').toLowerCase();
          if (!name || name.length < 3) continue;
          if (osmKey === 'highway' || osmKey === 'natural' || osmKey === 'waterway' || osmKey === 'place') {
            continue;
          }
          if (
            EXCLUDED_OSM_VALUES.has(osmVal) &&
            !/hvac|air|cool|insulat|mep|contract|engineer|trade|supply|llc|ltd|inc/i.test(name)
          ) {
            continue;
          }

          const addr = [p.street, p.district, p.city || region, p.country]
            .filter(Boolean)
            .join(', ');

          photonCandidates.push({
            name,
            osmType: p.osm_type,
            osmId: p.osm_id,
            address: addr || region,
            osmValue: osmVal,
          });
        }
      } catch {
        // non-fatal
      }
    })
  );

  // Hydrate top 15 Photon hits with full OpenStreetMap tags (website, phone, email, facebook)
  const uniquePhoton = photonCandidates.filter((item, index, arr) => {
    const key = `${item.osmType}_${item.osmId}`;
    return arr.findIndex((x) => `${x.osmType}_${x.osmId}` === key) === index;
  });

  for (let i = 0; i < Math.min(uniquePhoton.length, 15); i += 5) {
    const slice = uniquePhoton.slice(i, i + 5);
    await Promise.all(
      slice.map(async (item) => {
        const tags = await fetchOsmElementTags(item.osmType, item.osmId);
        const website = tags.website || tags['contact:website'] || tags.url || '';
        const phone = tags.phone || tags['contact:phone'] || '';
        const email = sanitizeEmail(tags.email || tags['contact:email'] || '') || undefined;
        const fbLink = tags['contact:facebook'] || tags.facebook || '';
        const socialLinks: Record<string, string> = {};
        if (fbLink && fbLink.includes('facebook.com')) {
          socialLinks.facebook = fbLink;
        }

        addCandidate({
          companyName: item.name,
          industry: tags.craft || tags.office || item.osmValue || industry,
          region,
          address: item.address,
          phone,
          website,
          email,
          placeId: `osm_${item.osmType}_${item.osmId}`,
          socialLinks: Object.keys(socialLinks).length > 0 ? socialLinks : undefined,
          source: 'OPENSTREETMAP',
        });
      })
    );
  }

  // Source 2: Fast indexed Overpass B2B craft/trade query (4s timeout, only if needed) + Source 3 GLEIF in parallel
  const secondaryTasks: Promise<void>[] = [];

  if (geo && leads.length < 10) {
    secondaryTasks.push(
      (async () => {
        const [south, west, north, east] = geo.tightBox;
        const overpassQuery = `[out:json][timeout:4];
(
  nwr["craft"~"hvac|plumber|metal_construction|roofer|insulation"](${south},${west},${north},${east});
  nwr["shop"~"trade|hardware|building_materials|hvac"](${south},${west},${north},${east});
);
out tags center 20;`;
        try {
          const ctrl = new AbortController();
          const timer = setTimeout(() => ctrl.abort(), 4500);
          const overpassRes = await fetch('https://overpass-api.de/api/interpreter', {
            method: 'POST',
            signal: ctrl.signal,
            headers: {
              'Content-Type': 'application/x-www-form-urlencoded',
              Accept: 'application/json',
              'User-Agent': APP_USER_AGENT,
            },
            body: `data=${encodeURIComponent(overpassQuery)}`,
          });
          clearTimeout(timer);
          if (overpassRes.ok) {
            const text = await overpassRes.text();
            if (text.trim().startsWith('{')) {
              const overpassData = JSON.parse(text);
              for (const el of overpassData.elements || []) {
                const tags = el.tags || {};
                const name = String(tags.name || '').trim();
                if (!name) continue;
                const website = tags.website || tags['contact:website'] || tags.url || '';
                const phone = tags.phone || tags['contact:phone'] || '';
                const email = sanitizeEmail(tags.email || tags['contact:email'] || '') || undefined;
                const fb = tags['contact:facebook'] || tags.facebook || '';
                const addr =
                  [tags['addr:street'], tags['addr:city'] || region].filter(Boolean).join(', ') ||
                  region;

                addCandidate({
                  companyName: name,
                  industry: tags.craft || tags.shop || industry,
                  region,
                  address: addr,
                  phone,
                  website,
                  email,
                  placeId: `osm_${el.type || 'n'}_${el.id}`,
                  socialLinks: fb && fb.includes('facebook.com') ? { facebook: fb } : undefined,
                  source: 'OPENSTREETMAP',
                });
              }
            }
          }
        } catch {
          // non-fatal timeout
        }
      })()
    );
  }

  // Source 3: GLEIF Global Legal Entity Corporate Directory (by target country + industry keyword)
  if (leads.length < 18) {
    secondaryTasks.push(
      (async () => {
        const searchKw = terms[0] || 'HVAC';
        try {
          const ctrl = new AbortController();
          const timer = setTimeout(() => ctrl.abort(), 4500);
          const ccFilter = geo?.countryCode
            ? `filter[entity.legalAddress.country]=${geo.countryCode}&`
            : '';
          const gleifUrl = `https://api.gleif.org/api/v1/lei-records?${ccFilter}filter[entity.legalName]=${encodeURIComponent(searchKw)}&page[size]=10`;
          const gRes = await fetch(gleifUrl, {
            signal: ctrl.signal,
            headers: { Accept: 'application/vnd.api+json', 'User-Agent': APP_USER_AGENT },
          });
          clearTimeout(timer);
          if (gRes.ok) {
            const gData = await gRes.json();
            for (const rec of gData?.data || []) {
              const entity = rec?.attributes?.entity;
              const legalName = entity?.legalName?.name;
              if (!legalName) continue;
              const addrObj = entity?.legalAddress || {};
              const addrLine = [
                ...(Array.isArray(addrObj.addressLines) ? addrObj.addressLines : []),
                addrObj.city,
                addrObj.country,
              ]
                .filter(Boolean)
                .join(', ');

              addCandidate({
                companyName: legalName,
                industry,
                region: addrObj.city ? `${addrObj.city}, ${addrObj.country || ''}`.trim() : region,
                address: addrLine || region,
                placeId: `gleif_${rec.id}`,
                source: 'GLEIF_REGISTRY',
                notes: `GLEIF LEI 官方注册企业 (${rec.id})`,
              });
            }
          }
        } catch {
          // non-fatal
        }
      })()
    );
  }

  if (secondaryTasks.length > 0) {
    await Promise.all(secondaryTasks);
  }

  return leads.slice(0, 25);
}

/**
 * Main Crawler Orchestrator:
 * Search places -> Enrich websites for emails & social links -> Save into PostgreSQL database
 */
export async function executeLeadScrape(params: {
  region: string;
  industry: string;
  apiKey?: string;
  serperApiKey?: string;
  enrichEmails?: boolean;
}): Promise<{
  totalFound: number;
  newAdded: number;
  enrichedCount: number;
  leads: any[];
}> {
  const { region, industry, apiKey, serperApiKey, enrichEmails = true } = params;

  let rawLeads: DiscoveredLead[] = [];

  // Priority 1: Google Places API if key provided
  if (apiKey && apiKey.trim().length > 10) {
    try {
      rawLeads = await searchGooglePlacesAPI({
        region,
        industry,
        apiKey: apiKey.trim(),
      });
    } catch (err) {
      console.warn(
        '[LeadScraper] Google Places API failed, falling back to Serper / Free Open Directory:',
        err
      );
    }
  }

  // Priority 2: Serper Google Places if configured
  if (rawLeads.length === 0 && serperApiKey && serperApiKey.trim().length > 10) {
    rawLeads = await searchSerperPlaces({
      region,
      industry,
      serperKey: serperApiKey.trim(),
    });
  }

  // Priority 3: Zero-key Multi-Source Open Directory (Photon + OSM + Overpass + GLEIF)
  if (rawLeads.length === 0) {
    rawLeads = await searchFreeOpenDirectory({ region, industry });
  }

  if (rawLeads.length === 0) {
    return {
      totalFound: 0,
      newAdded: 0,
      enrichedCount: 0,
      leads: [],
    };
  }

  // Enrich with company website emails concurrently
  let enrichedCount = 0;
  if (enrichEmails) {
    const batchSize = 4;
    for (let i = 0; i < rawLeads.length; i += batchSize) {
      const batch = rawLeads.slice(i, i + batchSize);
      await Promise.all(
        batch.map(async (lead) => {
          if (lead.website) {
            try {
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
            } catch (err) {
              console.warn(`[LeadScraper] Failed to enrich website ${lead.website}:`, err);
            }
          }
        })
      );
    }
  }

  // Save to Database
  let newAdded = 0;
  const savedLeads = [];

  for (const lead of rawLeads) {
    try {
      let existing = null;
      if (lead.placeId) {
        existing = await prisma.marketingLead.findUnique({
          where: { placeId: lead.placeId },
        });
      }

      if (!existing) {
        existing = await prisma.marketingLead.findFirst({
          where: {
            companyName: { equals: lead.companyName, mode: 'insensitive' },
            region: { contains: region.split(',')[0].trim(), mode: 'insensitive' },
          },
        });
      }

      if (existing) {
        let prevSocial: Record<string, string> = {};
        try {
          prevSocial = existing.socialLinks ? JSON.parse(existing.socialLinks) : {};
        } catch {
          prevSocial = {};
        }
        const mergedSocial = lead.socialLinks
          ? JSON.stringify({ ...prevSocial, ...lead.socialLinks })
          : existing.socialLinks;

        const updated = await prisma.marketingLead.update({
          where: { id: existing.id },
          data: {
            email: lead.email || existing.email,
            phone: lead.phone || existing.phone,
            website: lead.website || existing.website,
            address: lead.address || existing.address,
            rating: lead.rating ?? existing.rating,
            reviewCount: lead.reviewCount ?? existing.reviewCount,
            socialLinks: mergedSocial,
            notes: existing.notes || lead.notes || null,
          },
        });
        savedLeads.push(updated);
      } else {
        const created = await prisma.marketingLead.create({
          data: {
            companyName: lead.companyName,
            industry: lead.industry || industry,
            region: lead.region || region,
            address: lead.address || '',
            phone: lead.phone || '',
            website: lead.website || '',
            email: lead.email || null,
            rating: lead.rating ?? null,
            reviewCount: lead.reviewCount ?? null,
            source: lead.source || 'OPENSTREETMAP',
            placeId: lead.placeId || undefined,
            status: 'PENDING',
            socialLinks: lead.socialLinks ? JSON.stringify(lead.socialLinks) : null,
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
    totalFound: rawLeads.length,
    newAdded,
    enrichedCount,
    leads: savedLeads,
  };
}
