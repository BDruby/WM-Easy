import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getAdminSession } from '@/lib/auth';
import { deleteFromR2 } from '@/lib/s3';

export async function GET(req: NextRequest) {
  const session = getAdminSession(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '50', 10);
    const skip = (page - 1) * limit;

    const [mediaList, total] = await Promise.all([
      prisma.mediaAsset.findMany({
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.mediaAsset.count(),
    ]);

    // Ensure valid display URLs: if URL contains private S3 endpoint r2.cloudflarestorage.com, route via view proxy
    const media = mediaList.map((item) => {
      let displayUrl = item.url;
      if (displayUrl.includes('.r2.cloudflarestorage.com')) {
        displayUrl = `/api/media/view?key=${encodeURIComponent(item.key)}`;
      }
      return {
        ...item,
        url: displayUrl,
        rawUrl: item.url,
      };
    });

    return NextResponse.json({ media, total, page, limit });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch media' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const session = getAdminSession(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Media ID required' }, { status: 400 });
    }

    const asset = await prisma.mediaAsset.findUnique({ where: { id } });
    if (asset) {
      if (asset.provider === 'R2') {
        await deleteFromR2(asset.key);
      }
      await prisma.mediaAsset.delete({ where: { id } });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to delete media' }, { status: 500 });
  }
}
