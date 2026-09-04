'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import {
  Image as ImageIcon,
  Plus,
  Trash2,
  Edit,
  ExternalLink,
  X,
  Sparkles,
  CheckCircle2
} from 'lucide-react';
import { useAdminI18n } from '@/lib/admin-i18n';
import MediaPickerModal from '@/components/admin/MediaPickerModal';

export default function AdminBannersPage() {
  const { lang, t } = useAdminI18n();
  const [banners, setBanners] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [mediaPickerOpen, setMediaPickerOpen] = useState(false);
  const [editingBanner, setEditingBanner] = useState<any | null>(null);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    subtitle: '',
    link: '/products',
    imageUrl: '',
    buttonText: 'Explore Solutions',
    sortOrder: 1,
    isActive: true,
    position: 'home_hero',
  });

  const fetchBanners = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/banners');
      const data = await res.json();
      if (data?.banners) setBanners(data.banners);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBanners();
  }, []);

  const handleOpenCreate = () => {
    setEditingBanner(null);
    setFormData({
      title: '',
      subtitle: '',
      link: '/products',
      imageUrl: '',
      buttonText: 'Explore Product Catalog',
      sortOrder: banners.length + 1,
      isActive: true,
      position: 'home_hero',
    });
    setShowModal(true);
  };

  const handleOpenEdit = (b: any) => {
    setEditingBanner(b);
    setFormData({
      title: b.title || '',
      subtitle: b.subtitle || '',
      link: b.link || '/products',
      imageUrl: b.imageUrl || '',
      buttonText: b.buttonText || 'Explore Solutions',
      sortOrder: b.sortOrder || 1,
      isActive: b.isActive !== undefined ? b.isActive : true,
      position: b.position || 'home_hero',
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editingBanner ? `/api/banners/${editingBanner.id}` : '/api/banners';
      const method = editingBanner ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (res.ok) {
        setShowModal(false);
        fetchBanners();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, title: string) => {
    if (!confirm(lang === 'zh' ? `确认删除横幅 "${title}" 吗？` : `Are you sure you want to delete banner "${title}"?`)) return;
    try {
      await fetch(`/api/banners/${id}`, { method: 'DELETE' });
      fetchBanners();
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">
            {lang === 'zh' ? '首页轮播图 / Banner 管理' : 'Homepage Hero Banners Manager'}
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            {lang === 'zh'
              ? '配置官网首页首屏视觉轮播大图、核心营销标语、CTA 引导按钮与跳转链接。'
              : 'Configure homepage focal sliders, high conversion headlines, and background imagery.'}
          </p>
        </div>

        <button
          onClick={handleOpenCreate}
          className="px-4 py-2.5 bg-gradient-to-r from-brand-accent to-orange-600 hover:from-orange-500 hover:to-orange-700 text-white rounded-xl text-xs font-bold transition shadow-lg shadow-orange-500/20 flex items-center gap-1.5 glow-accent"
        >
          <Plus className="w-4 h-4" />
          {lang === 'zh' ? '新增轮播横幅' : 'Add Banner'}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          <div className="col-span-full py-12 text-center text-slate-500 text-sm">
            {lang === 'zh' ? '加载横幅列表中...' : 'Loading banners...'}
          </div>
        ) : banners.length === 0 ? (
          <div className="col-span-full py-12 text-center text-slate-500 text-sm">
            {lang === 'zh' ? '暂无轮播横幅数据' : 'No banners found.'}
          </div>
        ) : (
          banners.map((b) => (
            <div
              key={b.id}
              className="glass-panel rounded-2xl overflow-hidden border border-slate-800 space-y-4 flex flex-col justify-between"
            >
              <div className="relative h-48 w-full bg-slate-950">
                {b.imageUrl ? (
                  <Image src={b.imageUrl} alt={b.title} fill className="object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-600">
                    <ImageIcon className="w-8 h-8" />
                  </div>
                )}
                <div className="absolute top-3 left-3 bg-[#0b132b]/80 backdrop-blur-md px-2 py-0.5 rounded text-[10px] font-mono text-brand-teal border border-slate-700">
                  {lang === 'zh' ? '排序' : 'Sort'}: {b.sortOrder}
                </div>
              </div>

              <div className="p-5 space-y-2 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="text-base font-bold text-white line-clamp-2">{b.title}</h3>
                  <p className="text-xs text-slate-400 line-clamp-2 mt-1">{b.subtitle}</p>
                  <div className="text-[11px] text-brand-accent mt-2 font-semibold flex items-center gap-1">
                    <span>CTA: "{b.buttonText}"</span>
                    <span>→ {b.link}</span>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-800 flex items-center justify-between">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    b.isActive ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-slate-800 text-slate-500'
                  }`}>
                    {b.isActive ? (lang === 'zh' ? '启用中' : 'ACTIVE') : (lang === 'zh' ? '已下线' : 'INACTIVE')}
                  </span>

                  <div className="space-x-1.5">
                    <button
                      onClick={() => handleOpenEdit(b)}
                      title={lang === 'zh' ? '编辑横幅' : 'Edit Banner'}
                      className="p-1.5 text-brand-teal hover:text-white hover:bg-brand-500/20 rounded-lg transition inline-block"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(b.id, b.title)}
                      title={lang === 'zh' ? '删除横幅' : 'Delete Banner'}
                      className="p-1.5 text-slate-500 hover:text-red-400 hover:bg-slate-800 rounded-lg transition inline-block"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Create / Edit Banner Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
          <div className="relative w-full max-w-lg bg-[#0f172a] border border-slate-700 rounded-2xl shadow-2xl p-6 space-y-4 text-xs my-8">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <ImageIcon className="w-5 h-5 text-brand-accent" />
                {editingBanner
                  ? (lang === 'zh' ? '编辑轮播横幅' : 'Edit Banner')
                  : (lang === 'zh' ? '新增轮播横幅' : 'Create New Banner')}
              </h3>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-white p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  {lang === 'zh' ? '主标题 (Headline Title) *' : 'Headline Title *'}
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g. Glass Wool & Rubber Foam Thermal Insulation Systems"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-accent"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  {lang === 'zh' ? '副标题 (Subtitle)' : 'Subtitle'}
                </label>
                <textarea
                  rows={2}
                  value={formData.subtitle}
                  onChange={(e) => setFormData({ ...formData, subtitle: e.target.value })}
                  placeholder="Class A1 / Class 0 Fireproof, Engineered for Building Walls & HVAC Ducts..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-white resize-none focus:outline-none focus:border-brand-accent"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-slate-300 font-semibold">
                    {lang === 'zh' ? '背景大图 URL (可填 R2 图片链接) *' : 'Image URL (R2 CDN or Direct) *'}
                  </label>
                  <button
                    type="button"
                    onClick={() => setMediaPickerOpen(true)}
                    className="text-brand-teal hover:text-white text-[11px] font-semibold flex items-center gap-1"
                  >
                    <ImageIcon className="w-3.5 h-3.5" />
                    <span>{lang === 'zh' ? '从图库选择' : 'Choose Media'}</span>
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    required
                    value={formData.imageUrl}
                    onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                    placeholder="/api/media/view?key=... or https://..."
                    className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-accent"
                  />
                  {formData.imageUrl && (
                    <div className="w-10 h-10 rounded-lg overflow-hidden border border-slate-700 bg-slate-900 shrink-0">
                      <img src={formData.imageUrl} alt="Preview" className="w-full h-full object-cover" />
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    {lang === 'zh' ? '按钮文字' : 'Button Text'}
                  </label>
                  <input
                    type="text"
                    value={formData.buttonText}
                    onChange={(e) => setFormData({ ...formData, buttonText: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    {lang === 'zh' ? '跳转链接' : 'Target Link'}
                  </label>
                  <input
                    type="text"
                    value={formData.link}
                    onChange={(e) => setFormData({ ...formData, link: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    {lang === 'zh' ? '排序' : 'Sort Order'}
                  </label>
                  <input
                    type="number"
                    value={formData.sortOrder}
                    onChange={(e) => setFormData({ ...formData, sortOrder: parseInt(e.target.value, 10) || 1 })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white font-mono"
                  />
                </div>
              </div>

              <div className="pt-2">
                <label className="flex items-center gap-2 text-slate-300 cursor-pointer font-semibold">
                  <input
                    type="checkbox"
                    checked={formData.isActive}
                    onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                    className="rounded border-slate-700 bg-slate-950 text-brand-accent focus:ring-0 w-4 h-4"
                  />
                  {lang === 'zh' ? '前台首页激活展示 (Active)' : 'Active on homepage slider'}
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-semibold transition"
                >
                  {lang === 'zh' ? '取消' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 bg-gradient-to-r from-brand-accent to-orange-600 hover:from-orange-500 hover:to-orange-700 text-white font-bold rounded-xl shadow-lg shadow-orange-500/20 transition glow-accent disabled:opacity-50"
                >
                  {saving ? (lang === 'zh' ? '保存中...' : 'Saving...') : (lang === 'zh' ? '保存横幅' : 'Save Banner')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Global Reusable Media Picker Modal */}
      <MediaPickerModal
        isOpen={mediaPickerOpen}
        onClose={() => setMediaPickerOpen(false)}
        onSelectImage={(url) => setFormData((prev) => ({ ...prev, imageUrl: url }))}
        title={lang === 'zh' ? '选择首页横幅大图' : 'Select Hero Banner Image'}
      />
    </div>
  );
}
