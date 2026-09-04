import React from 'react';
import { notFound } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import prisma from '@/lib/prisma';
import { getAllSettings } from '@/lib/settings';
import { generateProductSchema, generateBreadcrumbSchema } from '@/lib/geo-schema';
import { marked } from 'marked';
import {
  Flame,
  ShieldCheck,
  CheckCircle2,
  Send,
  Download,
  FileSpreadsheet,
  ChevronRight,
  Sparkles,
  Layers,
  Phone,
  Mail,
  Award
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
      ...(product.category ? [{ name: product.category.name, url: `/categories/${product.category.slug}` }] : []),
      { name: product.name, url: `/products/${product.slug}` },
    ],
    baseUrl
  );

  const features: string[] = product.features ? JSON.parse(product.features) : [];
  const specs: Array<{ label: string; value: string }> = product.specs ? JSON.parse(product.specs) : [];
  const images: string[] = product.images ? JSON.parse(product.images) : [product.coverImage || ''];

  return (
    <div className="py-10 space-y-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Schema.org Product & Breadcrumb JSON-LD for Google & GEO */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />

      {/* Breadcrumb Navigation */}
      <nav className="flex items-center gap-2 text-xs text-slate-400">
        <Link href="/" className="hover:text-white transition">Home</Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link href="/products" className="hover:text-white transition">Products</Link>
        {product.category && (
          <>
            <ChevronRight className="w-3.5 h-3.5" />
            <Link href={`/categories/${product.category.slug}`} className="hover:text-white transition">
              {product.category.name}
            </Link>
          </>
        )}
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-brand-teal truncate font-medium">{product.name}</span>
      </nav>

      {/* Product Top Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Left: Product Images */}
        <div className="lg:col-span-6 space-y-4">
          <div className="relative aspect-square w-full rounded-2xl overflow-hidden glass-panel border border-slate-700 bg-slate-950/80 flex items-center justify-center">
            <LazyImage
              src={product.coverImage || images[0] || '/images/products/glass-wool-blanket.svg'}
              alt={product.name}
              fill
              priority={true}
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-contain p-2"
            />
            {product.sku && (
              <div className="absolute top-4 right-4 bg-brand-accent/90 backdrop-blur-md text-white px-3 py-1 rounded-lg text-xs font-mono font-bold shadow-lg z-20">
                SKU: {product.sku}
              </div>
            )}
          </div>
        </div>

        {/* Right: Product Meta & Purchase Actions */}
        <div className="lg:col-span-6 space-y-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-500/20 text-brand-teal text-xs font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" />
              {product.category?.name || 'High-Temperature Insulation'}
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              {product.name}
            </h1>
            {product.subtitle && (
              <p className="text-sm font-medium text-slate-300">
                {product.subtitle}
              </p>
            )}
          </div>

          <p className="text-sm text-slate-300 leading-relaxed">
            {product.summary}
          </p>

          {/* Key Features Bullet list */}
          {features.length > 0 && (
            <div className="space-y-2 pt-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Key Technical Highlights:
              </h4>
              <ul className="grid grid-cols-1 gap-2">
                {features.map((feat, i) => (
                  <li key={i} className="text-xs text-slate-200 flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Interactive Client Actions (RFQ button, PDF download) */}
          <ProductDetailClient
            product={{ id: product.id, name: product.name, sku: product.sku }}
            autoOpenRfq={searchParams.rfq === '1'}
          />

          {/* Trust Guarantees */}
          <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2 text-xs text-slate-400">
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-brand-teal" />
              <span>Full compliance with ASTM C547, ISO 12241, and Class A1 fire test reports</span>
            </div>
            <div className="flex items-center gap-2">
              <Flame className="w-4 h-4 text-brand-accent" />
              <span>Customized 3D CAD modeling & rapid factory sample dispatch in 3-5 days</span>
            </div>
          </div>
        </div>
      </div>

      {/* Technical Specifications Table */}
      {specs.length > 0 && (
        <div className="glass-panel rounded-2xl p-8 border border-slate-700 space-y-6">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-brand-teal" />
            <h2 className="text-xl font-bold text-white tracking-tight">
              Technical Specifications & Thermal Properties
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <tbody>
                {specs.map((item, index) => (
                  <tr
                    key={index}
                    className={`border-b border-slate-800 ${
                      index % 2 === 0 ? 'bg-slate-900/40' : 'bg-transparent'
                    }`}
                  >
                    <td className="py-3.5 px-4 text-xs font-semibold text-slate-400 w-1/3">
                      {item.label}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-bold text-white font-mono">
                      {item.value}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Full Detailed Description */}
      {product.description && (
        <div className="glass-panel rounded-2xl p-8 border border-slate-700 space-y-6">
          <h2 className="text-xl font-bold text-white tracking-tight">
            Detailed Engineering Description
          </h2>
          <div
            className="prose prose-invert prose-dark max-w-none text-sm text-slate-300 leading-relaxed overflow-hidden"
            dangerouslySetInnerHTML={{
              __html: marked.parse(
                product.description.replace(
                  /https:\/\/[a-zA-Z0-9.-]+\.r2\.cloudflarestorage\.com\/([a-zA-Z0-9._\-\/]+)/g,
                  '/api/media/view?key=$1'
                )
              ),
            }}
          />
        </div>
      )}

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <div className="space-y-6 pt-6">
          <h3 className="text-xl font-bold text-white">Related Thermal Insulation Systems</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {relatedProducts.map((p) => (
              <Link
                key={p.id}
                href={`/products/${p.slug}`}
                className="glass-panel p-5 rounded-xl border border-slate-800 hover:border-brand-accent transition group"
              >
                <h4 className="text-sm font-bold text-white group-hover:text-brand-accent transition">
                  {p.name}
                </h4>
                <p className="text-xs text-slate-400 mt-2 line-clamp-2">{p.summary}</p>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
