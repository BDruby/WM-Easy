'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  FileText,
  Plus,
  Trash2,
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  HelpCircle,
  Sparkles,
  RefreshCw,
  Edit3,
  Image as ImageIcon
} from 'lucide-react';
import { useAdminI18n } from '@/lib/admin-i18n';
import MediaPickerModal from '@/components/admin/MediaPickerModal';

export default function CreateArticlePage() {
  const router = useRouter();
  const { lang, t } = useAdminI18n();
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [aiGenerating, setAiGenerating] = useState(false);
  const [faqGenerating, setFaqGenerating] = useState(false);

  // Media Picker Modal State
  const [mediaModalOpen, setMediaModalOpen] = useState(false);
  const [mediaPickerMode, setMediaPickerMode] = useState<'cover' | 'markdown'>('cover');

  const [formData, setFormData] = useState({
    title: '',
    slug: '',
    category: 'Technical Guide',
    author: 'ArmorTherm Technical Editorial Team',
    summary: '',
    content: `# Introduction to High-Temperature Thermal Insulation\n\nHigh-performance thermal insulation materials play a critical role in energy preservation and environmental sustainability across petrochemical and commercial HVAC infrastructures.\n\n## Key Engineering Standards\n\n- **ASTM C547**: Standard Specification for Mineral Fiber Pipe Insulation\n- **ISO 1182**: Reaction to fire tests for products — Non-combustibility test\n- **EN 13501-1**: Fire classification of construction products and building elements\n\n## Practical Application Guidelines\n\nProper insulation thickness calculation prevents condensation and reduces lifecycle operational costs.`,
    coverImage: '',
    tags: 'Thermal Insulation, Energy Saving, HVAC, Glass Wool',
    metaTitle: '',
    metaKeywords: '',
    metaDescription: '',
    isPublished: true,
  });

  const [faqs, setFaqs] = useState<Array<{ q: string; a: string }>>([
    {
      q: 'What is the maximum continuous temperature rating?',
      a: 'Depending on the composite layer specification, continuous ratings range from 450°C to 1000°C.',
    },
  ]);

  useEffect(() => {
    fetch('/api/article-categories')
      .then((r) => r.json())
      .then((d) => {
        if (d?.categories && d.categories.length > 0) {
          setCategories(d.categories);
          setFormData((prev) => ({ ...prev, category: d.categories[0].name }));
        }
      })
      .catch(console.error);
  }, []);

  const handleTitleChange = (title: string) => {
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    setFormData((prev) => ({
      ...prev,
      title,
      slug: prev.slug === '' || prev.slug === prev.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') ? slug : prev.slug,
      metaTitle: `${title} | ArmorTherm Insights`,
    }));
  };

  const handleAiGenerateArticle = async () => {
    if (!formData.title) {
      alert(lang === 'zh' ? '请先填写文章主题或标题，AI将自动撰写白皮书全文' : 'Please enter an article title/topic first for AI to generate content');
      return;
    }
    setAiGenerating(true);
    try {
      const res = await fetch('/api/ai/copilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'article_whitepaper',
          topic: formData.title,
          category: formData.category,
          keywords: formData.tags,
        }),
      });
      const data = await res.json();
      if (data?.article) {
        const art = data.article;
        setFormData((prev) => ({
          ...prev,
          title: art.title || prev.title,
          summary: art.summary || prev.summary,
          content: art.content || prev.content,
          tags: Array.isArray(art.tags) ? art.tags.join(', ') : prev.tags,
          metaTitle: art.metaTitle || prev.metaTitle,
          metaKeywords: art.metaKeywords || prev.metaKeywords,
          metaDescription: art.metaDescription || prev.metaDescription,
        }));
        if (Array.isArray(art.faqs) && art.faqs.length > 0) {
          setFaqs(art.faqs.map((f: any) => ({ q: f.question || f.q, a: f.answer || f.a })));
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setAiGenerating(false);
    }
  };

  const handleAiGenerateFaqs = async () => {
    setFaqGenerating(true);
    try {
      const res = await fetch('/api/ai/copilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'article_faqs',
          topic: formData.title || 'Thermal Insulation Engineering',
          context: formData.summary || formData.content.slice(0, 500),
        }),
      });
      const data = await res.json();
      if (Array.isArray(data?.faqs) && data.faqs.length > 0) {
        setFaqs(data.faqs.map((f: any) => ({ q: f.question || f.q, a: f.answer || f.a })));
      }
    } catch (e) {
      console.error(e);
    } finally {
      setFaqGenerating(false);
    }
  };

  const handleAddFaq = () => setFaqs([...faqs, { q: '', a: '' }]);
  const handleRemoveFaq = (idx: number) => setFaqs(faqs.filter((_, i) => i !== idx));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const payload = {
        ...formData,
        tags: formData.tags ? formData.tags.split(',').map((t) => t.trim()).filter(Boolean) : [],
        faqs: faqs.filter((f) => f.q && f.a),
      };

      const res = await fetch('/api/articles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create article');

      router.push('/admin/articles');
    } catch (err: any) {
      setError(err.message || 'Error creating article');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/articles"
            className="p-2 text-slate-400 hover:text-white bg-slate-900 rounded-lg border border-slate-800 transition"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-2xl font-extrabold text-white tracking-tight">
              {lang === 'zh' ? '撰写新工程白皮书' : 'Write Engineering Whitepaper'}
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              {lang === 'zh' ? '发布技术指南、节能案例分析或行业合规标准。' : 'Publish technical guides, case studies, or ISO/ASTM testing reports.'}
            </p>
          </div>
        </div>

        {/* AI Copilot Action */}
        <button
          type="button"
          onClick={handleAiGenerateArticle}
          disabled={aiGenerating}
          className="px-4 py-2.5 bg-gradient-to-r from-teal-500 to-emerald-600 hover:from-teal-400 hover:to-emerald-500 text-white rounded-xl text-xs font-bold transition shadow-lg shadow-teal-500/20 flex items-center gap-2 active:scale-95 disabled:opacity-50"
        >
          {aiGenerating ? (
            <RefreshCw className="w-4 h-4 animate-spin" />
          ) : (
            <Sparkles className="w-4 h-4 text-yellow-300" />
          )}
          <span>{lang === 'zh' ? (aiGenerating ? 'AI 深度白皮书撰写中...' : '🪄 AI 一键撰写全文与FAQ') : (aiGenerating ? 'Writing Whitepaper...' : '🪄 AI Write Full Article & FAQs')}</span>
        </button>
      </div>

      {error && (
        <div className="p-3 bg-red-950/40 border border-red-800/50 rounded-xl text-red-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6 text-xs">
        {/* Article Meta */}
        <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-4">
          <h2 className="text-sm font-bold text-white border-b border-slate-800 pb-3">
            {lang === 'zh' ? '文章基础信息' : 'Article Overview'}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">
                {lang === 'zh' ? '文章标题 *' : 'Article Title *'}
              </label>
              <input
                type="text"
                required
                value={formData.title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="e.g. ASTM C547 Pipe Insulation Engineering Standards"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-brand-accent transition"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">
                {lang === 'zh' ? 'URL Slug 标识 *' : 'URL Slug *'}
              </label>
              <input
                type="text"
                required
                value={formData.slug}
                onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white font-mono placeholder-slate-500 focus:outline-none focus:border-brand-accent transition"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">{lang === 'zh' ? '所属分类' : 'Category'}</label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-accent"
              >
                {categories.length > 0 ? (
                  categories.map((c) => (
                    <option key={c.id} value={c.name}>{c.name}</option>
                  ))
                ) : (
                  <>
                    <option value="Technical Guide">Technical Guide</option>
                    <option value="Case Studies">Case Studies</option>
                    <option value="Industry Insights">Industry Insights</option>
                    <option value="Standards & Testing">Standards & Testing</option>
                  </>
                )}
              </select>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">{lang === 'zh' ? '作者署名' : 'Author'}</label>
              <input
                type="text"
                value={formData.author}
                onChange={(e) => setFormData({ ...formData, author: e.target.value })}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-slate-300 font-semibold">{lang === 'zh' ? '封面图片 URL' : 'Cover Image URL'}</label>
                <button
                  type="button"
                  onClick={() => {
                    setMediaPickerMode('cover');
                    setMediaModalOpen(true);
                  }}
                  className="text-brand-teal hover:text-white text-[11px] font-semibold flex items-center gap-1"
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>{lang === 'zh' ? '从图库选择' : 'Choose Media'}</span>
                </button>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={formData.coverImage}
                  onChange={(e) => setFormData({ ...formData, coverImage: e.target.value })}
                  placeholder="/api/media/view?key=..."
                  className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white"
                />
                {formData.coverImage && (
                  <div className="w-10 h-10 rounded-lg overflow-hidden border border-slate-700 bg-slate-900 shrink-0">
                    <img src={formData.coverImage} alt="Preview" className="w-full h-full object-cover" />
                  </div>
                )}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">{lang === 'zh' ? '摘要导言 (Summary)' : 'Executive Summary'}</label>
            <textarea
              rows={2}
              value={formData.summary}
              onChange={(e) => setFormData({ ...formData, summary: e.target.value })}
              placeholder="Concise 150-word overview of technical findings..."
              className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-white resize-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-slate-300 font-semibold">{lang === 'zh' ? '文章主体内容 (Markdown 格式)' : 'Article Body (Markdown Content)'}</label>
              <button
                type="button"
                onClick={() => {
                  setMediaPickerMode('markdown');
                  setMediaModalOpen(true);
                }}
                className="px-2.5 py-1 bg-brand-500/20 text-brand-teal hover:bg-brand-500/30 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition"
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span>{lang === 'zh' ? '🖼️ 插入排版图片' : 'Insert Image'}</span>
              </button>
            </div>
            <textarea
              rows={12}
              value={formData.content}
              onChange={(e) => setFormData({ ...formData, content: e.target.value })}
              placeholder="# H1 Heading\n## H2 Subheading\n\nEngineering analysis and tables..."
              className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-white font-mono text-xs resize-y leading-relaxed"
            />
          </div>
        </div>

        {/* Dynamic Google FAQPage Schema Builder */}
        <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-brand-teal" />
              {lang === 'zh' ? 'Google FAQPage 结构化问答 Schema' : 'Google FAQPage Schema Q&A Pairs'}
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleAiGenerateFaqs}
                disabled={faqGenerating}
                className="text-xs px-3 py-1 bg-brand-500/20 text-brand-teal hover:bg-brand-500/30 rounded-lg flex items-center gap-1 font-semibold transition"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {faqGenerating ? (lang === 'zh' ? '生成中...' : 'Generating...') : (lang === 'zh' ? 'AI 自动生成 FAQ 对' : 'AI Generate FAQs')}
              </button>
              <button
                type="button"
                onClick={handleAddFaq}
                className="text-brand-teal hover:text-white flex items-center gap-1 font-semibold text-xs ml-2"
              >
                <Plus className="w-3.5 h-3.5" />
                {lang === 'zh' ? '添加问答' : 'Add FAQ'}
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {faqs.map((faq, idx) => (
              <div key={idx} className="p-3 bg-slate-950/70 border border-slate-800 rounded-xl space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-brand-teal text-[11px]">FAQ #{idx + 1}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveFaq(idx)}
                    className="text-slate-500 hover:text-red-400 p-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <input
                  type="text"
                  placeholder="Question (e.g. What is the maximum service temperature?)"
                  value={faq.q}
                  onChange={(e) => {
                    const newF = [...faqs];
                    newF[idx].q = e.target.value;
                    setFaqs(newF);
                  }}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white"
                />
                <textarea
                  rows={2}
                  placeholder="Direct, authoritative answer..."
                  value={faq.a}
                  onChange={(e) => {
                    const newF = [...faqs];
                    newF[idx].a = e.target.value;
                    setFaqs(newF);
                  }}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white resize-none"
                />
              </div>
            ))}
          </div>
        </div>

        {/* SEO & Meta */}
        <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-4">
          <h2 className="text-sm font-bold text-white border-b border-slate-800 pb-3">
            {lang === 'zh' ? 'Google SEO 优化参数 (TKD)' : 'Google SEO & Metadata'}
          </h2>

          <div className="space-y-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Meta Title</label>
              <input
                type="text"
                value={formData.metaTitle}
                onChange={(e) => setFormData({ ...formData, metaTitle: e.target.value })}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Meta Keywords</label>
              <input
                type="text"
                value={formData.metaKeywords}
                onChange={(e) => setFormData({ ...formData, metaKeywords: e.target.value })}
                placeholder="astm c547, thermal insulation, pipe insulation whitepaper"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Meta Description</label>
              <textarea
                rows={2}
                value={formData.metaDescription}
                onChange={(e) => setFormData({ ...formData, metaDescription: e.target.value })}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-white resize-none"
              />
            </div>
          </div>
        </div>

        {/* Submit */}
        <div className="flex items-center justify-end gap-4 pt-4 border-t border-slate-800">
          <Link
            href="/admin/articles"
            className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-semibold transition"
          >
            {lang === 'zh' ? '取消' : 'Cancel'}
          </Link>
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-2.5 bg-gradient-to-r from-brand-accent to-orange-600 hover:from-orange-500 hover:to-orange-700 text-white font-bold rounded-xl shadow-lg shadow-orange-500/20 transition glow-accent disabled:opacity-50"
          >
            {loading ? (lang === 'zh' ? '正在发布...' : 'Publishing...') : (lang === 'zh' ? '立即发布白皮书' : 'Publish Whitepaper')}
          </button>
        </div>
      </form>

      {/* Global Reusable Media Picker Modal */}
      <MediaPickerModal
        isOpen={mediaModalOpen}
        onClose={() => setMediaModalOpen(false)}
        onSelectImage={
          mediaPickerMode === 'cover'
            ? (url) => setFormData((prev) => ({ ...prev, coverImage: url }))
            : undefined
        }
        onInsertMarkdown={
          mediaPickerMode === 'markdown'
            ? (snippet) => setFormData((prev) => ({ ...prev, content: prev.content ? `${prev.content}\n\n${snippet}` : snippet }))
            : undefined
        }
        title={mediaPickerMode === 'cover' ? (lang === 'zh' ? '选择白皮书封面大图' : 'Select Article Cover Image') : (lang === 'zh' ? '插入图片与排版至文章主体' : 'Insert Formatted Image to Article Body')}
      />
    </div>
  );
}
