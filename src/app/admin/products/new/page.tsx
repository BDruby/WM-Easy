'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Package,
  Plus,
  Trash2,
  ArrowLeft,
  Upload,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  RefreshCw,
  SlidersHorizontal,
  FileText,
  Image as ImageIcon
} from 'lucide-react';
import { useAdminI18n } from '@/lib/admin-i18n';
import MediaPickerModal from '@/components/admin/MediaPickerModal';

export default function CreateProductPage() {
  const router = useRouter();
  const { lang, t } = useAdminI18n();
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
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

  const [features, setFeatures] = useState<string[]>([
    'Custom 3D CAD tailored with zero thermal bridging',
    'Class A1 Non-Combustible certified to ASTM and ISO',
    'Tool-free quick removal and installation in under 3 minutes',
  ]);

  const [specs, setSpecs] = useState<Array<{ label: string; value: string }>>([
    { label: 'Continuous Temp Rating', value: 'Up to 1000°C (1832°F)' },
    { label: 'Thermal Conductivity', value: '0.028 W/(m·K) @ 300°C' },
    { label: 'Outer Shell Fabric', value: 'Silicone Coated Fiberglass' },
    { label: 'Fire Rating', value: 'Class A1 / Non-Combustible' },
  ]);

  useEffect(() => {
    fetch('/api/categories')
      .then((r) => r.json())
      .then((d) => {
        if (d?.categories) {
          setCategories(d.categories);
          if (d.categories.length > 0) {
            setFormData((prev) => ({ ...prev, categoryId: d.categories[0].id }));
          }
        }
      });
  }, []);

  const handleNameChange = (name: string) => {
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    setFormData((prev) => ({
      ...prev,
      name,
      slug: prev.slug === '' || prev.slug === prev.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') ? slug : prev.slug,
      metaTitle: `${name} | ArmorTherm`,
    }));
  };

  const handleAiAutoFill = async () => {
    if (!formData.name) {
      alert(lang === 'zh' ? '请先填写产品名称，AI将基于名称自动生成所有参数' : 'Please enter a product name first for AI to generate specifications');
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
    setLoading(true);
    setError('');

    try {
      const payload = {
        ...formData,
        features: features.filter(Boolean),
        specs: specs.filter((s) => s.label && s.value),
        tags: formData.tags ? formData.tags.split(',').map((t) => t.trim()) : [],
      };

      const res = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create product');

      router.push('/admin/products');
    } catch (err: any) {
      setError(err.message || 'Error creating product');
    } finally {
      setLoading(false);
    }
  };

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
              {lang === 'zh' ? '创建新产品' : 'Create New Product'}
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              {lang === 'zh' ? '添加工业保温建材、可拆卸保温套或气凝胶复合材料。' : 'Add a new thermal insulation material or removable jacket system.'}
            </p>
          </div>
        </div>

        {/* AI Copilot Action */}
        <button
          type="button"
          onClick={handleAiAutoFill}
          disabled={aiGenerating}
          className="px-4 py-2.5 bg-gradient-to-r from-teal-500 to-emerald-600 hover:from-teal-400 hover:to-emerald-500 text-white rounded-xl text-xs font-bold transition shadow-lg shadow-teal-500/20 flex items-center gap-2 active:scale-95 disabled:opacity-50"
        >
          {aiGenerating ? (
            <RefreshCw className="w-4 h-4 animate-spin" />
          ) : (
            <Sparkles className="w-4 h-4 text-yellow-300" />
          )}
          <span>{lang === 'zh' ? (aiGenerating ? 'AI 智能计算生成中...' : '🪄 AI 一键自动补全全部参数与SEO') : (aiGenerating ? 'Generating AI Specs...' : '🪄 AI Autofill Specs & TKD')}</span>
        </button>
      </div>

      {error && (
        <div className="p-3 bg-red-950/40 border border-red-800/50 rounded-xl text-red-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6 text-xs">
        {/* Basic Info */}
        <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-4">
          <h2 className="text-sm font-bold text-white border-b border-slate-800 pb-3">
            {lang === 'zh' ? '基础产品信息' : 'General Product Information'}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">
                {lang === 'zh' ? '产品名称 *' : 'Product Name *'}
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="e.g. Custom Removable Valve Thermal Blanket"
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
                placeholder="e.g. custom-removable-valve-thermal-blanket"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white font-mono placeholder-slate-500 focus:outline-none focus:border-brand-accent transition"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">{lang === 'zh' ? '所属分类' : 'Category'}</label>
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
              <label className="block text-slate-300 font-semibold mb-1">{lang === 'zh' ? 'SKU 编码' : 'SKU Number'}</label>
              <input
                type="text"
                value={formData.sku}
                onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                placeholder="e.g. AT-VJ-1000"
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
                  placeholder="https://... or /api/media/view?key=..."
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
            <label className="block text-slate-300 font-semibold mb-1">{lang === 'zh' ? '副标题' : 'Subtitle'}</label>
            <input
              type="text"
              value={formData.subtitle}
              onChange={(e) => setFormData({ ...formData, subtitle: e.target.value })}
              placeholder="e.g. High-Temperature Removable Thermal Jacket for Industrial Valves"
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">{lang === 'zh' ? '简要摘要 (用于列表卡片展示)' : 'Summary'}</label>
            <textarea
              rows={2}
              value={formData.summary}
              onChange={(e) => setFormData({ ...formData, summary: e.target.value })}
              placeholder="Short 2-sentence value proposition..."
              className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-white resize-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-slate-300 font-semibold">{lang === 'zh' ? '详细介绍 (Markdown 格式)' : 'Full Description (Markdown)'}</label>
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
              placeholder="## Overview\nDetailed product specifications and engineering benefits..."
              className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-white font-mono text-xs resize-y leading-relaxed"
            />
          </div>
        </div>

        {/* Features Checklist */}
        <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              {lang === 'zh' ? '核心技术亮点 (Bullet Points)' : 'Key Technical Features'}
            </h2>
            <button
              type="button"
              onClick={handleAddFeature}
              className="text-brand-teal hover:text-white flex items-center gap-1 font-semibold"
            >
              <Plus className="w-3.5 h-3.5" />
              {lang === 'zh' ? '添加亮点' : 'Add Feature'}
            </button>
          </div>

          <div className="space-y-2">
            {features.map((feat, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="text"
                  value={feat}
                  onChange={(e) => {
                    const newF = [...features];
                    newF[idx] = e.target.value;
                    setFeatures(newF);
                  }}
                  className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white"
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

        {/* Dynamic Specifications Table */}
        <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-brand-accent" />
              {lang === 'zh' ? '技术规格参数表 (Key-Value Table)' : 'Technical Specifications Table'}
            </h2>
            <button
              type="button"
              onClick={handleAddSpec}
              className="text-brand-teal hover:text-white flex items-center gap-1 font-semibold"
            >
              <Plus className="w-3.5 h-3.5" />
              {lang === 'zh' ? '添加参数' : 'Add Row'}
            </button>
          </div>

          <div className="space-y-2">
            {specs.map((spec, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="text"
                  value={spec.label}
                  placeholder="Param (e.g. Density)"
                  onChange={(e) => {
                    const newS = [...specs];
                    newS[idx].label = e.target.value;
                    setSpecs(newS);
                  }}
                  className="w-1/3 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white font-semibold"
                />
                <input
                  type="text"
                  value={spec.value}
                  placeholder="Value (e.g. 180 - 220 kg/m³)"
                  onChange={(e) => {
                    const newS = [...specs];
                    newS[idx].value = e.target.value;
                    setSpecs(newS);
                  }}
                  className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white"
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
                placeholder="valve insulation jacket, thermal blanket, astm c547"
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
            href="/admin/products"
            className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-semibold transition"
          >
            {lang === 'zh' ? '取消' : 'Cancel'}
          </Link>
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-2.5 bg-gradient-to-r from-brand-accent to-orange-600 hover:from-orange-500 hover:to-orange-700 text-white font-bold rounded-xl shadow-lg shadow-orange-500/20 transition glow-accent disabled:opacity-50"
          >
            {loading ? (lang === 'zh' ? '正在创建...' : 'Creating...') : (lang === 'zh' ? '立即发布产品' : 'Create Product')}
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
