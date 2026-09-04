'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import {
  Layers,
  Plus,
  Trash2,
  Edit,
  ExternalLink,
  Save,
  X,
  Sparkles,
  CheckCircle2,
  FolderOpen
} from 'lucide-react';
import { useAdminI18n } from '@/lib/admin-i18n';

export default function AdminCategoriesPage() {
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
    image: '',
    sortOrder: 0,
    metaTitle: '',
    metaKeywords: '',
    metaDescription: '',
    isFeatured: true,
  });

  const fetchCategories = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/categories');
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
      image: '',
      sortOrder: categories.length + 1,
      metaTitle: '',
      metaKeywords: '',
      metaDescription: '',
      isFeatured: true,
    });
    setShowModal(true);
  };

  const handleOpenEdit = (cat: any) => {
    setEditingCat(cat);
    setFormData({
      name: cat.name || '',
      slug: cat.slug || '',
      description: cat.description || '',
      image: cat.image || '',
      sortOrder: cat.sortOrder || 0,
      metaTitle: cat.metaTitle || '',
      metaKeywords: cat.metaKeywords || '',
      metaDescription: cat.metaDescription || '',
      isFeatured: cat.isFeatured !== undefined ? cat.isFeatured : true,
    });
    setShowModal(true);
  };

  const handleNameChange = (name: string) => {
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    setFormData((prev) => ({
      ...prev,
      name,
      slug: !editingCat ? slug : prev.slug,
      metaTitle: !editingCat ? `${name} | ArmorTherm` : prev.metaTitle,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editingCat ? `/api/categories/${editingCat.id}` : '/api/categories';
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
    if (!confirm(lang === 'zh' ? `确认删除分类 "${name}" 吗？` : `Are you sure you want to delete category "${name}"?`)) return;
    try {
      await fetch(`/api/categories/${id}`, { method: 'DELETE' });
      fetchCategories();
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">
            {lang === 'zh' ? '产品分类管理' : 'Product Categories Manager'}
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            {lang === 'zh'
              ? '管理外贸保温材料与工程结构分类、排序权重与 Google SEO 基础配置。'
              : 'Organize high-temperature insulation categories, hierarchy, and SEO meta tags.'}
          </p>
        </div>

        <button
          onClick={handleOpenCreate}
          className="px-4 py-2.5 bg-gradient-to-r from-brand-accent to-orange-600 hover:from-orange-500 hover:to-orange-700 text-white rounded-xl text-xs font-bold transition shadow-lg shadow-orange-500/20 flex items-center gap-1.5 glow-accent"
        >
          <Plus className="w-4 h-4" />
          {lang === 'zh' ? '新增分类' : 'Add Category'}
        </button>
      </div>

      <div className="glass-panel rounded-2xl border border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/60 text-slate-400">
                <th className="py-3.5 px-4 font-semibold">{lang === 'zh' ? '封面' : 'Image'}</th>
                <th className="py-3.5 px-4 font-semibold">{lang === 'zh' ? '分类名称' : 'Category Name'}</th>
                <th className="py-3.5 px-4 font-semibold">{lang === 'zh' ? 'URL 路径' : 'Slug Path'}</th>
                <th className="py-3.5 px-4 font-semibold">{lang === 'zh' ? '关联产品数' : 'Products'}</th>
                <th className="py-3.5 px-4 font-semibold">{lang === 'zh' ? '排序' : 'Sort'}</th>
                <th className="py-3.5 px-4 font-semibold">{lang === 'zh' ? '推荐' : 'Featured'}</th>
                <th className="py-3.5 px-4 font-semibold text-right">{lang === 'zh' ? '操作' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    {lang === 'zh' ? '加载分类列表中...' : 'Loading categories...'}
                  </td>
                </tr>
              ) : categories.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    {lang === 'zh' ? '暂无分类数据' : 'No categories found.'}
                  </td>
                </tr>
              ) : (
                categories.map((cat) => (
                  <tr key={cat.id} className="hover:bg-slate-900/50 transition">
                    <td className="py-3.5 px-4">
                      <div className="relative w-12 h-12 rounded-lg overflow-hidden bg-slate-950 border border-slate-800 flex-shrink-0">
                        {cat.image ? (
                          <Image src={cat.image} alt={cat.name} fill className="object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-slate-600">
                            <Layers className="w-5 h-5" />
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-bold text-white">
                      <span>{cat.name}</span>
                      {cat.description && (
                        <p className="text-[11px] text-slate-400 font-normal line-clamp-1 mt-0.5">{cat.description}</p>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-brand-teal">
                      /categories/{cat.slug}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-brand-accent">
                      {cat._count?.products || 0} {lang === 'zh' ? '款产品' : 'prods'}
                    </td>
                    <td className="py-3.5 px-4 font-mono">
                      {cat.sortOrder}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        cat.isFeatured ? 'bg-amber-500/20 text-amber-400' : 'bg-slate-800 text-slate-500'
                      }`}>
                        {cat.isFeatured ? 'FEATURED' : 'NORMAL'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-1.5 whitespace-nowrap">
                      <a
                        href={`/categories/${cat.slug}`}
                        target="_blank"
                        rel="noreferrer"
                        title={lang === 'zh' ? '查看前台页面' : 'View Page'}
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
                  ? (lang === 'zh' ? '编辑产品分类' : 'Edit Product Category')
                  : (lang === 'zh' ? '新增产品分类' : 'Create New Category')}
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
                    placeholder="e.g. Removable Insulation Jackets"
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

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-slate-300 font-semibold mb-1">
                    {lang === 'zh' ? '分类封面图 URL' : 'Category Image URL'}
                  </label>
                  <input
                    type="text"
                    value={formData.image}
                    onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                    placeholder="/api/media/view?key=... or https://..."
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-accent"
                  />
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
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  {lang === 'zh' ? '分类摘要描述' : 'Description'}
                </label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Engineered high-temperature thermal insulation systems..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-white resize-none focus:outline-none focus:border-brand-accent"
                />
              </div>

              {/* SEO Tags */}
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

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="cat-featured"
                  checked={formData.isFeatured}
                  onChange={(e) => setFormData({ ...formData, isFeatured: e.target.checked })}
                  className="rounded border-slate-700 bg-slate-950 text-brand-accent focus:ring-0 w-4 h-4"
                />
                <label htmlFor="cat-featured" className="text-slate-300 font-semibold cursor-pointer">
                  {lang === 'zh' ? '在首页精选分类矩阵展示 (Featured on Homepage)' : 'Feature this category on Homepage'}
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
