import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import LazyImage from '@/components/ui/LazyImage';
import prisma, { withDbRetry } from '@/lib/prisma';
import { getAllSettings } from '@/lib/settings';
import { generateBreadcrumbSchema } from '@/lib/geo-schema';
import { Layers, Flame, CheckCircle2, ChevronRight, SlidersHorizontal } from 'lucide-react';
import { Metadata } from 'next';

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getAllSettings();
  return {
    title: 'Industrial Thermal Insulation Products Catalog',
    description: 'Explore ArmorTherm comprehensive catalog of custom removable insulation jackets, silica aerogel blankets, ceramic fiber refractory blankets, and high-temp industrial fabrics.',
  };
}

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: { category?: string; search?: string };
}) {
  const settings = await getAllSettings();
  const baseUrl = settings.canonicalBaseUrl.replace(/\/+$/, '');

  const [categories, products] = await Promise.all([
    withDbRetry((db) =>
      db.category.findMany({
        include: { _count: { select: { products: true } } },
        orderBy: { sortOrder: 'asc' },
      })
    ).catch(() => []),
    withDbRetry((db) =>
      db.product.findMany({
        where: {
          isPublished: true,
          ...(searchParams.category ? { category: { slug: searchParams.category } } : {}),
          ...(searchParams.search
            ? {
                OR: [
                  { name: { contains: searchParams.search, mode: 'insensitive' } },
                  { summary: { contains: searchParams.search, mode: 'insensitive' } },
                ],
              }
            : {}),
        },
        include: { category: true },
        orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
      })
    ).catch(() => []),
  ]);

  const breadcrumbs = generateBreadcrumbSchema(
    [
      { name: 'Home', url: '/' },
      { name: 'Products Catalog', url: '/products' },
    ],
    baseUrl
  );

  return (
    <div className="py-12 space-y-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Breadcrumb schema */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs) }}
      />

      {/* Header Banner */}
      <div className="glass-panel rounded-3xl p-8 sm:p-12 border border-slate-700/80 bg-gradient-to-r from-slate-900 via-[#1c2541] to-slate-900 text-center space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-500/20 text-brand-teal text-xs font-semibold">
          <Flame className="w-3.5 h-3.5 text-brand-accent" />
          ASTM & ISO Certified Insulation Manufacturing
        </div>
        <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
          High-Temperature Thermal Insulation Catalog
        </h1>
        <p className="text-slate-300 text-sm sm:text-base max-w-2xl mx-auto">
          Explore factory-direct engineered insulation jackets, aerogel blankets, and refractory ceramic fiber products. Tailored for extreme industrial conditions up to 1400°C.
        </p>
      </div>

      {/* Categories Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        <Link
          href="/products"
          className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition border ${
            !searchParams.category
              ? 'bg-brand-accent text-white border-brand-accent shadow-lg shadow-orange-500/20'
              : 'bg-slate-900/80 text-slate-300 border-slate-700 hover:bg-slate-800'
          }`}
        >
          All Products ({products.length})
        </Link>
        {categories.map((cat) => {
          const isActive = searchParams.category === cat.slug;
          return (
            <Link
              key={cat.id}
              href={`/products?category=${cat.slug}`}
              className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition border ${
                isActive
                  ? 'bg-brand-accent text-white border-brand-accent shadow-lg shadow-orange-500/20'
                  : 'bg-slate-900/80 text-slate-300 border-slate-700 hover:bg-slate-800'
              }`}
            >
              {cat.name} ({cat._count.products})
            </Link>
          );
        })}
      </div>

      {/* Product Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {products.map((product) => {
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
                <div className="absolute top-3 left-3 bg-[#0b132b]/80 backdrop-blur-md px-2.5 py-1 rounded-md text-[11px] font-semibold text-brand-teal border border-slate-700 z-20">
                  {product.category?.name || 'Insulation'}
                </div>
                {product.sku && (
                  <div className="absolute top-3 right-3 bg-brand-accent/90 text-white px-2 py-0.5 rounded text-[10px] font-mono font-bold z-20">
                    {product.sku}
                  </div>
                )}
              </div>

              <div className="p-6 space-y-4 flex-1 flex flex-col justify-between">
                <div className="space-y-2">
                  <Link href={`/products/${product.slug}`}>
                    <h3 className="text-lg font-bold text-white group-hover:text-brand-accent transition line-clamp-2">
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
                    className="flex-1 text-center py-2.5 px-3 rounded-xl bg-gradient-to-r from-brand-accent to-orange-600 hover:from-orange-500 hover:to-orange-700 text-xs font-semibold text-white transition shadow-md shadow-orange-500/20"
                  >
                    Request RFQ
                  </Link>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
