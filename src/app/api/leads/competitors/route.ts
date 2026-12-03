import { NextRequest } from 'next/server';
import {
  authorizeAdminOrExtension,
  extensionJsonResponse,
  extensionOptionsResponse,
} from '@/lib/extension-auth';
import { discoverCompetitorPages, ProductLineKey } from '@/lib/fb-competitor-engine';

export const maxDuration = 30;

export async function OPTIONS(req: NextRequest) {
  return extensionOptionsResponse(req);
}

export async function POST(req: NextRequest) {
  const auth = await authorizeAdminOrExtension(req);
  if (!auth.authorized) {
    return extensionJsonResponse(req, { error: 'Unauthorized' }, 401);
  }

  try {
    const body = await req.json();
    const productLine = (body.productLine || 'all') as ProductLineKey;
    const region = String(body.region || '').trim();
    const customKeyword = String(body.customKeyword || '').trim();

    const result = await discoverCompetitorPages({
      productLine,
      region,
      customKeyword,
    });

    return extensionJsonResponse(req, {
      success: true,
      total: result.competitors.length,
      ...result,
    });
  } catch (error: any) {
    console.error('[API /leads/competitors] Error:', error);
    return extensionJsonResponse(
      req,
      { error: error.message || 'Failed to discover competitors' },
      500
    );
  }
}
