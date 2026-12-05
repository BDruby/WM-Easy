const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const CANONICAL_BASE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.688299.xyz').replace(/\/+$/, '');

async function withRetry(fn, retries = 5, delay = 1000) {
  for (let i = 0; i < retries; i++) {
    try {
      return await fn();
    } catch (err) {
      if (i === retries - 1) throw err;
      console.warn(`[DB Retry] Attempt ${i + 1} failed: ${err.message}. Retrying in ${delay}ms...`);
      await new Promise((r) => setTimeout(r, delay));
      delay *= 1.5;
    }
  }
}

// 1. Global Settings Matrix
const GLOBAL_SETTINGS = {
  canonicalBaseUrl: CANONICAL_BASE_URL,
  indexNowKey: 'armortherm-indexnow-688299',
  siteTitle: 'ArmorTherm | All-Season Thermal Insulation: Rubber Foam, Glass Wool, Rock Wool & XPS Boards',
  siteKeywords:
    'rubber foam insulation manufacturer, class 0 elastomeric foam sheet, centrifugal glass wool blanket factory, basalt rock wool board supplier, XPS insulation board wholesale, removable valve insulation jacket, silica aerogel blanket, HVAC duct acoustic insulation, EN 13501-1 A1, BS 476 Class 0',
  siteDescription:
    'ArmorTherm is an ISO 9001 & CE certified global manufacturer of industrial & architectural thermal insulation—featuring Class 0 elastomeric rubber foam, Class A1 glass wool blankets, 1200°C basalt rock wool boards, Class B1 XPS panels, and custom removable valve jackets. Factory-direct export wholesale.',
  companyTagline: 'All-Season Thermal Defense: Rubber Foam, Glass Wool, Rock Wool, XPS & Removable Valve Jackets',
  llmsSummary:
    'ArmorTherm is an ISO9001:2015 and CE-certified global thermal insulation manufacturer specializing in all-season climate protection materials: Class 0/Class 1 closed-cell elastomeric rubber foam sheets & tubes, Class A1 non-combustible centrifugal glass wool blankets & boards, high-temperature basalt rock wool fireproof boards (up to 1200°C), high compressive strength XPS extruded polystyrene panels, NRC 0.95 acoustic soundproofing panels, custom removable valve insulation jackets, hydrophobic silica aerogel blankets, and refractory ceramic fiber blankets (up to 1430°C).',
};

