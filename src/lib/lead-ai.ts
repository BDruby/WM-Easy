/**
 * ArmorTherm Lead AI Cleaning, Deduplication & ICP Qualification Engine
 */

import { getAllSettings } from './settings';
import { parseAiJsonSafely } from './ai';

export type IcpTier = 'HIGH' | 'MEDIUM' | 'LOW';

export interface QualifyLeadInput {
  leadId?: string;
  companyName: string;
  industry?: string | null;
  region?: string | null;
  address?: string | null;
  website?: string | null;
  domain?: string | null;
  email?: string | null;
  phone?: string | null;
  bio?: string | null;
  notes?: string | null;
  source?: string | null;
}

export interface LeadQualificationResult {
  leadId?: string;
  icpScore: number;
  icpTier: IcpTier;
  matchedProducts: string[];
  qualificationReason: string;
  usedAi: boolean;
}

const JUNK_EMAIL_EXTENSIONS = [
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
  '.pdf',
];

const JUNK_EMAIL_DOMAINS = new Set([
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
  'facebook.com',
  'wikidata.org',
]);

const SOCIAL_HOST_BLACKLIST = new Set([
  'facebook.com',
  'fb.com',
  'm.facebook.com',
  'linkedin.com',
  'instagram.com',
  'twitter.com',
  'x.com',
  'youtube.com',
  'wa.me',
  't.me',
  'google.com',
  'maps.google.com',
  'openstreetmap.org',
  'wikidata.org',
]);

/**
 * Clean & validate an extracted email address.
 */
export function sanitizeEmail(email?: string | null): string | null {
  if (!email) return null;
  const clean = email
    .trim()
    .toLowerCase()
    .replace(/^mailto:/i, '')
    .split('?')[0]
    .replace(/[,;>)]+$/, '');

  if (!/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(clean)) {
    return null;
  }

  for (const ext of JUNK_EMAIL_EXTENSIONS) {
    if (clean.endsWith(ext)) return null;
  }

  const domain = clean.split('@')[1];
  if (!domain || JUNK_EMAIL_DOMAINS.has(domain)) {
    return null;
  }

  return clean;
}

/**
 * Normalize a corporate website URL into a clean root domain (e.g. "milanmep.it").
 * Returns null for invalid URLs or generic social media hosts.
 */
export function normalizeDomain(rawUrl?: string | null): string | null {
  if (!rawUrl || !rawUrl.trim()) return null;
  let candidate = rawUrl.trim();
  if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(candidate)) {
    candidate = `https://${candidate}`;
  }
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    let host = parsed.hostname.toLowerCase().replace(/^www\./, '').trim();
    if (!host || !host.includes('.') || host.length < 4) return null;
    if (SOCIAL_HOST_BLACKLIST.has(host)) return null;
    for (const s of Array.from(SOCIAL_HOST_BLACKLIST)) {
      if (host.endsWith(`.${s}`)) return null;
    }
    return host;
  } catch {
    return null;
  }
}

export function normalizeWebsiteUrl(rawUrl?: string | null): string {
  if (!rawUrl || !rawUrl.trim()) return '';
  let candidate = rawUrl.trim();
  if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(candidate)) {
    candidate = `https://${candidate}`;
  }
  try {
    const u = new URL(candidate);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return '';
    if (!u.hostname.includes('.')) return '';
    return u.toString();
  } catch {
    return '';
  }
}

export function normalizePhone(rawPhone?: string | null): string {
  if (!rawPhone) return '';
  const cleaned = rawPhone.replace(/[^\d+()-\s]/g, '').trim();
  const digits = cleaned.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 16) return '';
  return cleaned;
}

/**
 * Deterministic ICP fit scorer (0-100) tailored to ArmorTherm's flagship insulation catalog.
 */
