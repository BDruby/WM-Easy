import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { withDbRetry } from '@/lib/prisma';
import { getAllSettings } from '@/lib/settings';
import { generateFaqSchema } from '@/lib/geo-schema';
import {
  Building2,
  Wind,
  Volume2,
  Flame,
  Layers,
  Snowflake,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ShieldCheck,
  FileText,
  Factory,
  FlaskConical,
  Ship,
  Package,
  Calendar,
} from 'lucide-react';
import HeroCarousel from '@/components/home/HeroCarousel';
import SolutionFinder from '@/components/home/SolutionFinder';
import EngineeringFaq from '@/components/home/EngineeringFaq';
import { HOMEPAGE_ENGINEERING_FAQS } from '@/lib/homepage-faqs';
import EnergyCalculator from '@/components/EnergyCalculator';
import QuickInquirySection from '@/components/QuickInquirySection';
import LazyImage from '@/components/ui/LazyImage';

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getAllSettings();
  const baseUrl = settings.canonicalBaseUrl.replace(/\/+$/, '');

  return {
    title: settings.siteTitle,
    description: settings.siteDescription,
    keywords: settings.siteKeywords.split(',').map((k) => k.trim()),
    alternates: {
      canonical: '/',
    },
    openGraph: {
      title: settings.siteTitle,
      description: settings.siteDescription,
      url: baseUrl,
      siteName: settings.companyName,
      images: [
        {
          url: `${baseUrl}/images/og-cover.jpg`,
          width: 1200,
          height: 630,
          alt: `${settings.companyName} - Industrial & Architectural Thermal Insulation`,
        },
      ],
      locale: 'en_US',
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: settings.siteTitle,
      description: settings.siteDescription,
      images: [`${baseUrl}/images/og-cover.jpg`],
    },
  };
}