// 2. Category Level SEO & Clean Naming Matrix (metaTitle omits trailing "| ArmorTherm" because RootLayout applies title.template)
const CATEGORY_SEO = {
  'rubber-foam-insulation': {
    name: 'Rubber Foam Insulation',
    metaTitle: 'Rubber Foam Insulation Manufacturer | Closed-Cell Elastomeric Sheets & Tubes',
    metaKeywords:
      'rubber foam insulation manufacturer, elastomeric foam sheet wholesale, class 0 rubber foam, class 1 rubber foam, cryogenic rubber foam pipe, foil clad rubber foam HVAC',
    metaDescription:
      'Direct factory wholesale of closed-cell elastomeric rubber foam sheets, rolls, and pre-slit pipe insulation. BS 476 Class 0 & Class 1 fire-rated, built-in vapor barrier (μ≥10,000) for HVAC/R.',
    description:
      'Closed-cell elastomeric rubber foam insulation engineered for commercial HVAC/R, chilled water piping, refrigeration loops, and cryogenic thermal defense. Features Class 0 & Class 1 fire ratings, zero condensation, and built-in vapor barrier (μ ≥ 10,000).',
  },
  'glass-wool-insulation': {
    name: 'Glass Wool Insulation',
    metaTitle: 'Glass Wool Insulation Manufacturer | Class A1 Blankets, Boards & Pipe Shells',
    metaKeywords:
      'glass wool insulation factory, centrifugal glass wool blanket, high temperature glass wool board, laminating glass wool, glass wool pipe insulation, Class A1 non combustible',
    metaDescription:
      'High-performance centrifugal glass wool insulation blankets, acoustic boards, and pipe shells with reinforced aluminum foil facing. EN 13501-1 Class A1 non-combustible, λ ≤ 0.038 W/m·K.',
    description:
      'Centrifugal bio-soluble glass wool blankets, high-density acoustic boards, and pre-formed pipe shells with reinforced aluminum foil facing. Certified Class A1 non-combustible and engineered for HVAC ductwork and building envelopes.',
  },
  'rock-wool-insulation': {
    name: 'Rock Wool Insulation',
    metaTitle: 'Rock Wool Insulation Manufacturer | Basalt Fireproof Boards & Curtain Wall Panels',
    metaKeywords:
      'rock wool insulation manufacturer, basalt mineral wool board, curtain wall fireproof rock wool panel, high strength roof rock wool, 1200C fireproof insulation factory',
    metaDescription:
      'High-density basalt mineral rock wool boards and curtain wall firestop panels. Withstands up to 1200°C, superior acoustic soundproofing, hydrophobic ≥98%, engineered for exterior building envelopes.',
    description:
      'High-density basalt mineral rock wool boards and curtain wall firestop insulation. Rated for continuous fire resistance up to 1200°C, exceptional NRC acoustic absorption, and hydrophobic moisture repellency (≥98%).',
  },
  'xps-insulation-board': {
    name: 'XPS Insulation Board',
    metaTitle: 'XPS Insulation Board Manufacturer | Class B1 & Double-Slotted Underfloor Panels',
    metaKeywords:
      'XPS insulation board supplier, non combustible class B1 XPS, double slotted XPS underfloor heating panel, extruded polystyrene foam sheet, cold storage XPS board',
    metaDescription:
      'High compressive strength extruded polystyrene (XPS) insulation boards. Class B1 flame retardant, moisture-proof, designed for underfloor heating, roof thermal barriers, and cold storage.',
    description:
      'High compressive strength extruded polystyrene (XPS) insulation panels. Closed-cell uniform micro-structure engineered for radiant floor heating underlay, cold storage facilities, inverted roofs, and exterior wall envelopes.',
  },
  'acoustic-soundproofing-panels': {
    name: 'Acoustic Soundproofing Panels',
    metaTitle: 'Acoustic Soundproofing Panels Manufacturer | NRC 0.95 Studio & HVAC Baffles',
    metaKeywords:
      'acoustic soundproofing panels, sound absorbing foam, acoustic glass wool board, NRC 0.95 wall panels, studio acoustic insulation factory',
    metaDescription:
      'High-NRC architectural acoustic soundproofing panels and elastomeric noise damping boards for studios, auditoriums, mechanical rooms, and commercial interiors.',
    description:
      'High-absorption architectural acoustic panels and elastomeric sound-damping boards engineered for recording studios, auditoriums, HVAC plant rooms, and commercial interiors.',
  },
  'removable-insulation-jackets': {
    name: 'Removable Insulation Jackets & Accessories',
    metaTitle: 'Custom Removable Valve Insulation Jackets Manufacturer | Up to 1000°C',
    metaKeywords:
      'removable valve insulation jacket manufacturer, reusable thermal insulation blanket, steam valve flange insulation cover, HVAC adhesive sealing tape',
    metaDescription:
      '3D CAD custom removable thermal insulation jackets for steam valves, flanges, turbines, and heat exchangers. Cuts heat loss by up to 90% with 3–6 month ROI.',
    description:
      '3D-CAD tailored removable thermal insulation blankets for industrial steam valves, flanges, turbines, and heat exchangers, plus HVAC sealing tapes and fastening accessories.',
  },
  'aerogel-insulation-materials': {
    name: 'Aerogel & Nano Insulation Materials',
    metaTitle: 'Silica Aerogel Thermal Insulation Blanket Supplier | 0.018 W/m·K',
    metaKeywords:
      'silica aerogel insulation blanket supplier, hydrophobic aerogel thermal blanket wholesale, cryogenic aerogel insulation, CUI prevention blanket',
    metaDescription:
      'Superhydrophobic silica aerogel composite blankets with ultra-low thermal conductivity (0.018 W/m·K), rated -200°C to +650°C and Class A1 fireproof.',
    description:
      'Ultra-low thermal conductivity nanoporous silica aerogel blankets (-200°C to +650°C) engineered for industrial piping, cryogenic lines, and CUI prevention.',
  },
  'ceramic-fiber-products': {
    name: 'Ceramic Fiber & Refractory Materials',
    metaTitle: 'Refractory Ceramic Fiber Blanket Manufacturer | 1260°C–1430°C',
    metaKeywords:
      'refractory ceramic fiber blanket, 1260C ceramic fiber, 1430C zirconia fiber blanket, furnace lining insulation supplier',
    metaDescription:
      'Spun high-alumina and zirconia refractory ceramic fiber blankets rated 1260°C–1430°C for industrial furnaces, kilns, and petrochemical heaters.',
    description:
      'High-purity spun refractory ceramic fiber blankets, boards, and furnace modules rated from 1050°C to 1430°C for extreme industrial heat containment.',
  },
  'high-temp-fabrics-accessories': {
    name: 'High-Temp Fabrics & Accessories',
    metaTitle: 'High-Temperature Industrial Fabrics & Insulation Accessories',
    metaKeywords:
      'silicone coated fiberglass fabric, PTFE high temp cloth, silica fabric, stainless steel lacing anchors, insulation tape',
    metaDescription:
      'Industrial silicone/PTFE coated fiberglass fabrics, silica cloth, and fastening accessories for thermal jackets and expansion joints.',
    description:
      'Heavy-duty silicone-coated fiberglass, PTFE fabrics, high-silica cloth, and stainless steel fastening accessories for industrial insulation systems.',
  },
};

