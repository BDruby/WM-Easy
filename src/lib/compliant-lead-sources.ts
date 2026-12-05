/**
 * ArmorTherm Compliant Multi-Source B2B Lead Discovery Sources
 *
 * Strictly compliant open-data & official APIs only:
 * 1. Official Keyed APIs: Google Places API, Serper.dev, SerpApi, Brave Search API
 * 2. Zero-Key Open Data Sources:
 *    - Smart Regional Geocoding (Nominatim boundingbox + metro hub fallback for countries)
 *    - OpenStreetMap Overpass Multi-Mirror Failover + Photon + Nominatim
 *    - GLEIF Official Global Legal Entity Registry (api.gleif.org)
 *    - Bounded Wikidata SPARQL Official Knowledge Graph (<= 4s timeout, non-blocking)
 *
 * Zero unauthorized SERP HTML scraping and zero browser UA spoofing.
 */

import { sanitizeEmail, normalizeDomain, IcpTier } from './lead-ai';

export const APP_USER_AGENT = 'ArmorThermBot/1.0 (+https://www.688299.xyz)';

export interface DiscoveredLead {
  companyName: string;
  industry?: string;
  region?: string;
  address?: string;
  phone?: string;
  website?: string;
  domain?: string | null;
  email?: string;
  rating?: number;
  reviewCount?: number;
  placeId?: string;
  socialLinks?: Record<string, string>;
  source: string;
  notes?: string;
  icpScore?: number;
  icpTier?: IcpTier;
  matchedProducts?: string[];
  aiSummary?: string;
}

export interface RawSearchHit {
  url: string;
  title: string;
  snippet: string;
}

const COUNTRY_METRO_HUBS: Record<string, { hub: string; countryCode: string; lat: number; lon: number }> = {
  uae: { hub: 'Dubai, UAE', countryCode: 'AE', lat: 25.2048, lon: 55.2708 },
  'united arab emirates': { hub: 'Dubai, UAE', countryCode: 'AE', lat: 25.2048, lon: 55.2708 },
  'saudi arabia': { hub: 'Riyadh, Saudi Arabia', countryCode: 'SA', lat: 24.7136, lon: 46.6753 },
  ksa: { hub: 'Riyadh, Saudi Arabia', countryCode: 'SA', lat: 24.7136, lon: 46.6753 },
  qatar: { hub: 'Doha, Qatar', countryCode: 'QA', lat: 25.2854, lon: 51.531 },
  kuwait: { hub: 'Kuwait City, Kuwait', countryCode: 'KW', lat: 29.3759, lon: 47.9774 },
  oman: { hub: 'Muscat, Oman', countryCode: 'OM', lat: 23.588, lon: 58.3829 },
  germany: { hub: 'Frankfurt, Germany', countryCode: 'DE', lat: 50.1109, lon: 8.6821 },
  deutschland: { hub: 'Frankfurt, Germany', countryCode: 'DE', lat: 50.1109, lon: 8.6821 },
  usa: { hub: 'Houston, TX, USA', countryCode: 'US', lat: 29.7604, lon: -95.3698 },
  'united states': { hub: 'Houston, TX, USA', countryCode: 'US', lat: 29.7604, lon: -95.3698 },
  us: { hub: 'Houston, TX, USA', countryCode: 'US', lat: 29.7604, lon: -95.3698 },
  uk: { hub: 'London, UK', countryCode: 'GB', lat: 51.5074, lon: -0.1278 },
  'united kingdom': { hub: 'London, UK', countryCode: 'GB', lat: 51.5074, lon: -0.1278 },
  britain: { hub: 'London, UK', countryCode: 'GB', lat: 51.5074, lon: -0.1278 },
  canada: { hub: 'Toronto, Canada', countryCode: 'CA', lat: 43.6532, lon: -79.3832 },
  australia: { hub: 'Sydney, Australia', countryCode: 'AU', lat: -33.8688, lon: 151.2093 },
  netherlands: { hub: 'Rotterdam, Netherlands', countryCode: 'NL', lat: 51.9244, lon: 4.4777 },
  italy: { hub: 'Milan, Italy', countryCode: 'IT', lat: 45.4642, lon: 9.19 },
  france: { hub: 'Paris, France', countryCode: 'FR', lat: 48.8566, lon: 2.3522 },
  spain: { hub: 'Madrid, Spain', countryCode: 'ES', lat: 40.4168, lon: -3.7038 },
  poland: { hub: 'Warsaw, Poland', countryCode: 'PL', lat: 52.2297, lon: 21.0122 },
  turkey: { hub: 'Istanbul, Turkey', countryCode: 'TR', lat: 41.0082, lon: 28.9784 },
  india: { hub: 'Mumbai, India', countryCode: 'IN', lat: 19.076, lon: 72.8777 },
  singapore: { hub: 'Singapore', countryCode: 'SG', lat: 1.3521, lon: 103.8198 },
  malaysia: { hub: 'Kuala Lumpur, Malaysia', countryCode: 'MY', lat: 3.139, lon: 101.6869 },
  indonesia: { hub: 'Jakarta, Indonesia', countryCode: 'ID', lat: -6.2088, lon: 106.8456 },
  thailand: { hub: 'Bangkok, Thailand', countryCode: 'TH', lat: 13.7563, lon: 100.5018 },
  vietnam: { hub: 'Ho Chi Minh City, Vietnam', countryCode: 'VN', lat: 10.8231, lon: 106.6297 },
  brazil: { hub: 'Sao Paulo, Brazil', countryCode: 'BR', lat: -23.5505, lon: -46.6333 },
  mexico: { hub: 'Monterrey, Mexico', countryCode: 'MX', lat: 25.6866, lon: -100.3161 },
};

