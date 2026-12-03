import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getAllSettings } from '@/lib/settings';

export async function GET() {
  try {
    const settings = await getAllSettings();
    const baseUrl = settings.canonicalBaseUrl.replace(/\/+$/, '');

    const [products, articles, categories] = await Promise.all([
      prisma.product.findMany({
        where: { isPublished: true },
        select: { slug: true, updatedAt: true },
      }),
      prisma.article.findMany({
        where: { isPublished: true },
        select: { slug: true, updatedAt: true },
      }),
      prisma.category.findMany({
        select: { slug: true, updatedAt: true },
      }),
    ]);

    const staticRoutes = [
      '',
      '/products',
      '/tools/container-calculator',
      '/news',
      '/about',
      '/contact',
    ];

    const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
  ${staticRoutes
    .map(
      (route) => `
    <url>
      <loc>${baseUrl}${route}</loc>
      <lastmod>${new Date().toISOString()}</lastmod>
      <changefreq>daily</changefreq>
      <priority>${route === '' ? '1.0' : '0.8'}</priority>
    </url>`
    )
    .join('')}
  ${categories
    .map(
      (cat) => `
    <url>
      <loc>${baseUrl}/categories/${cat.slug}</loc>
      <lastmod>${new Date(cat.updatedAt).toISOString()}</lastmod>
      <changefreq>weekly</changefreq>
      <priority>0.8</priority>
    </url>`
    )
    .join('')}
  ${products
    .map(
      (prod) => `
    <url>
      <loc>${baseUrl}/products/${prod.slug}</loc>
      <lastmod>${new Date(prod.updatedAt).toISOString()}</lastmod>
      <changefreq>weekly</changefreq>
      <priority>0.9</priority>
    </url>`
    )
    .join('')}
  ${articles
    .map(
      (art) => `
    <url>
      <loc>${baseUrl}/news/${art.slug}</loc>
      <lastmod>${new Date(art.updatedAt).toISOString()}</lastmod>
      <changefreq>weekly</changefreq>
      <priority>0.8</priority>
    </url>`
    )
    .join('')}
</urlset>`;

    return new NextResponse(sitemapXml, {
      headers: {
        'Content-Type': 'application/xml',
        'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
      },
    });
  } catch (error) {
    return new NextResponse('Error generating sitemap', { status: 500 });
  }
}