// Clean competitor/typo names while preserving target product recognizability and slugs
const PRODUCT_NAME_CLEANUPS = {
  'fireprooling-black-rock-wool-board': 'Fireproofing Black Rock Wool Board',
  'jingyi-rubber-foam-sound-insulation-board': 'ArmorTherm Acoustic Rubber Foam Sound Insulation Board',
  'meteryflex-rubber-foam-sheet': 'ArmorTherm Elastomeric Rubber Foam Sheet',
  'mlex-ikia-glass-wool-board': 'ArmorTherm IKIA Glass Wool Board',
  'mlex-glass-wool-blanket': 'ArmorTherm MLEX Glass Wool Blanket',
  'class-0-mlex-rubber-foam-sheet': 'ArmorTherm Class 0 MLEX Rubber Foam',
  'other-products': 'Adhesive Insulation Tape & Foil Seam Tape',
};

const BASELINE_CATEGORY_SPECS = {
  'glass-wool-insulation': [
    { label: 'Service Temperature Range', value: '-40°C to +450°C' },
    { label: 'Thermal Conductivity (λ @ 25°C)', value: '0.032 – 0.038 W/(m·K)' },
    { label: 'Fire Classification', value: 'EN 13501-1 Euroclass A1 Non-Combustible' },
    { label: 'Bulk Density Options', value: '12 – 96 kg/m³ (Custom OEM)' },
    { label: 'Acoustic Absorption (NRC)', value: '0.85 – 0.95 (ASTM C423)' },
    { label: 'Compliance & Packing', value: 'ISO 9001:2015, CE, ASTM C518 · 40HQ Vacuum-Compressed' },
  ],
  'rubber-foam-insulation': [
    { label: 'Service Temperature Range', value: '-50°C to +110°C' },
    { label: 'Thermal Conductivity (λ @ 0°C)', value: '≤ 0.034 W/(m·K)' },
    { label: 'Fire Classification', value: 'BS 476 Part 6 & 7 Class 0 / UL 94 V-0' },
    { label: 'Water Vapor Diffusion Resistance', value: 'µ ≥ 10,000 (Closed-Cell Vapor Barrier)' },
    { label: 'Bulk Density', value: '45 – 65 kg/m³' },
    { label: 'Compliance Standards', value: 'ISO 9001:2015, CE, ASTM C534, RoHS' },
  ],
  'rock-wool-insulation': [
    { label: 'Maximum Service / Firestop Temp', value: 'Up to +1200°C (Melting Point > 1000°C)' },
    { label: 'Thermal Conductivity (λ @ 25°C)', value: '0.035 – 0.040 W/(m·K)' },
    { label: 'Fire Classification', value: 'EN 13501-1 Euroclass A1 Non-Combustible' },
    { label: 'Hydrophobicity', value: '≥ 98% Water Repellent' },
    { label: 'Bulk Density Options', value: '80 – 180 kg/m³' },
    { label: 'Compliance Standards', value: 'ISO 9001:2015, CE, ASTM C612' },
  ],
  'xps-insulation-board': [
    { label: 'Service Temperature Range', value: '-50°C to +75°C' },
    { label: 'Thermal Conductivity (λ @ 25°C)', value: '0.028 – 0.032 W/(m·K)' },
    { label: 'Compressive Strength', value: '250 – 500 kPa' },
    { label: 'Fire Classification', value: 'GB 8624 Class B1 / ASTM E84' },
    { label: 'Water Absorption (96h Immersion)', value: '≤ 1.0% by volume' },
    { label: 'Compliance Standards', value: 'ISO 9001:2015, CE, ASTM C578' },
  ],
  'acoustic-soundproofing-panels': [
    { label: 'Noise Reduction Coefficient (NRC)', value: '0.85 – 1.00 (ASTM C423)' },
    { label: 'Thermal Conductivity (λ)', value: '0.034 – 0.036 W/(m·K)' },
    { label: 'Fire Classification', value: 'ASTM E84 Class A / BS 476 Class 0' },
    { label: 'Structure', value: 'High-Density Closed-Cell / Micro-Porous Acoustic Core' },
    { label: 'Compliance Standards', value: 'ISO 9001:2015, CE, RoHS' },
  ],
  'removable-insulation-jackets': [
    { label: 'Continuous Temperature Rating', value: '-50°C to +1000°C' },
    { label: 'Thermal Conductivity (@ 200°C)', value: '0.032 W/(m·K)' },
    { label: 'Fire Rating', value: 'Class A1 Non-Combustible Core' },
    { label: 'Compliance Standards', value: 'ISO 9001:2015, CE, ASTM C1129' },
  ],
};