const OVERPASS_MIRRORS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
];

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

/**
 * Expand a high-level industry label into effective open-directory query terms.
 */
export function expandIndustryTerms(industry: string): string[] {
  const raw = (industry || '').trim();
  const lower = raw.toLowerCase();
  const terms = new Set<string>();

  if (/hvac|air condition|chiller|duct|mep|cooling/.test(lower)) {
    terms.add('HVAC');
    terms.add('air conditioning');
    terms.add('MEP');
    terms.add('refrigeration');
  }
  if (/cold storage|refrigerat|cold chain/.test(lower)) {
    terms.add('refrigeration');
    terms.add('cold storage');
    terms.add('cooling');
    terms.add('HVAC');
  }
  if (/insulat|glass wool|rock wool|thermal|aerogel|xps/.test(lower)) {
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
    terms.add(raw || 'HVAC');
    terms.add('HVAC');
    terms.add('insulation');
  }

  return Array.from(terms).slice(0, 5);
}

export interface GeoContext {
  lat: number;
  lon: number;
  countryCode?: string;
  resolvedLabel: string;
  bbox: [number, number, number, number]; // [west, south, east, north] for Photon
  tightBox: [number, number, number, number]; // [south, west, north, east] for Overpass
}

function buildClampedBoxes(
  lat: number,
  lon: number,
  nominatimBbox?: [string, string, string, string] | number[]
): {
  bbox: [number, number, number, number];
  tightBox: [number, number, number, number];
} {
  let south = lat - 0.5;
  let north = lat + 0.5;
  let west = lon - 0.5;
  let east = lon + 0.5;

  if (Array.isArray(nominatimBbox) && nominatimBbox.length === 4) {
    const s = Number(nominatimBbox[0]);
    const n = Number(nominatimBbox[1]);
    const w = Number(nominatimBbox[2]);
    const e = Number(nominatimBbox[3]);
    if ([s, n, w, e].every((v) => Number.isFinite(v))) {
      // Clamp Photon bbox to max ±3° around center, Overpass tightBox to max ±0.45° around center
      south = Math.max(s, lat - 3.0);
      north = Math.min(n, lat + 3.0);
      west = Math.max(w, lon - 3.0);
      east = Math.min(e, lon + 3.0);
    }
  }

  const tightHalfLat = Math.min(0.45, Math.max(0.22, (north - south) / 2));
  const tightHalfLon = Math.min(0.45, Math.max(0.22, (east - west) / 2));

  return {
    bbox: [west, south, east, north],
    tightBox: [lat - tightHalfLat, lon - tightHalfLon, lat + tightHalfLat, lon + tightHalfLon],
  };
}

/**
 * Smart Regional Geocoder:
 * - Resolves country-level names to major industrial/commercial metro hubs
 * - Uses Nominatim's returned boundingbox (clamped reasonably) with Photon fallback
 */
