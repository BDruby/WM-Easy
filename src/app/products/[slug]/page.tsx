import React from 'react';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import prisma from '@/lib/prisma';
import { getAllSettings } from '@/lib/settings';
import { generateProductSchema, generateBreadcrumbSchema } from '@/lib/geo-schema';
import { marked } from 'marked';
import {
  ShieldCheck,
  CheckCircle2,
  FileSpreadsheet,
  ChevronRight,
  Award,
  Ship,
  ArrowRight,
} from 'lucide-react';
import ProductDetailClient from '@/components/ProductDetailClient';
import LazyImage from '@/components/ui/LazyImage';
import { Metadata } from 'next';

export const revalidate = 60;

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const product = await prisma.product.findUnique({
    where: { slug: params.slug },
    include: { category: true },
  });

  if (!product) return { title: 'Product Not Found' };

  return {
    title: product.metaTitle || `${product.name} | ArmorTherm`,
    description: product.metaDescription || product.summary || product.name,
    keywords: product.metaKeywords ? product.metaKeywords.split(',').map((k) => k.trim()) : [],
    openGraph: {
      title: product.metaTitle || product.name,
      description: product.metaDescription || product.summary || '',
      images: product.coverImage ? [product.coverImage] : [],
    },
  };
}

export default async function ProductDetailPage({
  params,
  searchParams,
}: {
  params: { slug: string };
  searchParams: { rfq?: string };
}) {
  const settings = await getAllSettings();
  const baseUrl = settings.canonicalBaseUrl.replace(/\/+$/, '');

  const product = await prisma.product.findUnique({
    where: { slug: params.slug },
    include: { category: true },
  });

  if (!product || !product.isPublished) {
    notFound();
  }

  const relatedProducts = await prisma.product.findMany({
    where: {
      isPublished: true,
      categoryId: product.categoryId,
      id: { not: product.id },
    },
    take: 3,
  });

  const productSchema = generateProductSchema(product, settings);
  const breadcrumbSchema = generateBreadcrumbSchema(
    [
      { name: 'Home', url: '/' },
      { name: 'Products', url: '/products' },
      ...(product.category
        ? [{ name: product.category.name, url: `/categories/${product.category.slug}` }]
        : []),
      { name: product.name, url: `/products/${product.slug}` },
    ],
    baseUrl
  );

  let features: string[] = [];
  let specs: Array<{ label: string; value: string }> = [];
  let images: string[] = [product.coverImage || ''];
  try {
    features = product.features ? JSON.parse(product.features) : [];
  } catch {
    features = [];
  }
  try {
    specs = product.specs ? JSON.parse(product.specs) : [];
  } catch {
    specs = [];
  }
  try {
    images = product.images ? JSON.parse(product.images) : [product.coverImage || ''];
  } catch {
    images = [product.coverImage || ''];
  }

  return (
    <div className="py-10 pb-24 space-y-12 max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />

      {/* Breadcrumb */}
      <nav className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-graphite">
        <Link href="/" className="hover:text-terracotta transition">
          Home
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link href="/products" className="hover:text-terracotta transition">
          Products
        </Link>
        {product.category && (
          <>
            <ChevronRight className="w-3.5 h-3.5" />
            <Link
              href={`/categories/${product.category.slug}`}
              className="hover:text-terracotta transition"
            >
              {product.category.name}
            </Link>
          </>
        )}
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-ink font-semibold truncate">{product.name}</span>
      </nav>

      {/* Main Datasheet Hero Card */}
      <div className="bg-surface border border-rule rounded overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Left 6 Cols: Clean Studio Gallery */}
          <div className="lg:col-span-6 bg-stonebg border-b lg:border-b-0 lg:border-r border-rule flex flex-col">
            <div className="relative aspect-square w-full flex items-center justify-center p-6">
              <LazyImage
                src={product.coverImage || images[0] || '/images/products/glass-wool-blanket.svg'}
                alt={product.name}
                fill
                priority={true}
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-contain p-6"
              />
            </div>
            <div className="px-5 py-3 bg-surface border-t border-rule flex items-center justify-between font-mono text-[11px]">
              <span className="text-graphite uppercase">DIRECT FACTORY SPECIFICATION</span>
              {product.sku && (
                <span className="font-bold text-ink">SKU: {product.sku}</span>
              )}
            </div>
          </div>

          {/* Right 6 Cols: Technical Metadata & Conversion Actions */}
          <div className="lg:col-span-6 p-7 sm:p-9 space-y-6 flex flex-col justify-between">
            <div className="space-y-5">
              <div className="space-y-2.5">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-terracotta-wash border border-terracotta-border font-mono text-[11px] uppercase tracking-wider font-semibold text-terracotta">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>{product.category?.name || 'Thermal Insulation System'}</span>
                </div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink tracking-tight leading-tight">
                  {product.name}
                </h1>
                {product.subtitle && (
                  <p className="text-sm font-semibold text-graphite">{product.subtitle}</p>
                )}
              </div>

              <p className="text-sm text-graphite leading-relaxed">{product.summary}</p>

              {features.length > 0 && (
                <div className="space-y-2.5 pt-2">
                  <h2 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-graphite">
                    Key Engineering Highlights
                  </h2>
                  <ul className="space-y-2">
                    {features.map((feat, i) => (
                      <li key={i} className="text-xs sm:text-sm text-ink flex items-start gap-2.5">
                        <CheckCircle2 className="w-4 h-4 text-terracotta flex-shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="space-y-4">
              <ProductDetailClient
                product={{ id: product.id, name: product.name, sku: product.sku }}
                autoOpenRfq={searchParams.rfq === '1'}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs text-graphite">
                <div className="p-3 bg-stonebg border border-rule rounded flex items-start gap-2.5">
                  <Award className="w-4 h-4 text-terracotta flex-shrink-0 mt-0.5" />
                  <span>Batch ASTM C518 & EN 13501-1 / BS 476 compliance docs included</span>
                </div>
                <div className="p-3 bg-stonebg border border-rule rounded flex items-start gap-2.5">
                  <Ship className="w-4 h-4 text-terracotta flex-shrink-0 mt-0.5" />
                  <span>Custom OEM density, foil facing & 40HQ vacuum export loading</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Ungated HTML Technical Specifications Table */}
      {specs.length > 0 && (
        <section className="bg-surface border border-rule rounded overflow-hidden">
          <div className="px-6 py-4 bg-wash border-b border-rule flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-terracotta" />
              <h2 className="font-display text-lg font-bold text-ink tracking-tight">
                Technical Data Sheet & Physical Properties (Ungated)
              </h2>
            </div>
            <span className="font-mono text-[11px] uppercase text-graphite">
              ASTM / EN VERIFIED
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <tbody className="divide-y divide-rule">
                {specs.map((item, index) => (
                  <tr key={index} className={index % 2 === 0 ? 'bg-surface' : 'bg-stonebg/50'}>
                    <td className="py-3.5 px-6 text-xs font-semibold text-graphite w-1/3">
                      {item.label}
                    </td>
                    <td className="py-3.5 px-6 text-xs sm:text-sm font-semibold text-ink font-mono">
                      {item.value}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Detailed Engineering Description */}
      {product.description && (
        <section className="bg-surface border border-rule rounded p-7 sm:p-10 space-y-5">
          <h2 className="font-display text-xl font-bold text-ink tracking-tight border-b border-rule pb-4">
            Engineering Application & Installation Specification
          </h2>
          <div
            className="prose-arch max-w-none overflow-hidden"
            dangerouslySetInnerHTML={{
              __html: marked.parse(
                product.description.replace(
                  /https:\/\/[a-zA-Z0-9.-]+\.r2\.cloudflarestorage\.com\/([a-zA-Z0-9._\-\/]+)/g,
                  '/api/media/view?key=$1'
                )
              ) as string,
            }}
          />
        </section>
      )}

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="space-y-5 pt-4">
          <h3 className="font-display text-xl font-bold text-ink">
            Related Thermal & Acoustic Systems
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {relatedProducts.map((p) => (
              <Link
                key={p.id}
                href={`/products/${p.slug}`}
                className="bg-surface border border-rule hover:border-terracotta rounded p-5 flex flex-col justify-between gap-4 transition group"
              >
                <div>
                  <h4 className="font-display text-sm font-bold text-ink group-hover:text-terracotta transition">
                    {p.name}
                  </h4>
                  <p className="text-xs text-graphite mt-2 line-clamp-2 leading-relaxed">
                    {p.summary}
                  </p>
                </div>
                <span className="font-mono text-xs font-semibold text-ink group-hover:text-terracotta inline-flex items-center gap-1">
                  <span>Inspect Specifications</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
