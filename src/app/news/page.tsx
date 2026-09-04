import React from 'react';
import Link from 'next/link';
import LazyImage from '@/components/ui/LazyImage';
import prisma from '@/lib/prisma';
import { getAllSettings } from '@/lib/settings';
import { generateBreadcrumbSchema } from '@/lib/geo-schema';
import { FileText, ArrowRight, Sparkles, Calendar, Tag, ChevronRight } from 'lucide-react';
import { Metadata } from 'next';

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getAllSettings();
  return {
    title: 'Technical Whitepapers & Thermal Engineering Insights',
    description: 'Explore engineering analysis, heat loss calculations, ASTM standards, and case studies by ArmorTherm thermal specialists.',
  };
}

export default async function NewsPage({
  searchParams,
}: {
  searchParams: { category?: string };
}) {
  const settings = await getAllSettings();
  const baseUrl = settings.canonicalBaseUrl.replace(/\/+$/, '');

  const where: any = { isPublished: true };
  if (searchParams.category) {
    where.category = searchParams.category;
  }

  const articles = await prisma.article.findMany({
    where,
    orderBy: { publishedAt: 'desc' },
  });

  const categories = ['Technical Guide', 'Case Studies', 'Industry Insights', 'Standards & Testing'];

  const breadcrumbs = generateBreadcrumbSchema(
    [
      { name: 'Home', url: '/' },
      { name: 'Tech Insights & Whitepapers', url: '/news' },
    ],
    baseUrl
  );

  return (
    <div className="py-12 space-y-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs) }}
      />

      <div className="glass-panel rounded-3xl p-8 sm:p-12 border border-slate-700/80 bg-gradient-to-r from-slate-900 via-[#1c2541] to-slate-900 text-center space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-500/20 text-brand-teal text-xs font-semibold">
          <FileText className="w-3.5 h-3.5" />
          ArmorTherm Knowledge Hub & GEO Whitepapers
        </div>
        <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
          Thermal Insulation Engineering & Insights
        </h1>
        <p className="text-slate-300 text-sm sm:text-base max-w-2xl mx-auto">
          In-depth technical guides, energy conservation case analyses, ASTM testing standards, and high-temperature insulation best practices.
        </p>
      </div>

      {/* Category Filter */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        <Link
          href="/news"
          className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition border ${
            !searchParams.category
              ? 'bg-brand-accent text-white border-brand-accent shadow-lg shadow-orange-500/20'
              : 'bg-slate-900/80 text-slate-300 border-slate-700 hover:bg-slate-800'
          }`}
        >
          All Insights ({articles.length})
        </Link>
        {categories.map((cat) => {
          const isActive = searchParams.category === cat;
          return (
            <Link
              key={cat}
              href={`/news?category=${encodeURIComponent(cat)}`}
              className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition border ${
                isActive
                  ? 'bg-brand-accent text-white border-brand-accent shadow-lg shadow-orange-500/20'
                  : 'bg-slate-900/80 text-slate-300 border-slate-700 hover:bg-slate-800'
              }`}
            >
              {cat}
            </Link>
          );
        })}
      </div>

      {/* Articles Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {articles.map((article) => {
          const tags: string[] = article.tags ? JSON.parse(article.tags) : [];
          return (
            <div
              key={article.id}
              className="glass-panel rounded-2xl overflow-hidden border border-slate-700/60 hover:border-brand-accent/60 transition duration-300 flex flex-col justify-between group"
            >
              {article.coverImage && (
                <div className="relative h-44 w-full bg-slate-950 overflow-hidden">
                  <LazyImage
                    src={article.coverImage}
                    alt={article.title}
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    className="object-cover group-hover:scale-105 transition duration-500"
                  />
                </div>
              )}
              <div className="p-6 space-y-4 flex-1 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span className="text-brand-teal font-semibold px-2.5 py-1 rounded-md bg-brand-500/10 border border-brand-500/20">
                      {article.category}
                    </span>
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {new Date(article.publishedAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </span>
                  </div>

                  <Link href={`/news/${article.slug}`}>
                    <h3 className="text-lg font-bold text-white group-hover:text-brand-accent transition line-clamp-2">
                      {article.title}
                    </h3>
                  </Link>

                  <p className="text-xs text-slate-300 line-clamp-3 leading-relaxed">
                    {article.summary}
                  </p>

                  {tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-2">
                      {tags.slice(0, 3).map((tag, i) => (
                        <span key={i} className="text-[10px] bg-slate-800 text-slate-400 px-2 py-0.5 rounded">
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-4 mt-6 border-t border-slate-800 flex items-center justify-between">
                  <span className="text-xs text-slate-400">By {article.author}</span>
                  <Link
                    href={`/news/${article.slug}`}
                    className="text-xs font-semibold text-brand-teal group-hover:text-brand-accent transition flex items-center gap-1"
                  >
                    <span>Read Article</span>
                    <ArrowRight className="w-3.5 h-3.5" />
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
