import { NextRequest } from 'next/server';
import {
  authorizeAdminOrExtension,
  extensionJsonResponse,
  extensionOptionsResponse,
} from '@/lib/extension-auth';
import { batchImportCommentLeads } from '@/lib/fb-competitor-engine';

export const maxDuration = 45;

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
    const leads = Array.isArray(body.leads) ? body.leads : [];
    if (leads.length === 0) {
      return extensionJsonResponse(req, { error: 'No qualified buyers selected for import.' }, 400);
    }

    const result = await batchImportCommentLeads({
      source: body.source ? String(body.source) : undefined,
      competitorName: body.competitorName ? String(body.competitorName) : undefined,
      competitorUrl: body.competitorUrl ? String(body.competitorUrl) : undefined,
      region: body.region ? String(body.region) : undefined,
      leads,
    });

    return extensionJsonResponse(req, {
      success: true,
      message: `批量入库完成：新增 ${result.createdCount} 条高意向买家，更新去重 ${result.updatedCount} 条。`,
      ...result,
    });
  } catch (error: any) {
    console.error('[API /leads/import-batch] Error:', error);
    return extensionJsonResponse(
      req,
      { error: error.message || 'Batch import failed' },
      500
    );
  }
}
