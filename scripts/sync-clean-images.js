const fs = require('fs');
const path = require('path');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const PRODUCT_IMAGE_MAP = {
  // 15 Target Products
  'glass-wool-blanket': '/images/products/glass-wool-blanket.webp',
  'high-temperature-glass-wool-board': '/images/products/high-temperature-glass-wool-board.webp',
  'mlex-ikia-glass-wool-board': '/images/products/mlex-ikia-glass-wool-board.webp',
  'mlex-glass-wool-blanket': '/images/products/mlex-glass-wool-blanket.webp',
  'laminating-glass-wool': '/images/products/laminating-glass-wool.webp',
  'class-1-rubber-foam': '/images/products/class-1-rubber-foam.webp',
  'class-0-mlex-rubber-foam-sheet': '/images/products/class-0-mlex-rubber-foam-sheet.webp',
  'cryogenic-rubber-foam': '/images/products/cryogenic-rubber-foam.webp',
  'foil-clad-rubber-foam': '/images/products/foil-clad-rubber-foam.webp',
  'self-adhesive-products': '/images/products/self-adhesive-products.webp',
  'other-products': '/images/products/other-products.webp',
  'non-combustible-class-b1-xps': '/images/products/non-combustible-class-b1-xps.webp',
  'double-slotted-extruded-polystyrene-sheet': '/images/products/double-slotted-extruded-polystyrene-sheet.webp',
  'glass-wool-pipe': '/images/products/glass-wool-pipe.webp',
  'curtain-wall-fireproof-rock-wool-panel': '/images/products/curtain-wall-fireproof-rock-wool-panel.webp',

  // 3 Flagship High-Margin Products
  'custom-valve-flange-insulation-jacket': '/images/products/custom-valve-flange-insulation-jacket.webp',
  'silica-aerogel-thermal-insulation-blanket': '/images/products/silica-aerogel-thermal-insulation-blanket.webp',
  'refractory-ceramic-fiber-blanket-1260-1430': '/images/products/refractory-ceramic-fiber-blanket-1260-1430.webp',

  // Remaining Catalog Products
  'fireprooling-black-rock-wool-board': '/images/products/fireprooling-black-rock-wool-board.webp',
  'winter-proof-heat-preservation-arch-shed': '/images/products/winter-proof-heat-preservation-arch-shed.webp',
  'glass-wool-air-conditioning-board': '/images/products/glass-wool-air-conditioning-board.webp',
  'formaldehyde-free-glass-wool': '/images/products/formaldehyde-free-glass-wool.webp',
  'glass-wool-batts': '/images/products/glass-wool-batts.webp',
  'stucco-coated-xps': '/images/products/stucco-coated-xps.webp',
  'jingyi-rubber-foam-sound-insulation-board': '/images/products/jingyi-rubber-foam-sound-insulation-board.webp',
  'foil-clad-xps': '/images/products/foil-clad-xps.webp',
  'sound-absorbing-foam': '/images/products/sound-absorbing-foam.webp',
  'colorful-rubber-foam-sheet': '/images/products/colorful-rubber-foam-sheet.webp',
  'epdm-rubber-foam-sheet': '/images/products/epdm-rubber-foam-sheet.webp',
  'meteryflex-rubber-foam-sheet': '/images/products/meteryflex-rubber-foam-sheet.webp',
  'glass-wool-sound-insulation-board': '/images/products/glass-wool-sound-insulation-board.webp',
  'high-strength-roof-insulation-rockwool-board': '/images/products/high-strength-roof-insulation-rockwool-board.webp',
  'color-glass-wool': '/images/products/color-glass-wool.webp',
  'exterior-wall-insulation-rock-wool': '/images/products/exterior-wall-insulation-rock-wool.webp',
  'exterior-wall-insulation-rock-wool-board': '/images/products/exterior-wall-insulation-rock-wool-board.webp',
  'foil-clad-glass-wool': '/images/products/foil-clad-glass-wool.webp',
  'long-life-fully-waterproof-insulation-quilt': '/images/products/long-life-fully-waterproof-insulation-quilt.webp',
  'high-efficiency-intelligent-control-prefabricated-solar-greenhouse': '/images/products/high-efficiency-intelligent-control-prefabricated-solar-greenhouse.webp',
};

const CATEGORY_IMAGE_MAP = {
  'glass-wool-insulation': '/images/categories/glass-wool-insulation.webp',
  'rubber-foam-insulation': '/images/categories/rubber-foam-insulation.webp',
  'rock-wool-insulation': '/images/categories/rock-wool-insulation.webp',
  'xps-insulation-board': '/images/categories/xps-insulation-board.webp',
  'acoustic-soundproofing-panels': '/images/categories/acoustic-soundproofing-panels.webp',
  'removable-insulation-jackets': '/images/categories/removable-insulation-jackets.webp',
  'aerogel-insulation-materials': '/images/categories/aerogel-insulation-materials.webp',
  'ceramic-fiber-products': '/images/categories/ceramic-fiber-products.webp',
  'high-temp-fabrics-accessories': '/images/categories/high-temp-fabrics-accessories.webp',
};

