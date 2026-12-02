import React from 'react';
import { notFound } from 'next/navigation';
import LazyImage from '@/components/ui/LazyImage';
import Link from 'next/link';
import prisma from '@/lib/prisma';
import { getAllSettings } from '@/lib/settings';
import { generateBreadcrumbSchema } from '@/lib/geo-schema';
import { ChevronRight, CheckCircle2 } from 'lucide-react';
import { Metadata } from 'next';

export const revalidate = 60;

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const category = await prisma.category.findUnique({
    where: { slug: params.slug },
  });

  if (!category) return { title: 'Category Not Found' };

  return {
    title: category.metaTitle || `${category.name} | ArmorTherm`,
    description: category.metaDescription || category.description || category.name,
    keywords: category.metaKeywords ? category.metaKeywords.split(',').map((k) => k.trim()) : [],
  };
}

export default async function CategoryPage({ params }: { params: { slug: string } }) {
  const settings = await getAllSettings();
  const baseUrl = settings.canonicalBaseUrl.replace(/\/+$/, '');

  const category = await prisma.category.findUnique({
    where: { slug: params.slug },
    include: {
      products: {
        where: { isPublished: true },
        orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
      },
    },
  });

  if (!category) {
    notFound();
  }

  const breadcrumbs = generateBreadcrumbSchema(
    [
      { name: 'Home', url: '/' },
      { name: 'Products', url: '/products' },
      { name: category.name, url: `/categories/${category.slug}` },
    ],
    baseUrl
  );

  return (
    <div className="pb-24 space-y-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs) }}
      />

      <section className="bg-surface border-b border-rule bg-arch-grid">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-4">
          <nav className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-graphite">
            <Link href="/" className="hover:text-terracotta transition">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <Link href="/products" className="hover:text-terracotta transition">
              Products
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-ink font-semibold">{category.name}</span>
          </nav>

          <div className="font-mono text-[11px] uppercase tracking-widest text-terracotta font-semibold">
            MATERIAL SYSTEM SERIES · {category.products.length} ENGINEERED SKUS
          </div>
          <h1 className="font-display text-3xl sm:text-5xl font-bold text-ink tracking-tight">
            {category.name}
          </h1>
          {category.description && (
            <p className="text-sm sm:text-base text-graphite max-w-3xl leading-relaxed">
              {category.description}
            </p>
          )}
        </div>
      </section>

      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {category.products.map((product) => {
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
                  <Link
                    href={`/products/${product.slug}`}
                    className="relative aspect-[4/3] w-full bg-stonebg border-b border-rule flex items-center justify-center overflow-hidden block"
                  >
                    <LazyImage
                      src={product.coverImage || '/images/products/glass-wool-blanket.svg'}
                      alt={product.name}
                      fill
                      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                      className="object-contain p-4 group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  </Link>

                  <div className="p-6 space-y-3">
                    {product.sku && (
                      <div className="font-mono text-[10px] uppercase text-graphite">
                        SKU: {product.sku}
                      </div>
                    )}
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
      </div>
    </div>
  );
}
