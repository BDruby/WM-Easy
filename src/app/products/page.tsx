import React from 'react';
import Link from 'next/link';
import { ProductCardImage } from '@/components/ui/ProductImageTrigger';
import { withDbRetry } from '@/lib/prisma';
import { getAllSettings } from '@/lib/settings';
import { generateBreadcrumbSchema, generateItemListSchema } from '@/lib/geo-schema';
import { CheckCircle2, Search, ChevronRight, SlidersHorizontal } from 'lucide-react';
import { Metadata } from 'next';

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getAllSettings();
  const baseUrl = settings.canonicalBaseUrl.replace(/\/+$/, '');
  const title = 'Industrial Thermal & Acoustic Insulation Products Catalog';
  const description =
    'Explore ArmorTherm factory-direct catalog of Euroclass A1 glass wool, BS 476 Class 0 closed-cell elastomeric rubber foam, 1200°C basalt rock wool, Class B1 XPS boards, acoustic panels, and removable valve insulation jackets.';

  return {
    title,
    description,
    alternates: {
      canonical: '/products',
    },
    openGraph: {
      title,
      description,
      url: `${baseUrl}/products`,
      siteName: settings.companyName,
      type: 'website',
      images: [`${baseUrl}/images/og-cover.jpg`],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [`${baseUrl}/images/og-cover.jpg`],
    },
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

  const itemListSchema = generateItemListSchema(
    products.map((p) => ({
      name: p.name,
      url: `/products/${p.slug}`,
      image: p.coverImage,
      description: p.summary,
    })),
    baseUrl,
    'ArmorTherm Industrial Thermal & Acoustic Insulation Products Catalog',
    '/products'
  );

  return (
    <div className="pb-24 space-y-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListSchema) }}
      />

      {/* Architectural Page Header */}
      <section className="bg-surface border-b border-rule bg-arch-grid">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-5">
          <nav className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-graphite">
            <Link href="/" className="hover:text-terracotta transition">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-ink font-semibold">Products Catalog</span>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-8 space-y-3">
              <div className="font-mono text-[11px] uppercase tracking-widest text-terracotta font-semibold">
                EN 13501-1 A1 · BS 476 CLASS 0 · ASTM C518 FACTORY CATALOG
              </div>
              <h1 className="font-display text-3xl sm:text-5xl font-bold text-ink tracking-tight">
                Thermal & Acoustic Insulation Systems
              </h1>
              <p className="text-sm sm:text-base text-graphite max-w-2xl leading-relaxed">
                Factory-direct engineered glass wool, closed-cell elastomeric rubber foam, acoustic panels, and custom removable valve jackets with ungated technical specifications.
              </p>
            </div>

            {/* Search Input */}
            <form action="/products" method="GET" className="lg:col-span-4 flex gap-2">
              {searchParams.category && (
                <input type="hidden" name="category" value={searchParams.category} />
              )}
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-graphite absolute left-3 top-3" />
                <input
                  type="text"
                  name="search"
                  defaultValue={searchParams.search || ''}
                  placeholder="Search SKU, material, standard..."
                  className="w-full bg-stonebg border border-rule rounded pl-9 pr-3 py-2.5 text-sm text-ink placeholder-stone-400 focus:outline-none focus:border-terracotta"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2.5 bg-ink hover:bg-stone-800 text-white text-xs font-semibold rounded transition"
              >
                Filter
              </button>
            </form>
          </div>
        </div>
      </section>

      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Category Filter Strip */}
        <div className="flex flex-wrap items-center gap-2 pb-4 border-b border-rule">
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase text-graphite mr-2">
            <SlidersHorizontal className="w-3.5 h-3.5 text-terracotta" />
            Filter:
          </span>
          <Link
            href="/products"
            className={`px-3.5 py-2 rounded text-xs font-semibold transition border ${
              !searchParams.category
                ? 'bg-terracotta text-white border-terracotta'
                : 'bg-surface text-ink border-rule hover:border-ink'
            }`}
          >
            All Systems ({products.length})
          </Link>
          {categories.map((cat) => {
            const isActive = searchParams.category === cat.slug;
            return (
              <Link
                key={cat.id}
                href={`/products?category=${cat.slug}`}
                className={`px-3.5 py-2 rounded text-xs font-semibold transition border ${
                  isActive
                    ? 'bg-terracotta text-white border-terracotta'
                    : 'bg-surface text-ink border-rule hover:border-ink'
                }`}
              >
                {cat.name} ({cat._count.products})
              </Link>
            );
          })}
        </div>

        {/* Product Grid */}
        {products.length === 0 ? (
          <div className="bg-surface border border-rule rounded p-12 text-center space-y-3">
            <p className="font-display text-lg font-bold text-ink">
              No matching insulation products found
            </p>
            <p className="text-sm text-graphite">
              Try clearing filters or contact our engineering desk for custom OEM specifications.
            </p>
            <Link
              href="/products"
              className="inline-block mt-2 px-5 py-2.5 bg-terracotta text-white text-xs font-semibold rounded"
            >
              Reset All Filters
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {products.map((product) => {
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
                    <ProductCardImage
                      href={`/products/${product.slug}`}
                      src={product.coverImage || '/images/products/glass-wool-blanket.webp'}
                      alt={product.name}
                      title={product.name}
                      subtitle={
                        product.sku
                          ? `${product.category?.name || 'Insulation'} · SKU: ${product.sku}`
                          : product.category?.name || 'Insulation'
                      }
                    />

                    <div className="p-6 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] uppercase tracking-wider font-semibold text-terracotta bg-terracotta-wash px-2 py-0.5 rounded border border-terracotta-border">
                          {product.category?.name || 'Insulation'}
                        </span>
                        {product.sku && (
                          <span className="font-mono text-[10px] text-graphite">{product.sku}</span>
                        )}
                      </div>

                      <Link href={`/products/${product.slug}`} className="block">
                        <h2 className="font-display text-lg font-bold text-ink group-hover:text-terracotta transition line-clamp-2 leading-snug">
                          {product.name}
                        </h2>
                      </Link>

                      <p className="text-xs text-graphite line-clamp-2 leading-relaxed">
                        {product.summary}
                      </p>

                      {features.length > 0 && (
                        <ul className="space-y-1.5 pt-2 border-t border-rule/80">
                          {features.slice(0, 3).map((feat, i) => (
                            <li key={i} className="text-xs text-ink flex items-start gap-2">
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
                      View Specs
                    </Link>
                    <Link
                      href={`/products/${product.slug}?rfq=1`}
                      className="text-center py-2 px-3 rounded bg-terracotta hover:bg-terracotta-hover text-xs font-semibold text-white transition"
                    >
                      Request RFQ
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
