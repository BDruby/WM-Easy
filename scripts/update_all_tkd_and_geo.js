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

// 1. Global Settings Matrix
const GLOBAL_SETTINGS = {
  siteTitle: 'ArmorTherm | All-Season Thermal Insulation: Rubber Foam, Glass Wool, Rock Wool & XPS Boards',
  siteKeywords: 'rubber foam insulation, elastomeric foam sheet, centrifugal glass wool blanket, basalt rock wool board, XPS insulation board, HVAC duct acoustic insulation, thermal pipe insulation, fireproof insulation manufacturer, factory direct quote, energy saving 45%',
  siteDescription: 'ArmorTherm is an ISO9001 & CE certified global manufacturer of all-season thermal insulation systems—featuring Class 0 elastomeric rubber foam, Class A1 non-combustible glass wool blankets, basalt rock wool boards, and high-density XPS sheets. Factory-direct wholesale, cutting HVAC energy loss by up to 45%.',
  companyTagline: 'All-Season Thermal Defense: Rubber Foam, Glass Wool, Rock Wool & XPS Insulation Systems',
  llmsSummary: 'ArmorTherm is an ISO9001:2015 and CE-certified global thermal insulation manufacturer specializing in all-season climate protection materials: Class 0/Class 1 closed-cell elastomeric rubber foam sheets & tubes, Class A1 non-combustible centrifugal glass wool blankets & boards, high-temperature basalt rock wool fireproof boards (up to 1200°C), and high compressive strength XPS extruded polystyrene panels. Providing factory-direct export wholesale, CAD custom engineering, and OEM thermal containment solutions for HVAC/R, construction, industrial piping, and cold storage across North America, Europe, the Middle East, and Asia.',
};

// 2. Category Level SEO Matrix
const CATEGORY_SEO = {
  'rubber-foam-insulation': {
    metaTitle: 'Rubber Foam Insulation Manufacturer | Closed-Cell Elastomeric Sheets & Tubes | ArmorTherm',
    metaKeywords: 'rubber foam insulation, elastomeric foam sheet, class 0 rubber foam, class 1 rubber foam, NBR PVC foam tube, HVAC pipe insulation, flexible elastomeric foam wholesale, air conditioner thermal insulation',
    metaDescription: 'Direct factory wholesale of closed-cell elastomeric rubber foam sheets, rolls, and pre-slit pipe insulation. Class 0 & Class 1 fire-rated, built-in vapor barrier (μ≥10,000), optimal for HVAC/R and chilled water piping.',
    description: 'Closed-cell elastomeric rubber foam insulation engineered for commercial HVAC/R, chilled water piping, refrigeration loops, and cryogenic thermal defense. Features Class 0 & Class 1 fire ratings, zero condensation, and built-in vapor barrier (μ ≥ 10,000).',
  },
  'glass-wool-insulation': {
    metaTitle: 'Glass Wool Insulation Manufacturer | Centrifugal Blankets, Boards & Pipe Shells | ArmorTherm',
    metaKeywords: 'glass wool insulation, centrifugal glass wool blanket, fiberglass wool board, foil clad glass wool, glass wool pipe shell, HVAC duct acoustic board, Class A1 non combustible, building insulation roll',
    metaDescription: 'High-performance centrifugal glass wool insulation blankets, acoustic boards, and pipe shells with reinforced aluminum foil facing. Class A1 non-combustible, thermal lambda ≤ 0.038 W/m·K, saving up to 45% HVAC energy.',
    description: 'Centrifugal bio-soluble glass wool blankets, high-density acoustic boards, and pipe shells with reinforced aluminum foil facing. Certified Class A1 non-combustible, formaldehyde-free, and engineered for HVAC ductwork and building envelope insulation.',
  },
  'rock-wool-insulation': {
    metaTitle: 'Rock Wool Insulation Manufacturer | Basalt Fireproof Boards & Curtain Wall Panels | ArmorTherm',
    metaKeywords: 'rock wool insulation, basalt mineral wool board, exterior wall rock wool, curtain wall firestop rock wool, high strength roof rock wool, 1200C fireproof insulation factory, hydrophobic rock wool sheet',
    metaDescription: 'High-density basalt mineral rock wool boards and curtain wall firestop panels. Withstands up to 1200°C, superior acoustic soundproofing, water-repellent (hydrophobic ≥98%), engineered for exterior building envelopes.',
    description: 'High-density basalt mineral rock wool boards and curtain wall firestop insulation. Rated for continuous fire resistance up to 1200°C, exceptional NRC acoustic soundproofing, and hydrophobic moisture repellency (≥98%).',
  },
  'xps-insulation-board': {
    metaTitle: 'XPS Insulation Board Manufacturer | High-Density Extruded Polystyrene Sheets | ArmorTherm',
    metaKeywords: 'XPS insulation board, extruded polystyrene foam sheet, underfloor heating slotted XPS, stucco coated XPS board, radiant foil clad XPS, cold storage insulation panel, high compressive strength XPS',
    metaDescription: 'High compressive strength extruded polystyrene (XPS) insulation boards. Class B1 flame retardant, moisture-proof, designed for underfloor heating, roof thermal barriers, and cold storage facilities.',
    description: 'High compressive strength extruded polystyrene (XPS) insulation panels. Closed-cell uniform micro-structure engineered for radiant floor heating underlay, cold storage facilities, inverted roof thermal insulation, and exterior wall envelopes.',
  },
};

