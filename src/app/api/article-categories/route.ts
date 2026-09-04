import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getAdminSession } from '@/lib/auth';

export async function GET() {
  try {
    const categories = await prisma.articleCategory.findMany({
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });
    return NextResponse.json({ categories });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch article categories' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = getAdminSession(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { name, slug, description, sortOrder, metaTitle, metaKeywords, metaDescription } = body;

    if (!name || !slug) {
      return NextResponse.json({ error: 'Category name and slug are required' }, { status: 400 });
    }

    const category = await prisma.articleCategory.create({
      data: {
        name,
        slug: slug.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
        description,
        sortOrder: sortOrder ? parseInt(sortOrder, 10) : 0,
        metaTitle: metaTitle || `${name} | ArmorTherm Insights`,
        metaKeywords: metaKeywords || name,
        metaDescription: metaDescription || description || name,
      },
    });

    return NextResponse.json({ success: true, category });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to create article category' }, { status: 500 });
  }
}