export async function geocodeTargetRegion(region: string): Promise<GeoContext | null> {
  const trimmed = (region || '').trim();
  if (!trimmed) return null;

  const lower = trimmed.toLowerCase();
  const metroMatch = COUNTRY_METRO_HUBS[lower];
  if (metroMatch) {
    const boxes = buildClampedBoxes(metroMatch.lat, metroMatch.lon);
    return {
      lat: metroMatch.lat,
      lon: metroMatch.lon,
      countryCode: metroMatch.countryCode,
      resolvedLabel: metroMatch.hub,
      ...boxes,
    };
  }

  const candidates = [trimmed, trimmed.split(',')[0].trim()].filter(Boolean);

  for (const q of candidates) {
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 4500);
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
          const cc = item.address?.country_code
            ? String(item.address.country_code).toUpperCase()
            : undefined;
          const addressType = String(item.addresstype || item.type || '').toLowerCase();

          // If Nominatim matched a whole country, redirect to its commercial metro hub if known
          if (addressType === 'country') {
            const countryKey = String(item.address?.country || q).toLowerCase();
            const hubByCountry =
              COUNTRY_METRO_HUBS[countryKey] ||
              Object.values(COUNTRY_METRO_HUBS).find((h) => h.countryCode === cc);
            if (hubByCountry) {
              const boxes = buildClampedBoxes(hubByCountry.lat, hubByCountry.lon);
              return {
                lat: hubByCountry.lat,
                lon: hubByCountry.lon,
                countryCode: hubByCountry.countryCode,
                resolvedLabel: hubByCountry.hub,
                ...boxes,
              };
            }
          }

          const lat = parseFloat(item.lat);
          const lon = parseFloat(item.lon);
          if (!Number.isNaN(lat) && !Number.isNaN(lon)) {
            const boxes = buildClampedBoxes(lat, lon, item.boundingbox);
            return {
              lat,
              lon,
              countryCode: cc,
              resolvedLabel: q,
              ...boxes,
            };
          }
        }
      }
    } catch {
      // fall through to Photon
    }

    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 4500);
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
          const boxes = buildClampedBoxes(lat, lon, feat.properties?.extent);
          return {
            lat,
            lon,
            countryCode: cc,
            resolvedLabel: q,
            ...boxes,
          };
        }
      }
    } catch {
      // try next candidate
    }
  }

  return null;
}