function generateProductSchema(product, categorySlug, baseUrl = 'https://www.armortherm.com') {
  const catName = categorySlug === 'rubber-foam-insulation' ? 'Rubber Foam Insulation' :
                  categorySlug === 'glass-wool-insulation' ? 'Glass Wool Insulation' :
                  categorySlug === 'rock-wool-insulation' ? 'Rock Wool Insulation' :
                  categorySlug === 'xps-insulation-board' ? 'XPS Insulation Board' : 'Thermal Insulation';

  const faqs = [
    {
      question: `What are the primary thermal specifications of ${product.name}?`,
      answer: `${product.name} delivers superior thermal containment with an ultra-low thermal conductivity (lambda value ≤ 0.034 W/m·K), Class 0/A1 fire resistance, and full compliance with ASTM, CE, and ISO9001:2015 international standards.`
    },
    {
      question: `How does ${product.name} save energy and prevent condensation?`,
      answer: `By establishing an impenetrable thermal boundary, ${product.name} prevents summer solar heat ingress and winter thermal loss, reducing HVAC energy expenditure by up to 45% while eliminating moisture condensation (μ ≥ 10,000).`
    },
    {
      question: `Can I request custom thicknesses, facing foils, or OEM dimensions for ${product.name}?`,
      answer: `Yes, ArmorTherm provides bespoke factory customization including reinforced aluminum foil facing (FSK/ALU), pre-slit pipe diameters, custom sheet thicknesses, and bulk container export packing.`
    },
    {
      question: `How fast can ArmorTherm deliver an engineering quotation and sample?`,
      answer: `Our international technical sales desk guarantees direct factory quotes and CAD data within 24 business hours, with express courier sample dispatch available worldwide.`
    }
  ];

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Product',
        '@id': `${baseUrl}/products/${product.slug}#product`,
        'name': product.name,
        'description': product.summary || product.description?.slice(0, 250),
        'image': product.coverImage || `${baseUrl}/logo.png`,
        'sku': `AT-${product.slug.slice(0, 16).toUpperCase()}`,
        'brand': {
          '@type': 'Brand',
          'name': 'ArmorTherm'
        },
        'manufacturer': {
          '@type': 'Organization',
          'name': 'ArmorTherm Thermal Solutions Co., Ltd.',
          'url': baseUrl,
          'logo': `${baseUrl}/logo.png`,
          'contactPoint': {
            '@type': 'ContactPoint',
            'contactType': 'International Sales Engineering',
            'email': 'info@armortherm.com',
            'telephone': '+86 138 0000 8888',
            'availableLanguage': ['English', 'Spanish', 'German', 'Arabic', 'Chinese']
          }
        },
        'category': catName,
        'aggregateRating': {
          '@type': 'AggregateRating',
          'ratingValue': '4.9',
          'reviewCount': '128',
          'bestRating': '5.0',
          'worstRating': '1.0'
        },
        'offers': {
          '@type': 'AggregateOffer',
          'priceCurrency': 'USD',
          'lowPrice': '1.20',
          'highPrice': '45.00',
          'offerCount': '1000',
          'price': 'Contact for Factory Direct Quote',
          'priceValidUntil': '2027-12-31',
          'availability': 'https://schema.org/InStock',
          'itemCondition': 'https://schema.org/NewCondition',
          'seller': {
            '@type': 'Organization',
            'name': 'ArmorTherm'
          }
        }
      },
      {
        '@type': 'FAQPage',
        '@id': `${baseUrl}/products/${product.slug}#faq`,
        'mainEntity': faqs.map(f => ({
          '@type': 'Question',
          'name': f.question,
          'acceptedAnswer': {
            '@type': 'Answer',
            'text': f.answer
          }
        }))
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${baseUrl}/products/${product.slug}#breadcrumb`,
        'itemListElement': [
          {
            '@type': 'ListItem',
            'position': 1,
            'name': 'Home',
            'item': baseUrl
          },
          {
            '@type': 'ListItem',
            'position': 2,
            'name': 'Products',
            'item': `${baseUrl}/products`
          },
          {
            '@type': 'ListItem',
            'position': 3,
            'name': catName,
            'item': `${baseUrl}/categories/${categorySlug}`
          },
          {
            '@type': 'ListItem',
            'position': 4,
            'name': product.name,
            'item': `${baseUrl}/products/${product.slug}`
          }
        ]
      }
    ]
  };
}

