import React from 'react';
import Link from 'next/link';
import LazyImage from '@/components/ui/LazyImage';
import { withDbRetry } from '@/lib/prisma';
import { getAllSettings } from '@/lib/settings';
import { generateBreadcrumbSchema, generateItemListSchema } from '@/lib/geo-schema';
import { ArrowRight, Calendar, ChevronRight } from 'lucide-react';
import { Metadata } from 'next';

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getAllSettings();
  const baseUrl = settings.canonicalBaseUrl.replace(/\/+$/, '');
  const title = 'Technical Whitepapers & Thermal Engineering Insights';
  const description =
    'Explore engineering analysis, heat loss calculations, ASTM/EN standards, and insulation case studies by ArmorTherm thermal specialists.';

  return {
    title,
    description,
    alternates: {
      canonical: '/news',
    },
    openGraph: {
      title,
      description,
      url: `${baseUrl}/news`,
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

  const articles = await withDbRetry((db) =>
    db.article.findMany({
      where,
      orderBy: { publishedAt: 'desc' },
    })
  ).catch(() => []);

  const categories = ['Technical Guide', 'Case Studies', 'Industry Insights', 'Standards & Testing'];

  const breadcrumbs = generateBreadcrumbSchema(
    [
      { name: 'Home', url: '/' },
      { name: 'Technical Library', url: '/news' },
    ],
    baseUrl
  );

  const itemListSchema = generateItemListSchema(
    articles.map((a) => ({
      name: a.title,
      url: `/news/${a.slug}`,
      image: a.coverImage,
      description: a.summary,
    })),
    baseUrl,
    'ArmorTherm Thermal & Acoustic Engineering Whitepapers',
    '/news'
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

      <section className="bg-surface border-b border-rule bg-arch-grid">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-4">
          <nav className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-graphite">
            <Link href="/" className="hover:text-terracotta transition">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-ink font-semibold">Technical Library</span>
          </nav>

          <div className="font-mono text-[11px] uppercase tracking-widest text-terracotta font-semibold">
            ENGINEERING KNOWLEDGE BASE & COMPLIANCE WHITEPAPERS
          </div>
          <h1 className="font-display text-3xl sm:text-5xl font-bold text-ink tracking-tight">
            Thermal & Acoustic Engineering Insights
          </h1>
          <p className="text-sm sm:text-base text-graphite max-w-2xl leading-relaxed">
            In-depth technical guides, condensation design calculations, ASTM / EN fire compliance comparisons, and industrial heat-conservation case analyses.
          </p>
        </div>
      </section>

      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Category Filters */}
        <div className="flex flex-wrap items-center gap-2 pb-4 border-b border-rule">
          <Link
            href="/news"
            className={`px-3.5 py-2 rounded text-xs font-semibold transition border ${
              !searchParams.category
                ? 'bg-terracotta text-white border-terracotta'
                : 'bg-surface text-ink border-rule hover:border-ink'
            }`}
          >
            All Whitepapers ({articles.length})
          </Link>
          {categories.map((cat) => {
            const isActive = searchParams.category === cat;
            return (
              <Link
                key={cat}
                href={`/news?category=${encodeURIComponent(cat)}`}
                className={`px-3.5 py-2 rounded text-xs font-semibold transition border ${
                  isActive
                    ? 'bg-terracotta text-white border-terracotta'
                    : 'bg-surface text-ink border-rule hover:border-ink'
                }`}
              >
                {cat}
              </Link>
            );
          })}
        </div>

        {/* Articles Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {articles.map((article) => {
            let tags: string[] = [];
            try {
              tags = article.tags ? JSON.parse(article.tags) : [];
            } catch {
              tags = [];
            }

            return (
              <article
                key={article.id}
                className="bg-surface border border-rule hover:border-ink/40 rounded overflow-hidden flex flex-col justify-between transition group"
              >
                <div>
                  {article.coverImage && (
                    <Link
                      href={`/news/${article.slug}`}
                      className="relative h-48 w-full bg-stonebg border-b border-rule overflow-hidden block"
                    >
                      <LazyImage
                        src={article.coverImage}
                        alt={article.title}
                        fill
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                        className="object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    </Link>
                  )}

                  <div className="p-6 space-y-3">
                    <div className="flex items-center justify-between font-mono text-[11px] text-graphite">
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

                    <Link href={`/news/${article.slug}`} className="block">
                      <h2 className="font-display text-lg font-bold text-ink group-hover:text-terracotta transition line-clamp-2 leading-snug">
                        {article.title}
                      </h2>
                    </Link>

                    <p className="text-xs text-graphite line-clamp-3 leading-relaxed">
                      {article.summary}
                    </p>

                    {tags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {tags.slice(0, 3).map((tag, i) => (
                          <span
                            key={i}
                            className="font-mono text-[10px] bg-stonebg text-graphite border border-rule px-2 py-0.5 rounded"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="px-6 py-3.5 bg-stonebg/50 border-t border-rule flex items-center justify-between text-xs">
                  <span className="text-graphite">By {article.author}</span>
                  <Link
                    href={`/news/${article.slug}`}
                    className="font-mono font-semibold text-ink group-hover:text-terracotta inline-flex items-center gap-1 transition"
                  >
                    <span>Read Guide</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
