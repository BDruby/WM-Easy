import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getAdminSession } from '@/lib/auth';
import { notifyIndexNow } from '@/lib/seo-indexing';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const categorySlug = searchParams.get('category');
    const featured = searchParams.get('featured');
    const search = searchParams.get('search');
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '50', 10);
    const skip = (page - 1) * limit;

    const where: any = {};
    if (categorySlug) {
      where.category = { slug: categorySlug };
    }
    if (featured === 'true') {
      where.isFeatured = true;
    }
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { summary: { contains: search, mode: 'insensitive' } },
        { metaKeywords: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: { category: true },
        orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
        skip,
        take: limit,
      }),
      prisma.product.count({ where }),
    ]);

    return NextResponse.json({ products, total, page, limit });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch products' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = getAdminSession(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const {
      name,
      slug,
      subtitle,
      sku,
      categoryId,
      summary,
      description,
      features,
      specs,
      images,
      coverImage,
      tags,
      metaTitle,
      metaKeywords,
      metaDescription,
      isFeatured,
      isPublished,
      downloadUrl,
    } = body;

    if (!name || !slug) {
      return NextResponse.json({ error: 'Product name and slug are required' }, { status: 400 });
    }

    const product = await prisma.product.create({
      data: {
        name,
        slug: slug.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
        subtitle,
        sku,
        categoryId: categoryId || null,
        summary,
        description: description || '',
        features: typeof features === 'object' ? JSON.stringify(features) : features,
        specs: typeof specs === 'object' ? JSON.stringify(specs) : specs,
        images: typeof images === 'object' ? JSON.stringify(images) : images,
        coverImage,
        tags: typeof tags === 'object' ? JSON.stringify(tags) : tags,
        metaTitle: metaTitle || `${name} | ArmorTherm`,
        metaKeywords: metaKeywords || name,
        metaDescription: metaDescription || summary || name,
        isFeatured: Boolean(isFeatured),
        isPublished: isPublished !== undefined ? Boolean(isPublished) : true,
        downloadUrl,
      },
    });

    if (product.isPublished) {
      notifyIndexNow([`/products/${product.slug}`, '/products', '/sitemap.xml']).catch(() => {});
    }

    return NextResponse.json({ success: true, product });
  } catch (error: any) {
    console.error('[Create Product Error]', error);
    return NextResponse.json({ error: error.message || 'Failed to create product' }, { status: 500 });
  }
}
