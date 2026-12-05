import React from 'react';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import prisma, { withDbRetry } from '@/lib/prisma';
import { getAllSettings } from '@/lib/settings';
import { generateArticleSchema, generateFaqSchema, generateBreadcrumbSchema } from '@/lib/geo-schema';
import { marked } from 'marked';
import { Calendar, User, ChevronRight, HelpCircle, ArrowRight } from 'lucide-react';
import { Metadata } from 'next';

export const revalidate = 60;

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const [settings, article] = await Promise.all([
    getAllSettings(),
    withDbRetry((db) =>
      db.article.findUnique({
        where: { slug: params.slug },
      })
    ).catch(() => null),
  ]);

  if (!article) return { title: 'Article Not Found' };

  const baseUrl = settings.canonicalBaseUrl.replace(/\/+$/, '');
  const rawTitle = (article.metaTitle || article.title).replace(/\s*\|\s*ArmorTherm.*$/i, '').trim();
  const fullTitle = `${rawTitle} | ${settings.companyName}`;
  const description = article.metaDescription || article.summary || article.title;
  const rawImg = article.coverImage || '/images/news-default.webp';
  const absImg = rawImg.startsWith('http')
    ? rawImg
    : `${baseUrl}${rawImg.startsWith('/') ? '' : '/'}${rawImg}`;

  return {
    title: rawTitle,
    description,
    keywords: article.metaKeywords ? article.metaKeywords.split(',').map((k) => k.trim()) : [],
    alternates: {
      canonical: `/news/${article.slug}`,
    },
    openGraph: {
      title: fullTitle,
      description,
      url: `${baseUrl}/news/${article.slug}`,
      siteName: settings.companyName,
      images: [absImg],
      type: 'article',
      publishedTime: article.publishedAt.toISOString(),
      authors: [article.author],
    },
    twitter: {
      card: 'summary_large_image',
      title: fullTitle,
      description,
      images: [absImg],
    },
  };
}

export default async function ArticleDetailPage({ params }: { params: { slug: string } }) {
  const settings = await getAllSettings();
  const baseUrl = settings.canonicalBaseUrl.replace(/\/+$/, '');

  const article = await prisma.article.findUnique({
    where: { slug: params.slug },
  });

  if (!article || !article.isPublished) {
    notFound();
  }

  let tags: string[] = [];
  let faqs: Array<{ question: string; answer: string }> = [];
  try {
    tags = article.tags ? JSON.parse(article.tags) : [];
  } catch {
    tags = [];
  }
  try {
    faqs = article.faqs ? JSON.parse(article.faqs) : [];
  } catch {
    faqs = [];
  }

  const articleSchema = generateArticleSchema(article, settings);
  const faqSchema = generateFaqSchema(faqs);
  const breadcrumbSchema = generateBreadcrumbSchema(
    [
      { name: 'Home', url: '/' },
      { name: 'Technical Library', url: '/news' },
      { name: article.title, url: `/news/${article.slug}` },
    ],
    baseUrl
  );

  const formattedContent = article.content.replace(
    /https:\/\/[a-zA-Z0-9.-]+\.r2\.cloudflarestorage\.com\/([a-zA-Z0-9._\-\/]+)/g,
    '/api/media/view?key=$1'
  );
  const htmlContent = marked.parse(formattedContent) as string;

  return (
    <div className="py-10 pb-24 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }}
      />
      {faqSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
        />
      )}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />

      {/* Breadcrumbs */}
      <nav className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-graphite">
        <Link href="/" className="hover:text-terracotta transition">
          Home
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link href="/news" className="hover:text-terracotta transition">
          Technical Library
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-ink font-semibold truncate">{article.title}</span>
      </nav>

      {/* Article Container */}
      <div className="bg-surface border border-rule rounded p-7 sm:p-11 space-y-8">
        <header className="space-y-4 border-b border-rule pb-8">
          <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-graphite">
            <span className="px-2.5 py-1 rounded bg-terracotta-wash text-terracotta font-semibold border border-terracotta-border uppercase text-[11px]">
              {article.category}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" />
              {new Date(article.publishedAt).toLocaleDateString('en-US', {
                month: 'long',
                day: 'numeric',
                year: 'numeric',
              })}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <User className="w-3.5 h-3.5" />
              {article.author}
            </span>
          </div>

          <h1 className="font-display text-3xl sm:text-4xl font-bold text-ink tracking-tight leading-tight">
            {article.title}
          </h1>

          {article.summary && (
            <p className="text-sm sm:text-base text-graphite leading-relaxed bg-stonebg p-4 rounded border-l-[3px] border-terracotta">
              {article.summary}
            </p>
          )}
        </header>

        {/* Article Body */}
        <article
          className="prose-arch max-w-none"
          dangerouslySetInnerHTML={{ __html: htmlContent }}
        />

        {tags.length > 0 && (
          <div className="pt-6 border-t border-rule flex flex-wrap gap-2">
            {tags.map((tag, i) => (
              <span
                key={i}
                className="font-mono text-[11px] bg-stonebg border border-rule text-graphite px-2.5 py-1 rounded"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Engineering FAQs */}
      {faqs.length > 0 && (
        <section className="bg-surface border border-rule rounded overflow-hidden">
          <div className="px-6 py-4 bg-wash border-b border-rule flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-terracotta" />
            <h2 className="font-display text-lg font-bold text-ink">
              Engineering Specification FAQs
            </h2>
          </div>

          <div className="divide-y divide-rule">
            {faqs.map((faq, index) => (
              <div key={index} className="p-6 space-y-2">
                <h3 className="font-display text-sm sm:text-base font-bold text-ink flex items-start gap-2.5">
                  <span className="font-mono text-xs text-terracotta pt-0.5">
                    Q{String(index + 1).padStart(2, '0')}
                  </span>
                  <span>{faq.question}</span>
                </h3>
                <p className="text-sm text-graphite pl-8 leading-relaxed">{faq.answer}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Bottom Engineering CTA */}
      <div className="bg-ink text-white rounded p-7 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <div className="font-mono text-[11px] uppercase tracking-widest text-terracotta font-semibold">
            Need Project Specifications?
          </div>
          <h3 className="font-display text-xl font-bold text-white">
            Request Ex-Factory Quote or Free Sample Swatches
          </h3>
        </div>
        <Link
          href="/contact"
          className="px-6 py-3 bg-terracotta hover:bg-terracotta-hover text-white text-xs font-semibold rounded transition inline-flex items-center justify-center gap-2 whitespace-nowrap"
        >
          <span>Contact Engineering Desk</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}
