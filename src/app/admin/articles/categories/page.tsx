'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Layers,
  Plus,
  Trash2,
  Edit,
  ExternalLink,
  Save,
  X,
  ArrowLeft,
  FileText,
  Sparkles
} from 'lucide-react';
import { useAdminI18n } from '@/lib/admin-i18n';

export default function AdminArticleCategoriesPage() {
  const { lang, t } = useAdminI18n();
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingCat, setEditingCat] = useState<any | null>(null);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    description: '',
    sortOrder: 0,
    metaTitle: '',
    metaKeywords: '',
    metaDescription: '',
  });

  const fetchCategories = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/article-categories');
      const data = await res.json();
      if (data?.categories) setCategories(data.categories);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const handleOpenCreate = () => {
    setEditingCat(null);
    setFormData({
      name: '',
      slug: '',
      description: '',
      sortOrder: categories.length + 1,
      metaTitle: '',
      metaKeywords: '',
      metaDescription: '',
    });
    setShowModal(true);
  };

  const handleOpenEdit = (cat: any) => {
    setEditingCat(cat);
    setFormData({
      name: cat.name || '',
      slug: cat.slug || '',
      description: cat.description || '',
      sortOrder: cat.sortOrder || 0,
      metaTitle: cat.metaTitle || '',
      metaKeywords: cat.metaKeywords || '',
      metaDescription: cat.metaDescription || '',
    });
    setShowModal(true);
  };

  const handleNameChange = (name: string) => {
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    setFormData((prev) => ({
      ...prev,
      name,
      slug: !editingCat ? slug : prev.slug,
      metaTitle: !editingCat ? `${name} | ArmorTherm Insights` : prev.metaTitle,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editingCat ? `/api/article-categories/${editingCat.id}` : '/api/article-categories';
      const method = editingCat ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (res.ok) {
        setShowModal(false);
        fetchCategories();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(lang === 'zh' ? `确认删除文章分类 "${name}" 吗？` : `Are you sure you want to delete article category "${name}"?`)) return;
    try {
      await fetch(`/api/article-categories/${id}`, { method: 'DELETE' });
      fetchCategories();
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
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
              {lang === 'zh' ? '新闻与白皮书分类管理' : 'Article Categories Manager'}
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              {lang === 'zh'
                ? '管理技术指南、工程案例、行业报告分类及 SEO 关键词。'
                : 'Organize technical whitepaper topics, case studies, and Google SEO keywords.'}
            </p>
          </div>
        </div>

        <button
          onClick={handleOpenCreate}
          className="px-4 py-2.5 bg-gradient-to-r from-brand-accent to-orange-600 hover:from-orange-500 hover:to-orange-700 text-white rounded-xl text-xs font-bold transition shadow-lg shadow-orange-500/20 flex items-center gap-1.5 glow-accent"
        >
          <Plus className="w-4 h-4" />
          {lang === 'zh' ? '新增文章分类' : 'Add Article Category'}
        </button>
      </div>

      <div className="glass-panel rounded-2xl border border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/60 text-slate-400">
                <th className="py-3.5 px-4 font-semibold">{lang === 'zh' ? '分类名称' : 'Category Name'}</th>
                <th className="py-3.5 px-4 font-semibold">{lang === 'zh' ? 'URL 标识 (Slug)' : 'Slug'}</th>
                <th className="py-3.5 px-4 font-semibold">{lang === 'zh' ? '摘要描述' : 'Description'}</th>
                <th className="py-3.5 px-4 font-semibold">{lang === 'zh' ? '排序' : 'Sort'}</th>
                <th className="py-3.5 px-4 font-semibold text-right">{lang === 'zh' ? '操作' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500">
                    {lang === 'zh' ? '加载分类列表中...' : 'Loading categories...'}
                  </td>
                </tr>
              ) : categories.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500">
                    {lang === 'zh' ? '暂无文章分类数据' : 'No article categories found.'}
                  </td>
                </tr>
              ) : (
                categories.map((cat) => (
                  <tr key={cat.id} className="hover:bg-slate-900/50 transition">
                    <td className="py-3.5 px-4 font-bold text-white">
                      <span>{cat.name}</span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-brand-teal">
                      /news?category={encodeURIComponent(cat.name)}
                    </td>
                    <td className="py-3.5 px-4 text-slate-400 max-w-xs truncate">
                      {cat.description || '—'}
                    </td>
                    <td className="py-3.5 px-4 font-mono">
                      {cat.sortOrder}
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-1.5 whitespace-nowrap">
                      <a
                        href={`/news?category=${encodeURIComponent(cat.name)}`}
                        target="_blank"
                        rel="noreferrer"
                        title={lang === 'zh' ? '查看前台文章专栏' : 'View Articles in Category'}
                        className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg inline-block transition"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                      <button
                        onClick={() => handleOpenEdit(cat)}
                        title={lang === 'zh' ? '编辑分类' : 'Edit Category'}
                        className="p-1.5 text-brand-teal hover:text-white hover:bg-brand-500/20 rounded-lg inline-block transition"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(cat.id, cat.name)}
                        title={lang === 'zh' ? '删除分类' : 'Delete Category'}
                        className="p-1.5 text-slate-500 hover:text-red-400 hover:bg-slate-800 rounded-lg inline-block transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
          <div className="relative w-full max-w-xl bg-[#0f172a] border border-slate-700 rounded-2xl shadow-2xl p-6 space-y-4 text-xs my-8">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Layers className="w-5 h-5 text-brand-accent" />
                {editingCat
                  ? (lang === 'zh' ? '编辑文章分类' : 'Edit Article Category')
                  : (lang === 'zh' ? '新增文章分类' : 'Create Article Category')}
              </h3>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-white p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    {lang === 'zh' ? '分类名称 *' : 'Category Name *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => handleNameChange(e.target.value)}
                    placeholder="e.g. Technical Guide"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-accent"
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
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white font-mono focus:outline-none focus:border-brand-accent"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  {lang === 'zh' ? '排序权重' : 'Sort Order'}
                </label>
                <input
                  type="number"
                  value={formData.sortOrder}
                  onChange={(e) => setFormData({ ...formData, sortOrder: parseInt(e.target.value, 10) || 0 })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white font-mono focus:outline-none focus:border-brand-accent"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  {lang === 'zh' ? '分类描述' : 'Description'}
                </label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="In-depth thermal insulation engineering guides and standards..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-white resize-none focus:outline-none focus:border-brand-accent"
                />
              </div>

              {/* SEO Meta Tags */}
              <div className="p-4 bg-slate-950/60 rounded-xl border border-slate-800 space-y-3">
                <span className="text-[11px] font-bold text-slate-400 block uppercase tracking-wider">
                  {lang === 'zh' ? 'Google SEO 优化配置' : 'Google SEO Meta Tags'}
                </span>
                <div>
                  <label className="block text-slate-400 mb-1">Meta Title</label>
                  <input
                    type="text"
                    value={formData.metaTitle}
                    onChange={(e) => setFormData({ ...formData, metaTitle: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Meta Description</label>
                  <textarea
                    rows={2}
                    value={formData.metaDescription}
                    onChange={(e) => setFormData({ ...formData, metaDescription: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white resize-none"
                  />
                </div>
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
                  {saving ? (lang === 'zh' ? '保存中...' : 'Saving...') : (lang === 'zh' ? '保存分类' : 'Save Category')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
