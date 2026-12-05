import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import {
  ROOT_DIR,
  createTestReporter,
  fetchWithTimeout,
  getBaseUrl,
  loadEnvFile,
  parseHtmlAttributes,
} from './verify-utils.mjs';

loadEnvFile();

const require = createRequire(import.meta.url);
const { PrismaClient } = require('@prisma/client');
const sharp = require('sharp');

const TARGET_15_SLUGS = [
  'glass-wool-blanket',
  'high-temperature-glass-wool-board',
  'mlex-ikia-glass-wool-board',
  'mlex-glass-wool-blanket',
  'laminating-glass-wool',
  'class-1-rubber-foam',
  'class-0-mlex-rubber-foam-sheet',
  'cryogenic-rubber-foam',
  'foil-clad-rubber-foam',
  'self-adhesive-products',
  'other-products',
  'non-combustible-class-b1-xps',
  'double-slotted-extruded-polystyrene-sheet',
  'glass-wool-pipe',
  'curtain-wall-fireproof-rock-wool-panel',
];

const FLAGSHIP_3_SLUGS = [
  'custom-valve-flange-insulation-jacket',
  'silica-aerogel-thermal-insulation-blanket',
  'refractory-ceramic-fiber-blanket-1260-1430',
];

const REQUIRED_PUBLIC_ASSETS = [
  { rel: '/images/home/factory-lab-verification.webp', formats: ['webp'] },
  { rel: '/images/og-cover.jpg', formats: ['jpeg', 'jpg'] },
  { rel: '/logo.png', formats: ['png'] },
  { rel: '/images/product-default.webp', formats: ['webp'] },
  { rel: '/images/news-default.webp', formats: ['webp'] },
];

function hasForbiddenImageRef(val) {
  if (!val || typeof val !== 'string') return false;
  const lower = val.toLowerCase();
  return (
    lower.includes('huameiworld.com') ||
    lower.includes('watermark') ||
    lower.includes('unsplash.com') ||
    lower.includes('.svg') ||
    lower.includes('/api/media/view')
  );
}

