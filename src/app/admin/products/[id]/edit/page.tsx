'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import {
  Package,
  Plus,
  Trash2,
  ArrowLeft,
  Upload,
  CheckCircle2,
  AlertCircle,
  Save,
  ExternalLink,
  Sparkles,
  RefreshCw,
  Image as ImageIcon
} from 'lucide-react';
import { useAdminI18n } from '@/lib/admin-i18n';
import MediaPickerModal from '@/components/admin/MediaPickerModal';

export default function EditProductPage() {
  const router = useRouter();
  const params = useParams();
  const id = params?.id as string;
  const { lang, t } = useAdminI18n();

  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [aiGenerating, setAiGenerating] = useState(false);

  // Media Picker Modal State
  const [mediaModalOpen, setMediaModalOpen] = useState(false);
  const [mediaPickerMode, setMediaPickerMode] = useState<'cover' | 'markdown'>('cover');

  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    subtitle: '',
    sku: '',
    categoryId: '',
    summary: '',
    description: '',
    coverImage: '',
    tags: '',
    metaTitle: '',
    metaKeywords: '',
    metaDescription: '',
    isFeatured: true,
    isPublished: true,
  });

  const [features, setFeatures] = useState<string[]>([]);
  const [specs, setSpecs] = useState<Array<{ label: string; value: string }>>([]);

  useEffect(() => {
    // Fetch categories
    fetch('/api/categories')
      .then((r) => r.json())
      .then((d) => {
        if (d?.categories) setCategories(d.categories);
      });

    // Fetch product
    if (id) {
      fetch(`/api/products/${id}`)
        .then((r) => r.json())
        .then((d) => {
          if (d?.product) {
            const p = d.product;
            setFormData({
              name: p.name || '',
              slug: p.slug || '',
              subtitle: p.subtitle || '',
              sku: p.sku || '',
              categoryId: p.categoryId || '',
              summary: p.summary || '',
              description: p.description || '',
              coverImage: p.coverImage || '',
              tags: Array.isArray(p.tags) ? p.tags.join(', ') : (p.tags ? JSON.parse(p.tags || '[]').join(', ') : ''),
              metaTitle: p.metaTitle || '',
              metaKeywords: p.metaKeywords || '',
              metaDescription: p.metaDescription || '',
              isFeatured: p.isFeatured !== undefined ? p.isFeatured : true,
              isPublished: p.isPublished !== undefined ? p.isPublished : true,
            });

            // Parse features
            let feats: string[] = [];
            if (Array.isArray(p.features)) {
              feats = p.features;
            } else if (typeof p.features === 'string') {
              try { feats = JSON.parse(p.features); } catch (e) { feats = [p.features]; }
            }
            setFeatures(feats.length > 0 ? feats : ['']);

            // Parse specs
            let sps: Array<{ label: string; value: string }> = [];
            if (Array.isArray(p.specs)) {
              sps = p.specs;
            } else if (typeof p.specs === 'string') {
              try { sps = JSON.parse(p.specs); } catch (e) { sps = []; }
            }
            setSpecs(sps.length > 0 ? sps : [{ label: '', value: '' }]);
          }
        })
        .catch((e) => setError('Failed to load product data'))
        .finally(() => setLoading(false));
    }
  }, [id]);

  const handleAiAutoFill = async () => {
    if (!formData.name) {
      alert(lang === 'zh' ? '请填写产品名称，AI将基于名称自动更新全部参数' : 'Please enter a product name first for AI to generate specifications');
      return;
    }
    setAiGenerating(true);
    try {
      const selectedCat = categories.find((c) => c.id === formData.categoryId)?.name || 'Thermal Insulation';
      const res = await fetch('/api/ai/copilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'product_all',
          name: formData.name,
          category: selectedCat,
        }),
      });
      const data = await res.json();
      if (data?.data) {
        const d = data.data;
        setFormData((prev) => ({
          ...prev,
          subtitle: d.subtitle || prev.subtitle,
          summary: d.summary || prev.summary,
          description: d.description || prev.description,
          tags: Array.isArray(d.tags) ? d.tags.join(', ') : prev.tags,
          metaTitle: d.metaTitle || prev.metaTitle,
          metaKeywords: d.metaKeywords || prev.metaKeywords,
          metaDescription: d.metaDescription || prev.metaDescription,
        }));
        if (Array.isArray(d.features) && d.features.length > 0) {
          setFeatures(d.features);
        }
        if (Array.isArray(d.specs) && d.specs.length > 0) {
          setSpecs(d.specs.map((s: any) => ({ label: s.key || s.label, value: s.value })));
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setAiGenerating(false);
    }
  };

  const handleAddFeature = () => setFeatures([...features, '']);
  const handleRemoveFeature = (idx: number) => setFeatures(features.filter((_, i) => i !== idx));

  const handleAddSpec = () => setSpecs([...specs, { label: '', value: '' }]);
  const handleRemoveSpec = (idx: number) => setSpecs(specs.filter((_, i) => i !== idx));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess(false);

    try {
      const payload = {
        ...formData,
        features: features.filter(Boolean),
        specs: specs.filter((s) => s.label && s.value),
        tags: formData.tags ? formData.tags.split(',').map((t) => t.trim()).filter(Boolean) : [],
      };

      const res = await fetch(`/api/products/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update product');

      setSuccess(true);
      setTimeout(() => {
        router.push('/admin/products');
      }, 800);
    } catch (err: any) {
      setError(err.message || 'Error updating product');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="py-20 text-center text-slate-500 text-sm">
        {lang === 'zh' ? '加载产品详情中...' : 'Loading product data...'}
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/products"
            className="p-2 text-slate-400 hover:text-white bg-slate-900 rounded-lg border border-slate-800 transition"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-2xl font-extrabold text-white tracking-tight">
              {lang === 'zh' ? '编辑产品' : 'Edit Product'}
            </h1>
            <p className="text-xs text-slate-400 mt-0.5 font-mono">
              /products/{formData.slug}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleAiAutoFill}
            disabled={aiGenerating}
            className="px-3.5 py-2 bg-gradient-to-r from-teal-500 to-emerald-600 hover:from-teal-400 hover:to-emerald-500 text-white rounded-xl text-xs font-bold transition shadow-lg shadow-teal-500/20 flex items-center gap-2 active:scale-95 disabled:opacity-50"
          >
            {aiGenerating ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4 text-yellow-300" />
            )}
            <span>{lang === 'zh' ? (aiGenerating ? 'AI 生成中...' : '🪄 AI 润色补全全部参数与SEO') : (aiGenerating ? 'Generating...' : '🪄 AI Autofill Specs & TKD')}</span>
          </button>

          <a
            href={`/products/${formData.slug}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-bold rounded-xl border border-slate-700 transition"
          >
            <ExternalLink className="w-3.5 h-3.5 text-brand-teal" />
            {lang === 'zh' ? '预览页面' : 'View Live'}
          </a>
        </div>
      </div>

      {error && (
        <div className="p-3 bg-red-950/40 border border-red-800/50 rounded-xl text-red-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-3 bg-emerald-950/40 border border-emerald-800/50 rounded-xl text-emerald-300 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          <span>{lang === 'zh' ? '产品已成功保存并同步！' : 'Product successfully saved!'}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6 text-xs">
        {/* Basic Info */}
        <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-4">
          <h2 className="text-sm font-bold text-white border-b border-slate-800 pb-3 flex items-center gap-2">
            <Package className="w-4 h-4 text-brand-accent" />
            {lang === 'zh' ? '基本信息' : 'General Product Information'}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">
                {lang === 'zh' ? '产品全称 *' : 'Product Name *'}
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-brand-accent transition"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">
                {lang === 'zh' ? 'URL 路径标识 (Slug) *' : 'URL Slug *'}
              </label>
              <input
                type="text"
                required
                value={formData.slug}
                onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white font-mono focus:outline-none focus:border-brand-accent transition"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">
                {lang === 'zh' ? '所属分类' : 'Category'}
              </label>
              <select
                value={formData.categoryId}
                onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-accent"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">
                {lang === 'zh' ? 'SKU 货号' : 'SKU Number'}
              </label>
              <input
                type="text"
                value={formData.sku}
                onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white font-mono"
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
                  placeholder="/api/media/view?key=... or https://..."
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
            <label className="block text-slate-300 font-semibold mb-1">
              {lang === 'zh' ? '产品副标题 / 卖点提炼' : 'Subtitle'}
            </label>
            <input
              type="text"
              value={formData.subtitle}
              onChange={(e) => setFormData({ ...formData, subtitle: e.target.value })}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-white"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">
              {lang === 'zh' ? '摘要导言 (Summary)' : 'Summary'}
            </label>
            <textarea
              rows={2}
              value={formData.summary}
              onChange={(e) => setFormData({ ...formData, summary: e.target.value })}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-white resize-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-slate-300 font-semibold">{lang === 'zh' ? '详细工程介绍 (Markdown 支持)' : 'Full Detailed Description (Markdown)'}</label>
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
              rows={6}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-white font-mono leading-relaxed"
            />
          </div>
        </div>

        {/* Dynamic Features list */}
        <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h2 className="text-sm font-bold text-white">
              {lang === 'zh' ? '核心技术亮点 (Key Features)' : 'Key Technical Features'}
            </h2>
            <button
              type="button"
              onClick={handleAddFeature}
              className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-brand-teal rounded-lg font-semibold transition"
            >
              + {lang === 'zh' ? '添加亮点' : 'Add Feature Point'}
            </button>
          </div>

          <div className="space-y-2">
            {features.map((feat, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="text"
                  value={feat}
                  onChange={(e) => {
                    const copy = [...features];
                    copy[idx] = e.target.value;
                    setFeatures(copy);
                  }}
                  className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-white"
                />
                <button
                  type="button"
                  onClick={() => handleRemoveFeature(idx)}
                  className="p-2 text-slate-500 hover:text-red-400"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Dynamic Specs Table */}
        <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h2 className="text-sm font-bold text-white">
              {lang === 'zh' ? '规格参数键值表 (Technical Specs Table)' : 'Technical Specifications Table'}
            </h2>
            <button
              type="button"
              onClick={handleAddSpec}
              className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-brand-teal rounded-lg font-semibold transition"
            >
              + {lang === 'zh' ? '添加参数行' : 'Add Spec Row'}
            </button>
          </div>

          <div className="space-y-2">
            {specs.map((item, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder={lang === 'zh' ? '参数项 (如: 导热系数)' : 'Spec Property (e.g. Thermal Conductivity)'}
                  value={item.label}
                  onChange={(e) => {
                    const copy = [...specs];
                    copy[idx].label = e.target.value;
                    setSpecs(copy);
                  }}
                  className="w-1/3 bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-white"
                />
                <input
                  type="text"
                  placeholder={lang === 'zh' ? '参数值 (如: 0.034 W/m·K)' : 'Value (e.g. 0.034 W/m·K)'}
                  value={item.value}
                  onChange={(e) => {
                    const copy = [...specs];
                    copy[idx].value = e.target.value;
                    setSpecs(copy);
                  }}
                  className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-white font-mono"
                />
                <button
                  type="button"
                  onClick={() => handleRemoveSpec(idx)}
                  className="p-2 text-slate-500 hover:text-red-400"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* SEO & TKD Settings */}
        <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-4">
          <h2 className="text-sm font-bold text-white border-b border-slate-800 pb-3">
            {lang === 'zh' ? 'Google SEO 优化参数' : 'Google SEO & GEO Meta Tags'}
          </h2>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Meta Title</label>
            <input
              type="text"
              value={formData.metaTitle}
              onChange={(e) => setFormData({ ...formData, metaTitle: e.target.value })}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-white"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Meta Keywords</label>
            <input
              type="text"
              value={formData.metaKeywords}
              onChange={(e) => setFormData({ ...formData, metaKeywords: e.target.value })}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-white"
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

          <div className="flex items-center gap-6 pt-2">
            <label className="flex items-center gap-2 text-slate-300 cursor-pointer font-semibold">
              <input
                type="checkbox"
                checked={formData.isPublished}
                onChange={(e) => setFormData({ ...formData, isPublished: e.target.checked })}
                className="rounded border-slate-700 bg-slate-950 text-brand-accent focus:ring-0 w-4 h-4"
              />
              {lang === 'zh' ? '上架发布 (Published)' : 'Publish to Catalog'}
            </label>

            <label className="flex items-center gap-2 text-slate-300 cursor-pointer font-semibold">
              <input
                type="checkbox"
                checked={formData.isFeatured}
                onChange={(e) => setFormData({ ...formData, isFeatured: e.target.checked })}
                className="rounded border-slate-700 bg-slate-950 text-brand-accent focus:ring-0 w-4 h-4"
              />
              {lang === 'zh' ? '首页精选推荐 (Featured)' : 'Feature on Homepage'}
            </label>
          </div>
        </div>

        {/* Submit */}
        <div className="flex items-center justify-end gap-4 pt-4">
          <Link
            href="/admin/products"
            className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-semibold transition"
          >
            {lang === 'zh' ? '取消' : 'Cancel'}
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 bg-gradient-to-r from-brand-accent to-orange-600 hover:from-orange-500 hover:to-orange-700 text-white font-bold rounded-xl shadow-lg shadow-orange-500/25 transition disabled:opacity-50 glow-accent"
          >
            {saving ? (lang === 'zh' ? '保存中...' : 'Saving Changes...') : (lang === 'zh' ? '保存产品更改' : 'Save Product Changes')}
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
            ? (snippet) => setFormData((prev) => ({ ...prev, description: prev.description ? `${prev.description}\n\n${snippet}` : snippet }))
            : undefined
        }
        title={mediaPickerMode === 'cover' ? (lang === 'zh' ? '选择产品封面大图' : 'Select Product Cover Image') : (lang === 'zh' ? '插入图片与排版至产品详情' : 'Insert Formatted Image to Product Details')}
      />
    </div>
  );
}