export default async function HomePage() {
  const [settings, banners, featuredProducts, latestArticles] = await Promise.all([
    getAllSettings(),
    withDbRetry((db) =>
      db.banner.findMany({ where: { isActive: true }, orderBy: { sortOrder: 'asc' } })
    ).catch(() => []),
    withDbRetry((db) =>
      db.product.findMany({
        where: { isPublished: true, isFeatured: true },
        include: { category: true },
        take: 6,
        orderBy: { createdAt: 'desc' },
      })
    ).catch(() => []),
    withDbRetry((db) =>
      db.article.findMany({
        where: { isPublished: true },
        orderBy: { publishedAt: 'desc' },
        take: 3,
      })
    ).catch(() => []),
  ]);

  const faqSchema = generateFaqSchema(HOMEPAGE_ENGINEERING_FAQS);

  const certifications = [
    { code: 'ISO 9001:2015', desc: 'Quality Management' },
    { code: 'CE MARK', desc: 'EU Conformity' },
    { code: 'EN 13501-1 A1', desc: 'Non-Combustible' },
    { code: 'BS 476 CLASS 0', desc: 'Surface Flame Spread' },
    { code: 'ASTM C518', desc: 'Thermal Conductivity' },
    { code: 'UL 94 V-0', desc: 'Self-Extinguishing' },
    { code: 'SGS / INTERTEK', desc: 'Pre-Shipment Ready' },
  ];

  const comparisonMatrix = [
    {
      name: 'High-Density Glass Wool',
      forms: 'Boards · Blankets · Pipe Shells',
      lambda: '0.032 – 0.038 W/m·K',
      temp: '-40°C to +450°C',
      fire: 'EN 13501-1 Euroclass A1',
      secondary: 'NRC 0.85 – 0.95 Acoustic',
      href: '/categories/glass-wool-insulation',
    },
    {
      name: 'Closed-Cell Rubber Foam',
      forms: 'Sheets · Rolls · Pre-Slit Tubes',
      lambda: '0.034 W/m·K @ 0°C',
      temp: '-50°C to +110°C',
      fire: 'BS 476 Class 0 / UL94 V-0',
      secondary: 'µ ≥ 10,000 Vapor Barrier',
      href: '/categories/rubber-foam-insulation',
    },
    {
      name: 'Basalt Rock Wool',
      forms: 'Curtain Wall · Roof · Exterior Boards',
      lambda: '0.035 – 0.040 W/m·K',
      temp: 'Up to +1200°C Firestop',
      fire: 'EN 13501-1 Euroclass A1',
      secondary: 'Hydrophobic ≥ 98%',
      href: '/categories/rock-wool-insulation',
    },
    {
      name: 'Extruded Polystyrene (XPS)',
      forms: 'Class B1 Boards · Double-Slotted',
      lambda: '0.028 – 0.032 W/m·K',
      temp: '-50°C to +75°C',
      fire: 'GB 8624 Class B1 / ASTM E84',
      secondary: '250 – 500 kPa Compressive',
      href: '/categories/xps-insulation-board',
    },
    {
      name: 'Acoustic Soundproofing Panels',
      forms: 'Fabric-Wrapped Wall & Ceiling',
      lambda: '0.035 W/m·K',
      temp: 'Interior Architectural',
      fire: 'ASTM E84 Class A',
      secondary: 'NRC 0.90 – 1.00 Absorption',
      href: '/categories/acoustic-soundproofing-panels',
    },
    {
      name: 'Removable Valve Jackets',
      forms: '3D CAD Custom Valve & Flange',
      lambda: '0.032 – 0.038 W/m·K',
      temp: 'Up to +1000°C',
      fire: 'A1 Non-Combustible Core',
      secondary: 'Reusable · 90% Heat Cut',
      href: '/categories/removable-insulation-jackets',
    },
  ];

  const applications = [
    {
      num: '01',
      icon: Building2,
      title: 'Building Envelope & HVAC Glass Wool',
      tag: 'EN 13501-1 CLASS A1',
      desc: 'High-density centrifugal glass wool boards, pipe shells, and foil-laminated blankets for commercial cavity walls, steel-structure roofs, and HVAC ductwork.',
      href: '/categories/glass-wool-insulation',
    },
    {
      num: '02',
      icon: Wind,
      title: 'HVAC Ducts & Chilled-Water Piping',
      tag: 'BS 476 CLASS 0 · µ ≥ 10,000',
      desc: 'Closed-cell elastomeric rubber foam sheets, cryogenic tubes, and foil-clad rolls delivering zero-condensation HVAC efficiency.',
      href: '/categories/rubber-foam-insulation',
    },
    {
      num: '03',
      icon: Layers,
      title: 'Curtain Wall & Roof Basalt Rock Wool',
      tag: '1200°C FIRESTOP · HYDROPHOBIC',
      desc: 'High-density basalt mineral rock wool slabs for exterior curtain wall fire barriers, industrial roof decks, and acoustic facade envelopes.',
      href: '/categories/rock-wool-insulation',
    },
    {
      num: '04',
      icon: Snowflake,
      title: 'Underfloor Heating & Cold Storage XPS',
      tag: 'CLASS B1 · 250–500 kPa',
      desc: 'High-compressive-strength Class B1 extruded polystyrene boards and double-slotted radiant floor heating panels with zero water absorption.',
      href: '/categories/xps-insulation-board',
    },
    {
      num: '05',
      icon: Volume2,
      title: 'Architectural Acoustic Soundproofing',
      tag: 'NRC 0.90 – 1.00',
      desc: 'High-absorption fabric-wrapped glass wool and elastomeric acoustic damping panels engineered for studios, auditoriums, cinemas, and offices.',
      href: '/categories/acoustic-soundproofing-panels',
    },
    {
      num: '06',
      icon: Flame,
      title: 'Removable Valve Jackets & High-Temp Systems',
      tag: 'UP TO +1000°C · 90% HEAT CUT',
      desc: '3D-tailored removable thermal blankets for industrial steam valves, flanges, heat exchangers, plus hydrophobic silica aerogel and ceramic fiber lines.',
      href: '/categories/removable-insulation-jackets',
    },
  ];

  const qcSteps = [
    {
      step: '01',
      icon: Package,
      title: 'Spec Review & 3-Day Free Sample',
      desc: 'Confirm density, thickness, facing foil, and ASTM/EN standards. Physical sample box dispatched via DHL/FedEx in 3–5 days.',
    },
    {
      step: '02',
      icon: Factory,
      title: 'Automated Line & Batch Lab Test',
      desc: 'Continuous spinning and extrusion with in-house thermal conductivity (λ), density recovery, and combustion test report per batch.',
    },
    {
      step: '03',
      icon: FlaskConical,
      title: 'Live Video QC & SGS Inspection',
      desc: 'WhatsApp/Zoom real-time factory inspection before packing. Full access granted to SGS, Intertek, or Bureau Veritas surveyors.',
    },
    {
      step: '04',
      icon: Ship,
      title: 'Vacuum-Compressed 40HQ Export',
      desc: 'High-compression vacuum roll packing cuts sea freight volume up to 50%, backed by full export documentation & port tracking.',
    },
  ];

  const projectCases = [
    {
      region: 'SINGAPORE · DATA CENTER',
      title: 'Chilled-Water HVAC Condensation Control Retrofit',
      challenge: 'Tropical 85%+ relative humidity causing jacket sweating across 14 km of chilled piping.',
      product: '25mm Closed-Cell Elastomeric Rubber Foam',
      productHref: '/categories/rubber-foam-insulation',
      outcome: 'Zero condensation · µ ≥ 10,000 verified',
    },
    {
      region: 'GERMANY · COMMERCIAL ENVELOPE',
      title: 'Non-Combustible Curtain Wall Thermal & Acoustic Barrier',
      challenge: 'Strict EU Euroclass A1 fire compliance paired with facade noise attenuation in urban district.',
      product: 'High-Density Foil-Faced Glass Wool Board',
      productHref: '/categories/glass-wool-insulation',
      outcome: 'Class A1 certified · λ 0.033 W/m·K',
    },
    {
      region: 'UAE · INDUSTRIAL STEAM PLANT',
      title: 'Removable Thermal Jackets for High-Pressure Steam Manifolds',
      challenge: '42 uninsulated DN150 valves radiating excessive heat into mechanical maintenance bays.',
      product: '3D-Tailored Removable Valve Insulation Jackets',
      productHref: '/categories/removable-insulation-jackets',
      outcome: '90% heat loss cut · 3.1-month ROI',
    },
  ];

  const ungatedResources = [
    {
      code: 'TDS · 2026',
      title: 'Full Material Specifications & Comparison Matrix',
      desc: 'Glass wool, rubber foam, acoustic & jacket physical tables',
      href: '/products',
    },
    {
      code: 'CERT · LAB',
      title: 'ISO 9001, EN 13501-1 & ASTM C518 Compliance',
      desc: 'Factory quality management & laboratory testing scope',
      href: '/about',
    },
    {
      code: 'EXPORT · 40HQ',
      title: 'Vacuum-Compressed Container Loading Guide',
      desc: 'Roll compression ratios & ocean freight optimization',
      href: '/#rfq-desk',
    },
    {
      code: 'TOOL · ROI',
      title: 'ASTM C1129 Heat-Loss & CO₂ Calculator',
      desc: 'Interactive industrial valve energy payback estimator',
      href: '/#roi-calculator',
    },
  ];

  return (
    <div className="pb-24 space-y-20">
      {/* FAQPage JSON-LD Schema for Google Rich Snippets & AI GEO */}
      {faqSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
        />
      )}

      {/* 1. Asymmetric Authority Hero + 4-Col Dark Factory Proof Strip */}
      <div>
        <HeroCarousel banners={banners} />
        {/* 2. Anchored 3-Axis Parametric Solution Finder */}
        <SolutionFinder />
      </div>

      {/* 3. Clickable Global Certification & Compliance Wall */}
      <section className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-surface border border-rule rounded overflow-hidden">
          <div className="px-5 py-3 bg-wash border-b border-rule flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[11px] uppercase tracking-wider font-semibold text-ink flex items-center gap-2">
              <ShieldCheck className="w-3.5 h-3.5 text-terracotta" />
              Verified Global Compliance & Testing Standards
            </span>
            <Link
              href="/about"
              className="font-mono text-[11px] text-terracotta hover:underline inline-flex items-center gap-1"
            >
              <span>Inspect Factory Lab & Certificates</span>
              <ArrowUpRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 divide-x divide-y lg:divide-y-0 divide-rule">
            {certifications.map((cert) => (
              <Link
                key={cert.code}
                href="/about"
                className="p-4 hover:bg-stonebg transition text-center flex flex-col items-center justify-center group"
              >
                <span className="font-mono text-xs font-bold text-ink group-hover:text-terracotta transition">
                  {cert.code}
                </span>
                <span className="text-[11px] text-graphite mt-1">{cert.desc}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 4. HTML Parametric Material Performance & Compliance Matrix (SEO / GEO Powerhouse) */}
      <section id="spec-matrix" className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <div className="font-mono text-[11px] uppercase tracking-widest text-terracotta font-semibold">
              Parametric Specification Comparison
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-ink tracking-tight">
              Compare Insulation Systems by Standard & Performance
            </h2>
          </div>
          <p className="text-sm text-graphite max-w-md">
            Direct side-by-side physical properties indexed in HTML for rapid engineering review—no registration required.
          </p>
        </div>

        <div className="bg-surface border border-rule rounded overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[780px]">
              <thead>
                <tr className="bg-wash border-b border-rule font-mono text-[11px] uppercase tracking-wider text-graphite">
                  <th className="py-3.5 px-5 font-semibold">Material System</th>
                  <th className="py-3.5 px-4 font-semibold">Thermal Conductivity (λ)</th>
                  <th className="py-3.5 px-4 font-semibold">Service Temp Range</th>
                  <th className="py-3.5 px-4 font-semibold">Fire Standard</th>
                  <th className="py-3.5 px-4 font-semibold">Vapor / Acoustic</th>
                  <th className="py-3.5 px-5 font-semibold text-right">Datasheet</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rule text-sm">
                {comparisonMatrix.map((row) => (
                  <tr key={row.name} className="hover:bg-stonebg/70 transition">
                    <td className="py-4 px-5">
                      <Link
                        href={row.href}
                        className="font-display font-bold text-ink hover:text-terracotta transition block"
                      >
                        {row.name}
                      </Link>
                      <span className="text-xs text-graphite">{row.forms}</span>
                    </td>
                    <td className="py-4 px-4 font-mono text-xs font-semibold text-ink tabular-nums">
                      {row.lambda}
                    </td>
                    <td className="py-4 px-4 font-mono text-xs text-ink tabular-nums">
                      {row.temp}
                    </td>
                    <td className="py-4 px-4">
                      <span className="inline-block font-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-terracotta-wash text-terracotta border border-terracotta-border">
                        {row.fire}
                      </span>
                    </td>
                    <td className="py-4 px-4 font-mono text-xs text-graphite">{row.secondary}</td>
                    <td className="py-4 px-5 text-right">
                      <Link
                        href={row.href}
                        className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-ink hover:text-terracotta border border-rule hover:border-terracotta bg-surface px-3 py-1.5 rounded transition"
                      >
                        <FileText className="w-3.5 h-3.5 text-terracotta" />
                        <span>View Specs</span>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 5. Engineering Applications 2x2 Architectural Bordered Matrix */}
      <section className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <div className="font-mono text-[11px] uppercase tracking-widest text-terracotta font-semibold">
              Application Ecosystems
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-ink tracking-tight">
              Six Core Thermal &amp; Acoustic Domains
            </h2>
          </div>
          <Link
            href="/products"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink hover:text-terracotta transition"
          >
            <span>View All Material Categories</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 border border-rule rounded overflow-hidden bg-rule gap-px">
          {applications.map((app) => {
            const Icon = app.icon;
            return (
              <Link
                key={app.title}
                href={app.href}
                className="bg-surface hover:bg-stonebg/60 p-7 sm:p-8 flex flex-col justify-between gap-6 transition group"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs font-bold text-graphite">{app.num}</span>
                      <div className="p-2 bg-stonebg border border-rule rounded text-ink group-hover:border-terracotta group-hover:text-terracotta transition">
                        <Icon className="w-5 h-5" />
                      </div>
                    </div>
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded bg-wash text-ink border border-rule">
                      {app.tag}
                    </span>
                  </div>

                  <div>
                    <h3 className="font-display text-xl font-bold text-ink group-hover:text-terracotta transition">
                      {app.title}
                    </h3>
                    <p className="text-sm text-graphite mt-2 leading-relaxed">{app.desc}</p>
                  </div>
                </div>

                <div className="pt-4 border-t border-rule flex items-center justify-between text-xs font-mono uppercase tracking-wider font-semibold text-ink group-hover:text-terracotta transition">
                  <span>Explore Engineered Products</span>
                  <ArrowRight className="w-4 h-4 transform group-hover:translate-x-1 transition-transform" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 6. Featured Industrial Product Specifications Catalog (Live Prisma Data) */}
      <section className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <div className="font-mono text-[11px] uppercase tracking-widest text-terracotta font-semibold">
              Factory-Direct Catalog
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-ink tracking-tight">
              Featured Insulation Products & Specifications
            </h2>
          </div>
          <Link
            href="/products"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-terracotta hover:text-terracotta-hover transition"
          >
            <span>Browse Full Product Directory</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {featuredProducts.map((product) => {
            let features: string[] = [];
            try {
              features = product.features ? JSON.parse(product.features) : [];
            } catch {
              features = [];
            }

            return (
              <div
                key={product.id}
                className="bg-surface border border-rule hover:border-ink/40 rounded overflow-hidden flex flex-col justify-between transition group"
              >
                <div>
                  {/* Clean Bright Studio Image Frame (Zero Overlapping Text) */}
                  <Link
                    href={`/products/${product.slug}`}
                    className="relative aspect-[4/3] w-full bg-stonebg border-b border-rule flex items-center justify-center overflow-hidden block"
                  >
                    <LazyImage
                      src={product.coverImage || '/images/products/glass-wool-blanket.webp'}
                      alt={product.name}
                      fill
                      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                      className="object-contain p-4 group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  </Link>

                  <div className="p-6 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] uppercase tracking-wider font-semibold text-terracotta bg-terracotta-wash px-2 py-0.5 rounded border border-terracotta-border">
                        {product.category?.name || 'Insulation System'}
                      </span>
                      {product.sku && (
                        <span className="font-mono text-[10px] text-graphite">{product.sku}</span>
                      )}
                    </div>

                    <Link href={`/products/${product.slug}`} className="block">
                      <h3 className="font-display text-lg font-bold text-ink group-hover:text-terracotta transition line-clamp-2 leading-snug">
                        {product.name}
                      </h3>
                    </Link>

                    <p className="text-xs text-graphite line-clamp-2 leading-relaxed">
                      {product.summary}
                    </p>

                    {features.length > 0 && (
                      <ul className="space-y-1.5 pt-2 border-t border-rule/80">
                        {features.slice(0, 3).map((feat, idx) => (
                          <li key={idx} className="text-xs text-ink flex items-start gap-2">
                            <CheckCircle2 className="w-3.5 h-3.5 text-terracotta flex-shrink-0 mt-0.5" />
                            <span className="line-clamp-1">{feat}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>

                <div className="px-6 py-4 bg-stonebg/50 border-t border-rule grid grid-cols-2 gap-2.5">
                  <Link
                    href={`/products/${product.slug}`}
                    className="text-center py-2 px-3 rounded bg-surface border border-rule hover:border-ink text-xs font-semibold text-ink transition"
                  >
                    Technical Specs
                  </Link>
                  <Link
                    href={`/products/${product.slug}?rfq=1`}
                    className="text-center py-2 px-3 rounded bg-terracotta hover:bg-terracotta-hover text-xs font-semibold text-white transition"
                  >
                    Quick RFQ
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 7. Direct Factory Audit & 4-Step Order-to-Port QC Timeline (3-Second Trust Anchor) */}
      <section className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="bg-surface border border-rule rounded overflow-hidden">
          {/* Upper Factory Infrastructure Split */}
          <div className="grid grid-cols-1 lg:grid-cols-12 border-b border-rule">
            <div className="lg:col-span-6 p-8 sm:p-10 space-y-5 flex flex-col justify-center">
              <div className="font-mono text-[11px] uppercase tracking-widest text-terracotta font-semibold">
                Inside the ArmorTherm Manufacturing Base
              </div>
              <h2 className="font-display text-3xl font-bold text-ink tracking-tight leading-tight">
                Transparent Direct-Factory Production & Batch Lab Verification
              </h2>
              <p className="text-sm text-graphite leading-relaxed">
                ArmorTherm operates continuous automated centrifugal glass wool spinning lines and closed-cell elastomeric rubber foam extrusion lines. Every export batch is tested in-house against ASTM C518, EN 13501-1, BS 476, and ISO 9001 before vacuum-compressed 40HQ container loading.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  href="/#rfq-desk"
                  className="px-5 py-3 bg-terracotta hover:bg-terracotta-hover text-white text-xs font-semibold rounded transition inline-flex items-center gap-2"
                >
                  <span>Book Live WhatsApp / Zoom Factory Tour</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link
                  href="/about"
                  className="px-5 py-3 bg-surface border border-rule hover:border-ink text-ink text-xs font-semibold rounded transition"
                >
                  Factory & Lab Credentials
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6 bg-wash border-t lg:border-t-0 lg:border-l border-rule flex flex-col">
              <div className="relative min-h-[300px] lg:min-h-[360px] flex-1 overflow-hidden">
                <LazyImage
                  src="/images/home/factory-lab-verification.webp"
                  alt="ArmorTherm Automated Glass Wool Spinning and Batch Quality Verification Laboratory"
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
              </div>
              <div className="px-5 py-3 bg-surface border-t border-rule flex items-center justify-between text-xs">
                <span className="font-mono text-[11px] uppercase text-terracotta font-semibold">
                  AUTOMATED EXPORT FACILITY
                </span>
                <span className="text-graphite">
                  Centrifugal Glass Wool Spinning · Elastomeric Extrusion · Fire Lab
                </span>
              </div>
            </div>
          </div>

          {/* Lower 4-Step Order-to-Port Quality Accountability Timeline */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-rule bg-stonebg/40">
            {qcSteps.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.step} className="p-6 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-terracotta">
                      STEP {item.step}
                    </span>
                    <Icon className="w-4 h-4 text-graphite" />
                  </div>
                  <h3 className="font-display text-sm font-bold text-ink">{item.title}</h3>
                  <p className="text-xs text-graphite leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 8. Interactive ASTM Energy & Carbon ROI Calculator */}
      <section className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8">
        <EnergyCalculator />
      </section>

      {/* 9. Global Projects In Action + Ungated Architect & Specifier Resource Hub */}
      <section className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="space-y-1.5">
          <div className="font-mono text-[11px] uppercase tracking-widest text-terracotta font-semibold">
            Projects In Action & Specifier Resources
          </div>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-ink tracking-tight">
            Proven Across Global Commercial & Industrial Builds
          </h2>
        </div>

        {/* 3 Real Application Case Profiles */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {projectCases.map((proj) => (
            <div
              key={proj.title}
              className="bg-surface border border-rule rounded p-6 flex flex-col justify-between gap-5"
            >
              <div className="space-y-3">
                <div className="font-mono text-[10px] uppercase tracking-widest font-semibold text-terracotta">
                  {proj.region}
                </div>
                <h3 className="font-display text-lg font-bold text-ink leading-snug">
                  {proj.title}
                </h3>
                <p className="text-xs text-graphite leading-relaxed">{proj.challenge}</p>
              </div>

              <div className="pt-4 border-t border-rule space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono text-[10px] uppercase text-graphite">Specified:</span>
                  <Link
                    href={proj.productHref}
                    className="font-semibold text-ink hover:text-terracotta transition text-right underline underline-offset-2"
                  >
                    {proj.product}
                  </Link>
                </div>
                <div className="px-3 py-1.5 bg-stonebg border border-rule rounded font-mono text-[11px] text-ink font-semibold">
                  {proj.outcome}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* 4-Tile Ungated Specifier Resource Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-rule rounded overflow-hidden bg-rule gap-px">
          {ungatedResources.map((res) => (
            <Link
              key={res.title}
              href={res.href}
              className="bg-surface hover:bg-stonebg p-5 flex flex-col justify-between gap-3 transition group"
            >
              <div className="space-y-1.5">
                <span className="font-mono text-[10px] uppercase tracking-wider font-bold text-terracotta">
                  {res.code}
                </span>
                <h3 className="font-display text-sm font-bold text-ink group-hover:text-terracotta transition">
                  {res.title}
                </h3>
                <p className="text-xs text-graphite">{res.desc}</p>
              </div>
              <span className="font-mono text-[11px] font-semibold text-ink group-hover:text-terracotta inline-flex items-center gap-1">
                <span>Access Ungated</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* 10. Technical Whitepapers & Engineering Insights (Live Prisma Articles) */}
      {latestArticles.length > 0 && (
        <section className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <div className="font-mono text-[11px] uppercase tracking-widest text-terracotta font-semibold">
                Engineering Knowledge Base
              </div>
              <h2 className="font-display text-3xl font-bold text-ink tracking-tight">
                Technical Guides & Standards Whitepapers
              </h2>
            </div>
            <Link
              href="/news"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink hover:text-terracotta transition"
            >
              <span>Browse All Whitepapers</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {latestArticles.map((article) => (
              <article
                key={article.id}
                className="bg-surface border border-rule hover:border-ink/40 rounded p-6 flex flex-col justify-between gap-5 transition group"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-[11px] font-mono text-graphite">
                    <span className="text-terracotta font-semibold uppercase">
                      {article.category}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {new Date(article.publishedAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                  <Link href={`/news/${article.slug}`}>
                    <h3 className="font-display text-base font-bold text-ink group-hover:text-terracotta transition line-clamp-2 leading-snug">
                      {article.title}
                    </h3>
                  </Link>
                  <p className="text-xs text-graphite line-clamp-3 leading-relaxed">
                    {article.summary}
                  </p>
                </div>

                <div className="pt-4 border-t border-rule">
                  <Link
                    href={`/news/${article.slug}`}
                    className="font-mono text-xs font-semibold text-ink group-hover:text-terracotta inline-flex items-center gap-1.5 transition"
                  >
                    <span>Read Engineering Analysis</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* 11. Structured Engineering Specification FAQ (AEO / GEO Rich Snippets) */}
      <section className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-4 space-y-4">
            <div className="font-mono text-[11px] uppercase tracking-widest text-terracotta font-semibold">
              Specifier & Export FAQ
            </div>
            <h2 className="font-display text-3xl font-bold text-ink tracking-tight leading-tight">
              Engineering, Certification & Logistics Questions
            </h2>
            <p className="text-sm text-graphite leading-relaxed">
              Clear answers on fire standards, 40HQ vacuum packing, SGS inspection, and OEM custom manufacturing.
            </p>
            <div className="pt-2">
              <Link
                href="/contact"
                className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider font-semibold text-terracotta hover:underline"
              >
                <span>Ask Our Thermal Engineers</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-8">
            <EngineeringFaq />
          </div>
        </div>
      </section>

      {/* 12. Project-Ready RFQ & Free Sample Desk */}
      <section className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8">
        <QuickInquirySection />
      </section>
    </div>
  );
}