const CATEGORY_GALLERY_EXTRAS = {
  'glass-wool-insulation': [
    '/images/products/glass-wool-blanket.webp',
    '/images/products/laminating-glass-wool.webp',
    '/images/products/glass-wool-pipe.webp',
  ],
  'rubber-foam-insulation': [
    '/images/products/class-1-rubber-foam.webp',
    '/images/products/class-0-mlex-rubber-foam-sheet.webp',
    '/images/products/foil-clad-rubber-foam.webp',
  ],
  'rock-wool-insulation': [
    '/images/products/curtain-wall-fireproof-rock-wool-panel.webp',
    '/images/products/fireprooling-black-rock-wool-board.webp',
  ],
  'xps-insulation-board': [
    '/images/products/non-combustible-class-b1-xps.webp',
    '/images/products/double-slotted-extruded-polystyrene-sheet.webp',
  ],
  'acoustic-soundproofing-panels': [
    '/images/products/sound-absorbing-foam.webp',
    '/images/products/mlex-ikia-glass-wool-board.webp',
  ],
  'removable-insulation-jackets': [
    '/images/products/custom-valve-flange-insulation-jacket.webp',
    '/images/products/other-products.webp',
  ],
  'aerogel-insulation-materials': [
    '/images/products/silica-aerogel-thermal-insulation-blanket.webp',
  ],
  'ceramic-fiber-products': [
    '/images/products/refractory-ceramic-fiber-blanket-1260-1430.webp',
  ],
  'high-temp-fabrics-accessories': [
    '/images/products/other-products.webp',
    '/images/products/custom-valve-flange-insulation-jacket.webp',
  ],
};

function isDirtyImageUrl(url) {
  if (!url || typeof url !== 'string') return true;
  const lower = url.toLowerCase();
  return (
    lower.includes('huameiworld.com') ||
    lower.includes('watermark') ||
    lower.includes('unsplash.com') ||
    lower.includes('/api/media/view') ||
    lower.includes('.svg') ||
    lower.startsWith('http')
  );
}

