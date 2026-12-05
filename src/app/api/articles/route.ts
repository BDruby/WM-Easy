import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getAdminSession } from '@/lib/auth';
import { notifyIndexNow } from '@/lib/seo-indexing';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const category = searchParams.get('category');
    const search = searchParams.get('search');
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '50', 10);
    const skip = (page - 1) * limit;

    const where: any = {};
    if (category) {
      where.category = category;
    }
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { summary: { contains: search, mode: 'insensitive' } },
        { content: { contains: search, mode: 'insensitive' } },
        { metaKeywords: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [articles, total] = await Promise.all([
      prisma.article.findMany({
        where,
        orderBy: { publishedAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.article.count({ where }),
    ]);

    return NextResponse.json({ articles, total, page, limit });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch articles' }, { status: 500 });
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
      title,
      slug,
      summary,
      content,
      coverImage,
      category,
      tags,
      author,
      metaTitle,
      metaKeywords,
      metaDescription,
      faqs,
      isPublished,
    } = body;

    if (!title || !slug || !content) {
      return NextResponse.json({ error: 'Title, slug, and content are required' }, { status: 400 });
    }

    const article = await prisma.article.create({
      data: {
        title,
        slug: slug.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
        summary,
        content,
        coverImage,
        category: category || 'Insights',
        tags: typeof tags === 'object' ? JSON.stringify(tags) : tags,
        author: author || 'ArmorTherm Engineering Specialist',
        metaTitle: metaTitle || `${title} | ArmorTherm`,
        metaKeywords: metaKeywords || title,
        metaDescription: metaDescription || summary || title,
        faqs: typeof faqs === 'object' ? JSON.stringify(faqs) : faqs,
        isPublished: isPublished !== undefined ? Boolean(isPublished) : true,
      },
    });

    if (article.isPublished) {
      notifyIndexNow([`/news/${article.slug}`, '/news', '/sitemap.xml']).catch(() => {});
    }

    return NextResponse.json({ success: true, article });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to create article' }, { status: 500 });
  }
}
