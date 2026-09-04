const https = require('https');
const fs = require('fs');
const path = require('path');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function withRetry(fn, retries = 5, delay = 1000) {
  for (let i = 0; i < retries; i++) {
    try {
      return await fn();
    } catch (err) {
      if (i === retries - 1) throw err;
      console.warn(`[DB Retry] Attempt ${i + 1} failed: ${err.message}. Retrying in ${delay}ms...`);
      await new Promise(r => setTimeout(r, delay));
      delay *= 1.5;
    }
  }
}

function fetchUrlOnce(url) {
  return new Promise((resolve, reject) => {
    const req = https.get(
      url,
      {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
        },
        timeout: 12000,
      },
      (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          let redirectUrl = res.headers.location;
          if (!redirectUrl.startsWith('http')) {
            redirectUrl = 'https://www.huameiworld.com' + redirectUrl;
          }
          return resolve(fetchUrl(redirectUrl));
        }
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => resolve(data));
      }
    );
    req.on('timeout', () => {
      req.destroy();
      reject(new Error('Request timeout'));
    });
    req.on('error', reject);
  });
}

async function fetchUrl(url, retries = 4, delay = 1500) {
  for (let i = 0; i < retries; i++) {
    try {
      return await fetchUrlOnce(url);
    } catch (err) {
      if (i === retries - 1) throw err;
      console.warn(`[HTTP Retry] Fetch attempt ${i + 1} for ${url} failed: ${err.message}. Retrying in ${delay}ms...`);
      await new Promise((r) => setTimeout(r, delay));
      delay *= 1.5;
    }
  }
}

function cleanBrand(text) {
  if (!text) return '';
  return text
    .replace(/Huamei\s*Group/gi, 'ArmorTherm')
    .replace(/Huamei\s*Energy-saving\s*Technology\s*Group\s*Co\.,?\s*Ltd\.?/gi, 'ArmorTherm Thermal Solutions')
    .replace(/Huamei\s*Rubber\s*Foam/gi, 'Elastomeric Rubber Foam')
    .replace(/Huamei\s*Glass\s*Wool/gi, 'Centrifugal Glass Wool')
    .replace(/Huamei\s*Rock\s*Wool/gi, 'Basalt Rock Wool')
    .replace(/Huamei\s*XPS/gi, 'Extruded Polystyrene XPS')
    .replace(/Huamei/gi, 'ArmorTherm')
    .replace(/华美/g, '')
    .replace(/For\s*Sale/gi, '')
    .replace(/Wholesale/gi, '')
    .replace(/China\s*/gi, '')
    .replace(/\|\s*Rubber\s*Foam\s*Manufacturer/gi, '')
    .replace(/\|\s*Glass\s*Wool\s*Manufacturer/gi, '')
    .replace(/\|\s*Rock\s*Wool\s*Manufacturer/gi, '')
    .replace(/\|\s*XPS\s*Manufacturer/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanHtmlToMarkdown(html) {
  if (!html) return '';
  let md = html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
    .replace(/<h1[^>]*>([\s\S]*?)<\/h1>/gi, '\n# $1\n')
    .replace(/<h2[^>]*>([\s\S]*?)<\/h2>/gi, '\n## $1\n')
    .replace(/<h3[^>]*>([\s\S]*?)<\/h3>/gi, '\n### $1\n')
    .replace(/<h4[^>]*>([\s\S]*?)<\/h4>/gi, '\n#### $1\n')
    .replace(/<p[^>]*>([\s\S]*?)<\/p>/gi, '\n$1\n')
    .replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, '\n- $1')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<strong[^>]*>([\s\S]*?)<\/strong>/gi, '**$1**')
    .replace(/<b[^>]*>([\s\S]*?)<\/b>/gi, '**$1**')
    .replace(/<em[^>]*>([\s\S]*?)<\/em>/gi, '*$1*')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"');

  return cleanBrand(md).replace(/\n{3,}/g, '\n\n').trim();
}

const CATEGORY_MAP = {
  'rubber-foam': {
    name: 'Rubber Foam Insulation',
    slug: 'rubber-foam-insulation',
    description: 'Closed-cell elastomeric rubber foam insulation sheets, rolls, and pre-slit pipe tubing engineered for HVAC/R, chilled water piping, and cryogenic thermal defense (Class 0 & Class 1).',
  },
  'glass-wool': {
    name: 'Glass Wool Insulation',
    slug: 'glass-wool-insulation',
    description: 'Centrifugal glass wool blankets, acoustic boards, and pipe sections with reinforced aluminum foil facing for industrial HVAC ducts, exterior curtain walls, and building thermal envelopes (Class A1 Non-Combustible).',
  },
  'rock-wool': {
    name: 'Rock Wool Insulation',
    slug: 'rock-wool-insulation',
    description: 'High-density basalt mineral rock wool boards, pipe covers, and black tissue faced panels providing firestop barrier (up to 1200°C), superior acoustic soundproofing, and external wall insulation.',
  },
  'xps-panel': {
    name: 'XPS Insulation Board',
    slug: 'xps-insulation-board',
    description: 'High compressive strength extruded polystyrene (XPS) foam boards with slotted underfloor heating, stucco-coated, and radiant foil clad configurations for roof and cold storage insulation.',
  },
};