function stripDirtyTextUrls(text, fallbackImg) {
  if (!text || typeof text !== 'string') return text;
  let cleaned = text
    .replace(/!\[([^\]]*)\]\(https?:\/\/[^)]*huameiworld[^)]*\)/gi, `![$1](${fallbackImg})`)
    .replace(/https?:\/\/[^\s"'<>)]*huameiworld\.com[^\s"'<>)]*/gi, fallbackImg)
    .replace(/https?:\/\/[^\s"'<>)]*watermark[^\s"'<>)]*/gi, fallbackImg);
  return cleaned;
}

function resolveLocalAssetExists(relPath) {
  const full = path.join(process.cwd(), 'public', relPath.replace(/^\/+/, ''));
  return fs.existsSync(full);
}

async function main() {
  console.log('Syncing clean local WebP images to PostgreSQL...');

  // 1. Categories
  const categories = await prisma.category.findMany();
  const catById = new Map(categories.map((c) => [c.id, c]));
  let catUpdated = 0;
  for (const cat of categories) {
    const cleanImg = CATEGORY_IMAGE_MAP[cat.slug] || '/images/product-default.webp';
    if (cat.image !== cleanImg) {
      await prisma.category.update({
        where: { id: cat.id },
        data: { image: cleanImg },
      });
      catUpdated++;
    }
  }
  console.log(`✔ Categories checked: ${categories.length}, updated: ${catUpdated}`);

  // 2. Products
  const products = await prisma.product.findMany();
  let prodUpdated = 0;
  for (const prod of products) {
    const catSlug = catById.get(prod.categoryId)?.slug || 'glass-wool-insulation';
    const mappedCover =
      PRODUCT_IMAGE_MAP[prod.slug] ||
      (resolveLocalAssetExists(`/images/products/${prod.slug}.webp`)
        ? `/images/products/${prod.slug}.webp`
        : '/images/product-default.webp');

    const extras = (CATEGORY_GALLERY_EXTRAS[catSlug] || []).filter((img) => img !== mappedCover);
    const cleanGallery = [mappedCover, ...extras.slice(0, 2)];

    let currentImages = [];
    try {
      currentImages = prod.images ? JSON.parse(prod.images) : [];
    } catch {
      currentImages = [];
    }
    const hasDirtyGallery =
      !Array.isArray(currentImages) ||
      currentImages.length === 0 ||
      currentImages.some((u) => isDirtyImageUrl(u)) ||
      currentImages[0] !== mappedCover;

    const cleanDescription = stripDirtyTextUrls(prod.description, mappedCover);
    const needsCover = prod.coverImage !== mappedCover;
    const needsDesc = cleanDescription !== prod.description;

    if (needsCover || hasDirtyGallery || needsDesc) {
      await prisma.product.update({
        where: { id: prod.id },
        data: {
          coverImage: mappedCover,
          images: JSON.stringify(cleanGallery),
          description: cleanDescription,
        },
      });
      prodUpdated++;
    }
  }
  console.log(`✔ Products checked: ${products.length}, updated: ${prodUpdated}`);

  // 3. Banners
  const banners = await prisma.banner.findMany({ orderBy: { sortOrder: 'asc' } });
  const bannerImages = [
    '/images/banners/glass-wool-hero.webp',
    '/images/banners/rubber-foam-hero.webp',
    '/images/banners/acoustic-hero.webp',
  ];
  const usedBannerImages = new Set();
  let bannerUpdated = 0;
  for (let i = 0; i < banners.length; i++) {
    const b = banners[i];
    const titleLower = (b.title || '').toLowerCase();
    let targetImg = bannerImages[i % bannerImages.length];
    if (titleLower.includes('acoustic') || titleLower.includes('rock wool')) {
      targetImg = '/images/banners/acoustic-hero.webp';
    } else if (titleLower.includes('glass wool')) {
      targetImg = '/images/banners/glass-wool-hero.webp';
    } else if (
      titleLower.includes('rubber') ||
      titleLower.includes('air conditioning') ||
      titleLower.includes('cryogenic') ||
      titleLower.includes('aerogel')
    ) {
      targetImg = '/images/banners/rubber-foam-hero.webp';
    }

    if (usedBannerImages.has(targetImg) && usedBannerImages.size < bannerImages.length) {
      targetImg = bannerImages.find((img) => !usedBannerImages.has(img)) || targetImg;
    }
    usedBannerImages.add(targetImg);

    if (b.imageUrl !== targetImg || (b.mobileImageUrl && isDirtyImageUrl(b.mobileImageUrl))) {
      await prisma.banner.update({
        where: { id: b.id },
        data: {
          imageUrl: targetImg,
          mobileImageUrl: targetImg,
        },
      });
      bannerUpdated++;
    }
  }
  console.log(`✔ Banners checked: ${banners.length}, updated: ${bannerUpdated}`);

  // 4. Articles
  const articles = await prisma.article.findMany();
  let artUpdated = 0;
  for (const art of articles) {
    const s = (art.slug + ' ' + art.title).toLowerCase();
    let targetCover = '/images/articles/article-factory-qc.webp';
    if (s.includes('jacket') || s.includes('valve')) {
      targetCover = '/images/articles/article-removable-jackets.webp';
    } else if (s.includes('rubber') || s.includes('hvac') || s.includes('condensation')) {
      targetCover = '/images/articles/article-rubber-foam-hvac.webp';
    } else if (s.includes('aerogel')) {
      targetCover = '/images/articles/article-aerogel-steam.webp';
    } else if (s.includes('ceramic') || s.includes('furnace')) {
      targetCover = '/images/articles/article-ceramic-furnace.webp';
    }

    const cleanContent = stripDirtyTextUrls(art.content, targetCover);
    if (art.coverImage !== targetCover || cleanContent !== art.content) {
      await prisma.article.update({
        where: { id: art.id },
        data: {
          coverImage: targetCover,
          content: cleanContent,
        },
      });
      artUpdated++;
    }
  }
  console.log(`✔ Articles checked: ${articles.length}, updated: ${artUpdated}`);

  // 5. Final Verification Check
  const remainingDirtyProducts = await prisma.product.count({
    where: {
      OR: [
        { coverImage: { contains: 'huameiworld.com' } },
        { coverImage: { contains: 'watermark' } },
        { images: { contains: 'huameiworld.com' } },
        { images: { contains: 'watermark' } },
        { description: { contains: 'huameiworld.com' } },
        { description: { contains: 'watermark' } },
      ],
    },
  });

  const remainingDirtyArticles = await prisma.article.count({
    where: {
      OR: [
        { coverImage: { contains: 'huameiworld.com' } },
        { coverImage: { contains: 'watermark' } },
        { content: { contains: 'huameiworld.com' } },
        { content: { contains: 'watermark' } },
      ],
    },
  });

  const remainingDirtyCategories = await prisma.category.count({
    where: {
      OR: [
        { image: { contains: 'huameiworld.com' } },
        { image: { contains: 'watermark' } },
      ],
    },
  });

  const remainingDirtyBanners = await prisma.banner.count({
    where: {
      OR: [
        { imageUrl: { contains: 'huameiworld.com' } },
        { imageUrl: { contains: 'watermark' } },
      ],
    },
  });

  console.log(
    `Verification — Dirty rows remaining: Products=${remainingDirtyProducts}, Articles=${remainingDirtyArticles}, Categories=${remainingDirtyCategories}, Banners=${remainingDirtyBanners}`
  );

  if (
    remainingDirtyProducts +
      remainingDirtyArticles +
      remainingDirtyCategories +
      remainingDirtyBanners >
    0
  ) {
    throw new Error('Dirty watermark/huameiworld URLs remain in database!');
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
