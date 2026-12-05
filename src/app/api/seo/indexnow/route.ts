import { NextRequest, NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/auth';
import { getAllSettings } from '@/lib/settings';
import { collectAllIndexableUrls, notifyIndexNow } from '@/lib/seo-indexing';

export async function GET(req: NextRequest) {
  const session = getAdminSession(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const settings = await getAllSettings();
    const baseUrl = (settings.canonicalBaseUrl || 'https://www.688299.xyz').replace(/\/+$/, '');
    const key = settings.indexNowKey || 'armortherm-indexnow-688299';
    const urls = await collectAllIndexableUrls();

    return NextResponse.json({
      success: true,
      baseUrl,
      keyLocation: `${baseUrl}/${key}.txt`,
      totalIndexableUrls: urls.length,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || 'Failed to inspect IndexNow status' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = getAdminSession(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const customUrls = Array.isArray(body?.urls)
      ? body.urls.filter((u: unknown): u is string => typeof u === 'string' && u.trim().length > 0)
      : [];

    const urls = customUrls.length > 0 ? customUrls : await collectAllIndexableUrls();
    const result = await notifyIndexNow(urls);

    return NextResponse.json({
      success: result.ok,
      ...result,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || 'IndexNow submission failed' }, { status: 500 });
  }
}