function safeParseArray(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function validateLocalRasterFile(relPath, expectedFormats = ['webp', 'jpeg', 'png']) {
  const cleanRel = relPath.split('?')[0].replace(/^\/+/, '');
  const absPath = path.join(ROOT_DIR, 'public', cleanRel);
  if (!fs.existsSync(absPath)) {
    return { ok: false, reason: `File missing on disk: public/${cleanRel}` };
  }
  const stat = fs.statSync(absPath);
  if (stat.size < 100) {
    return { ok: false, reason: `File too small (${stat.size}B): public/${cleanRel}` };
  }
  const head = fs.readFileSync(absPath, { encoding: null }).subarray(0, 512).toString('utf8').trimStart();
  if (head.startsWith('<svg') || head.startsWith('<?xml') || head.startsWith('<!DOCTYPE svg')) {
    return { ok: false, reason: `Fake raster (SVG/XML bytes inside ${cleanRel})` };
  }
  try {
    const meta = await sharp(absPath).metadata();
    if (!meta.format || !expectedFormats.includes(meta.format)) {
      return {
        ok: false,
        reason: `Unexpected format '${meta.format}' for public/${cleanRel} (expected ${expectedFormats.join('/')})`,
      };
    }
    if (!meta.width || !meta.height || meta.width <= 0 || meta.height <= 0) {
      return { ok: false, reason: `Invalid dimensions ${meta.width}x${meta.height} for public/${cleanRel}` };
    }
    return { ok: true, format: meta.format, width: meta.width, height: meta.height };
  } catch (err) {
    return { ok: false, reason: `sharp failed on public/${cleanRel}: ${err.message}` };
  }
}

async function checkImageHttp(baseUrl, srcPath, cache) {
  const fullUrl = srcPath.startsWith('http://') || srcPath.startsWith('https://')
    ? srcPath
    : `${baseUrl}${srcPath.startsWith('/') ? '' : '/'}${srcPath}`;

  if (cache.has(fullUrl)) return cache.get(fullUrl);

  let outcome;
  try {
    const res = await fetchWithTimeout(fullUrl, { method: 'GET', redirect: 'follow' }, 15000);
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    const ok = res.status === 200 && ct.startsWith('image/');
    outcome = { ok, status: res.status, contentType: ct, url: fullUrl };
  } catch (err) {
    outcome = { ok: false, status: 0, contentType: '', url: fullUrl, error: err.message };
  }
  cache.set(fullUrl, outcome);
  return outcome;
}

export async function runR1Verification(baseUrl = getBaseUrl()) {
  const reporter = createTestReporter('R1: Watermark-Free Images & Full-Site Optimization');
  console.log(`\n=== ${reporter.suiteName} (${baseUrl}) ===`);

  const prisma = new PrismaClient();
  const httpImageCache = new Map();

  try {
    // 1. Verify required static public assets on disk + sharp + HTTP
    for (const asset of REQUIRED_PUBLIC_ASSETS) {
      const diskRes = await validateLocalRasterFile(asset.rel, asset.formats);
      reporter.assert(
        diskRes.ok,
        `Static asset disk & raster check: ${asset.rel}`,
        diskRes.ok ? `${diskRes.format} ${diskRes.width}x${diskRes.height}` : diskRes.reason
      );

      const httpRes = await checkImageHttp(baseUrl, asset.rel, httpImageCache);
      reporter.assert(
        httpRes.ok,
        `Static asset HTTP 200: ${asset.rel}`,
        `status=${httpRes.status} ct=${httpRes.contentType}`
      );
    }

    // 2. Verify all 15 target + 3 flagship products exist and have clean local .webp images
    const allProducts = await prisma.product.findMany({
      include: { category: true },
    });
    const productBySlug = new Map(allProducts.map((p) => [p.slug, p]));

    const requiredSlugs = [...TARGET_15_SLUGS, ...FLAGSHIP_3_SLUGS];
    for (const slug of requiredSlugs) {
      const prod = productBySlug.get(slug);
      if (!reporter.assert(Boolean(prod && prod.isPublished), `Required product published in DB: ${slug}`)) {
        continue;
      }

      const imgs = safeParseArray(prod.images);
      const coverOk =
        typeof prod.coverImage === 'string' &&
        prod.coverImage.startsWith('/images/') &&
        prod.coverImage.endsWith('.webp') &&
        !hasForbiddenImageRef(prod.coverImage);

      const galleryOk =
        imgs.length > 0 &&
        imgs.every(
          (u) => typeof u === 'string' && u.startsWith('/images/') && u.endsWith('.webp') && !hasForbiddenImageRef(u)
        );

      reporter.assert(
        coverOk && galleryOk,
        `Clean local .webp cover & gallery in DB: ${slug}`,
        `cover=${prod.coverImage}, galleryCount=${imgs.length}`
      );

      // Verify unique image files referenced by this product on disk & HTTP
      const refsToCheck = Array.from(new Set([prod.coverImage, ...imgs].filter(Boolean)));
      for (const ref of refsToCheck) {
        const disk = await validateLocalRasterFile(ref, ['webp']);
        if (!disk.ok) {
          reporter.fail(`Disk raster check (${slug}): ${ref}`, disk.reason);
        }
        const http = await checkImageHttp(baseUrl, ref, httpImageCache);
        if (!http.ok) {
          reporter.fail(`HTTP image check (${slug}): ${ref}`, `status=${http.status} ct=${http.contentType}`);
        }
      }
    }

    // 3. Verify ZERO watermarked / forbidden image URLs across entire DB
    const dirtyProducts = [];
    for (const p of allProducts) {
      const imgs = safeParseArray(p.images);
      const dirtyFields = [];
      if (hasForbiddenImageRef(p.coverImage)) dirtyFields.push(`coverImage=${p.coverImage}`);
      for (const img of imgs) {
        if (hasForbiddenImageRef(img)) dirtyFields.push(`images=${img}`);
      }
      if (
        p.description &&
        (p.description.toLowerCase().includes('huameiworld.com') ||
          p.description.toLowerCase().includes('watermark'))
      ) {
        dirtyFields.push('description');
      }
      if (dirtyFields.length > 0) dirtyProducts.push(`${p.slug} (${dirtyFields.join(', ')})`);
    }
    reporter.assert(
      dirtyProducts.length === 0,
      'Zero huameiworld/watermark/svg/unsplash/r2-proxy refs in all DB Products',
      dirtyProducts.length ? `Dirty: ${dirtyProducts.slice(0, 5).join('; ')}` : `Checked ${allProducts.length} products`
    );

    const categories = await prisma.category.findMany({
      include: { _count: { select: { products: true } } },
    });
    const dirtyCats = categories.filter(
      (c) => !c.image || hasForbiddenImageRef(c.image) || !c.image.startsWith('/images/')
    );
    reporter.assert(
      dirtyCats.length === 0,
      'All DB Categories have clean local /images/ images',
      dirtyCats.length ? `Invalid: ${dirtyCats.map((c) => `${c.slug}:${c.image}`).join(', ')}` : `Checked ${categories.length} categories`
    );
    for (const c of categories) {
      if (c.image && c.image.startsWith('/images/')) {
        const disk = await validateLocalRasterFile(c.image, ['webp', 'jpeg', 'png']);
        if (!disk.ok) reporter.fail(`Category disk raster (${c.slug}): ${c.image}`, disk.reason);
      }
    }

    const articles = await prisma.article.findMany();
    const dirtyArticles = articles.filter(
      (a) =>
        !a.coverImage ||
        hasForbiddenImageRef(a.coverImage) ||
        (a.content &&
          (a.content.toLowerCase().includes('huameiworld.com') ||
            a.content.toLowerCase().includes('watermark')))
    );
    reporter.assert(
      dirtyArticles.length === 0,
      'All DB Articles have clean coverImage & content',
      dirtyArticles.length ? `Invalid: ${dirtyArticles.map((a) => a.slug).join(', ')}` : `Checked ${articles.length} articles`
    );

    const banners = await prisma.banner.findMany();
    const dirtyBanners = banners.filter(
      (b) => !b.imageUrl || hasForbiddenImageRef(b.imageUrl) || !b.imageUrl.startsWith('/images/')
    );
    reporter.assert(
      dirtyBanners.length === 0,
      'All DB Banners have clean local /images/ imageUrl',
      dirtyBanners.length ? `Invalid: ${dirtyBanners.map((b) => b.title).join(', ')}` : `Checked ${banners.length} banners`
    );
    const activeBanners = banners.filter((b) => b.isActive);
    const activeBannerUrls = activeBanners.map((b) => b.imageUrl).filter(Boolean);
    const allDistinctBannerWebp =
      activeBanners.length === 3 &&
      activeBannerUrls.every((u) => /^\/images\/banners\/.+\.webp$/i.test(u)) &&
      new Set(activeBannerUrls).size === 3;
    reporter.assert(
      allDistinctBannerWebp,
      'All 3 published banners use 3 distinct local /images/banners/*.webp URLs',
      `activeCount=${activeBanners.length}, urls=${activeBannerUrls.join(', ')}`
    );
    for (const b of banners) {
      if (b.imageUrl && b.imageUrl.startsWith('/images/')) {
        const disk = await validateLocalRasterFile(b.imageUrl, ['webp', 'jpeg', 'png']);
        if (!disk.ok) reporter.fail(`Banner disk raster (${b.title}): ${b.imageUrl}`, disk.reason);
      }
    }

    // 4. Crawl all public routes via HTTP & check every <img> src + alt + homepage factory/lab image
    const publicRoutes = [
      '/',
      '/products',
      '/news',
      '/about',
      '/contact',
      '/tools/container-calculator',
      ...categories.filter((c) => c._count.products > 0).map((c) => `/categories/${c.slug}`),
      ...allProducts.filter((p) => p.isPublished).map((p) => `/products/${p.slug}`),
      ...articles.filter((a) => a.isPublished).map((a) => `/news/${a.slug}`),
    ];

    let totalImgsChecked = 0;
    const brokenImgs = [];
    const missingAltImgs = [];
    const forbiddenHtmlImgs = [];
    let homepageHasFactoryLabImg = false;

    for (const route of publicRoutes) {
      let res;
      try {
        res = await fetchWithTimeout(`${baseUrl}${route}`, { method: 'GET' }, 15000);
      } catch (err) {
        reporter.fail(`HTTP GET ${route}`, err.message);
        continue;
      }

      if (res.status !== 200) {
        reporter.fail(`HTTP GET ${route} status`, `Expected 200, got ${res.status}`);
        continue;
      }

      const html = await res.text();
      if (route === '/') {
        homepageHasFactoryLabImg =
          html.includes('/images/home/factory-lab-verification.webp') &&
          html.includes('Transparent Direct-Factory Production');
      }

      const htmlWithoutNoscript = html.replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript>/gi, ' ');
      const imgTagMatches = htmlWithoutNoscript.match(/<img\b[^>]*>/gi) || [];
      for (const tag of imgTagMatches) {
        const attrs = parseHtmlAttributes(tag);
        const src = attrs.src || '';
        const alt = attrs.alt;
        totalImgsChecked++;

        if (!src) {
          brokenImgs.push(`${route} -> empty <img src>`);
          continue;
        }
        if (src.startsWith('data:')) {
          forbiddenHtmlImgs.push(`${route} -> data: URI <img>`);
          continue;
        }
        if (
          src.toLowerCase().includes('huameiworld.com') ||
          src.toLowerCase().includes('watermark') ||
          src.toLowerCase().includes('unsplash.com') ||
          src.toLowerCase().endsWith('.svg')
        ) {
          forbiddenHtmlImgs.push(`${route} -> ${src}`);
        }
        if (!alt || alt.trim().length === 0) {
          missingAltImgs.push(`${route} -> ${src}`);
        }

        const imgCheck = await checkImageHttp(baseUrl, src, httpImageCache);
        if (!imgCheck.ok) {
          brokenImgs.push(`${route} -> ${src} (status=${imgCheck.status}, ct=${imgCheck.contentType})`);
        }
      }
    }

    reporter.assert(
      homepageHasFactoryLabImg,
      'Homepage renders /images/home/factory-lab-verification.webp in Factory & Lab section'
    );
    reporter.assert(
      brokenImgs.length === 0,
      `All <img> tags across ${publicRoutes.length} public routes return HTTP 200 image/*`,
      brokenImgs.length
        ? `Broken (${brokenImgs.length}): ${brokenImgs.slice(0, 5).join(' | ')}`
        : `Verified ${totalImgsChecked} <img> occurrences across ${publicRoutes.length} routes`
    );
    reporter.assert(
      missingAltImgs.length === 0,
      'All <img> tags across public routes have non-empty alt attributes',
      missingAltImgs.length ? `Missing alt (${missingAltImgs.length}): ${missingAltImgs.slice(0, 5).join(' | ')}` : ''
    );
    reporter.assert(
      forbiddenHtmlImgs.length === 0,
      'Zero watermarked/unsplash/svg/data-URI images rendered in HTML',
      forbiddenHtmlImgs.length ? forbiddenHtmlImgs.slice(0, 5).join(' | ') : ''
    );
  } finally {
    await prisma.$disconnect();
  }

  const summary = reporter.summary();
  console.log(`R1 Summary: ${summary.passed}/${summary.total} passed, ${summary.failed} failed.`);
  return summary;
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
  runR1Verification()
    .then((summary) => {
      process.exit(summary.failed > 0 ? 1 : 0);
    })
    .catch((err) => {
      console.error('R1 verification crashed:', err);
      process.exit(1);
    });
}