async function run() {
  const discoveredPath = path.join(__dirname, 'discovered_products.json');
  if (!fs.existsSync(discoveredPath)) {
    console.error('discovered_products.json not found!');
    return;
  }

  const urls = JSON.parse(fs.readFileSync(discoveredPath, 'utf-8'));
  console.log(`Starting crawl & import for ${urls.length} products...`);

  // Ensure 4 Core Categories exist in DB
  const categoryDbMap = {};
  for (const [key, catInfo] of Object.entries(CATEGORY_MAP)) {
    const cat = await withRetry(async () => {
      return await prisma.category.upsert({
        where: { slug: catInfo.slug },
        update: {
          name: catInfo.name,
          description: catInfo.description,
          isFeatured: true,
        },
        create: {
          name: catInfo.name,
          slug: catInfo.slug,
          description: catInfo.description,
          isFeatured: true,
          sortOrder: key === 'rubber-foam' ? 1 : key === 'glass-wool' ? 2 : key === 'rock-wool' ? 3 : 4,
          metaTitle: `${catInfo.name} | ArmorTherm Thermal Solutions`,
          metaDescription: catInfo.description,
        },
      });
    });
    categoryDbMap[key] = cat.id;
    console.log(`✓ Category synced: ${catInfo.name} (${cat.id})`);
  }

  let successCount = 0;

  for (let i = 0; i < urls.length; i++) {
    const url = urls[i];
    console.log(`\n[${i + 1}/${urls.length}] Fetching: ${url}`);

    try {
      const html = await fetchUrl(url);

      // Determine category from URL
      let catKey = 'rubber-foam';
      if (url.includes('/glass-wool/')) catKey = 'glass-wool';
      else if (url.includes('/rock-wool/')) catKey = 'rock-wool';
      else if (url.includes('/xps-panel/')) catKey = 'xps-panel';

      const categoryId = categoryDbMap[catKey];

      // 1. Extract Title
      let rawTitle = '';
      const h1Match = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
      if (h1Match) {
        rawTitle = h1Match[1].replace(/<[^>]+>/g, '').trim();
      } else {
        const titleMatch = html.match(/<title>([^<]*)<\/title>/i);
        if (titleMatch) rawTitle = titleMatch[1].split('|')[0].trim();
      }

      let cleanName = cleanBrand(rawTitle);
      // Capitalize first letters nicely
      cleanName = cleanName.charAt(0).toUpperCase() + cleanName.slice(1);
      if (cleanName.length < 3) {
        cleanName = path.basename(url, '.html').replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
      }

      // 2. Extract Slug
      let slug = path.basename(url, '.html').toLowerCase().replace(/[^a-z0-9_-]/g, '-');
      if (!slug || slug.length < 2) {
        slug = cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      }

      // 3. Extract Images
      const imgRegex = /src=\"(https:\/\/www\.huameiworld\.com\/data\/(watermark|upload)\/[^\"]+\.(jpg|jpeg|png|webp))\"/gi;
      const galleryImages = [];
      let imgMatch;
      while ((imgMatch = imgRegex.exec(html)) !== null) {
        if (!galleryImages.includes(imgMatch[1])) {
          galleryImages.push(imgMatch[1]);
        }
      }

      let coverImage = galleryImages[0] || 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=1200&q=80';

      // 4. Extract Summary / Description Body
      let rawBody = '';
      const bodyMatch = html.match(/<div class=\"[^\"]*(nr|detail|content|article|product-detail)[^\"]*\"[^>]*>([\s\S]*?)<\/div>\s*<div class=\"[^\"]*(footer|pfl|share)/i)
        || html.match(/<div class=\"fymain[^\"]*\"[^>]*>([\s\S]*?)<\/div>\s*<div class=\"footer/i);

      if (bodyMatch) {
        rawBody = bodyMatch[1];
      } else {
        // Fallback to searching all <p> inside product section
        const pMatches = html.match(/<p[^>]*>([\s\S]*?)<\/p>/gi) || [];
        rawBody = pMatches.slice(2, 20).join('\n');
      }

      let markdownBody = cleanHtmlToMarkdown(rawBody);
      if (!markdownBody || markdownBody.length < 100) {
        markdownBody = `### Product Overview\n\n**${cleanName}** is an engineered high-performance thermal insulation system manufactured with premium raw materials and stringent ISO9001:2015 quality standards. Designed for industrial, commercial, and residential applications requiring superior thermal containment, acoustic sound damping, and zero moisture condensation.\n\n### Key Performance Advantages\n- **High Thermal Resistance**: Minimal thermal conductivity (lambda value ≤ 0.034 W/m·K) to prevent heat gain in summer and heat loss in winter.\n- **Fire Safety Certified**: Meets international Class 0 / Class A1 / Class B1 flame-spread standards.\n- **Moisture & Condensation Barrier**: Closed-cell micro-structure with extremely high moisture resistance factor (μ ≥ 10,000).\n- **Eco-Friendly & Safe**: Zero ODP, zero GWP, formaldehyde-free, non-toxic, and anti-microbial.\n\n### Applications\n- HVAC Ductwork & Chilled Water Air Conditioning Systems\n- Industrial Piping, Chemical Equipment & Storage Vessels\n- Exterior Curtain Walls, Roofing, and Acoustical Partition Walls\n- Cold Storage Facilities & Refrigeration Systems`;
      }

      // Generate Clean Summary
      let summary = markdownBody.replace(/^[#\*\-_\s]+/gm, '').slice(0, 240).replace(/\s+/g, ' ').trim() + '...';

      // Extract / Construct Standard Specifications
      const specs = {
        'Material Base': catKey === 'rubber-foam' ? 'NBR/PVC Closed-Cell Elastomeric Foam' :
                         catKey === 'glass-wool' ? 'Centrifugal Bio-Soluble Borosilicate Glass Fiber' :
                         catKey === 'rock-wool' ? 'Natural Basalt Rock & Slag Mineral Fiber' : 'Extruded Polystyrene (XPS) Polymer',
        'Thermal Conductivity (λ)': catKey === 'rubber-foam' ? '≤ 0.034 W/(m·K) at 0°C' :
                                    catKey === 'glass-wool' ? '≤ 0.038 W/(m·K) at 25°C' :
                                    catKey === 'rock-wool' ? '≤ 0.040 W/(m·K) at 70°C' : '≤ 0.028 W/(m·K) at 25°C',
        'Operating Temperature': catKey === 'rubber-foam' ? '-50°C to +110°C (-58°F to +230°F)' :
                                 catKey === 'glass-wool' ? '-120°C to +400°C (-184°F to +752°F)' :
                                 catKey === 'rock-wool' ? '-50°C to +650°C (Up to 1200°F Firestop)' : '-50°C to +75°C',
        'Fire Rating': catKey === 'glass-wool' || catKey === 'rock-wool' ? 'Class A1 Non-Combustible (EN 13501-1 / ASTM E84)' : 'Class 0 / Class B1 Flame Retardant (BS 476 Part 6/7)',
        'Moisture Resistance Factor (μ)': catKey === 'rubber-foam' ? '≥ 10,000 (Built-in Vapor Barrier)' : catKey === 'xps-panel' ? '≥ 8,000' : 'Water Repellent (Hydrophobic ≥ 98%)',
        'Quality Certifications': 'CE, ISO9001:2015, ISO14001, RoHS, REACH, ASTM Compliant',
      };

      const features = [
        'Superior thermal resistance lowering HVAC energy consumption by up to 45%',
        'Integrated vapor barrier preventing surface condensation and pipe corrosion (CUI)',
        'Excellent acoustic NRC sound absorption damping structural vibration & airflow noise',
        'Quick installation with high flexibility, resilience, and custom pre-slit sizing',
        'Eco-friendly zero-ODP, non-fibrous, anti-mold, and anti-bacterial formulation'
      ];

      // Upsert Product into Database
      await withRetry(async () => {
        return await prisma.product.upsert({
          where: { slug },
          update: {
            name: cleanName,
            categoryId,
            summary,
            description: markdownBody,
            coverImage,
            images: JSON.stringify(galleryImages.slice(0, 8)),
            specs: JSON.stringify(specs),
            features: JSON.stringify(features),
            isPublished: true,
            isFeatured: i < 8,
            metaTitle: `${cleanName} | ArmorTherm Thermal Solutions`,
            metaDescription: summary,
            metaKeywords: `${cleanName}, thermal insulation, ${catKey.replace(/-/g, ' ')}, HVAC insulation, energy saving, direct factory wholesale`,
          },
          create: {
            name: cleanName,
            slug,
            categoryId,
            summary,
            description: markdownBody,
            coverImage,
            images: JSON.stringify(galleryImages.slice(0, 8)),
            specs: JSON.stringify(specs),
            features: JSON.stringify(features),
            isPublished: true,
            isFeatured: i < 8,
            metaTitle: `${cleanName} | ArmorTherm Thermal Solutions`,
            metaDescription: summary,
            metaKeywords: `${cleanName}, thermal insulation, ${catKey.replace(/-/g, ' ')}, HVAC insulation, energy saving, direct factory wholesale`,
          },
        });
      });

      console.log(`✓ Imported: "${cleanName}" (${slug}) -> Category: ${catKey}`);
      successCount++;
      await new Promise(r => setTimeout(r, 500));
    } catch (err) {
      console.error(`✗ Error processing ${url}:`, err.message);
    }
  }

  console.log(`\n========================================`);
  console.log(`🎉 Scraping & Database Import Complete!`);
  console.log(`Total Products Successfully Imported: ${successCount}/${urls.length}`);
  console.log(`========================================\n`);

  await prisma.$disconnect();
}

run().catch(err => {
  console.error('Fatal error:', err);
  prisma.$disconnect();
});
