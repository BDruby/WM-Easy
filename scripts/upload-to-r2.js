const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3');
const { PrismaClient } = require('@prisma/client');
const https = require('https');
const http = require('http');

const prisma = new PrismaClient();

const r2Config = {
  accountId: '9af7449d28aadddcb0ff6529dbd6e66b',
  accessKeyId: '9af70e470b36a21f66e1d1fe3f302254',
  secretAccessKey: '66b5074b3ebf449e3bd50221bd39de0b6ca227bcc3943d776ecbb36585e89ec5',
  bucketName: 'baowenwebsite',
};

const s3 = new S3Client({
  region: 'auto',
  endpoint: `https://${r2Config.accountId}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: r2Config.accessKeyId,
    secretAccessKey: r2Config.secretAccessKey,
  },
});

function downloadImage(url, maxRedirects = 5) {
  return new Promise((resolve, reject) => {
    if (maxRedirects < 0) return reject(new Error('Too many redirects'));
    const client = url.startsWith('https') ? https : http;
    const req = client.get(
      url,
      {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept': 'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8',
        },
        timeout: 15000,
      },
      (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          return downloadImage(res.headers.location, maxRedirects - 1).then(resolve).catch(reject);
        }
        if (res.statusCode !== 200) {
          return reject(new Error(`Failed to download: status ${res.statusCode} for ${url}`));
        }
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => {
          const buffer = Buffer.concat(chunks);
          const contentType = res.headers['content-type'] || 'image/jpeg';
          resolve({ buffer, contentType });
        });
        res.on('error', reject);
      }
    );
    req.on('error', reject);
    req.on('timeout', () => {
      req.destroy();
      reject(new Error(`Timeout downloading ${url}`));
    });
  });
}

async function uploadFileToR2(buffer, fileName, contentType) {
  const timestamp = Date.now();
  const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
  const key = `uploads/2026/08/${timestamp}-${safeName}`;

  await s3.send(
    new PutObjectCommand({
      Bucket: r2Config.bucketName,
      Key: key,
      Body: buffer,
      ContentType: contentType,
    })
  );

  const url = `/api/media/view?key=${encodeURIComponent(key)}`;
  console.log(`[R2 Uploaded] ${key} (${Math.round(buffer.length / 1024)} KB) -> ${url}`);
  return { key, url, size: buffer.length };
}

// Curated high-res imagery for thermal insulation, building walls, HVAC, and acoustics
const imageManifest = [
  {
    target: 'banner-hero-1',
    fileName: 'glass-wool-architecture-hero.jpg',
    url: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1920&q=85',
    title: 'Modern Architecture Glass Wool Insulation Hero',
  },
  {
    target: 'banner-hero-2',
    fileName: 'hvac-air-conditioning-ducts-hero.jpg',
    url: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=1920&q=85',
    title: 'HVAC Duct & Rubber Foam Insulation Hero',
  },
  {
    target: 'banner-hero-3',
    fileName: 'acoustic-soundproofing-auditorium-hero.jpg',
    url: 'https://images.unsplash.com/photo-1517581177682-a085bb7ffb15?auto=format&fit=crop&w=1920&q=85',
    title: 'Acoustic Soundproofing Wall Panels Hero',
  },
  {
    target: 'prod-glass-wool-blanket',
    fileName: 'centrifugal-glass-wool-blanket-aluminum.jpg',
    url: 'https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=1000&q=85',
    title: 'Centrifugal Glass Wool Blanket with Reinforced Aluminum Foil',
  },
  {
    target: 'prod-glass-wool-board',
    fileName: 'high-density-glass-wool-board-wall.jpg',
    url: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1000&q=85',
    title: 'High-Density Hydrophobic Glass Wool Board for Walls',
  },
  {
    target: 'prod-rubber-foam-sheet',
    fileName: 'elastomeric-rubber-foam-sheet-roll.jpg',
    url: 'https://images.unsplash.com/photo-1587293852726-70cdb56c2866?auto=format&fit=crop&w=1000&q=85',
    title: 'Flexible Elastomeric Rubber Foam Sheet & Roll',
  },
  {
    target: 'prod-rubber-foam-tube',
    fileName: 'rubber-foam-pipe-insulation-tube-ac.jpg',
    url: 'https://images.unsplash.com/photo-1581092795360-fd1ca04f0952?auto=format&fit=crop&w=1000&q=85',
    title: 'Rubber Foam Pipe Tube for Air Conditioning',
  },
  {
    target: 'prod-acoustic-panel',
    fileName: 'fabric-wrapped-acoustic-absorber-panel.jpg',
    url: 'https://images.unsplash.com/photo-1590402494682-cd3fb53b1f70?auto=format&fit=crop&w=1000&q=85',
    title: 'Fabric-Wrapped Glass Wool Acoustic Wall Panel',
  },
  {
    target: 'prod-removable-jacket',
    fileName: 'custom-removable-insulation-jacket-valve.jpg',
    url: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1000&q=85',
    title: 'Custom Removable Thermal Insulation Jacket',
  },
  {
    target: 'cat-glass-wool',
    fileName: 'category-glass-wool-insulation.jpg',
    url: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=800&q=80',
    title: 'Glass Wool Category Banner',
  },
  {
    target: 'cat-rubber-foam',
    fileName: 'category-rubber-foam-insulation.jpg',
    url: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=800&q=80',
    title: 'Rubber Foam Category Banner',
  },
  {
    target: 'cat-acoustic',
    fileName: 'category-acoustic-panels.jpg',
    url: 'https://images.unsplash.com/photo-1517581177682-a085bb7ffb15?auto=format&fit=crop&w=800&q=80',
    title: 'Acoustic Panels Category Banner',
  },
  {
    target: 'cat-jackets',
    fileName: 'category-removable-jackets.jpg',
    url: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=800&q=80',
    title: 'Removable Jackets Category Banner',
  },
  {
    target: 'factory-facility',
    fileName: 'armortherm-high-tech-manufacturing-facility.jpg',
    url: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=1200&q=85',
    title: 'Factory Automated Manufacturing Facility',
  },
];

async function main() {
  console.log('=== Starting Cloudflare R2 High-Resolution Imagery Deployment ===');
  const uploadedMap = {};

  for (const item of imageManifest) {
    try {
      console.log(`\n[Downloading] ${item.title} from ${item.url}...`);
      const { buffer, contentType } = await downloadImage(item.url);
      console.log(`Downloaded ${buffer.length} bytes. Uploading to Cloudflare R2 bucket "${r2Config.bucketName}"...`);
      
      const { key, url, size } = await uploadFileToR2(buffer, item.fileName, contentType);
      uploadedMap[item.target] = url;

      // Save to mediaAsset in DB
      await prisma.mediaAsset.upsert({
        where: { id: `r2-seed-${item.target}` },
        update: {
          name: item.title,
          url,
          key,
          mimeType: contentType,
          size,
          provider: 'R2',
        },
        create: {
          id: `r2-seed-${item.target}`,
          name: item.title,
          originalName: item.fileName,
          url,
          key,
          mimeType: contentType,
          size,
          provider: 'R2',
        },
      });
    } catch (err) {
      console.error(`Error processing ${item.target}:`, err.message);
    }
  }

  console.log('\n=== Updating Database Entities with R2 Media URLs ===');

  // 1. Update Banners
  if (uploadedMap['banner-hero-1']) {
    await prisma.banner.deleteMany({});
    await prisma.banner.createMany({
      data: [
        {
          title: 'Glass Wool & Rubber Foam Thermal Insulation Systems',
          subtitle: 'Class A1 / Class 0 Fireproof, Engineered for Building Walls, HVAC Ducts, and Acoustic Absorption',
          imageUrl: uploadedMap['banner-hero-1'],
          buttonText: 'Explore Product Catalog',
          link: '/products',
          sortOrder: 1,
          isActive: true,
        },
        {
          title: 'Closed-Cell Elastomeric Rubber Foam for Air Conditioning',
          subtitle: 'Class 0 Flame Retardant, Anti-Condensation & High Thermal Efficiency (µ ≥ 10,000)',
          imageUrl: uploadedMap['banner-hero-2'] || uploadedMap['banner-hero-1'],
          buttonText: 'View Rubber Foam Solutions',
          link: '/categories/rubber-foam-insulation',
          sortOrder: 2,
          isActive: true,
        },
        {
          title: 'Architectural & Studio Acoustic Soundproofing Panels',
          subtitle: 'Class A1 Incombustible Core with Exceptional NRC 0.95 Noise Absorption',
          imageUrl: uploadedMap['banner-hero-3'] || uploadedMap['banner-hero-1'],
          buttonText: 'Acoustic Products',
          link: '/categories/acoustic-soundproofing-panels',
          sortOrder: 3,
          isActive: true,
        },
      ],
    });
    console.log('✓ Hero Banners updated with R2 images');
  }

  // 2. Update Categories
  const categoryUpdates = [
    { slug: 'glass-wool-insulation', img: uploadedMap['cat-glass-wool'] },
    { slug: 'rubber-foam-insulation', img: uploadedMap['cat-rubber-foam'] },
    { slug: 'acoustic-soundproofing-panels', img: uploadedMap['cat-acoustic'] },
    { slug: 'removable-insulation-jackets', img: uploadedMap['cat-jackets'] },
  ];

  for (const cat of categoryUpdates) {
    if (cat.img) {
      await prisma.category.updateMany({
        where: { slug: cat.slug },
        data: { image: cat.img },
      });
      console.log(`✓ Category "${cat.slug}" updated with R2 image`);
    }
  }

  // 3. Update Products
  const productUpdates = [
    {
      slug: 'centrifugal-glass-wool-blanket-aluminum-foil',
      cover: uploadedMap['prod-glass-wool-blanket'],
      images: JSON.stringify([uploadedMap['prod-glass-wool-blanket'], uploadedMap['banner-hero-1']]),
    },
    {
      slug: 'high-density-hydrophobic-glass-wool-board',
      cover: uploadedMap['prod-glass-wool-board'],
      images: JSON.stringify([uploadedMap['prod-glass-wool-board'], uploadedMap['cat-glass-wool']]),
    },
    {
      slug: 'flexible-elastomeric-rubber-foam-sheet-roll',
      cover: uploadedMap['prod-rubber-foam-sheet'],
      images: JSON.stringify([uploadedMap['prod-rubber-foam-sheet'], uploadedMap['banner-hero-2']]),
    },
    {
      slug: 'rubber-foam-pipe-insulation-tube',
      cover: uploadedMap['prod-rubber-foam-tube'],
      images: JSON.stringify([uploadedMap['prod-rubber-foam-tube'], uploadedMap['cat-rubber-foam']]),
    },
    {
      slug: 'fabric-wrapped-glass-wool-acoustic-panel',
      cover: uploadedMap['prod-acoustic-panel'],
      images: JSON.stringify([uploadedMap['prod-acoustic-panel'], uploadedMap['banner-hero-3']]),
    },
    {
      slug: 'custom-valve-flange-insulation-jacket',
      cover: uploadedMap['prod-removable-jacket'],
      images: JSON.stringify([uploadedMap['prod-removable-jacket'], uploadedMap['cat-jackets']]),
    },
  ];

  for (const prod of productUpdates) {
    if (prod.cover) {
      await prisma.product.updateMany({
        where: { slug: prod.slug },
        data: {
          coverImage: prod.cover,
          images: prod.images,
        },
      });
      console.log(`✓ Product "${prod.slug}" updated with R2 image`);
    }
  }

  await prisma.$disconnect();
  console.log('\n=== All R2 Images Uploaded & Database Updated Successfully ===');
}

main().catch((err) => {
  console.error('Fatal execution error:', err);
  process.exit(1);
});
