/**
 * Lead Generation & Google Maps / Places Lead Scraper with Website Email Enrichment
 * 
 * Capabilities:
 * 1. Mode A: Google Places API (High precision, returns official website, phone, address, rating)
 * 2. Mode B: OpenStreetMap / Nominatim & Public Business Directory (Free mode without API key)
 * 3. Deep Website Email Enrichment: Visits discovered company websites, crawls /contact & /about,
 *    extracts validated corporate emails (sales@, info@, contact@) and social links.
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
}

// Regex to extract emails from webpage HTML & text
const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/gi;

// Junk email domains and extensions to filter out
const JUNK_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.gif', '.svg', '.webp', '.css', '.js', '.woff', '.woff2'];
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
  'w3.org'
];

/**
 * Clean & validate an extracted email address
 */
export function sanitizeEmail(email: string): string | null {
  if (!email) return null;
  const clean = email.trim().toLowerCase().replace(/^mailto:/i, '').split('?')[0];

  // Must match basic format
  if (!/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(clean)) {
    return null;
  }

  // Check junk extensions
  for (const ext of JUNK_EXTENSIONS) {
    if (clean.endsWith(ext)) return null;
  }

  // Check junk domains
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
  if (prefix.includes('sales') || prefix.includes('estimating') || prefix.includes('quote') || prefix.includes('bid')) return 100;
  if (prefix.includes('info') || prefix.includes('contact') || prefix.includes('inquiry') || prefix.includes('office')) return 90;
  if (prefix.includes('hello') || prefix.includes('support') || prefix.includes('admin') || prefix.includes('team')) return 80;
  if (prefix.includes('noreply') || prefix.includes('no-reply') || prefix.includes('donotreply')) return 10;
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

  const fetchPage = async (url: string, timeoutMs = 7000): Promise<string | null> => {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);

      const resp = await fetch(url, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
        },
        redirect: 'follow',
      });
      clearTimeout(timer);

      if (!resp.ok) return null;
      const html = await resp.text();
      return html;
    } catch {
      return null;
    }
  };

  // 1. Fetch homepage
  const homeHtml = await fetchPage(normalizedUrl);
  if (!homeHtml) {
    return result;
  }

  // Extract from homepage
  extractDataFromHtml(homeHtml, normalizedUrl, collectedEmails, result);

  // 2. Discover Contact / About subpages from links
  const contactUrls = discoverSubpageUrls(homeHtml, normalizedUrl);

  // Crawl up to 2 promising contact pages
  for (const contactUrl of contactUrls.slice(0, 2)) {
    const subHtml = await fetchPage(contactUrl, 5000);
    if (subHtml) {
      extractDataFromHtml(subHtml, contactUrl, collectedEmails, result);
    }
  }

  // Rank and pick the best email
  const emailList = Array.from(collectedEmails);
  result.allEmails = emailList;
  if (emailList.length > 0) {
    emailList.sort((a, b) => scoreEmail(b) - scoreEmail(a));
    result.email = emailList[0];
  }

  return result;
}

/**
 * Helper to discover contact page URLs in HTML
 */
