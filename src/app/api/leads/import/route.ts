import { NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import {
  authorizeAdminOrExtension,
  extensionJsonResponse,
  extensionOptionsResponse,
} from '@/lib/extension-auth';
import {
  buildMessengerUrl,
  computeHeuristicIcpProfile,
  normalizeFacebookPageUrl,
  parseSocialMeta,
  LeadSocialMeta,
} from '@/lib/fb-lead-engine';
import { enrichLeadWithWebsite, sanitizeEmail } from '@/lib/lead-scraper';
import { normalizeDomain } from '@/lib/lead-ai';

export async function OPTIONS(req: NextRequest) {
  return extensionOptionsResponse(req);
}

/**
 * GET /api/leads/import?fbUrl=...&companyName=...
 * Instant duplicate lookup for Chrome Extension SidePanel before importing.
 */
export async function GET(req: NextRequest) {
  const auth = await authorizeAdminOrExtension(req);
  if (!auth.authorized) {
    return extensionJsonResponse(req, { error: 'Unauthorized. Check your ArmorTherm Extension Token.' }, 401);
  }

  const { searchParams } = new URL(req.url);
  const fbUrl = searchParams.get('fbUrl') || '';
  const companyName = (searchParams.get('companyName') || '').trim();

  try {
    const { placeId, canonicalUrl } = normalizeFacebookPageUrl(fbUrl);
    let existing = null;

    if (placeId) {
      existing = await prisma.marketingLead.findUnique({ where: { placeId } });
    }
    if (!existing && canonicalUrl) {
      existing = await prisma.marketingLead.findFirst({
        where: { socialLinks: { contains: canonicalUrl } },
      });
    }
    if (!existing && companyName.length >= 2) {
      existing = await prisma.marketingLead.findFirst({
        where: { companyName: { equals: companyName, mode: 'insensitive' } },
      });
    }

    return extensionJsonResponse(req, {
      success: true,
      exists: Boolean(existing),
      lead: existing,
      socialMeta: existing ? parseSocialMeta(existing.socialLinks) : null,
    });
  } catch (error: any) {
    return extensionJsonResponse(req, { error: error.message || 'Lookup failed' }, 500);
  }
}

/**
 * POST /api/leads/import
 * Imports or updates a Facebook B2B prospect captured via Chrome SidePanel Copilot (Engine C).
 */
export async function POST(req: NextRequest) {
  const auth = await authorizeAdminOrExtension(req);
  if (!auth.authorized) {
    return extensionJsonResponse(req, { error: 'Unauthorized. Check your ArmorTherm Extension Token.' }, 401);
  }

  try {
    const body = await req.json();
    const {
      companyName,
      industry,
      region,
      address,
      phone,
      whatsapp,
      website,
      email,
      facebookUrl,
      bio,
      recentPost,
      pageCategory,
      enrichFromWebsite = true,
      source = 'FACEBOOK_EXTENSION',
    } = body;

    if (!companyName || !String(companyName).trim()) {
      return extensionJsonResponse(req, { error: 'Company / Page name is required.' }, 400);
    }

    const cleanName = String(companyName).trim();
    const { canonicalUrl, placeId } = normalizeFacebookPageUrl(facebookUrl);
    let resolvedEmail = sanitizeEmail(email || '') || null;
    let resolvedPhone = phone ? String(phone).trim() : '';
    const cleanWebsite = website ? String(website).trim() : '';
    let extraSocials: Record<string, string> = {};

    // Optional website email enrichment when corporate website is visible on FB page
    if (enrichFromWebsite && cleanWebsite && !resolvedEmail) {
      try {
        const enriched = await enrichLeadWithWebsite(cleanWebsite);
        if (enriched.email) resolvedEmail = enriched.email;
        if (!resolvedPhone && enriched.phone) resolvedPhone = enriched.phone;
        extraSocials = enriched.socialLinks || {};
      } catch {
        // non-fatal
      }
    }

    const icp = computeHeuristicIcpProfile({
      companyName: cleanName,
      industry: industry || pageCategory,
      region,
      bio: `${bio || ''} ${recentPost || ''}`,
      email: resolvedEmail,
      phone: resolvedPhone || whatsapp,
      website: cleanWebsite,
    });

    const newMeta: LeadSocialMeta = {
      ...extraSocials,
      ...(canonicalUrl ? { facebook: canonicalUrl } : facebookUrl ? { facebook: String(facebookUrl) } : {}),
      messenger: buildMessengerUrl(canonicalUrl || facebookUrl) || undefined,
      whatsapp: whatsapp ? String(whatsapp).trim() : undefined,
      icpScore: icp.icpScore,
      icpTier: icp.icpTier,
      matchedProducts: icp.matchedProducts,
      qualificationReason: icp.qualificationReason,
      pageCategory: pageCategory ? String(pageCategory).trim() : undefined,
      recentContext: [bio, recentPost].filter(Boolean).join(' | ').slice(0, 600) || undefined,
    };

    // Dedupe lookup
    let existing = null;
    if (placeId) {
      existing = await prisma.marketingLead.findUnique({ where: { placeId } });
    }
    if (!existing && canonicalUrl) {
      existing = await prisma.marketingLead.findFirst({
        where: { socialLinks: { contains: canonicalUrl } },
      });
    }
    if (!existing) {
      existing = await prisma.marketingLead.findFirst({
        where: {
          companyName: { equals: cleanName, mode: 'insensitive' },
          ...(region ? { region: { contains: String(region).trim(), mode: 'insensitive' } } : {}),
        },
      });
    }

    const notesSummary = [bio, recentPost].filter(Boolean).join('\n').slice(0, 1200) || undefined;
    const resolvedDomain = normalizeDomain(cleanWebsite);
    const matchedProductsStr = JSON.stringify(icp.matchedProducts);

    if (existing) {
      const prevMeta = parseSocialMeta(existing.socialLinks);
      const hasExistingQualification = existing.icpScore !== null && existing.icpScore !== undefined;
      const mergedMeta: LeadSocialMeta = {
        ...prevMeta,
        ...newMeta,
        ...(hasExistingQualification && prevMeta.icpScore !== undefined
          ? {
              icpScore: existing.icpScore ?? prevMeta.icpScore,
              icpTier: (existing.icpTier as any) || prevMeta.icpTier,
              matchedProducts: prevMeta.matchedProducts || newMeta.matchedProducts,
              qualificationReason: existing.aiSummary || prevMeta.qualificationReason,
            }
          : {}),
      };
      const updated = await prisma.marketingLead.update({
        where: { id: existing.id },
        data: {
          industry: industry || pageCategory || existing.industry,
          region: region || existing.region,
          address: address || existing.address,
          phone: resolvedPhone || existing.phone,
          website: cleanWebsite || existing.website,
          domain: resolvedDomain || existing.domain,
          email: resolvedEmail || existing.email,
          icpScore: existing.icpScore ?? icp.icpScore,
          icpTier: existing.icpTier ?? icp.icpTier,
          matchedProducts: existing.matchedProducts || matchedProductsStr,
          aiSummary: existing.aiSummary || icp.qualificationReason,
          socialLinks: JSON.stringify(mergedMeta),
          notes: notesSummary || existing.notes,
        },
      });

      return extensionJsonResponse(req, {
        success: true,
        action: 'updated',
        lead: updated,
        socialMeta: mergedMeta,
        message: 'Lead already existed — updated with latest Facebook profile details.',
      });
    }

    const created = await prisma.marketingLead.create({
      data: {
        companyName: cleanName,
        industry: industry || pageCategory || 'HVAC & Insulation',
        region: region || 'Global',
        address: address || '',
        phone: resolvedPhone || (whatsapp ? String(whatsapp).trim() : ''),
        website: cleanWebsite,
        domain: resolvedDomain,
        email: resolvedEmail,
        source: String(source || 'FACEBOOK_EXTENSION'),
        placeId: placeId || undefined,
        status: 'PENDING',
        icpScore: icp.icpScore,
        icpTier: icp.icpTier,
        matchedProducts: matchedProductsStr,
        aiSummary: icp.qualificationReason,
        socialLinks: JSON.stringify(newMeta),
        notes: notesSummary || null,
      },
    });

    return extensionJsonResponse(req, {
      success: true,
      action: 'created',
      lead: created,
      socialMeta: newMeta,
      message: 'New Facebook lead synced to ArmorTherm CRM.',
    });
  } catch (error: any) {
    console.error('[API /leads/import] Error:', error);
    return extensionJsonResponse(req, { error: error.message || 'Failed to import lead' }, 500);
  }
}