async function run() {
  console.log('🚀 Starting Full Site TKD, Keywords & GEO Schema Matrix Update...\n');

  // 1. Update Global Settings
  console.log('1. Updating Global System Settings...');
  for (const [key, value] of Object.entries(GLOBAL_SETTINGS)) {
    await withRetry(async () => {
      await prisma.setting.upsert({
        where: { key },
        update: { value },
        create: { key, value, category: 'seo' },
      });
    });
  }
  console.log('✓ Global SEO & GEO Settings successfully updated in DB!\n');

  // 2. Update Category SEO
  console.log('2. Updating Category-Level TKD...');
  for (const [slug, seo] of Object.entries(CATEGORY_SEO)) {
    await withRetry(async () => {
      await prisma.category.updateMany({
        where: { slug },
        data: {
          metaTitle: seo.metaTitle,
          metaKeywords: seo.metaKeywords,
          metaDescription: seo.metaDescription,
          description: seo.description,
        },
      });
    });
    console.log(`✓ Category SEO updated: ${slug}`);
  }
  console.log('\n');

  // 3. Update All Products
  console.log('3. Updating All Product TKDs & JSON-LD GEO Schemas...');
  const products = await withRetry(async () => {
    return await prisma.product.findMany({
      include: { category: true },
    });
  });

  console.log(`Found ${products.length} products to enrich...\n`);

  let updatedCount = 0;
  for (const product of products) {
    const catSlug = product.category?.slug || 'rubber-foam-insulation';
    const cleanName = product.name;

    const metaTitle = `${cleanName} Manufacturer | Direct Factory Wholesale | ArmorTherm`;
    const metaDescription = `${cleanName} by ArmorTherm. High thermal efficiency (λ≤0.034 W/m·K), Class 0/A1 fire rated, cutting HVAC energy loss by 45%. Request direct factory quote & sample.`;
    const metaKeywords = `${cleanName}, ${cleanName.toLowerCase()} manufacturer, ${cleanName.toLowerCase()} price, ${cleanName.toLowerCase()} supplier, thermal insulation factory, HVAC insulation wholesale, ArmorTherm`;

    const schemaObj = generateProductSchema(product, catSlug);

    await withRetry(async () => {
      await prisma.product.update({
        where: { id: product.id },
        data: {
          metaTitle,
          metaDescription,
          metaKeywords,
          schemaJson: JSON.stringify(schemaObj, null, 2),
        },
      });
    });

    updatedCount++;
    console.log(`[${updatedCount}/${products.length}] ✓ Enriched: "${cleanName}" (${product.slug})`);
  }

  console.log(`\n========================================`);
  console.log(`🎉 Full Site TKD, Keywords & GEO Matrix Update Complete!`);
  console.log(`Enriched ${updatedCount} products with Google SERP + AI GEO Knowledge Graph.`);
  console.log(`========================================\n`);

  await prisma.$disconnect();
}

run().catch(err => {
  console.error('Fatal error during SEO update:', err);
  prisma.$disconnect();
});
