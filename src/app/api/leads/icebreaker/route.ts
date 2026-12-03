import { NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import {
  authorizeAdminOrExtension,
  extensionJsonResponse,
  extensionOptionsResponse,
} from '@/lib/extension-auth';
import { generateLeadIcebreaker, parseSocialMeta } from '@/lib/fb-lead-engine';

export const maxDuration = 45;

export async function OPTIONS(req: NextRequest) {
  return extensionOptionsResponse(req);
}

/**
 * POST /api/leads/icebreaker
 * Generates 3 tailored B2B icebreaker messages + 0-100 ICP score for Messenger / WhatsApp / Email.
 * Accessible by both /admin/leads and the Chrome SidePanel Extension.
 */
export async function POST(req: NextRequest) {
  const auth = await authorizeAdminOrExtension(req);
  if (!auth.authorized) {
    return extensionJsonResponse(req, { error: 'Unauthorized' }, 401);
  }

  try {
    const body = await req.json();
    const {
      leadId,
      companyName,
      industry,
      region,
      bio,
      recentPost,
      website,
      email,
      phone,
      channel = 'messenger',
      language = 'English',
    } = body;

    let resolvedCompany = companyName;
    let resolvedIndustry = industry;
    let resolvedRegion = region;
    let resolvedBio = bio;
    let resolvedRecentPost = recentPost;
    let resolvedWebsite = website;
    let resolvedEmail = email;
    let resolvedPhone = phone;
    let existingLead = null;

    if (leadId) {
      existingLead = await prisma.marketingLead.findUnique({ where: { id: String(leadId) } });
      if (existingLead) {
        const meta = parseSocialMeta(existingLead.socialLinks);
        resolvedCompany = resolvedCompany || existingLead.companyName;
        resolvedIndustry = resolvedIndustry || existingLead.industry || meta.pageCategory;
        resolvedRegion = resolvedRegion || existingLead.region;
        resolvedBio = resolvedBio || existingLead.notes || meta.recentContext;
        resolvedWebsite = resolvedWebsite || existingLead.website;
        resolvedEmail = resolvedEmail || existingLead.email;
        resolvedPhone = resolvedPhone || existingLead.phone;
      }
    }

    if (!resolvedCompany || !String(resolvedCompany).trim()) {
      return extensionJsonResponse(req, { error: 'Company name or leadId is required.' }, 400);
    }

    const validChannel: 'messenger' | 'whatsapp' | 'email' =
      channel === 'whatsapp' || channel === 'email' ? channel : 'messenger';

    const result = await generateLeadIcebreaker({
      companyName: String(resolvedCompany).trim(),
      industry: resolvedIndustry ? String(resolvedIndustry) : undefined,
      region: resolvedRegion ? String(resolvedRegion) : undefined,
      bio: resolvedBio ? String(resolvedBio) : undefined,
      recentPost: resolvedRecentPost ? String(resolvedRecentPost) : undefined,
      website: resolvedWebsite ? String(resolvedWebsite) : undefined,
      email: resolvedEmail || null,
      phone: resolvedPhone || null,
      channel: validChannel,
      language: String(language || 'English'),
    });

    // Persist refreshed ICP score & last icebreaker timestamp when tied to an existing lead
    if (existingLead) {
      const mergedMeta = {
        ...parseSocialMeta(existingLead.socialLinks),
        icpScore: result.icpScore,
        icpTier: result.icpTier,
        matchedProducts: result.matchedProducts,
        qualificationReason: result.qualificationReason,
        lastIcebreakerAt: new Date().toISOString(),
        lastIcebreakerChannel: validChannel,
      };
      await prisma.marketingLead.update({
        where: { id: existingLead.id },
        data: { socialLinks: JSON.stringify(mergedMeta) },
      });
    }

    return extensionJsonResponse(req, {
      success: true,
      ...result,
    });
  } catch (error: any) {
    console.error('[API /leads/icebreaker] Error:', error);
    return extensionJsonResponse(
      req,
      { error: error.message || 'Failed to generate icebreaker' },
      500
    );
  }
}