async function fetchOsmElementTags(
  osmType: string,
  osmId: number | string
): Promise<Record<string, string>> {
  const t = osmType === 'N' ? 'node' : osmType === 'W' ? 'way' : osmType === 'R' ? 'relation' : null;
  if (!t || !osmId) return {};
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 2800);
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
 * Official Google Places API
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

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 10000);
  const res = await fetch(searchUrl, { signal: ctrl.signal });
  clearTimeout(timer);
  if (!res.ok) {
    throw new Error(`Google Places API returned status ${res.status}`);
  }

  const data = await res.json();
  if (data.status !== 'OK' && data.status !== 'ZERO_RESULTS') {
    throw new Error(`Google Places API error: ${data.status} - ${data.error_message || ''}`);
  }

  const results = (data.results || []).slice(0, 15);
  await Promise.allSettled(
    results.map(async (item: any) => {
      const placeId = item.place_id;
      let website = '';
      let phone = '';

      if (placeId) {
        try {
          const dCtrl = new AbortController();
          const dTimer = setTimeout(() => dCtrl.abort(), 4500);
          const detailUrl = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&fields=name,formatted_address,formatted_phone_number,international_phone_number,website,rating,user_ratings_total&key=${apiKey}`;
          const detailRes = await fetch(detailUrl, { signal: dCtrl.signal });
          clearTimeout(dTimer);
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
        } catch {
          // non-fatal
        }
      }

      leads.push({
        companyName: item.name,
        industry,
        region,
        address: item.formatted_address || '',
        phone,
        website,
        domain: normalizeDomain(website),
        rating: item.rating || undefined,
        reviewCount: item.user_ratings_total || undefined,
        placeId: placeId || undefined,
        source: 'GOOGLE_PLACES',
      });
    })
  );

  return leads;
}

/**
 * Official Serper.dev Google Places API
 */
export async function searchSerperPlaces(params: {
  region: string;
  industry: string;
  serperKey: string;
}): Promise<DiscoveredLead[]> {
  const { region, industry, serperKey } = params;
  const leads: DiscoveredLead[] = [];
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 10000);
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
      const website = p.website ? String(p.website) : '';
      leads.push({
        companyName: String(p.title),
        industry: p.category ? String(p.category) : industry,
        region,
        address: p.address ? String(p.address) : region,
        phone: p.phoneNumber ? String(p.phoneNumber) : '',
        website,
        domain: normalizeDomain(website),
        rating: typeof p.rating === 'number' ? p.rating : undefined,
        reviewCount: typeof p.ratingCount === 'number' ? p.ratingCount : undefined,
        placeId: p.cid ? `serper_${p.cid}` : undefined,
        source: 'GOOGLE_PLACES',
      });
    }
  } catch (err) {
    console.warn('[CompliantSources] Serper Places warning:', err);
  }
  return leads;
}

/**
 * Official Serper.dev Web Search API
 */
export async function searchSerperWeb(query: string, serperKey: string): Promise<RawSearchHit[]> {
  const hits: RawSearchHit[] = [];
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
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
    console.warn('[CompliantSources] Serper web search failed:', err);
  }
  return hits;
}

/**
 * Official SerpApi Google Search API
 */
export async function searchSerpApiWeb(query: string, serpApiKey: string): Promise<RawSearchHit[]> {
  const hits: RawSearchHit[] = [];
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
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
    console.warn('[CompliantSources] SerpApi query failed:', err);
  }
  return hits;
}

/**
 * Official Brave Search API
 */
export async function searchBraveWeb(query: string, braveApiKey: string): Promise<RawSearchHit[]> {
  const hits: RawSearchHit[] = [];
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    const url = `https://api.search.brave.com/res/v1/web/search?q=${encodeURIComponent(query)}&count=20`;
    const resp = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'X-Subscription-Token': braveApiKey.trim(),
      },
    });
    clearTimeout(timer);
    if (!resp.ok) return hits;

    const data = await resp.json();
    const results = Array.isArray(data?.web?.results) ? data.web.results : [];
    for (const item of results) {
      if (item?.url && item?.title) {
        hits.push({
          url: String(item.url),
          title: String(item.title),
          snippet: String(item.description || ''),
        });
      }
    }
  } catch (err) {
    console.warn('[CompliantSources] Brave Search API failed:', err);
  }
  return hits;
}

/**
 * Overpass Multi-Mirror Failover with expanded B2B craft/office/shop/industrial tags
 */
async function searchOsmOverpassMultiMirror(
  geo: GeoContext,
  region: string,
  industry: string
): Promise<DiscoveredLead[]> {
  const [south, west, north, east] = geo.tightBox;
  const overpassQuery = `[out:json][timeout:5];
(
  nwr["craft"~"hvac|plumber|metal_construction|roofer|insulation|glaziery|scaffolder|tiler"](${south},${west},${north},${east});
  nwr["office"~"construction|engineering|architect|company|energy_supplier"](${south},${west},${north},${east});
  nwr["shop"~"trade|hardware|building_materials|hvac|doityourself"](${south},${west},${north},${east});
  nwr["industrial"]["name"](${south},${west},${north},${east});
);
out tags center 25;`;

  for (const endpoint of OVERPASS_MIRRORS) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 5000);
      const res = await fetch(endpoint, {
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

      if (!res.ok) continue;
      const text = await res.text();
      if (!text.trim().startsWith('{')) continue;

      const data = JSON.parse(text);
      const elements = Array.isArray(data?.elements) ? data.elements : [];
      const out: DiscoveredLead[] = [];

      for (const el of elements) {
        const tags = el.tags || {};
        const name = String(tags.name || '').trim();
        if (!name || name.length < 2) continue;

        const website = tags.website || tags['contact:website'] || tags.url || '';
        const phone = tags.phone || tags['contact:phone'] || '';
        const email = sanitizeEmail(tags.email || tags['contact:email'] || '') || undefined;
        const fb = tags['contact:facebook'] || tags.facebook || '';
        const linkedin = tags['contact:linkedin'] || tags.linkedin || '';
        const socialLinks: Record<string, string> = {};
        if (fb && fb.includes('facebook.com')) socialLinks.facebook = fb;
        if (linkedin && linkedin.includes('linkedin.com')) socialLinks.linkedin = linkedin;

        const addr =
          [tags['addr:street'], tags['addr:city'] || region].filter(Boolean).join(', ') || region;

        out.push({
          companyName: name,
          industry: tags.craft || tags.office || tags.shop || tags.industrial || industry,
          region,
          address: addr,
          phone,
          website,
          domain: normalizeDomain(website),
          email,
          placeId: `osm_${el.type || 'n'}_${el.id}`,
          socialLinks: Object.keys(socialLinks).length > 0 ? socialLinks : undefined,
          source: 'OPENSTREETMAP',
        });
      }

      if (out.length > 0) return out;
    } catch {
      // try next mirror
    }
  }
  return [];
}

