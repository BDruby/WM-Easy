import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import prisma, { withDbRetry } from '@/lib/prisma';
import { getAllSettings } from '@/lib/settings';
import {
  Flame,
  ShieldCheck,
  Zap,
  Building2,
  Wind,
  Volume2,
  Send,
  ArrowRight,
  CheckCircle2,
  Award,
  Layers,
  FileText,
  ChevronRight,
  Factory
} from 'lucide-react';
import QuickInquirySection from '@/components/QuickInquirySection';
import EnergyCalculator from '@/components/EnergyCalculator';
import LazyImage from '@/components/ui/LazyImage';
import HeroCarousel from '@/components/home/HeroCarousel';

export const revalidate = 60; // ISR 60s

interface PageProps {
  searchParams: { lang?: string };
}

export default async function HomePage() {
  const [settings, banners, featuredProducts, categories, latestArticles] = await Promise.all([
    getAllSettings(),
    withDbRetry((db) => db.banner.findMany({ where: { isActive: true }, orderBy: { sortOrder: 'asc' } })).catch(() => []),
    withDbRetry((db) =>
      db.product.findMany({
        where: { isPublished: true, isFeatured: true },
        include: { category: true },
        take: 6,
        orderBy: { createdAt: 'desc' },
      })
    ).catch(() => []),
    withDbRetry((db) =>
      db.category.findMany({
        where: { isFeatured: true },
        orderBy: { sortOrder: 'asc' },
        take: 4,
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

  const applications = [
    {
      icon: Building2,
      title: 'Building Interior & Exterior Walls',
      titleZh: '建筑内外墙与幕墙保温防火',
      desc: 'High-density glass wool boards & blankets for cavity walls, drywall partitions, curtain walls, and steel roofs. Euroclass A1 non-combustible thermal barrier.',
      link: '/categories/glass-wool-insulation',
      color: 'text-amber-400',
      badge: 'Class A1 Fireproof',
    },
    {
      icon: Wind,
      title: 'HVAC Air Conditioning Ducts & Pipes',
      titleZh: '空调管道绝热与防结露系统',
      desc: 'Closed-cell elastomeric rubber foam sheets, pre-slit pipe tubes & aluminum foil wraps. µ ≥ 10,000 vapor resistance preventing condensation.',
      link: '/categories/rubber-foam-insulation',
      color: 'text-cyan-400',
      badge: 'Class 0 Flame Retardant',
    },
    {
      icon: Volume2,
      title: 'Acoustic Soundproofing Panels',
      titleZh: '声学吸音板与空间降噪系统',
      desc: 'High-NRC (0.90 - 1.00) fabric-wrapped glass wool wall & ceiling absorber panels for cinemas, recording studios, auditoriums, and machine rooms.',
      link: '/categories/acoustic-soundproofing-panels',
      color: 'text-purple-400',
      badge: 'NRC ≥ 0.95 Acoustic',
    },
    {
      icon: Flame,
      title: 'Removable Valve Jackets & Accessories',
      titleZh: '工业阀门可拆卸保温套与辅材',
      desc: 'Custom 3D CAD tailored removable insulation blankets for steam valves, flanges, pumps, and high-temp silicone/PTFE fiberglass fabrics.',
      link: '/categories/removable-insulation-jackets',
      color: 'text-brand-accent',
      badge: 'Up to 1000°C',
    },
  ];

  return (
    <div className="space-y-20 pb-20">
      {/* 1. Hero Carousel Section (Auto-playing Multi-Banner + 3D Matrix) */}
      <HeroCarousel banners={banners} />

      {/* 2. Core Application Scenarios Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-12 space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-500/10 text-brand-teal text-xs font-semibold">
            <Layers className="w-3.5 h-3.5 text-brand-accent" />
            Engineering Applications & Use Cases
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            Target Industry & Engineering Solutions
          </h2>
          <p className="text-slate-400 text-sm">
            Specialized insulation and soundproofing materials optimized for commercial architecture, HVAC air conditioning, recording studios, and industrial infrastructure.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {applications.map((app) => {
            const Icon = app.icon;
            return (
              <Link
                key={app.title}
                href={app.link}
                className="glass-panel p-6 rounded-2xl border border-slate-800 hover:border-brand-accent/60 transition duration-300 flex flex-col justify-between group"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className={`p-3 rounded-xl bg-slate-900/80 ${app.color} group-hover:scale-110 transition duration-300`}>
                      <Icon className="w-6 h-6" />
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                      {app.badge}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white group-hover:text-brand-accent transition">
                      {app.title}
                    </h3>
                    <div className="text-xs text-brand-teal/80 font-medium mt-0.5">{app.titleZh}</div>
                    <p className="text-xs text-slate-400 mt-2.5 leading-relaxed">
                      {app.desc}
                    </p>
                  </div>
                </div>

                <div className="pt-4 mt-4 border-t border-slate-800/80 flex items-center justify-between text-xs font-bold text-brand-teal group-hover:text-brand-accent transition">
                  <span>Explore Solutions</span>
                  <ChevronRight className="w-4 h-4 transform group-hover:translate-x-1 transition" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 3. Featured Products Matrix */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-4">
          <div>
            <div className="text-brand-accent text-xs font-bold uppercase tracking-wider mb-2">
              Factory Direct Catalog
            </div>
            <h2 className="text-3xl font-bold text-white tracking-tight">
              Featured Glass Wool & Rubber Foam Products
            </h2>
          </div>
          <Link
            href="/products"
            className="inline-flex items-center text-sm font-semibold text-brand-teal hover:text-brand-accent transition"
          >
            <span>View Full Product Catalog & Specs</span>
            <ArrowRight className="w-4 h-4 ml-1" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {featuredProducts.map((product) => {
            const features = product.features ? JSON.parse(product.features) : [];
            return (
              <div
                key={product.id}
                className="glass-panel rounded-2xl overflow-hidden border border-slate-700/60 hover:border-brand-accent/60 transition duration-300 flex flex-col justify-between group"
              >
                <div className="relative aspect-square w-full overflow-hidden bg-slate-950 flex items-center justify-center">
                  <LazyImage
                    src={product.coverImage || '/images/products/glass-wool-blanket.svg'}
                    alt={product.name}
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    className="object-contain p-2 group-hover:scale-105 transition duration-500"
                  />
                  <div className="absolute top-3 left-3 bg-[#0b132b]/85 backdrop-blur-md px-2.5 py-1 rounded-md text-[11px] font-semibold text-brand-teal border border-slate-700">
                    {product.category?.name || 'Insulation'}
                  </div>
                </div>

                <div className="p-6 space-y-4 flex-1 flex flex-col justify-between">
                  <div className="space-y-2">
                    <Link href={`/products/${product.slug}`}>
                      <h3 className="text-base font-bold text-white group-hover:text-brand-accent transition line-clamp-2">
                        {product.name}
                      </h3>
                    </Link>
                    <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                      {product.summary}
                    </p>

                    {features.length > 0 && (
                      <ul className="space-y-1.5 pt-2">
                        {features.slice(0, 3).map((feat: string, i: number) => (
                          <li key={i} className="text-xs text-slate-300 flex items-start gap-2">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0 mt-0.5" />
                            <span className="line-clamp-1">{feat}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="pt-4 border-t border-slate-800 flex items-center justify-between gap-3">
                    <Link
                      href={`/products/${product.slug}`}
                      className="flex-1 text-center py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 transition"
                    >
                      View Specs
                    </Link>
                    <Link
                      href={`/products/${product.slug}?rfq=1`}
                      className="flex-1 text-center py-2.5 px-3 rounded-xl bg-gradient-to-r from-brand-accent to-orange-600 hover:from-orange-500 hover:to-orange-700 text-xs font-semibold text-white transition shadow-md shadow-orange-500/20 glow-accent"
                    >
                      Quick RFQ
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. Interactive Energy Savings Calculator Widget */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <EnergyCalculator />
      </section>

      {/* 5. Manufacturing Capability & Global Quality Assurance */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="glass-panel rounded-3xl p-8 sm:p-12 border border-slate-700/80 bg-gradient-to-br from-slate-900/90 via-[#1c2541]/90 to-slate-900/90">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-500/20 text-brand-teal text-xs font-semibold">
                <Factory className="w-3.5 h-3.5" />
                Advanced OEM & Architectural Supply Infrastructure
              </div>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
                Direct Export Factory Manufacturing & Stringent Testing
              </h2>
              <p className="text-slate-300 text-sm leading-relaxed">
                ArmorTherm operates continuous automated glass wool spinning lines and elastomeric foam extrusion lines. Every batch is tested according to ASTM C518, EN 13501-1, BS 476, and ISO 9001 standards.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1">
                  <div className="font-bold text-white text-sm">Class A1 & Class 0 Fire Lab</div>
                  <p className="text-xs text-slate-400">Strict in-house combustion and smoke density testing.</p>
                </div>
                <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1">
                  <div className="font-bold text-white text-sm">ASTM / ISO Certifications</div>
                  <p className="text-xs text-slate-400">Full thermal conductivity test reports for global compliance.</p>
                </div>
                <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1">
                  <div className="font-bold text-white text-sm">Custom Dimensions & OEM</div>
                  <p className="text-xs text-slate-400">Custom density, thickness, length, and facing foil laminations.</p>
                </div>
                <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1">
                  <div className="font-bold text-white text-sm">Container Loading & Export</div>
                  <p className="text-xs text-slate-400">Vacuum compression roll packing saving up to 50% ocean freight.</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 relative h-[380px] sm:h-[450px] rounded-2xl overflow-hidden shadow-2xl border border-slate-700">
              <LazyImage
                src="/api/media/view?key=uploads%2F2026%2F08%2F1787042349292-armortherm-high-tech-manufacturing-facility.jpg"
                alt="ArmorTherm High-Tech Factory Infrastructure"
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent flex items-end p-6 z-20">
                <div className="text-white space-y-1">
                  <div className="text-xs font-mono text-brand-accent uppercase">Automated Production Line</div>
                  <div className="text-sm font-bold">Glass Wool Centrifugal Spinning & Rubber Foam Extrusion Facility</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Technical Whitepapers */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-4">
          <div>
            <div className="text-brand-accent text-xs font-bold uppercase tracking-wider mb-2">
              Engineering Knowledge Base
            </div>
            <h2 className="text-3xl font-bold text-white tracking-tight">
              Technical Guides & Application Whitepapers
            </h2>
          </div>
          <Link
            href="/news"
            className="inline-flex items-center text-sm font-semibold text-brand-teal hover:text-brand-accent transition"
          >
            <span>Browse All Technical Whitepapers</span>
            <ArrowRight className="w-4 h-4 ml-1" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {latestArticles.map((article) => (
            <div
              key={article.id}
              className="glass-panel rounded-2xl p-6 border border-slate-700/60 hover:border-brand-accent/60 transition duration-300 flex flex-col justify-between group"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span className="text-brand-teal font-semibold">{article.category}</span>
                  <span>{new Date(article.publishedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                </div>
                <Link href={`/news/${article.slug}`}>
                  <h3 className="text-base font-bold text-white group-hover:text-brand-accent transition line-clamp-2">
                    {article.title}
                  </h3>
                </Link>
                <p className="text-xs text-slate-400 line-clamp-3 leading-relaxed">
                  {article.summary}
                </p>
              </div>

              <div className="pt-4 mt-4 border-t border-slate-800">
                <Link
                  href={`/news/${article.slug}`}
                  className="text-xs font-semibold text-brand-teal group-hover:text-brand-accent transition flex items-center gap-1"
                >
                  <span>Read Full Engineering Analysis</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 7. Quick Inquiries */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <QuickInquirySection />
      </section>
    </div>
  );
}