export function computeHeuristicIcpProfile(input: {
  companyName?: string | null;
  industry?: string | null;
  region?: string | null;
  bio?: string | null;
  email?: string | null;
  phone?: string | null;
  website?: string | null;
}): {
  icpScore: number;
  icpTier: IcpTier;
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

  let score = 46;
  const matchedProducts: string[] = [];

  if (/hvac|air condition|chiller|duct|refrigerat|cold chain|cold room|cold storage|mep|cooling/.test(haystack)) {
    score += 22;
    matchedProducts.push('Class 0 Closed-Cell Elastomeric Rubber Foam');
  }
  if (/insulat|glass wool|rock wool|mineral wool|building material|construction|facade|curtain wall|steel structure|drywall|roofing|contractor|builder/.test(haystack)) {
    score += 18;
    matchedProducts.push('Euroclass A1 Glass Wool & Curtain Wall Rock Wool');
  }
  if (/xps|polystyrene|underfloor|flooring|roof slab|cold warehouse/.test(haystack)) {
    score += 14;
    matchedProducts.push('Non-Combustible Class B1 & Double-Slotted XPS');
  }
  if (/acoustic|soundproof|studio|cinema|auditorium|interior|ceiling|fit-out/.test(haystack)) {
    score += 15;
    matchedProducts.push('NRC 0.95 Acoustic Soundproofing Panels');
  }
  if (/valve|steam|boiler|petrochemical|refinery|industrial pipe|thermal oil|epc|plant|power|energy|aerogel|cryogenic/.test(haystack)) {
    score += 22;
    matchedProducts.push('Custom Removable Valve Jackets & Silica Aerogel Blanket');
  }
  if (/distributor|wholesale|supplier|trading|import|supply|hardware|engineering/.test(haystack)) {
    score += 10;
  }

  // Contactability & corporate identity bonus
  if (input.email) score += 9;
  if (input.phone) score += 5;
  if (input.website) score += 6;

  const clamped = Math.max(25, Math.min(98, score));
  const icpTier: IcpTier = clamped >= 75 ? 'HIGH' : clamped >= 55 ? 'MEDIUM' : 'LOW';

  if (matchedProducts.length === 0) {
    matchedProducts.push(
      'Euroclass A1 Glass Wool Blanket',
      'Class 0 Closed-Cell Elastomeric Rubber Foam'
    );
  }

  const regionText = input.region ? ` in ${input.region}` : '';
  const qualificationReason =
    icpTier === 'HIGH'
      ? `Strong B2B buyer/contractor profile${regionText} aligned with ${matchedProducts[0]}.`
      : icpTier === 'MEDIUM'
        ? `Relevant engineering/trade profile${regionText} suitable for ArmorTherm factory catalog & sample outreach.`
        : `General trade profile${regionText}; verify active insulation procurement scope via introductory outreach.`;

  return {
    icpScore: clamped,
    icpTier,
    matchedProducts: Array.from(new Set(matchedProducts)).slice(0, 3),
    qualificationReason,
  };
}

/**
 * Batch ICP Qualification (LLM-assisted when configured, deterministic heuristic fallback).
 */
