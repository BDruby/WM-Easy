import React from 'react';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import prisma from '@/lib/prisma';
import { getAllSettings } from '@/lib/settings';
import { generateArticleSchema, generateFaqSchema, generateBreadcrumbSchema } from '@/lib/geo-schema';
import { marked } from 'marked';
import {
  Calendar,
  User,
  Tag,
  ChevronRight,
  HelpCircle,
  Sparkles,
  Send,
  Share2,
  FileText,
  ShieldCheck
} from 'lucide-react';
import { Metadata } from 'next';

export const revalidate = 60;

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const article = await prisma.article.findUnique({
    where: { slug: params.slug },
  });

  if (!article) return { title: 'Article Not Found' };

  return {
    title: article.metaTitle || `${article.title} | ArmorTherm`,
    description: article.metaDescription || article.summary || article.title,
    keywords: article.metaKeywords ? article.metaKeywords.split(',').map((k) => k.trim()) : [],
    openGraph: {
      title: article.metaTitle || article.title,
      description: article.metaDescription || article.summary || '',
      images: article.coverImage ? [article.coverImage] : [],
      type: 'article',
      publishedTime: article.publishedAt.toISOString(),
      authors: [article.author],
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

  const tags: string[] = article.tags ? JSON.parse(article.tags) : [];
  const faqs: Array<{ question: string; answer: string }> = article.faqs ? JSON.parse(article.faqs) : [];

  const articleSchema = generateArticleSchema(article, settings);
  const faqSchema = generateFaqSchema(faqs);
  const breadcrumbSchema = generateBreadcrumbSchema(
    [
      { name: 'Home', url: '/' },
      { name: 'Tech Insights', url: '/news' },
      { name: article.title, url: `/news/${article.slug}` },
    ],
    baseUrl
  );
  const formattedContent = article.content.replace(
    /https:\/\/[a-zA-Z0-9.-]+\.r2\.cloudflarestorage\.com\/([a-zA-Z0-9._\-\/]+)/g,
    '/api/media/view?key=$1'
  );
  const htmlContent = marked.parse(formattedContent);

  return (
    <div className="py-10 space-y-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Schema.org Article, FAQPage, Breadcrumb JSON-LD */}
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
      <nav className="flex items-center gap-2 text-xs text-slate-400">
        <Link href="/" className="hover:text-white transition">Home</Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link href="/news" className="hover:text-white transition">Tech Insights</Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-brand-teal truncate font-medium">{article.title}</span>
      </nav>

      {/* Article Header */}
      <header className="space-y-4 border-b border-slate-800 pb-8">
        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
          <span className="px-3 py-1 rounded-md bg-brand-500/20 text-brand-teal font-semibold border border-brand-500/30">
            {article.category}
          </span>
          <span className="flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5" />
            {new Date(article.publishedAt).toLocaleDateString('en-US', {
              month: 'long',
              day: 'numeric',
              year: 'numeric',
            })}
          </span>
          <span className="flex items-center gap-1.5">
            <User className="w-3.5 h-3.5" />
            {article.author}
          </span>
        </div>

        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight leading-tight">
          {article.title}
        </h1>

        {article.summary && (
          <p className="text-base sm:text-lg text-slate-300 leading-relaxed bg-slate-900/60 p-4 rounded-xl border border-slate-800 italic">
            "{article.summary}"
          </p>
        )}
      </header>

      {/* Article Markdown Body */}
      <article
        className="prose prose-invert prose-dark max-w-none text-slate-300 leading-relaxed"
        dangerouslySetInnerHTML={{ __html: htmlContent }}
      />

      {/* FAQ Accordions / Cards (Vital for Google FAQ Rich Snippets & GEO LLM answers) */}
      {faqs.length > 0 && (
        <section className="glass-panel rounded-2xl p-6 sm:p-8 border border-slate-700 space-y-6">
          <div className="flex items-center gap-2 text-white">
            <HelpCircle className="w-6 h-6 text-brand-teal" />
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
              Frequently Asked Questions & Engineering FAQs
            </h2>
          </div>

          <div className="space-y-4">
            {faqs.map((faq, index) => (
              <div key={index} className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
                <h3 className="text-sm font-bold text-brand-accent flex items-start gap-2">
                  <span className="text-xs bg-brand-accent/20 text-brand-accent px-2 py-0.5 rounded font-mono">Q{index + 1}</span>
                  <span>{faq.question}</span>
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 pl-8 leading-relaxed">
                  {faq.answer}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Tags and Share */}
      {tags.length > 0 && (
        <div className="pt-6 border-t border-slate-800 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <Tag className="w-4 h-4 text-slate-500" />
            {tags.map((tag, i) => (
              <span key={i} className="text-xs bg-slate-800 text-slate-300 px-3 py-1 rounded-md">
                #{tag}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* In-Article CTA Banner */}
      <div className="glass-panel rounded-2xl p-8 border border-brand-accent/40 bg-gradient-to-r from-slate-900 via-[#1c2541] to-slate-900 text-center space-y-4">
        <h3 className="text-2xl font-bold text-white tracking-tight">
          Need a Custom Thermal Insulation Solution for Your Plant?
        </h3>
        <p className="text-slate-300 text-sm max-w-xl mx-auto">
          ArmorTherm technical engineers provide free thermal audits, 3D CAD tailoring, and ISO-compliant quotations for your project.
        </p>
        <div className="pt-2">
          <Link
            href="/contact"
            className="inline-flex items-center justify-center px-8 py-3.5 bg-gradient-to-r from-brand-accent to-orange-600 text-white font-bold rounded-xl text-sm transition shadow-lg shadow-orange-500/25 active:scale-95 glow-accent"
          >
            <Send className="w-4 h-4 mr-2" />
            Request Technical Consultation & Quote
          </Link>
        </div>
      </div>
    </div>
  );
}