/**
 * Photon B2B POI Search + OSM 0.6 Tag Hydration
 */
async function searchPhotonWithOsmHydration(
  terms: string[],
  geo: GeoContext | null,
  region: string,
  industry: string
): Promise<DiscoveredLead[]> {
  const photonCandidates: Array<{
    name: string;
    osmType: string;
    osmId: number | string;
    address: string;
    osmValue: string;
  }> = [];

  await Promise.allSettled(
    terms.slice(0, 4).map(async (term) => {
      try {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 4500);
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
            !/hvac|air|cool|insulat|mep|contract|engineer|trade|supply|llc|ltd|inc|gmbh|corp/i.test(name)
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

  const uniquePhoton = photonCandidates
    .filter((item, index, arr) => {
      const key = `${item.osmType}_${item.osmId}`;
      return arr.findIndex((x) => `${x.osmType}_${x.osmId}` === key) === index;
    })
    .slice(0, 12);

  const leads: DiscoveredLead[] = [];
  for (let i = 0; i < uniquePhoton.length; i += 6) {
    const slice = uniquePhoton.slice(i, i + 6);
    await Promise.allSettled(
      slice.map(async (item) => {
        const tags = await fetchOsmElementTags(item.osmType, item.osmId);
        const website = tags.website || tags['contact:website'] || tags.url || '';
        const phone = tags.phone || tags['contact:phone'] || '';
        const email = sanitizeEmail(tags.email || tags['contact:email'] || '') || undefined;
        const fbLink = tags['contact:facebook'] || tags.facebook || '';
        const socialLinks: Record<string, string> = {};
        if (fbLink && fbLink.includes('facebook.com')) socialLinks.facebook = fbLink;

        leads.push({
          companyName: item.name,
          industry: tags.craft || tags.office || item.osmValue || industry,
          region,
          address: item.address,
          phone,
          website,
          domain: normalizeDomain(website),
          email,
          placeId: `osm_${item.osmType}_${item.osmId}`,
          socialLinks: Object.keys(socialLinks).length > 0 ? socialLinks : undefined,
          source: 'OPENSTREETMAP',
        });
      })
    );
  }

  return leads;
}

/**
 * GLEIF Global Legal Entity Registry (api.gleif.org)
 */
async function searchGleifRegistry(
  terms: string[],
  geo: GeoContext | null,
  region: string,
  industry: string
): Promise<DiscoveredLead[]> {
  const leads: DiscoveredLead[] = [];
  const searchTerms = terms.slice(0, 2);

  await Promise.allSettled(
    searchTerms.map(async (searchKw) => {
      try {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 4500);
        const ccFilter = geo?.countryCode
          ? `filter[entity.legalAddress.country]=${geo.countryCode}&`
          : '';
        const gleifUrl = `https://api.gleif.org/api/v1/lei-records?${ccFilter}filter[entity.legalName]=${encodeURIComponent(searchKw)}&page[size]=8`;
        const gRes = await fetch(gleifUrl, {
          signal: ctrl.signal,
          headers: { Accept: 'application/vnd.api+json', 'User-Agent': APP_USER_AGENT },
        });
        clearTimeout(timer);
        if (!gRes.ok) return;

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

          leads.push({
            companyName: legalName,
            industry,
            region: addrObj.city ? `${addrObj.city}, ${addrObj.country || ''}`.trim() : region,
            address: addrLine || region,
            placeId: `gleif_${rec.id}`,
            source: 'GLEIF_REGISTRY',
            notes: `GLEIF LEI 官方注册企业 (${rec.id})`,
          });
        }
      } catch {
        // non-fatal
      }
    })
  );

  return leads;
}

/**
 * Bounded Wikidata SPARQL Official Knowledge Graph (<= 4s timeout, non-blocking)
 * Finds enterprises in construction/HVAC/engineering/building materials with official websites (P856).
 */
async function searchWikidataEnterprises(
  geo: GeoContext | null,
  region: string,
  industry: string
): Promise<DiscoveredLead[]> {
  const leads: DiscoveredLead[] = [];
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 4000);

    const countryClause = geo?.countryCode
      ? `?country wdt:P297 "${geo.countryCode}" . ?item wdt:P17 ?country .`
      : '';

    const sparql = `
SELECT DISTINCT ?item ?itemLabel ?website WHERE {
  ?item wdt:P31/wdt:P279* wd:Q4830453 ;
        wdt:P856 ?website .
  ${countryClause}
  ?item wdt:P452 ?ind .
  VALUES ?ind { wd:Q3875186 wd:Q179872 wd:Q18603729 wd:Q1151067 wd:Q8148 wd:Q185957 }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
LIMIT 12`.trim();

    const url = `https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(sparql)}`;
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: {
        Accept: 'application/sparql-results+json',
        'User-Agent': APP_USER_AGENT,
      },
    });
    clearTimeout(timer);
    if (!res.ok) return leads;

    const data = await res.json();
    const bindings = Array.isArray(data?.results?.bindings) ? data.results.bindings : [];
    for (const row of bindings) {
      const name = String(row?.itemLabel?.value || '').trim();
      const website = String(row?.website?.value || '').trim();
      const itemUri = String(row?.item?.value || '');
      const qid = itemUri.split('/').pop() || '';
      if (!name || /^Q\d+$/.test(name) || !website) continue;

      leads.push({
        companyName: name,
        industry,
        region,
        address: region,
        website,
        domain: normalizeDomain(website),
        placeId: qid ? `wikidata_${qid}` : undefined,
        source: 'WIKIDATA_KG',
        notes: 'Wikidata 开放企业知识图谱验证官网',
      });
    }
  } catch {
    // non-blocking 4s cap
  }
  return leads;
}