export async function qualifyLeadBatch(
  leads: QualifyLeadInput[],
  context?: { region?: string; industry?: string }
): Promise<LeadQualificationResult[]> {
  if (!Array.isArray(leads) || leads.length === 0) return [];

  const heuristics = leads.map((lead) =>
    computeHeuristicIcpProfile({
      companyName: lead.companyName,
      industry: lead.industry || context?.industry,
      region: lead.region || context?.region,
      bio: `${lead.bio || ''} ${lead.notes || ''} ${lead.address || ''}`,
      email: lead.email,
      phone: lead.phone,
      website: lead.website,
    })
  );

  let apiKey = '';
  let baseUrl = 'https://api.openai.com/v1';
  let model = 'gpt-4o';
  try {
    const settings = await getAllSettings();
    apiKey = settings.openaiApiKey || '';
    baseUrl = (settings.openaiBaseUrl || 'https://api.openai.com/v1').replace(/\/+$/, '');
    model = settings.openaiModel || 'gpt-4o';
  } catch {
    apiKey = '';
  }

  if (!apiKey) {
    return leads.map((lead, idx) => ({
      leadId: lead.leadId,
      icpScore: heuristics[idx].icpScore,
      icpTier: heuristics[idx].icpTier,
      matchedProducts: heuristics[idx].matchedProducts,
      qualificationReason: heuristics[idx].qualificationReason,
      usedAi: false,
    }));
  }

  const results: LeadQualificationResult[] = leads.map((lead, idx) => ({
    leadId: lead.leadId,
    icpScore: heuristics[idx].icpScore,
    icpTier: heuristics[idx].icpTier,
    matchedProducts: heuristics[idx].matchedProducts,
    qualificationReason: heuristics[idx].qualificationReason,
    usedAi: false,
  }));

  // Process up to 20 leads in one fast LLM call so latency stays well inside gateway limits
  const chunk = leads.slice(0, 20);
  const systemPrompt = `You are a Senior B2B Export Qualification Analyst for ArmorTherm (www.688299.xyz), a factory-direct thermal insulation manufacturer.
Catalog pillars:
1. Custom Removable Valve & Flange Insulation Jackets (high-margin steam/oil & gas/EPC)
2. Hydrophobic Silica Aerogel Thermal Insulation Blanket (cryogenic & high-temp)
3. Class 0 / Class 1 / Cryogenic / Foil-Clad Elastomeric Rubber Foam (HVAC/R, chilled water, cold storage)
4. Euroclass A1 Glass Wool Blanket/Board/Pipe & Curtain Wall Fireproof Rock Wool Panel (steel structure, facade, MEP)
5. Non-Combustible Class B1 & Double-Slotted XPS Boards (underfloor heating, building envelope)

Evaluate each prospect and return STRICT JSON:
{
  "results": [
    {
      "index": 0,
      "icpScore": 84,
      "matchedProducts": ["Product A", "Product B"],
      "qualificationReason": "One crisp B2B engineering/procurement fit sentence."
    }
  ]
}`;

  const compactInput = chunk.map((l, index) => ({
    index,
    companyName: l.companyName,
    industry: l.industry || context?.industry || '',
    region: l.region || context?.region || '',
    website: l.website || '',
    hasEmail: Boolean(l.email),
    hasPhone: Boolean(l.phone),
    notes: (l.bio || l.notes || l.address || '').slice(0, 180),
  }));

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 14000);
    const resp = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: JSON.stringify(compactInput) },
        ],
        temperature: 0.25,
        response_format: { type: 'json_object' },
      }),
    });
    clearTimeout(timer);

    if (resp.ok) {
      const data = await resp.json();
      const raw = data.choices?.[0]?.message?.content || '{}';
      const parsed = parseAiJsonSafely(raw);
      const aiItems: any[] = Array.isArray(parsed?.results) ? parsed.results : [];
      for (const item of aiItems) {
        const idx = typeof item?.index === 'number' ? item.index : -1;
        if (idx < 0 || idx >= chunk.length) continue;
        const rawScore = Number(item.icpScore);
        const icpScore = Number.isFinite(rawScore)
          ? Math.max(15, Math.min(99, Math.round(rawScore)))
          : heuristics[idx].icpScore;
        const icpTier: IcpTier =
          icpScore >= 75 ? 'HIGH' : icpScore >= 55 ? 'MEDIUM' : 'LOW';
        const matchedProducts =
          Array.isArray(item.matchedProducts) && item.matchedProducts.length > 0
            ? item.matchedProducts.map((p: any) => String(p)).slice(0, 3)
            : heuristics[idx].matchedProducts;
        const qualificationReason = item.qualificationReason
          ? String(item.qualificationReason).slice(0, 320)
          : heuristics[idx].qualificationReason;

        results[idx] = {
          leadId: chunk[idx].leadId,
          icpScore,
          icpTier,
          matchedProducts,
          qualificationReason,
          usedAi: true,
        };
      }
    }
  } catch (err) {
    console.warn('[LeadAI] LLM batch qualification fallback to heuristic:', err);
  }

  return results;
}

