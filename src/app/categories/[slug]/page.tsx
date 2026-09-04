import React from 'react';
import { notFound } from 'next/navigation';
import Image from 'next/image';
import LazyImage from '@/components/ui/LazyImage';
import Link from 'next/link';
import prisma from '@/lib/prisma';
import { getAllSettings } from '@/lib/settings';
import { generateBreadcrumbSchema } from '@/lib/geo-schema';
import { ChevronRight, Layers, CheckCircle2, Send } from 'lucide-react';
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
    <div className="py-10 space-y-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Schema.org Breadcrumb JSON-LD */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs) }}
      />

      <nav className="flex items-center gap-2 text-xs text-slate-400">
        <Link href="/" className="hover:text-white transition">Home</Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link href="/products" className="hover:text-white transition">Products</Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-brand-teal font-medium">{category.name}</span>
      </nav>

      <div className="glass-panel rounded-3xl p-8 sm:p-12 border border-slate-700 bg-gradient-to-r from-slate-900 via-[#1c2541] to-slate-900 space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-500/20 text-brand-teal text-xs font-semibold">
          <Layers className="w-3.5 h-3.5" />
          Product Category Series
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
          {category.name}
        </h1>
        {category.description && (
          <p className="text-slate-300 text-sm max-w-2xl leading-relaxed">
            {category.description}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {category.products.map((product) => {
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
