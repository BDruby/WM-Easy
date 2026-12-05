import { NextResponse } from 'next/server';
import prisma, { withDbRetry } from '@/lib/prisma';
import { getAllSettings } from '@/lib/settings';

export const dynamic = 'force-dynamic';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function toAbsoluteUrl(pathOrUrl: string | null | undefined, baseUrl: string): string | null {
  if (!pathOrUrl) return null;
  const trimmed = pathOrUrl.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  return `${baseUrl}${trimmed.startsWith('/') ? '' : '/'}${trimmed}`;
}

export async function GET() {
  try {
    const settings = await getAllSettings();
    const baseUrl = (settings.canonicalBaseUrl || 'https://www.688299.xyz').replace(/\/+$/, '');

    const [products, articles, categories] = await Promise.all([
      withDbRetry((db) =>
        db.product.findMany({
          where: { isPublished: true },
          select: { slug: true, name: true, coverImage: true, updatedAt: true },
          orderBy: { updatedAt: 'desc' },
        })
      ),
      withDbRetry((db) =>
        db.article.findMany({
          where: { isPublished: true },
          select: { slug: true, title: true, coverImage: true, updatedAt: true },
          orderBy: { updatedAt: 'desc' },
        })
      ),
      withDbRetry((db) =>
        db.category.findMany({
          where: { products: { some: { isPublished: true } } },
          select: { slug: true, name: true, image: true, updatedAt: true },
          orderBy: { sortOrder: 'asc' },
        })
      ),
    ]);

    const timestamps = [
      ...products.map((p) => new Date(p.updatedAt).getTime()),
      ...articles.map((a) => new Date(a.updatedAt).getTime()),
      ...categories.map((c) => new Date(c.updatedAt).getTime()),
    ].filter((t) => Number.isFinite(t));

    const staticLastMod =
      timestamps.length > 0
        ? new Date(Math.max(...timestamps)).toISOString()
        : '2026-12-05T00:00:00.000Z';

    const staticRoutes = [
      { path: '', priority: '1.0', changefreq: 'daily' },
      { path: '/products', priority: '0.9', changefreq: 'daily' },
      { path: '/tools/container-calculator', priority: '0.8', changefreq: 'monthly' },
      { path: '/news', priority: '0.8', changefreq: 'daily' },
      { path: '/about', priority: '0.7', changefreq: 'monthly' },
      { path: '/contact', priority: '0.8', changefreq: 'monthly' },
    ];

    const urlEntries: string[] = [];

    for (const route of staticRoutes) {
      urlEntries.push(`
  <url>
    <loc>${escapeXml(`${baseUrl}${route.path}`)}</loc>
    <lastmod>${staticLastMod}</lastmod>
    <changefreq>${route.changefreq}</changefreq>
    <priority>${route.priority}</priority>
  </url>`);
    }

    for (const cat of categories) {
      const catImg = toAbsoluteUrl(cat.image, baseUrl);
      const imageTag = catImg
        ? `\n    <image:image>\n      <image:loc>${escapeXml(catImg)}</image:loc>\n      <image:title>${escapeXml(cat.name)}</image:title>\n    </image:image>`
        : '';
      urlEntries.push(`
  <url>
    <loc>${escapeXml(`${baseUrl}/categories/${cat.slug}`)}</loc>
    <lastmod>${new Date(cat.updatedAt).toISOString()}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.85</priority>${imageTag}
  </url>`);
    }

    for (const prod of products) {
      const prodImg = toAbsoluteUrl(prod.coverImage, baseUrl);
      const imageTag = prodImg
        ? `\n    <image:image>\n      <image:loc>${escapeXml(prodImg)}</image:loc>\n      <image:title>${escapeXml(prod.name)}</image:title>\n    </image:image>`
        : '';
      urlEntries.push(`
  <url>
    <loc>${escapeXml(`${baseUrl}/products/${prod.slug}`)}</loc>
    <lastmod>${new Date(prod.updatedAt).toISOString()}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>${imageTag}
  </url>`);
    }

    for (const art of articles) {
      const artImg = toAbsoluteUrl(art.coverImage, baseUrl);
      const imageTag = artImg
        ? `\n    <image:image>\n      <image:loc>${escapeXml(artImg)}</image:loc>\n      <image:title>${escapeXml(art.title)}</image:title>\n    </image:image>`
        : '';
      urlEntries.push(`
  <url>
    <loc>${escapeXml(`${baseUrl}/news/${art.slug}`)}</loc>
    <lastmod>${new Date(art.updatedAt).toISOString()}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>${imageTag}
  </url>`);
    }

    const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">${urlEntries.join('')}
</urlset>`;

    return new NextResponse(sitemapXml, {
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
      },
    });
  } catch (error) {
    console.error('[Sitemap] Generation failed:', error);
    return new NextResponse('Error generating sitemap', { status: 500 });
  }
}
