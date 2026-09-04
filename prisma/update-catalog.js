const { PrismaClient } = require('@prisma/client');

async function run() {
  const prisma = new PrismaClient({
    datasources: {
      db: {
        url: process.env.DATABASE_URL || "postgresql://baowen:XxYcMcWtWtWpMe8i@129.146.201.174:5432/baowen?schema=public&sslmode=disable&connect_timeout=20"
      }
    }
  });

  console.log('Connecting to database...');
  await prisma.$connect();
  console.log('Connected successfully!');

  // 1. Categories
  const categoriesData = [
    {
      name: 'Glass Wool Products (玻璃棉制品)',
      slug: 'glass-wool-insulation',
      description: 'High-quality centrifugal glass wool blankets, boards, and pipe shells engineered for building walls, roofs, HVAC duct thermal insulation, and acoustic absorption. Class A1 non-combustible.',
      image: '/images/products/glass-wool-banner.jpg',
      sortOrder: 1,
      isFeatured: true,
    },
    {
      name: 'Rubber Foam Products (橡塑保温制品)',
      slug: 'rubber-foam-insulation',
      description: 'Closed-cell elastomeric flexible rubber foam sheets, rolls, and pre-slit tubes for air conditioning ducts, chilled/hot water pipes, refrigeration systems, and anti-condensation protection.',
      image: '/images/products/rubber-foam-banner.jpg',
      sortOrder: 2,
      isFeatured: true,
    },
    {
      name: 'Acoustic Soundproofing Panels (声学吸音板)',
      slug: 'acoustic-soundproofing-panels',
      description: 'Engineered high-density glass wool acoustic panels, fabric-wrapped sound absorbers, and perforated acoustic boards for theaters, recording studios, commercial buildings, and machine rooms.',
      image: '/images/products/acoustic-banner.jpg',
      sortOrder: 3,
      isFeatured: true,
    },
    {
      name: 'Removable Jackets & Accessories (保温套与辅材)',
      slug: 'removable-insulation-jackets',
      description: 'Custom bespoke removable thermal insulation blankets for valves, flanges, pumps, and high-temp accessories including aluminum foil tapes and fiberglass fabrics.',
      image: '/images/products/jacket-banner.jpg',
      sortOrder: 4,
      isFeatured: true,
    },
  ];

  const categories = {};
  for (const cat of categoriesData) {
    const record = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: cat,
      create: cat,
    });
    categories[cat.slug] = record;
    console.log(`[Category] ${cat.name} ready.`);
  }

  // 2. Products
  const productsData = [
    {
      name: 'Centrifugal Glass Wool Insulation Blanket with Reinforced Aluminum Foil (FSK/Alu)',
      slug: 'centrifugal-glass-wool-blanket-aluminum-foil',
      subtitle: 'Class A1 Fireproof Thermal & Acoustic Insulation Roll for Building Walls & HVAC Ducts',
      categoryId: categories['glass-wool-insulation'].id,
      summary: 'ArmorTherm centrifugal glass wool blanket features long, resilient fiberglass matrix laminated with reinforced aluminum foil (FSK/ALU), providing exceptional thermal barrier and acoustic absorption for building exterior/interior walls, metal buildings, and HVAC air ducts.',
      description: `## High-Performance Centrifugal Glass Wool Blanket

ArmorTherm **Centrifugal Glass Wool Blanket** is a premium porous thermal insulation material manufactured from natural silica sand and recycled glass fibers. Cross-woven with eco-friendly thermosetting resin and optional **Reinforced Aluminum Foil (FSK / Pure Alu)** facing, it creates an impenetrable thermal and moisture vapor barrier.

### Key Applications & Operating Scope
- **Building Exterior & Interior Walls**: Cavity wall insulation, drywall partitions, curtain wall backing.
- **HVAC Air Conditioning Ducts**: External wrap and internal acoustic lining for rectangular/round ventilation ducts.
- **Prefab Steel Structures**: Metal roof and wall insulation in commercial warehouses, workshops, and sports arenas.
- **Acoustic Ceilings**: Noise dampening under suspended ceilings and between floors.

### Technical Performance Highlights
- **Operating Temperature Range**: -120°C to +400°C (-184°F to +752°F)
- **Thermal Conductivity (25°C)**: 0.031 - 0.038 W/(m·K) (ASTM C518 / EN 12667)
- **Fire Reaction Rating**: Euroclass A1 Non-Combustible / ASTM E84 Class A (Zero smoke, zero flame spread)
- **Noise Reduction Coefficient (NRC)**: 0.80 - 0.95 (ASTM C423)
- **Moisture Absorption**: < 0.5% by volume (Hydrophobic grade > 98%)`,
      features: JSON.stringify([
        'Euroclass A1 Non-Combustible fire rating certified according to EN 13501-1 and ASTM E84',
        'Exceptional thermal resistance reducing HVAC heating & cooling energy consumption by up to 45%',
        'Reinforced Aluminum Foil (FSK) provides excellent vapor barrier (WVTR < 0.02 perm)',
        'Superior acoustic absorption (NRC up to 0.95) minimizing duct rumble and airborne noise',
        'Eco-friendly formaldehyde-free binder technology, soft touch, and easy to cut and install',
        'High tensile strength with zero sag or fiber detachment over 25+ years lifecycle',
      ]),
      specs: JSON.stringify({
        'Material Composition': 'Centrifugal Borosilicate Glass Fibers (100% Incombustible)',
        'Density Range': '10 kg/m³ to 48 kg/m³ (0.62 - 3.0 lb/ft³)',
        'Thickness Options': '25mm, 30mm, 50mm, 75mm, 100mm, 150mm',
        'Roll Width': '1.2m (4 ft) standard / Custom up to 1.3m',
        'Roll Length': '10m, 15m, 20m, 30m',
        'Thermal Conductivity': '0.031 - 0.036 W/(m·K) at 25°C (ASTM C518)',
        'Fire Classification': 'Class A1 (EN 13501-1) / ASTM E84 Class A (FSI=0, SDI=0)',
        'Facing Types': 'Bare / FSK Aluminum Foil / Pure Aluminum / Black Fiberglass Tissue',
        'Service Temperature': '-120°C to +400°C',
        'Acoustic NRC': '0.85 (50mm, 24kg/m³)',
      }),
      images: JSON.stringify(['/images/products/glass-wool-blanket.jpg']),
      coverImage: '/images/products/glass-wool-blanket.jpg',
      tags: JSON.stringify(['Glass Wool', 'Building Walls', 'HVAC Duct', 'Acoustic', 'Class A1']),
      isFeatured: true,
    },
    {
      name: 'High-Density Hydrophobic Glass Wool Board / Acoustic Slab (外墙与隔墙玻璃棉板)',
      slug: 'high-density-hydrophobic-glass-wool-board',
      categoryId: categories['glass-wool-insulation'].id,
      subtitle: 'Rigid Thermal & Acoustic Core for Curtain Walls, Drywall Partitions & Equipment',
      summary: 'ArmorTherm rigid high-density glass wool board provides high compressive strength, superior hydrophobicity (>98%), and outstanding sound absorption for building curtain walls, interior drywall partitions, and industrial equipment casing.',
      description: `## Rigid High-Density Glass Wool Board

ArmorTherm **High-Density Glass Wool Board** is engineered for applications demanding structural rigidity, high thermal insulation, and exceptional acoustic insulation. Manufactured with advanced hydrophobic additives, it resists water ingress while maintaining breathable vapor permeability.

### Primary Uses
- **Curtain Walls & Façade Backing**: Spandrel glass insulation and rainscreen exterior wall cladding.
- **Acoustic Drywall Partitions**: Sound deadening inside interior gypsum stud walls in offices, hotels, and apartments.
- **Industrial Equipment Casings**: Generator sets, air handling units (AHUs), refrigeration enclosures, and industrial ovens.`,
      features: JSON.stringify([
        'High compressive rigidity with stable dimensions under mechanical vibration',
        'Hydrophobic water-repellent rating exceeding 98% (ASTM C1104)',
        'Acoustic sound transmission loss STC up to 52 dB in drywall assemblies',
        'Class A1 fire resistance with zero toxic fume emission',
      ]),
      specs: JSON.stringify({
        'Density': '48 kg/m³ to 96 kg/m³',
        'Standard Dimensions': '1200mm x 600mm / 1200mm x 1000mm',
        'Thickness': '25mm, 30mm, 50mm, 75mm, 100mm',
        'Thermal Conductivity': '0.032 W/(m·K) at 25°C',
        'Fire Rating': 'Euroclass A1 Non-Combustible',
        'Hydrophobic Rate': '≥ 98%',
      }),
      images: JSON.stringify(['/images/products/glass-wool-board.jpg']),
      coverImage: '/images/products/glass-wool-board.jpg',
      tags: JSON.stringify(['Glass Wool Board', 'Exterior Wall', 'Drywall', 'Curtain Wall']),
      isFeatured: true,
    },
    {
      name: 'Class 0 / Class 1 Flexible Elastomeric Rubber Foam Sheet & Roll (橡塑保温板/卷材)',
      slug: 'flexible-elastomeric-rubber-foam-sheet-roll',
      categoryId: categories['rubber-foam-insulation'].id,
      subtitle: 'Closed-Cell Thermal & Anti-Condensation Insulation for HVAC Ducts & Piping Systems',
      summary: 'ArmorTherm closed-cell NBR/PVC elastomeric rubber foam insulation sheet delivers ultra-low water vapor permeability (µ ≥ 10,000), Class 0 fire retardancy (BS 476 Part 6/7), and high flexibility for HVAC air ducts, chillers, and industrial tanks.',
      description: `## Flexible Closed-Cell Rubber Foam Sheet & Roll

ArmorTherm **Elastomeric Rubber Foam Sheet (NBR/PVC)** is a flexible, closed-cell elastomeric thermal insulation material designed to prevent condensation and reduce heat loss on HVAC air ducts, cold water tanks, and large-diameter piping.

### Key Application Areas
- **HVAC Air Ducts**: Rectangular and spiral ventilation duct insulation with optional self-adhesive & aluminum foil composite.
- **Chilled Water Chillers & Tanks**: Large vessels, heat exchangers, and refrigeration systems operating below ambient temperature.
- **Acoustic Vibration Damping**: Sound deadening on mechanical equipment casing and pipe jackets.`,
      features: JSON.stringify([
        'Closed-cell structure with built-in moisture vapor resistance factor µ ≥ 10,000',
        'Class 0 (BS 476 Part 6 & 7) and Class 1 flame retardant formulation',
        'Ultra-low thermal conductivity: λ ≤ 0.034 W/(m·K) at 0°C',
        'Fiber-free and dust-free formulation suitable for cleanrooms and food processing',
        'Available with factory-applied reinforced aluminum foil facing and high-tack self-adhesive backing',
        'Wide temperature range from -50°C to +110°C',
      ]),
      specs: JSON.stringify({
        'Polymer Base': 'NBR (Nitrile Butadiene Rubber) / PVC Synthetic Foam',
        'Cell Structure': 'Closed-Cell Uniform Microcellular',
        'Thickness': '6mm, 9mm, 13mm, 19mm, 25mm, 32mm, 40mm, 50mm',
        'Roll Width': '1.0m / 1.2m / 1.5m',
        'Thermal Conductivity': '≤ 0.034 W/(m·K) at 0°C / ≤ 0.036 W/(m·K) at 20°C',
        'Water Vapor Resistance': 'µ ≥ 10,000 (DIN 52615)',
        'Fire Standards': 'BS 476 Part 6 & 7 Class 0 / ASTM E84 (25/50) / UL 94 V-0',
        'Service Temperature': '-50°C to +110°C (-58°F to +230°F)',
      }),
      images: JSON.stringify(['/images/products/rubber-foam-sheet.jpg']),
      coverImage: '/images/products/rubber-foam-sheet.jpg',
      tags: JSON.stringify(['Rubber Foam', 'HVAC Air Duct', 'Anti-Condensation', 'Class 0']),
      isFeatured: true,
    },
    {
      name: 'Rubber Foam Pipe Insulation Tube for Air Conditioning & Copper Pipes (空调橡塑保温管)',
      slug: 'rubber-foam-pipe-insulation-tube',
      categoryId: categories['rubber-foam-insulation'].id,
      subtitle: 'Flexible Slip-On & Pre-Slit Pipe Insulation for VRF Air Conditioning & Chilled Water Lines',
      summary: 'ArmorTherm pre-formed rubber foam insulation tubes provide high-performance thermal insulation and active condensation prevention on copper pipes, chilled water lines, and solar heating conduits.',
      description: `## Elastomeric Rubber Foam Pipe Insulation Tube

ArmorTherm **Rubber Foam Pipe Insulation Tube** is engineered specifically for VRF air conditioning copper lines, HVAC chilled water distribution, and domestic hot water systems.`,
      features: JSON.stringify([
        'Pre-formed tubular design for rapid slip-on or self-seal pre-slit installation',
        'Guaranteed zero condensation on pipes operating down to -50°C',
        'High elasticity fitting snugly around bends, elbows, and joints',
        'Excellent ozone and UV resistance for outdoor air conditioner connections',
      ]),
      specs: JSON.stringify({
        'Inner Diameter (ID)': '6mm to 108mm (1/4" to 4-1/4")',
        'Wall Thickness': '9mm, 13mm, 19mm, 25mm, 32mm',
        'Length': '1.83m (6 ft) / 2.0m per piece',
        'Thermal Conductivity': '0.034 W/(m·K) at 0°C',
        'Fire Rating': 'Class 0 / Class 1 / DIN 4102 B1',
      }),
      images: JSON.stringify(['/images/products/rubber-foam-tube.jpg']),
      coverImage: '/images/products/rubber-foam-tube.jpg',
      tags: JSON.stringify(['Rubber Foam Tube', 'Air Conditioning', 'Copper Pipe', 'Chilled Water']),
      isFeatured: true,
    },
    {
      name: 'Fabric-Wrapped Glass Wool Acoustic Wall & Ceiling Panel (声学吸音软包板)',
      slug: 'fabric-wrapped-glass-wool-acoustic-panel',
      categoryId: categories['acoustic-soundproofing-panels'].id,
      subtitle: 'High NRC Acoustic Absorber Panel for Theaters, Studios, Conference Rooms & Auditoriums',
      summary: 'ArmorTherm fabric-wrapped acoustic panels feature high-density glass wool core encapsulated in acoustically transparent decorative fabric, achieving an extraordinary NRC of 0.90 to 1.00 for superior reverberation control and echo elimination.',
      description: `## High-Performance Fabric-Wrapped Acoustic Panels

ArmorTherm **Fabric-Wrapped Acoustic Panels** are architectural sound absorption panels designed for spaces requiring pristine acoustic clarity, speech intelligibility, and interior elegance.`,
      features: JSON.stringify([
        'Outstanding Sound Absorption: NRC = 0.90 - 1.00 across 125 Hz to 4000 Hz',
        'High-density 96 kg/m³ glass wool core with Class A1 fire-safe properties',
        'Over 60+ premium acoustic fabric colors and textures available',
        'Multiple edge profiles: Square, Beveled, Radius, and Mitered',
      ]),
      specs: JSON.stringify({
        'Core Material': '96 kg/m³ High-Density Resin-Bonded Glass Wool',
        'Facing': 'Acoustically Transparent Woven Fabric / Micro-perforated Leather',
        'Standard Sizes': '600x600mm, 600x1200mm, 1200x2400mm',
        'Thickness': '25mm (NRC 0.85) / 50mm (NRC 0.95)',
        'Fire Rating': 'ASTM E84 Class A / EN 13501-1 Class B-s1,d0',
      }),
      images: JSON.stringify(['/images/products/acoustic-panel.jpg']),
      coverImage: '/images/products/acoustic-panel.jpg',
      tags: JSON.stringify(['Acoustic Panel', 'Soundproofing', 'Cinema', 'Studio', 'NRC 0.95']),
      isFeatured: true,
    },
    {
      name: 'Custom Removable Thermal Insulation Jacket for Valves, Flanges & HVAC Equipment',
      slug: 'custom-valve-flange-insulation-jacket',
      categoryId: categories['removable-insulation-jackets'].id,
      subtitle: 'Quick-Release Tailored Thermal Blankets for Steam Valves, Flanges & Pumps',
      summary: 'ArmorTherm custom removable thermal insulation jackets provide superior heat conservation, burn prevention, and tool-free quick removal in under 3 minutes for maintenance.',
      description: `## Custom Removable Thermal Insulation Jacket

Tailored thermal blankets engineered for valves, flanges, pumps, and heat exchangers up to 1000°C.`,
      features: JSON.stringify([
        'Reduces valve heat loss by up to 90%',
        'Tool-free removal and re-installation in under 3 minutes',
        'Custom 3D CAD tailored fit',
        'Payback ROI within 3 to 8 months',
      ]),
      specs: JSON.stringify({
        'Inner Facing': 'High-silica fiberglass cloth',
        'Core Insulation': 'Hydrophobic silica aerogel / glass wool / ceramic blanket',
        'Outer Facing': 'Silicone-impregnated fiberglass fabric',
        'Service Temperature': '-50°C to +1000°C',
      }),
      images: JSON.stringify(['/images/products/removable-jacket-valve.jpg']),
      coverImage: '/images/products/removable-jacket-valve.jpg',
      tags: JSON.stringify(['Removable Jacket', 'Valve Insulation', 'Flange Cover', 'Energy Saving']),
      isFeatured: true,
    }
  ];

  for (const prod of productsData) {
    const { categoryId, ...rest } = prod;
    await prisma.product.upsert({
      where: { slug: prod.slug },
      update: {
        ...rest,
        category: categoryId ? { connect: { id: categoryId } } : undefined,
      },
      create: {
        ...rest,
        category: categoryId ? { connect: { id: categoryId } } : undefined,
      },
    });
    console.log(`[Product] ${prod.name} ready.`);
  }

  // Update hero banners
  await prisma.banner.deleteMany({});
  await prisma.banner.createMany({
    data: [
      {
        title: 'Glass Wool & Rubber Foam Thermal Insulation Systems',
        subtitle: 'Engineered for Building Walls, HVAC Ducts, and Acoustic Absorption',
        imageUrl: '/images/banners/glass-wool-hero.jpg',
        buttonText: 'Explore Product Line',
        link: '/products',
        sortOrder: 1,
        isActive: true,
      },
      {
        title: 'Closed-Cell Elastomeric Rubber Foam for Air Conditioning',
        subtitle: 'Class 0 Flame Retardant, Anti-Condensation & High Thermal Efficiency',
        imageUrl: '/images/banners/rubber-foam-hero.jpg',
        buttonText: 'View Rubber Foam Solutions',
        link: '/categories/rubber-foam-insulation',
        sortOrder: 2,
        isActive: true,
      },
      {
        title: 'Architectural & Studio Acoustic Soundproofing Panels',
        subtitle: 'Class A1 Incombustible Core with Exceptional NRC 0.95 Noise Absorption',
        imageUrl: '/images/banners/acoustic-hero.jpg',
        buttonText: 'Acoustic Products',
        link: '/categories/acoustic-soundproofing-panels',
        sortOrder: 3,
        isActive: true,
      }
    ]
  });
  console.log('[Banner] Hero banners updated.');
  await prisma.$disconnect();
  console.log('--- Successfully Updated Catalog Data ---');
}

run().catch((e) => {
  console.error('Fatal run error:', e);
  process.exit(1);
});