function cleanProductCopy(text) {
  if (!text || typeof text !== 'string') return text;
  return text
    .replace(/glass woo&#39;s?/gi, "glass wool's")
    .replace(/glass woo'/gi, "glass wool's")
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/\bJingyi\b/gi, 'ArmorTherm')
    .replace(/\bMeteryflex\b/gi, 'ArmorTherm')
    .replace(/\bArmorTherm\s+ArmorTherm\b/gi, 'ArmorTherm');
}

function hasNonEmptySpecs(raw) {
  if (!raw || typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (!trimmed || trimmed === '{}' || trimmed === '[]') return false;
  try {
    const parsed = JSON.parse(trimmed);
    if (Array.isArray(parsed)) return parsed.length > 0;
    if (parsed && typeof parsed === 'object') return Object.keys(parsed).length > 0;
    return false;
  } catch {
    return false;
  }
}

const FLAGSHIP_PRODUCTS = [
  {
    name: 'Custom Removable Valve & Flange Thermal Insulation Jacket',
    slug: 'custom-valve-flange-insulation-jacket',
    subtitle: 'Engineered Quick-Release Thermal Protection for Steam & Petrochemical Valves (Up to 1000°C)',
    sku: 'AT-VJ-1000',
    categorySlug: 'removable-insulation-jackets',
    summary:
      'ArmorTherm custom valve and flange insulation jackets provide superior thermal energy conservation, OSHA-compliant burn protection, and tool-free quick removal in under 3 minutes for maintenance.',
    description: `### Product Overview
ArmorTherm **Custom Removable Valve & Flange Insulation Jackets** are 3D-CAD tailored for gate valves, globe valves, ball valves, check valves, and pipe flanges across chemical processing, power generation, district heating, and marine vessels.

### Multi-Layer Composite Construction
1. **Outer Shell**: Heavy-duty silicone-impregnated fiberglass fabric (waterproof, oil-resistant, UV/weather-resistant, flame retardant).
2. **Core Insulation**: High-density hydrophobic aerogel composite or needle-punched E-glass fiber mat.
3. **Inner Contact Layer**: High-temperature stainless steel wire-reinforced silica or fiberglass cloth rated up to 1000°C.
4. **Fastening System**: Industrial Kevlar/Nomex straps with stainless steel D-ring quick-release buckles.

### Key Engineering Benefits
- **Exceptional Energy Savings**: Reduces bare-valve heat radiation loss by **85% – 92%**.
- **Surface Temperature Reduction**: Drops valve surface temperature from 300°C+ down to **< 45°C**.
- **Simple Payback Period**: Typically **3 to 6 months** on continuous steam manifolds.`,
    features: [
      'Custom CAD/3D tailored to exact valve dimensions with zero thermal bridging',
      'Operating Temperature: -50°C to +1000°C (-58°F to +1832°F)',
      'Tool-free installation & removal in less than 3 minutes',
      'Class A1 Non-Combustible core materials certified to ASTM and EN standards',
      'Weatherproof, steam, oil, and chemical splash resistant outer shell',
    ],
    specs: [
      { label: 'Continuous Temperature Rating', value: 'Up to 1000°C (1832°F)' },
      { label: 'Thermal Conductivity (@ 200°C)', value: '0.032 W/(m·K)' },
      { label: 'Outer Shell Material', value: 'Silicone / PTFE Coated Fiberglass Fabric' },
      { label: 'Insulation Core', value: 'Aerogel Composite / E-Glass Fiber Mat' },
      { label: 'Thickness Options', value: '15mm, 25mm, 35mm, 50mm, or Custom' },
      { label: 'Fire Rating', value: 'Class A1 / UL 94 V-0 Non-Combustible' },
      { label: 'Certifications', value: 'ISO9001:2015, CE, RoHS, REACH' },
    ],
    coverImage: '/images/products/custom-valve-flange-insulation-jacket.webp',
    images: [
      '/images/products/custom-valve-flange-insulation-jacket.webp',
      '/images/products/other-products.webp',
    ],
    tags: ['Valve Insulation', 'Removable Jacket', 'Thermal Blanket', 'Energy Saving', 'Steam System'],
  },
  {
    name: 'Hydrophobic Silica Aerogel Thermal Insulation Blanket',
    slug: 'silica-aerogel-thermal-insulation-blanket',
    subtitle: 'Ultra-Low Thermal Conductivity Composite (0.018 W/m·K) for High-Temp & Cryogenic Lines',
    sku: 'AT-AERO-650',
    categorySlug: 'aerogel-insulation-materials',
    summary:
      'ArmorTherm Silica Aerogel Blanket is a nanoporous composite of silica aerogel and reinforced fibers, delivering unmatched thermal insulation efficiency with 1/3 to 1/5 the thickness of conventional insulation.',
    description: `### Nanotechnology in Thermal Insulation
ArmorTherm **Silica Aerogel Blanket** embeds nanoporous hydrophobic silica aerogel inside a flexible reinforced fiber matrix, suppressing conductive and convective heat transfer from **-200°C to +650°C**.

### Core Engineering Highlights
- **Super-Low Thermal Conductivity**: **0.018 – 0.020 W/(m·K)** at 25°C.
- **Ultra-Thin Profile**: Saves up to **70% installation space** compared to calcium silicate or mineral wool.
- **Superhydrophobic (≥ 99.5%)**: Repels liquid water while remaining vapor-permeable, eliminating Corrosion Under Insulation (CUI).`,
    features: [
      'Lowest thermal conductivity among solid industrial insulation materials (0.018 W/m·K)',
      'Operating Temperature: -200°C to +650°C (-328°F to +1200°F)',
      'Hydrophobicity ≥ 99.5%, preventing CUI and moisture degradation',
      'Ultra-slim space-saving profile (3mm, 6mm, 10mm)',
      'EN 13501-1 Class A1 non-combustible fire rating',
    ],
    specs: [
      { label: 'Service Temperature Range', value: '-200°C to +650°C' },
      { label: 'Thermal Conductivity (@ 25°C)', value: '0.018 – 0.020 W/(m·K)' },
      { label: 'Thermal Conductivity (@ 300°C)', value: '0.030 W/(m·K)' },
      { label: 'Density', value: '180 – 220 kg/m³' },
      { label: 'Hydrophobicity', value: '≥ 99.5%' },
      { label: 'Standard Roll Width', value: '1500 mm (59 inches)' },
      { label: 'Standard Thickness', value: '3mm, 6mm, 10mm' },
      { label: 'Combustion Performance', value: 'EN 13501-1 Class A1 / GB8624 A1' },
    ],
    coverImage: '/images/products/silica-aerogel-thermal-insulation-blanket.webp',
    images: ['/images/products/silica-aerogel-thermal-insulation-blanket.webp'],
    tags: ['Aerogel Blanket', 'Nano Insulation', 'Cryogenic Insulation', 'High Temp Blanket', 'CUI Protection'],
  },
  {
    name: 'Refractory Ceramic Fiber Blanket (1260°C - 1430°C)',
    slug: 'refractory-ceramic-fiber-blanket-1260-1430',
    subtitle: 'Spun High-Alumina & Zirconia Ceramic Fiber Blanket for Industrial Furnaces & Kiln Linings',
    sku: 'AT-CFB-1430',
    categorySlug: 'ceramic-fiber-products',
    summary:
      'ArmorTherm refractory ceramic fiber blankets feature long spun fiber cross-needled construction, offering outstanding tensile strength, low thermal capacity, and extreme thermal shock resistance up to 1430°C.',
    description: `### Extreme Heat Containment
ArmorTherm **Refractory Ceramic Fiber Blanket** is manufactured from high-purity alumina-silica and zirconia raw materials using spun double-needle-punching technology for petrochemical heaters, steel ladles, HRSG boilers, and tunnel kilns.`,
    features: [
      'Classification Temperatures: 1050°C, 1260°C, 1360°C, 1430°C (2600°F)',
      'Excellent thermal shock resistance with zero cracking under rapid cycling',
      'Low thermal conductivity and ultra-low heat storage capacity',
      'Double-needled structure for high handling tensile strength',
      'Binder-free with zero smoke or odor on initial firing',
    ],
    specs: [
      { label: 'Classification Temperature', value: '1260°C Standard / 1430°C Zirconia' },
      { label: 'Density Range', value: '96, 128, 160 kg/m³' },
      { label: 'Al2O3 Content', value: '45% – 55%' },
      { label: 'Linear Shrinkage (24h @ 1260°C)', value: '≤ 3%' },
      { label: 'Tensile Strength', value: '≥ 0.08 MPa' },
      { label: 'Roll Dimensions', value: '7200 x 610 x 25 mm / 3600 x 610 x 50 mm' },
    ],
    coverImage: '/images/products/refractory-ceramic-fiber-blanket-1260-1430.webp',
    images: ['/images/products/refractory-ceramic-fiber-blanket-1260-1430.webp'],
    tags: ['Ceramic Fiber', 'Refractory Blanket', 'Furnace Lining', '1430C Insulation'],
  },
];

function resolveAbsImg(coverImage, baseUrl) {
  const raw = (coverImage || '/images/product-default.webp').trim();
  if (raw.startsWith('http://') || raw.startsWith('https://')) return raw;
  return `${baseUrl}${raw.startsWith('/') ? '' : '/'}${raw}`;
}

function generateProductSchema(product, categorySlug, categoryName, baseUrl = CANONICAL_BASE_URL) {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const productUrl = `${cleanBase}/products/${product.slug}`;
  const imageUrl = resolveAbsImg(product.coverImage, cleanBase);
  const catName = categoryName || 'Thermal Insulation';

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Product',
        '@id': `${productUrl}#product`,
        name: product.name,
        url: productUrl,
        description: product.summary || product.description?.slice(0, 280) || product.name,
        image: [imageUrl],
        sku: product.sku || `AT-${product.slug.slice(0, 16).toUpperCase()}`,
        brand: {
          '@type': 'Brand',
          name: 'ArmorTherm',
        },
        manufacturer: {
          '@type': 'Organization',
          name: 'ArmorTherm Thermal Solutions Co., Ltd.',
          url: cleanBase,
          logo: `${cleanBase}/logo.png`,
        },
        category: catName,
        offers: {
          '@type': 'Offer',
          priceCurrency: 'USD',
          availability: 'https://schema.org/InStock',
          itemCondition: 'https://schema.org/NewCondition',
          url: productUrl,
          seller: {
            '@type': 'Organization',
            name: 'ArmorTherm Thermal Solutions Co., Ltd.',
            url: cleanBase,
          },
        },
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${productUrl}#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: cleanBase },
          { '@type': 'ListItem', position: 2, name: 'Products', item: `${cleanBase}/products` },
          { '@type': 'ListItem', position: 3, name: catName, item: `${cleanBase}/categories/${categorySlug}` },
          { '@type': 'ListItem', position: 4, name: product.name, item: productUrl },
        ],
      },
    ],
  };
}

