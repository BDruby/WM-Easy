import { NextRequest, NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/auth';
import { withDbRetry } from '@/lib/prisma';
import { notifyIndexNow } from '@/lib/seo-indexing';

export async function POST(req: NextRequest) {
  const session = getAdminSession(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { ids, action, categoryId } = await req.json();

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json({ error: 'No product IDs provided.' }, { status: 400 });
    }

    let result;
    switch (action) {
      case 'publish':
        result = await withDbRetry((db) =>
          db.product.updateMany({
            where: { id: { in: ids } },
            data: { isPublished: true },
          })
        );
        withDbRetry((db) =>
          db.product.findMany({
            where: { id: { in: ids } },
            select: { slug: true },
          })
        )
          .then((prods) =>
            notifyIndexNow([
              ...prods.map((p) => `/products/${p.slug}`),
              '/products',
              '/sitemap.xml',
            ])
          )
          .catch(() => {});
        break;

      case 'unpublish':
        result = await withDbRetry((db) =>
          db.product.updateMany({
            where: { id: { in: ids } },
            data: { isPublished: false },
          })
        );
        break;

      case 'feature':
        result = await withDbRetry((db) =>
          db.product.updateMany({
            where: { id: { in: ids } },
            data: { isFeatured: true },
          })
        );
        break;

      case 'unfeature':
        result = await withDbRetry((db) =>
          db.product.updateMany({
            where: { id: { in: ids } },
            data: { isFeatured: false },
          })
        );
        break;

      case 'change_category':
        if (!categoryId) {
          return NextResponse.json({ error: 'Category ID is required.' }, { status: 400 });
        }
        result = await withDbRetry((db) =>
          db.product.updateMany({
            where: { id: { in: ids } },
            data: { categoryId },
          })
        );
        break;

      case 'delete':
        result = await withDbRetry((db) =>
          db.product.deleteMany({
            where: { id: { in: ids } },
          })
        );
        break;

      default:
        return NextResponse.json({ error: 'Invalid batch action.' }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      message: `Batch action "${action}" applied successfully!`,
      affectedCount: result.count,
    });
  } catch (error: any) {
    console.error('[BatchProducts] Error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error during batch operation' },
      { status: 500 }
    );
  }
}
