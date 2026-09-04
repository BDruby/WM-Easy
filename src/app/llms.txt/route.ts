import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getAllSettings } from '@/lib/settings';
import { buildLlmsTxt } from '@/lib/geo-schema';

export async function GET() {
  try {
    const settings = await getAllSettings();
    const [products, articles] = await Promise.all([
      prisma.product.findMany({
        where: { isPublished: true },
        select: { name: true, slug: true, summary: true },
        take: 20,
      }),
      prisma.article.findMany({
        where: { isPublished: true },
        select: { title: true, slug: true, summary: true },
        take: 20,
      }),
    ]);

    const content = buildLlmsTxt(settings, products, articles);

    return new NextResponse(content, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
      },
    });
  } catch (error) {
    return new NextResponse('Error generating llms.txt', { status: 500 });
  }
}