function discoverSubpageUrls(html: string, baseUrl: string): string[] {
  const discovered: string[] = [];
  try {
    const baseObj = new URL(baseUrl);
    // Match href attributes
    const hrefRegex = /href=["']([^"']+)["']/gi;
    let match;
    while ((match = hrefRegex.exec(html)) !== null) {
      const href = match[1];
      if (/contact|about|touch|reach-us|reach_us|support|team/i.test(href)) {
        try {
          const resolved = new URL(href, baseObj.origin).href;
          if (resolved.startsWith(baseObj.origin) && !discovered.includes(resolved) && resolved !== baseUrl) {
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

/**
 * Extract emails, phones, and social links from HTML
 */
function extractDataFromHtml(
  html: string,
  _currentUrl: string,
  collectedEmails: Set<string>,
  result: { phone?: string; socialLinks: Record<string, string> }
) {
  // 1. Look for mailto: links
  const mailtoRegex = /mailto:([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/gi;
  let match;
  while ((match = mailtoRegex.exec(html)) !== null) {
    const valid = sanitizeEmail(match[1]);
    if (valid) collectedEmails.add(valid);
  }

  // 2. Look for regex emails in body
  const allEmailMatches = html.match(EMAIL_REGEX);
  if (allEmailMatches) {
    for (const raw of allEmailMatches) {
      const valid = sanitizeEmail(raw);
      if (valid) collectedEmails.add(valid);
    }
  }

  // 3. Extract phone if not found yet
  if (!result.phone) {
    const telMatch = /href=["']tel:([^"']+)["']/i.exec(html);
    if (telMatch && telMatch[1]) {
      result.phone = telMatch[1].replace(/[^\d+()-\s]/g, '').trim();
    } else {
      // US or International phone regex (e.g. (949) 123-4567 or +1-949-123-4567)
      const phoneRegex = /(?:\+?1[-.\s]?)?\(?[2-9]\d{2}\)?[-.\s]?\d{3}[-.\s]?\d{4}/;
      const bodyPhoneMatch = phoneRegex.exec(html);
      if (bodyPhoneMatch) {
        result.phone = bodyPhoneMatch[0].trim();
      }
    }
  }

  // 4. Extract Social Links (LinkedIn, Facebook, Instagram, Twitter/X)
  const socialRegex = /href=["'](https?:\/\/(?:www\.)?(linkedin\.com\/(?:company|in)\/[^"'\s]+|facebook\.com\/[^"'\s]+|instagram\.com\/[^"'\s]+|twitter\.com\/[^"'\s]+|x\.com\/[^"'\s]+))["']/gi;
  let socialMatch;
  while ((socialMatch = socialRegex.exec(html)) !== null) {
    const link = socialMatch[1];
    if (link.includes('linkedin.com')) result.socialLinks.linkedin = link;
    else if (link.includes('facebook.com')) result.socialLinks.facebook = link;
    else if (link.includes('instagram.com')) result.socialLinks.instagram = link;
    else if (link.includes('twitter.com') || link.includes('x.com')) result.socialLinks.twitter = link;
  }
}

/**
 * Search Google Places API (Mode 1: Official & High Accuracy)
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

  // Fetch Place Details for top results to get website and phone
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
            phone = detailData.result.formatted_phone_number || detailData.result.international_phone_number || '';
          }
        }
      } catch (err) {
        console.warn(`[Google Places] Detail fetch failed for placeId ${placeId}:`, err);
      }
    }

    leads.push({
      companyName: item.name,
      industry: industry,
      region: region,
      address: item.formatted_address || '',
      phone: phone,
      website: website,
      rating: item.rating || undefined,
      reviewCount: item.user_ratings_total || undefined,
      placeId: placeId || undefined,
      source: 'GOOGLE_PLACES',
    });
  }

  return leads;
}

/**
 * Free Mode: OpenStreetMap / Nominatim & Public Business Directory
 * No Google API Key required!
 */
export async function searchFreeOpenDirectory(params: {
  region: string;
  industry: string;
}): Promise<DiscoveredLead[]> {
  const { region, industry } = params;
  const leads: DiscoveredLead[] = [];

  try {
    // 1. Geocode the region with Nominatim to get bounding coordinates
    const geoUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(region)}&format=json&limit=1`;
    const geoRes = await fetch(geoUrl, {
      headers: { 'User-Agent': 'ArmorTherm-LeadGen-Agent/1.0 (info@armortherm.com)' },
    });

    let bbox: [number, number, number, number] | null = null;
    if (geoRes.ok) {
      const geoData = await geoRes.json();
      if (geoData && geoData.length > 0) {
        const item = geoData[0];
        if (item.boundingbox) {
          // [south, north, west, east]
          bbox = [
            parseFloat(item.boundingbox[0]),
            parseFloat(item.boundingbox[2]),
            parseFloat(item.boundingbox[1]),
            parseFloat(item.boundingbox[3]),
          ];
        }
      }
    }

    // 2. Query Overpass API for craft, office, building, commercial or company
    if (bbox) {
      const [south, west, north, east] = bbox;
      const overpassQuery = `
        [out:json][timeout:15];
        (
          node["name"]["craft"](${south},${west},${north},${east});
          node["name"]["office"](${south},${west},${north},${east});
          node["name"]["industrial"](${south},${west},${north},${east});
          node["name"]["commercial"](${south},${west},${north},${east});
          way["name"]["craft"](${south},${west},${north},${east});
          way["name"]["office"](${south},${west},${north},${east});
        );
        out body 25;
      `;

      const overpassRes = await fetch('https://overpass-api.de/api/interpreter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `data=${encodeURIComponent(overpassQuery)}`,
      });

      if (overpassRes.ok) {
        const overpassData = await overpassRes.json();
        const elements = overpassData.elements || [];

        for (const el of elements) {
          const tags = el.tags || {};
          const name = tags.name;
          if (!name) continue;

          const website = tags.website || tags['contact:website'] || tags.url || '';
          const phone = tags.phone || tags['contact:phone'] || '';
          const street = tags['addr:street'] ? `${tags['addr:housenumber'] || ''} ${tags['addr:street']}` : '';
          const city = tags['addr:city'] || region;
          const address = [street, city].filter(Boolean).join(', ') || region;

          leads.push({
            companyName: name,
            industry: tags.craft || tags.office || tags.trade || industry,
            region: region,
            address: address,
            phone: phone,
            website: website,
            placeId: `osm_${el.id}`,
            source: 'OPENSTREETMAP',
          });

          if (leads.length >= 20) break;
        }
      }
    }
  } catch (err) {
    console.warn('[OpenDirectory] Failed to query OSM:', err);
  }

  // If OSM returned few or no results, query public web index fallback
  if (leads.length < 5) {
    try {
      const publicSearchUrl = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(`${industry} company ${region} official website`)}`;
      const searchRes = await fetch(publicSearchUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36',
        },
      });

      if (searchRes.ok) {
        const text = await searchRes.text();
        const linkRegex = /<a class="result__url" href="([^"]+)"[^>]*>([^<]+)<\/a>/gi;
        let match;
        let count = 0;

        while ((match = linkRegex.exec(text)) !== null && count < 10) {
          let url = match[1].trim();
          if (url.includes('uddg=')) {
            const uddg = new URL('https:' + url).searchParams.get('uddg');
            if (uddg) url = decodeURIComponent(uddg);
          }

          if (url.startsWith('http') && !url.includes('duckduckgo.com') && !url.includes('yelp.com') && !url.includes('facebook.com')) {
            try {
              const urlObj = new URL(url);
              const domainName = urlObj.hostname.replace(/^www\./, '');
              const cleanTitle = domainName.split('.')[0].replace(/[-_]/g, ' ').toUpperCase();

              leads.push({
                companyName: `${cleanTitle} (${industry})`,
                industry: industry,
                region: region,
                address: `${region}, United States`,
                website: `${urlObj.protocol}//${urlObj.hostname}`,
                placeId: `web_${Buffer.from(urlObj.hostname).toString('hex').slice(0, 16)}`,
                source: 'PUBLIC_SEARCH',
              });
              count++;
            } catch {
              // Ignore
            }
          }
        }
      }
    } catch (err) {
      console.warn('[PublicSearch] Fallback failed:', err);
    }
  }

  return leads;
}

/**
 * Main Crawler Orchestrator:
 * Search places -> Enrich websites for emails -> Save into PostgreSQL database
 */
export async function executeLeadScrape(params: {
  region: string;
  industry: string;
  apiKey?: string;
  enrichEmails?: boolean;
}): Promise<{
  totalFound: number;
  newAdded: number;
  enrichedCount: number;
  leads: any[];
}> {
  const { region, industry, apiKey, enrichEmails = true } = params;

  let rawLeads: DiscoveredLead[] = [];

  // Step 1: Discover places
  if (apiKey && apiKey.trim().length > 10) {
    try {
      rawLeads = await searchGooglePlacesAPI({
        region,
        industry,
        apiKey: apiKey.trim(),
      });
    } catch (err) {
      console.warn('[LeadScraper] Google Places API failed, falling back to Free Open Directory:', err);
      rawLeads = await searchFreeOpenDirectory({ region, industry });
    }
  } else {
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

  // Step 2: Enrich with company website emails concurrently (in small batches to prevent timeout)
  let enrichedCount = 0;
  if (enrichEmails) {
    const batchSize = 3;
    for (let i = 0; i < rawLeads.length; i += batchSize) {
      const batch = rawLeads.slice(i, i + batchSize);
      await Promise.all(
        batch.map(async (lead) => {
          if (lead.website) {
            try {
              const enrichment = await enrichLeadWithWebsite(lead.website);
              if (enrichment.email) {
                lead.email = enrichment.email;
                enrichedCount++;
              }
              if (!lead.phone && enrichment.phone) {
                lead.phone = enrichment.phone;
              }
              if (Object.keys(enrichment.socialLinks).length > 0) {
                lead.socialLinks = enrichment.socialLinks;
              }
            } catch (err) {
              console.warn(`[LeadScraper] Failed to enrich website ${lead.website}:`, err);
            }
          }
        })
      );
    }
  }

  // Step 3: Save to Database (Upsert based on placeId or companyName+region)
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
            companyName: lead.companyName,
            region: lead.region,
          },
        });
      }

      if (existing) {
        const updated = await prisma.marketingLead.update({
          where: { id: existing.id },
          data: {
            email: lead.email || existing.email,
            phone: lead.phone || existing.phone,
            website: lead.website || existing.website,
            address: lead.address || existing.address,
            rating: lead.rating ?? existing.rating,
            reviewCount: lead.reviewCount ?? existing.reviewCount,
            socialLinks: lead.socialLinks ? JSON.stringify(lead.socialLinks) : existing.socialLinks,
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
            source: lead.source || 'GOOGLE_PLACES',
            placeId: lead.placeId || undefined,
            status: 'PENDING',
            socialLinks: lead.socialLinks ? JSON.stringify(lead.socialLinks) : null,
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
