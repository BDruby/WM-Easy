const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding initial ArmorTherm database...');

  // 1. Admin User
  const passwordHash = await bcrypt.hash('admin123456', 10);
  await prisma.adminUser.upsert({
    where: { username: 'admin' },
    update: {},
    create: {
      username: 'admin',
      name: 'ArmorTherm System Administrator',
      passwordHash,
      role: 'ADMIN',
      email: 'admin@armortherm.com',
    },
  });
  console.log('✔ Admin user created: admin / admin123456');

  // 2. Default Banners
  const bannerCount = await prisma.banner.count();
  if (bannerCount === 0) {
    await prisma.banner.createMany({
      data: [
        {
          title: 'Engineered Thermal Insulation Solutions for Extreme Heat',
          subtitle: 'Custom Removable Jackets, Aerogel Composites & Ceramic Fiber Systems Rated Up to 1400°C (2550°F). Save Up to 90% Energy.',
          link: '/products',
          buttonText: 'Explore Products & RFQ',
          imageUrl: 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&w=1920&q=85',
          sortOrder: 1,
          isActive: true,
          position: 'home_hero',
        },
        {
          title: 'Aerogel & Microporous Nano Thermal Insulation',
          subtitle: 'Ultra-thin, Superhydrophobic, Class A1 Non-Combustible insulation for high-efficiency energy conservation.',
          link: '/products/aerogel-insulation-blanket',
          buttonText: 'View Aerogel Series',
          imageUrl: 'https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=1920&q=85',
          sortOrder: 2,
          isActive: true,
          position: 'home_hero',
        },
      ],
    });
    console.log('✔ Banners seeded');
  }

  // 3. Categories
  const catBlanket = await prisma.category.upsert({
    where: { slug: 'removable-insulation-jackets' },
    update: {},
    create: {
      name: 'Removable Insulation Jackets & Blankets',
      slug: 'removable-insulation-jackets',
      description: 'Custom-tailored flexible insulation jackets for valves, flanges, turbines, exhaust manifolds, and heat exchangers.',
      image: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=800&q=80',
      sortOrder: 1,
      isFeatured: true,
      metaTitle: 'Custom Removable Insulation Jackets & Thermal Blankets | ArmorTherm',
      metaKeywords: 'removable insulation jacket, valve insulation cover, turbine thermal blanket, exhaust heat shield',
      metaDescription: 'Reduce heat loss by up to 90% with ArmorTherm custom removable thermal insulation jackets. 3D CAD tailored, rapid tool-free installation, ASTM compliant.',
    },
  });

  const catAerogel = await prisma.category.upsert({
    where: { slug: 'aerogel-insulation-materials' },
    update: {},
    create: {
      name: 'Aerogel & Nano Insulation Materials',
      slug: 'aerogel-insulation-materials',
      description: 'Ultra-low thermal conductivity aerogel blankets and microporous panels for aerospace, cryogenic, and high-temp industrial applications.',
      image: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&q=80',
      sortOrder: 2,
      isFeatured: true,
      metaTitle: 'High-Performance Aerogel Insulation Blankets | ArmorTherm',
      metaKeywords: 'aerogel insulation blanket, silica aerogel, cryogenic insulation, ultra low thermal conductivity',
      metaDescription: 'ArmorTherm silica aerogel blankets offer thermal conductivity as low as 0.018 W/m·K. Superhydrophobic, space-saving, Class A1 fireproof.',
    },
  });

  const catCeramic = await prisma.category.upsert({
    where: { slug: 'ceramic-fiber-products' },
    update: {},
    create: {
      name: 'Ceramic Fiber & Refractory Materials',
      slug: 'ceramic-fiber-products',
      description: 'High-temperature refractory ceramic fiber blankets, boards, paper, and modules rated from 1050°C to 1430°C.',
      image: 'https://images.unsplash.com/photo-1581092335397-9583fe92d232?auto=format&fit=crop&w=800&q=80',
      sortOrder: 3,
      isFeatured: true,
      metaTitle: 'Refractory Ceramic Fiber Blankets & Modules | ArmorTherm',
      metaKeywords: 'ceramic fiber blanket, refractory insulation, furnace lining module, high temp ceramic board',
      metaDescription: 'Industrial-grade ceramic fiber blankets and modules for industrial furnaces, kilns, and petrochemical heaters. Rated up to 1430°C.',
    },
  });

  const catFabric = await prisma.category.upsert({
    where: { slug: 'high-temp-fabrics-accessories' },
    update: {},
    create: {
      name: 'High-Temp Fabrics & Accessories',
      slug: 'high-temp-fabrics-accessories',
      description: 'Silicone coated fiberglass, PTFE fabric, vermiculite cloth, silica fabric, stainless steel wire mesh, and heat-resistant sewing threads.',
      image: 'https://images.unsplash.com/photo-1504917599217-d4dc5ebe6122?auto=format&fit=crop&w=800&q=80',
      sortOrder: 4,
      isFeatured: true,
      metaTitle: 'High-Temperature Industrial Fabrics & Sewing Accessories | ArmorTherm',
      metaKeywords: 'silicone coated fiberglass fabric, PTFE cloth, silica fabric, stainless steel tie wire',
      metaDescription: 'Heavy-duty industrial thermal fabrics for manufacturing removable insulation covers, expansion joints, and fire curtains.',
    },
  });
  console.log('✔ Categories seeded');

  // 4. Products
  const prod1 = await prisma.product.upsert({
    where: { slug: 'custom-valve-flange-insulation-jacket' },
    update: {},
    create: {
      name: 'Custom Removable Valve & Flange Thermal Insulation Jacket',
      slug: 'custom-valve-flange-insulation-jacket',
      subtitle: 'Engineered Quick-Release Thermal Protection for Steam & Petrochemical Valves (Up to 1000°C)',
      sku: 'AT-VJ-1000',
      categoryId: catBlanket.id,
      summary: 'ArmorTherm custom valve and flange insulation jackets provide superior thermal energy conservation, OSHA-compliant burn protection, and tool-free quick removal in under 3 minutes for maintenance.',
      description: `### Product Overview
ArmorTherm **Custom Removable Valve & Flange Insulation Jackets** are tailored to fit gate valves, globe valves, ball valves, check valves, and pipe flanges across chemical processing, power generation, district heating, and marine vessels.

### Multi-Layer Composite Construction
1. **Outer Shell**: Heavy-duty silicone-impregnated fiberglass fabric (waterproof, oil-resistant, UV/weather-resistant, flame retardant).
2. **Core Insulation**: High-density hydrophobic aerogel composite or needle-punched fiberglass mat with low thermal conductivity.
3. **Inner Contact Layer**: High-temperature stainless steel wire-reinforced silica or fiberglass cloth rated for direct contact up to 1000°C.
4. **Fastening System**: Industrial Nomex/Kevlar hook & loop straps, stainless steel lacing anchors, tie wire, and D-ring quick-release buckles.

### Key Engineering Benefits
- **Exceptional Energy Savings**: Reduces heat radiation loss by **85% - 92%**.
- **Surface Temperature Reduction**: Drops valve surface temperature from 300°C+ down to **< 45°C**, safeguarding personnel.
- **Payback Period**: Typically achieves complete financial payback in **3 to 6 months**.
- **Reusable**: Retains structural integrity after 100+ removal and re-installation cycles.`,
      features: JSON.stringify([
        'Custom CAD/3D tailored to exact valve dimensions with zero thermal bridging',
        'Operating Temperature: -50°C to +1000°C (-58°F to +1832°F)',
        'Tool-free installation & removal in less than 3 minutes',
        'Class A1 Non-Combustible materials certified to ASTM and ISO standards',
        'Chemical, steam, acid, and outdoor weathering resistant',
        'Integrated moisture drain grommets for outdoor steam lines',
      ]),
      specs: JSON.stringify([
        { label: 'Continuous Temperature Rating', value: 'Up to 1000°C (1832°F)' },
        { label: 'Thermal Conductivity (@ 200°C)', value: '0.032 W/(m·K)' },
        { label: 'Outer Shell Material', value: 'Silicone / PTFE Coated Fiberglass Fabric' },
        { label: 'Insulation Core', value: 'Aerogel Composite / E-Glass Fiber Mat' },
        { label: 'Thickness Options', value: '15mm, 25mm, 35mm, 50mm, or Custom' },
        { label: 'Fire Rating', value: 'Class A1 / UL 94 V-0 Non-Combustible' },
        { label: 'Tensile Strength', value: '≥ 2500 N / 5cm' },
        { label: 'Certifications', value: 'ISO9001:2015, CE, RoHS, REACH' },
      ]),
      images: JSON.stringify([
        'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=1200&q=85',
        'https://images.unsplash.com/photo-1581092335397-9583fe92d232?auto=format&fit=crop&w=1200&q=85',
      ]),
      coverImage: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=1200&q=85',
      tags: JSON.stringify(['Valve Insulation', 'Removable Jacket', 'Thermal Blanket', 'Energy Saving', 'Steam System']),
      metaTitle: 'Custom Removable Valve & Flange Thermal Insulation Jackets | ArmorTherm',
      metaKeywords: 'valve insulation jacket, removable thermal blanket, flange insulation cover, steam valve jacket, energy conservation',
      metaDescription: 'Engineered custom removable insulation jackets for valves, flanges, and piping. Reduce heat loss by up to 92%, tool-free removal, rated up to 1000°C.',
      isFeatured: true,
      isPublished: true,
    },
  });

  const prod2 = await prisma.product.upsert({
    where: { slug: 'silica-aerogel-thermal-insulation-blanket' },
    update: {},
    create: {
      name: 'Hydrophobic Silica Aerogel Thermal Insulation Blanket',
      slug: 'silica-aerogel-thermal-insulation-blanket',
      subtitle: 'World’s Lowest Thermal Conductivity Solid Material (0.018 W/m·K) for High & Cryogenic Temperatures',
      sku: 'AT-AERO-650',
      categoryId: catAerogel.id,
      summary: 'ArmorTherm Silica Aerogel Blanket is a nanoporous composite of silica aerogel and reinforced fiberglass fibers, delivering unmatched thermal insulation efficiency with 1/3 to 1/5 the thickness of conventional insulation.',
      description: `### Nanotechnology in Thermal Insulation
ArmorTherm **Silica Aerogel Blanket** utilizes advanced supercritical drying technology to embed nanoporous silica aerogel into a flexible fiber matrix. With 90%+ porosity and pore sizes smaller than the mean free path of air molecules, it suppresses both conductive and convective heat transfer.

### Core Highlights
- **Super-Low Thermal Conductivity**: **0.018 - 0.022 W/(m·K)** at room temperature.
- **Ultra-Thin Profile**: Saves up to **70% installation space** compared to traditional rockwool or calcium silicate.
- **Superhydrophobic**: Contact angle > 150°, completely repelling liquid water while remaining vapor-permeable, eliminating Corrosion Under Insulation (CUI).
- **Environmentally Friendly**: Zero ozone-depleting substances, safe handling, inorganic composition.`,
      features: JSON.stringify([
        'Lowest thermal conductivity among all solid insulation materials',
        'Operating Temperature: -200°C to +650°C (-328°F to +1200°F)',
        'Hydrophobic rate ≥ 99.5%, preventing moisture-induced degradation & CUI',
        'Ultra-slim space-saving profile (thickness 3mm, 6mm, 10mm)',
        'Easy to cut, wrap, and install around complex geometries',
        'Class A1 fire retardancy rating according to EN 13501-1',
      ]),
      specs: JSON.stringify([
        { label: 'Service Temperature Range', value: '-200°C to +650°C' },
        { label: 'Thermal Conductivity (@ 25°C)', value: '0.018 - 0.020 W/(m·K)' },
        { label: 'Thermal Conductivity (@ 300°C)', value: '0.030 W/(m·K)' },
        { label: 'Density', value: '180 - 220 kg/m³' },
        { label: 'Hydrophobicity', value: '≥ 99.5%' },
        { label: 'Standard Roll Width', value: '1500 mm (59 inches)' },
        { label: 'Standard Thickness', value: '3mm, 6mm, 10mm' },
        { label: 'Combustion Performance', value: 'GB8624 Class A1 / EN 13501-1' },
      ]),
      images: JSON.stringify([
        'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=85',
      ]),
      coverImage: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=85',
      tags: JSON.stringify(['Aerogel Blanket', 'Nano Insulation', 'Cryogenic Insulation', 'High Temp Blanket', 'CUI Protection']),
      metaTitle: 'Hydrophobic Silica Aerogel Thermal Insulation Blanket | ArmorTherm',
      metaKeywords: 'aerogel blanket, silica aerogel insulation, ultra thin insulation, cryogenic insulation, CUI prevention',
      metaDescription: 'Superhydrophobic silica aerogel blankets with thermal conductivity 0.018 W/m·K. Rated -200°C to 650°C, Class A1 fireproof. Request factory-direct wholesale quote.',
      isFeatured: true,
      isPublished: true,
    },
  });

  const prod3 = await prisma.product.upsert({
    where: { slug: 'refractory-ceramic-fiber-blanket-1260-1430' },
    update: {},
    create: {
      name: 'Refractory Ceramic Fiber Blanket (1260°C - 1430°C)',
      slug: 'refractory-ceramic-fiber-blanket-1260-1430',
      subtitle: 'Spun High-Alumina & Zirconia Ceramic Fiber Blanket for Industrial Furnaces & Kiln Linings',
      sku: 'AT-CFB-1430',
      categoryId: catCeramic.id,
      summary: 'ArmorTherm refractory ceramic fiber blankets feature long spun fiber cross-needled construction, offering outstanding tensile strength, low thermal capacity, and extreme thermal shock resistance up to 1430°C.',
      description: `### Extreme Heat Containment
ArmorTherm **Refractory Ceramic Fiber Blanket** is manufactured from high-purity alumina-silica (and zirconia-doped) raw materials using state-of-the-art spun needle-punching technology.

### Applications
- **Petrochemical & Refining**: Cracking furnaces, crude heaters, reform reformers.
- **Metallurgy & Steel**: Ladle covers, soaking pit covers, heat treating furnace doors.
- **Power Generation**: HRSG duct insulation, boiler walls, high-temp steam turbines.
- **Ceramics & Glass**: Tunnel kilns, shuttle kilns, expansion joints.`,
      features: JSON.stringify([
        'Classification Temperatures: 1050°C, 1260°C, 1360°C, 1430°C (2600°F)',
        'Excellent thermal shock resistance with zero cracking under sudden temp swings',
        'Low thermal conductivity and ultra-low heat storage capacity',
        'Double-needled structure ensuring superior handling and tensile strength',
        'Binder-free with zero smoke, odor, or atmospheric contamination at initial firing',
      ]),
      specs: JSON.stringify([
        { label: 'Classification Temperature', value: '1260°C Standard / 1430°C Zirconia' },
        { label: 'Density Range', value: '96, 128, 160 kg/m³' },
        { label: 'Al2O3 Content', value: '45% - 55%' },
        { label: 'Linear Shrinkage (24h @ 1260°C)', value: '≤ 3%' },
        { label: 'Tensile Strength', value: '≥ 0.08 MPa' },
        { label: 'Roll Dimensions', value: '7200 x 610 x 25 mm / 3600 x 610 x 50 mm' },
      ]),
      images: JSON.stringify([
        'https://images.unsplash.com/photo-1581092335397-9583fe92d232?auto=format&fit=crop&w=1200&q=85',
      ]),
      coverImage: 'https://images.unsplash.com/photo-1581092335397-9583fe92d232?auto=format&fit=crop&w=1200&q=85',
      tags: JSON.stringify(['Ceramic Fiber', 'Refractory Blanket', 'Furnace Lining', '1430C Insulation']),
      metaTitle: 'Refractory Ceramic Fiber Blanket (1260°C - 1430°C) | ArmorTherm',
      metaKeywords: 'ceramic fiber blanket, refractory insulation blanket, furnace lining, 1260C ceramic fiber, 1430C zirconia blanket',
      metaDescription: 'High-purity refractory ceramic fiber blankets for industrial furnaces, kilns, and boilers. High tensile strength, zero binder, extreme thermal stability.',
      isFeatured: true,
      isPublished: true,
    },
  });
  console.log('✔ Products seeded');

  // 5. Initial Technical Articles
  const art1 = await prisma.article.upsert({
    where: { slug: 'how-removable-insulation-jackets-slash-industrial-heat-loss' },
    update: {},
    create: {
      title: 'How Custom Removable Insulation Jackets Slash Industrial Heat Loss by Up to 90%',
      slug: 'how-removable-insulation-jackets-slash-industrial-heat-loss',
      summary: 'An engineering analysis on thermal bridging, surface temperature calculations, and ROI payback metrics of removable insulation blankets on steam valves and high-temperature equipment.',
      category: 'Technical Guide',
      tags: JSON.stringify(['Thermal Insulation', 'Energy Efficiency', 'Valve Jackets', 'ROI Analysis', 'Steam Systems']),
      author: 'Dr. Arthur Vance, Lead Thermal Systems Specialist',
      metaTitle: 'How Removable Insulation Jackets Reduce Industrial Heat Loss by 90% | ArmorTherm',
      metaKeywords: 'removable insulation jacket ROI, steam valve heat loss calculation, industrial energy efficiency, thermal blanket',
      metaDescription: 'Read the technical engineering guide on how custom removable thermal insulation covers reduce industrial heat radiation by 90% with 3-6 months payback.',
      content: `# How Custom Removable Insulation Jackets Slash Industrial Heat Loss by Up to 90%

Industrial thermal management faces a perpetual dilemma: high-temperature valves, flanges, pumps, and turbine casings radiate massive amounts of expensive thermal energy, yet traditional sheet-metal cladding is notoriously cumbersome to dismantle and reinstall during regular maintenance cycles.

As a result, facility managers often leave complex components completely uninsulated, resulting in thousands of dollars in wasted fuel each month per valve station.

---

## 1. The Physics of Heat Loss in Uninsulated Valves

According to **ASTM C1129 (Standard Practice for Estimation of Heat Savings from Insulation)**, an uninsulated 6-inch ANSI 300# gate valve operating on a 200°C (392°F) steam line loses approximately **1,450 Watts** continuously to ambient air.

Over an 8,000-hour operational year, that single uninsulated valve burns roughly:
- **11,600 kWh** of wasted thermal energy
- Equivalent to **$1,200 - $1,800 USD** in natural gas or electricity costs

In a typical chemical processing plant or district heating substation with 50+ uninsulated valves and flanges, aggregate losses routinely exceed **$75,000 USD annually**.

---

## 2. Engineered Construction of ArmorTherm Removable Blankets

Unlike generic fiberglass wraps, ArmorTherm custom removable jackets are manufactured using precise 3D CAD modeling and computer-controlled CNC fabric cutting.

\`\`\`
+-------------------------------------------------------------+
| 1. Outer Layer: Silicone / PTFE Coated Fiberglass (Weatherproof) |
+-------------------------------------------------------------+
| 2. Core Layer: High-Density Aerogel or Needle-Punched E-Glass |
+-------------------------------------------------------------+
| 3. Inner Layer: Stainless Steel Wire Reinforced Silica Cloth  |
+-------------------------------------------------------------+
| 4. Fastening: Industrial Stainless Steel D-Rings & Kevlar Straps|
+-------------------------------------------------------------+
\`\`\`

### Key Performance Attributes
- **Operating Temperature**: Engineered for continuous service from **-50°C to 1000°C**.
- **Surface Touch Temperature**: Drops bare metal surface from **250°C down to below 45°C**, ensuring full OSHA compliance.
- **Fast Installation**: No specialized insulation crew required; onsite technicians can remove and refit blankets in **under 3 minutes**.

---

## 3. Financial Payback & Return on Investment (ROI)

| Parameter | Uninsulated 8" Steam Valve | With ArmorTherm 35mm Jacket | Savings |
| :--- | :--- | :--- | :--- |
| **Bare Surface Temp** | 220°C (428°F) | 41°C (105°F) | **-179°C** |
| **Heat Loss Rate** | 2,180 W | 185 W | **91.5% Reduction** |
| **Annual Energy Cost** | $2,450 USD | $210 USD | **$2,240 USD Saved** |
| **Jacket Procurement Cost** | - | $480 USD | - |
| **Simple Payback Period** | - | **2.5 Months** | 480% 1st Year ROI |

---

## 4. Conclusion

Removable thermal insulation blankets represent one of the highest-ROI capital efficiency investments available to industrial energy managers today. 

Contact **ArmorTherm** today to request an engineering audit or send your piping and instrumentation diagrams (P&IDs) for a rapid quotation.`,
      faqs: JSON.stringify([
        {
          question: 'How do removable insulation blankets compare to traditional hard cladding?',
          answer: 'Traditional sheet metal cladding requires skilled sheet metal insulators and is often destroyed during valve maintenance. ArmorTherm removable jackets feature hook-and-loop straps and quick-release buckles that allow tool-free removal in under 3 minutes without damaging the insulation.'
        },
        {
          question: 'Can ArmorTherm blankets withstand outdoor weather and chemical washdown?',
          answer: 'Yes. Our outer protective shell is crafted with heavy-duty silicone or PTFE-impregnated fiberglass fabrics that are completely UV-resistant, waterproof, oil-resistant, and impervious to chemical spray.'
        },
        {
          question: 'What information is needed to get a custom quotation?',
          answer: 'Simply provide the valve/equipment type, pipe size (e.g. 4-inch ANSI 150#), operating temperature, operating medium (steam, oil, exhaust gas), and indoor/outdoor location. 3D drawings or photos are also welcome.'
        }
      ]),
      isPublished: true,
      isAiGenerated: false,
    },
  });
  console.log('✔ Initial articles seeded');

  // 6. AI SEO Task Demo
  const taskCount = await prisma.aiSeoTask.count();
  if (taskCount === 0) {
    await prisma.aiSeoTask.create({
      data: {
        name: 'High-Temperature Industrial Thermal Insulation Weekly AI SEO',
        targetTopic: 'Energy Saving in High Temperature Industrial Furnaces using Aerogel and Ceramic Fiber',
        keywords: 'industrial furnace insulation, ceramic fiber module, aerogel blanket, energy conservation, heat loss calculation',
        category: 'Technical Guide',
        targetLanguage: 'English',
        intervalHours: 24,
        isEnabled: true,
      },
    });
    console.log('✔ AI SEO Task initialized');
  }

  console.log('Database initialization completed successfully!');
}

main()
  .catch((e) => {
    console.error('Error during database seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