/**
 * Orchestrate all zero-key compliant open-data sources within a bounded discovery budget.
 */
export async function searchCompliantOpenDirectories(params: {
  region: string;
  industry: string;
  maxLeads?: number;
}): Promise<{
  leads: DiscoveredLead[];
  sourcesUsed: string[];
}> {
  const { region, industry, maxLeads = 25 } = params;
  const terms = expandIndustryTerms(industry);
  const geo = await geocodeTargetRegion(region);
  const resolvedRegion = geo?.resolvedLabel || region;

  const sourcesUsed = new Set<string>();
  const combined: DiscoveredLead[] = [];

  const tasks: Array<Promise<void>> = [
    searchPhotonWithOsmHydration(terms, geo, resolvedRegion, industry).then((res) => {
      if (res.length > 0) {
        sourcesUsed.add('PHOTON_OSM');
        combined.push(...res);
      }
    }),
    searchGleifRegistry(terms, geo, resolvedRegion, industry).then((res) => {
      if (res.length > 0) {
        sourcesUsed.add('GLEIF_REGISTRY');
        combined.push(...res);
      }
    }),
    searchWikidataEnterprises(geo, resolvedRegion, industry).then((res) => {
      if (res.length > 0) {
        sourcesUsed.add('WIKIDATA_KG');
        combined.push(...res);
      }
    }),
  ];

  if (geo) {
    tasks.push(
      searchOsmOverpassMultiMirror(geo, resolvedRegion, industry).then((res) => {
        if (res.length > 0) {
          sourcesUsed.add('OSM_OVERPASS');
          combined.push(...res);
        }
      })
    );
  }

  await Promise.allSettled(tasks);

  // Deduplicate quickly by normalized companyName before returning
  const seen = new Set<string>();
  const unique: DiscoveredLead[] = [];
  for (const item of combined) {
    const key = (item.companyName || '').trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    unique.push(item);
    if (unique.length >= maxLeads) break;
  }

  return {
    leads: unique,
    sourcesUsed: Array.from(sourcesUsed),
  };
}