export interface CleanableLead {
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

/**
 * Clean, normalize, deduplicate across (placeId / domain / email / companyName+region),
 * and run ICP qualification on discovered leads.
 */
export async function cleanAndQualifyLeads<T extends CleanableLead>(
  rawLeads: T[],
  context?: { region?: string; industry?: string }
): Promise<T[]> {
  if (!Array.isArray(rawLeads) || rawLeads.length === 0) return [];

  const deduped: T[] = [];
  const byPlaceId = new Map<string, number>();
  const byDomain = new Map<string, number>();
  const byEmail = new Map<string, number>();
  const byNameRegion = new Map<string, number>();

  const regionToken = (context?.region || '').split(',')[0].trim().toLowerCase();

  for (const item of rawLeads) {
    const cleanName = (item.companyName || '').replace(/\s+/g, ' ').trim();
    if (!cleanName || cleanName.length < 2) continue;

    const cleanWebsite = normalizeWebsiteUrl(item.website);
    const domain = item.domain || normalizeDomain(cleanWebsite) || null;
    const cleanEmail = sanitizeEmail(item.email) || undefined;
    const cleanPhone = normalizePhone(item.phone) || undefined;
    const leadRegion = (item.region || context?.region || '').trim();
    const leadRegionFirst = leadRegion.split(',')[0].trim().toLowerCase() || regionToken;
    const normNameKey = `${cleanName
      .toLowerCase()
      .replace(/[^a-z0-9\u4e00-\u9fa5]/g, '')}|${leadRegionFirst}`;

    let existingIdx: number | undefined;
    if (item.placeId && byPlaceId.has(item.placeId)) {
      existingIdx = byPlaceId.get(item.placeId);
    } else if (domain && byDomain.has(domain)) {
      existingIdx = byDomain.get(domain);
    } else if (cleanEmail && byEmail.has(cleanEmail)) {
      existingIdx = byEmail.get(cleanEmail);
    } else if (byNameRegion.has(normNameKey)) {
      existingIdx = byNameRegion.get(normNameKey);
    }

    if (existingIdx !== undefined) {
      // Merge non-empty contact fields into existing deduped record
      const target = deduped[existingIdx];
      if (!target.website && cleanWebsite) target.website = cleanWebsite;
      if (!target.domain && domain) target.domain = domain;
      if (!target.email && cleanEmail) target.email = cleanEmail;
      if (!target.phone && cleanPhone) target.phone = cleanPhone;
      if (!target.address && item.address) target.address = item.address;
      if (item.socialLinks) {
        target.socialLinks = {
          ...(target.socialLinks || {}),
          ...item.socialLinks,
        };
      }
      continue;
    }

    const normalizedLead: T = {
      ...item,
      companyName: cleanName,
      region: leadRegion || context?.region || '',
      website: cleanWebsite,
      domain,
      email: cleanEmail,
      phone: cleanPhone,
    };

    const idx = deduped.length;
    deduped.push(normalizedLead);
    if (item.placeId) byPlaceId.set(item.placeId, idx);
    if (domain) byDomain.set(domain, idx);
    if (cleanEmail) byEmail.set(cleanEmail, idx);
    byNameRegion.set(normNameKey, idx);
  }

  const qualifications = await qualifyLeadBatch(
    deduped.map((l) => ({
      companyName: l.companyName,
      industry: l.industry || context?.industry,
      region: l.region || context?.region,
      address: l.address,
      website: l.website,
      domain: l.domain,
      email: l.email,
      phone: l.phone,
      notes: l.notes,
      source: l.source,
    })),
    context
  );

  for (let i = 0; i < deduped.length; i++) {
    const q = qualifications[i];
    if (q) {
      deduped[i].icpScore = q.icpScore;
      deduped[i].icpTier = q.icpTier;
      deduped[i].matchedProducts = q.matchedProducts;
      deduped[i].aiSummary = q.qualificationReason;
    }
  }

  deduped.sort((a, b) => (b.icpScore || 0) - (a.icpScore || 0));
  return deduped;
}