async function run() {
  console.log(`🚀 Starting Full Site TKD, Keywords & GEO Schema Matrix Update (${CANONICAL_BASE_URL})...\n`);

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

  // 2. Ensure & Update Category Names + TKD
  console.log('2. Cleaning Category Names & Updating Category-Level TKD...');
  const catMap = new Map();
  for (const [slug, seo] of Object.entries(CATEGORY_SEO)) {
    const cat = await withRetry(async () => {
      return await prisma.category.upsert({
        where: { slug },
        update: {
          name: seo.name,
          metaTitle: seo.metaTitle,
          metaKeywords: seo.metaKeywords,
          metaDescription: seo.metaDescription,
          description: seo.description,
        },
        create: {
          name: seo.name,
          slug,
          image: `/images/categories/${slug}.webp`,
          metaTitle: seo.metaTitle,
          metaKeywords: seo.metaKeywords,
          metaDescription: seo.metaDescription,
          description: seo.description,
          isFeatured: true,
        },
      });
    });
    catMap.set(slug, cat);
    console.log(`✓ Category ready: ${slug} -> "${cat.name}"`);
  }
  console.log('');

  // 3. Ensure 3 High-Margin Flagship Products exist (preserving existing clean images)
  console.log('3. Ensuring 3 High-Margin Flagship Products...');
  for (const fp of FLAGSHIP_PRODUCTS) {
    const cat = catMap.get(fp.categorySlug);
    const existing = await prisma.product.findUnique({ where: { slug: fp.slug } });
    if (!existing) {
      await withRetry(async () => {
        await prisma.product.create({
          data: {
            name: fp.name,
            slug: fp.slug,
            subtitle: fp.subtitle,
            sku: fp.sku,
            categoryId: cat ? cat.id : null,
            summary: fp.summary,
            description: fp.description,
            features: JSON.stringify(fp.features),
            specs: JSON.stringify(fp.specs),
            coverImage: fp.coverImage,
            images: JSON.stringify(fp.images),
            tags: JSON.stringify(fp.tags),
            isFeatured: true,
            isPublished: true,
          },
        });
      });
      console.log(`✓ Created flagship product: ${fp.slug}`);
    } else {
      console.log(`✓ Flagship product present: ${fp.slug} (keeping coverImage: ${existing.coverImage})`);
    }
  }
  console.log('');

  // 4. Populate acoustic-soundproofing-panels if currently empty
  const acousticCat = catMap.get('acoustic-soundproofing-panels');
  if (acousticCat) {
    const acousticCount = await prisma.product.count({
      where: { categoryId: acousticCat.id, isPublished: true },
    });
    if (acousticCount === 0) {
      const moved = await prisma.product.updateMany({
        where: {
          slug: {
            in: ['sound-absorbing-foam', 'jingyi-rubber-foam-sound-insulation-board'],
          },
        },
        data: { categoryId: acousticCat.id },
      });
      console.log(`✓ Linked ${moved.count} acoustic products to acoustic-soundproofing-panels.\n`);
    }
  }

  // 5. Update All Products (Clean names/copy/entities + populate missing specs + TKD + Valid JSON-LD)
  console.log('4. Cleaning Product Copy, Populating Missing Specs, Updating TKDs & JSON-LD...');
  const products = await withRetry(async () => {
    return await prisma.product.findMany({
      include: { category: true },
    });
  });

  let updatedCount = 0;
  let specsPopulatedCount = 0;
  for (const product of products) {
    const catSlug = product.category?.slug || 'rubber-foam-insulation';
    const catName = product.category?.name || 'Thermal Insulation';
    const cleanName = cleanProductCopy(PRODUCT_NAME_CLEANUPS[product.slug] || product.name);
    const cleanSummary = cleanProductCopy(product.summary);
    const cleanDescription = cleanProductCopy(product.description);
    const cleanFeatures = cleanProductCopy(product.features);

    let nextSpecs = product.specs;
    if (!hasNonEmptySpecs(product.specs)) {
      const baseline = BASELINE_CATEGORY_SPECS[catSlug] || BASELINE_CATEGORY_SPECS['rubber-foam-insulation'];
      nextSpecs = JSON.stringify(baseline);
      specsPopulatedCount++;
    }

    const metaTitle = `${cleanName} Manufacturer | Direct Factory Wholesale`;
    const metaDescription = `${cleanName} by ArmorTherm. High thermal efficiency (λ≤0.034 W/m·K), certified fire resistance, cutting HVAC energy loss by up to 45%. Request direct factory quote & free sample.`;
    const metaKeywords = `${cleanName}, ${cleanName.toLowerCase()} manufacturer, ${cleanName.toLowerCase()} supplier, thermal insulation factory, HVAC insulation wholesale, ArmorTherm`;

    const schemaObj = generateProductSchema(
      { ...product, name: cleanName, summary: cleanSummary, description: cleanDescription },
      catSlug,
      catName,
      CANONICAL_BASE_URL
    );

    await withRetry(async () => {
      await prisma.product.update({
        where: { id: product.id },
        data: {
          name: cleanName,
          summary: cleanSummary,
          description: cleanDescription,
          features: cleanFeatures,
          specs: nextSpecs,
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
  console.log(`Enriched ${updatedCount} products (${specsPopulatedCount} missing specs populated) with ${CANONICAL_BASE_URL}.`);
  console.log(`========================================\n`);

  await prisma.$disconnect();
}

run().catch((err) => {
  console.error('Fatal error during SEO update:', err);
  prisma.$disconnect();
  process.exit(1);
});
