'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Package,
  Plus,
  Search,
  Trash2,
  Edit,
  ExternalLink,
  Flame,
  CheckCircle2,
  Sparkles,
  Filter,
  Layers,
  ArrowUpRight,
  EyeOff,
  Star,
  CheckSquare,
  Square,
  X,
  ZoomIn
} from 'lucide-react';
import { useAdminI18n } from '@/lib/admin-i18n';
import ImageLightbox, { LightboxImageItem } from '@/components/ui/ImageLightbox';

export default function AdminProductsPage() {
  const { lang, t } = useAdminI18n();
  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');

  // Batch Selection State
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [batchActionLoading, setBatchActionLoading] = useState(false);
  const [batchTargetCategory, setBatchTargetCategory] = useState('');

  // Image Lightbox State
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);

  const previewableProducts = products.filter((p) => Boolean(p.coverImage));
  const previewItems: LightboxImageItem[] = previewableProducts.map((p) => ({
    src: p.coverImage,
    alt: p.name,
    title: p.name,
    subtitle: `SKU: ${p.sku || 'N/A'} · ${p.category?.name || 'Uncategorized'}`,
  }));

  const handleOpenImagePreview = (productId: string) => {
    const idx = previewableProducts.findIndex((p) => p.id === productId);
    if (idx !== -1) setPreviewIndex(idx);
  };

  const fetchCategories = async () => {
    try {
      const res = await fetch('/api/categories');
      const data = await res.json();
      if (data?.categories) setCategories(data.categories);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (selectedCategory) params.append('category', selectedCategory);

      const url = `/api/products?${params.toString()}`;
      const res = await fetch(url);
      const data = await res.json();
      if (data?.products) setProducts(data.products);
      setSelectedIds([]); // Clear selection when refetching
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [search, selectedCategory]);

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(lang === 'zh' ? `确认删除产品 "${name}" 吗？` : `Are you sure you want to delete product "${name}"?`)) return;
    try {
      await fetch(`/api/products/${id}`, { method: 'DELETE' });
      fetchProducts();
    } catch (e) {
      console.error(e);
    }
  };

  // Batch Action Handlers
  const handleSelectAll = () => {
    if (selectedIds.length === products.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(products.map((p) => p.id));
    }
  };

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleBatchAction = async (action: string, categoryId?: string) => {
    if (selectedIds.length === 0) return;

    if (action === 'delete') {
      const msg = lang === 'zh'
        ? `⚠️ 高风险操作：确定要批量删除选中的 ${selectedIds.length} 个产品吗？`
        : `⚠️ Danger: Are you sure you want to permanently delete ${selectedIds.length} selected products?`;
      if (!confirm(msg)) return;
    }

    setBatchActionLoading(true);
    try {
      const res = await fetch('/api/products/batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ids: selectedIds,
          action,
          categoryId,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        fetchProducts();
      } else {
        alert(data.error || 'Batch operation failed');
      }
    } catch (e: any) {
      alert(e.message || 'Network error');
    } finally {
      setBatchActionLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <Package className="w-7 h-7 text-brand-accent" />
            {lang === 'zh' ? '产品名录与方案管理' : 'Products Catalog Manager'}
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            {lang === 'zh'
              ? '管理外贸保温建材、技术参数（密度、导热系数、防火等级）与 Google 结构化数据。'
              : 'Manage engineered insulation products, 3D specifications, images, and Google SEO schemas.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Category Filter */}
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="bg-slate-900 border border-slate-700 text-xs rounded-xl px-3 py-2 text-white focus:outline-none focus:border-brand-accent"
          >
            <option value="">{lang === 'zh' ? '全部产品分类' : 'All Categories'}</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>{c.name}</option>
            ))}
          </select>

          {/* Search Input */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={lang === 'zh' ? '搜索产品名称或 SKU...' : 'Search products or SKU...'}
              className="bg-slate-900 border border-slate-700 text-xs rounded-xl pl-9 pr-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-brand-accent w-48 sm:w-60"
            />
          </div>

          <Link
            href="/admin/products/new"
            className="px-4 py-2.5 bg-gradient-to-r from-brand-accent to-orange-600 hover:from-orange-500 hover:to-orange-700 text-white rounded-xl text-xs font-bold transition shadow-lg shadow-orange-500/20 flex items-center gap-1.5 glow-accent whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            {lang === 'zh' ? '发布新产品' : 'Create Product'}
          </Link>
        </div>
      </div>

      {/* Batch Operations Bar */}
      {selectedIds.length > 0 && (
        <div className="p-4 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 border border-brand-accent/40 rounded-2xl shadow-xl flex flex-wrap items-center justify-between gap-3 animate-in fade-in slide-in-from-top-2 duration-300">
          <div className="flex items-center gap-2.5 text-xs text-white">
            <span className="px-2.5 py-1 bg-brand-accent/20 text-brand-accent font-bold rounded-lg border border-brand-accent/30 font-mono">
              {selectedIds.length}
            </span>
            <span className="font-semibold">
              {lang === 'zh' ? `已勾选 ${selectedIds.length} 个产品` : `${selectedIds.length} products selected`}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Batch Publish */}
            <button
              onClick={() => handleBatchAction('publish')}
              disabled={batchActionLoading}
              className="px-3 py-1.5 bg-emerald-600/30 hover:bg-emerald-600/50 text-emerald-300 border border-emerald-500/40 rounded-lg text-xs font-bold transition flex items-center gap-1.5 disabled:opacity-50"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              {lang === 'zh' ? '批量上架' : 'Batch Publish'}
            </button>

            {/* Batch Unpublish */}
            <button
              onClick={() => handleBatchAction('unpublish')}
              disabled={batchActionLoading}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-600 rounded-lg text-xs font-bold transition flex items-center gap-1.5 disabled:opacity-50"
            >
              <EyeOff className="w-3.5 h-3.5" />
              {lang === 'zh' ? '批量下架' : 'Batch Unpublish'}
            </button>

            {/* Batch Set Featured */}
            <button
              onClick={() => handleBatchAction('feature')}
              disabled={batchActionLoading}
              className="px-3 py-1.5 bg-amber-500/20 hover:bg-amber-500/40 text-amber-300 border border-amber-500/40 rounded-lg text-xs font-bold transition flex items-center gap-1.5 disabled:opacity-50"
            >
              <Star className="w-3.5 h-3.5" />
              {lang === 'zh' ? '批量精选推荐' : 'Batch Feature'}
            </button>

            {/* Batch Change Category */}
            <div className="flex items-center gap-1">
              <select
                value={batchTargetCategory}
                onChange={(e) => setBatchTargetCategory(e.target.value)}
                className="bg-slate-950 border border-slate-700 text-xs rounded-lg px-2.5 py-1.5 text-white focus:outline-none"
              >
                <option value="">{lang === 'zh' ? '移至新分类...' : 'Move to category...'}</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              <button
                onClick={() => {
                  if (!batchTargetCategory) {
                    alert(lang === 'zh' ? '请先选择目标分类' : 'Please select target category');
                    return;
                  }
                  handleBatchAction('change_category', batchTargetCategory);
                }}
                disabled={batchActionLoading || !batchTargetCategory}
                className="px-3 py-1.5 bg-brand-accent/30 hover:bg-brand-accent/50 text-brand-accent border border-brand-accent/40 rounded-lg text-xs font-bold transition disabled:opacity-50"
              >
                {lang === 'zh' ? '应用分类' : 'Apply'}
              </button>
            </div>

            {/* Batch Delete */}
            <button
              onClick={() => handleBatchAction('delete')}
              disabled={batchActionLoading}
              className="px-3 py-1.5 bg-red-950/60 hover:bg-red-900/80 text-red-300 border border-red-800/60 rounded-lg text-xs font-bold transition flex items-center gap-1.5 disabled:opacity-50"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {lang === 'zh' ? '批量删除' : 'Batch Delete'}
            </button>

            {/* Clear Selection */}
            <button
              onClick={() => setSelectedIds([])}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
              title={lang === 'zh' ? '取消选择' : 'Clear selection'}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Products Table */}
      <div className="glass-panel rounded-2xl border border-slate-800 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/60 text-slate-400">
                <th className="py-3.5 px-4 w-10">
                  <button
                    onClick={handleSelectAll}
                    className="flex items-center text-slate-400 hover:text-white transition"
                    title={selectedIds.length === products.length ? 'Deselect All' : 'Select All'}
                  >
                    {products.length > 0 && selectedIds.length === products.length ? (
                      <CheckSquare className="w-4 h-4 text-brand-accent" />
                    ) : (
                      <Square className="w-4 h-4" />
                    )}
                  </button>
                </th>
                <th className="py-3.5 px-4 font-semibold">{lang === 'zh' ? '图样' : 'Image'}</th>
                <th className="py-3.5 px-4 font-semibold">{lang === 'zh' ? '产品名称 & SKU' : 'Product & SKU'}</th>
                <th className="py-3.5 px-4 font-semibold">{lang === 'zh' ? '所属分类' : 'Category'}</th>
                <th className="py-3.5 px-4 font-semibold">{lang === 'zh' ? '询盘数' : 'Inquiries'}</th>
                <th className="py-3.5 px-4 font-semibold">{lang === 'zh' ? '发布状态' : 'Status'}</th>
                <th className="py-3.5 px-4 font-semibold text-right">{lang === 'zh' ? '操作' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    {lang === 'zh' ? '加载产品名录中...' : 'Loading products...'}
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    {lang === 'zh' ? '未找到符合条件的产品' : 'No products found.'}
                  </td>
                </tr>
              ) : (
                products.map((prod) => {
                  const isSelected = selectedIds.includes(prod.id);
                  return (
                    <tr
                      key={prod.id}
                      className={`hover:bg-slate-900/60 transition ${
                        isSelected ? 'bg-brand-accent/5' : ''
                      }`}
                    >
                      <td className="py-3.5 px-4">
                        <button
                          onClick={() => handleToggleSelect(prod.id)}
                          className="flex items-center text-slate-400 hover:text-white transition"
                        >
                          {isSelected ? (
                            <CheckSquare className="w-4 h-4 text-brand-accent" />
                          ) : (
                            <Square className="w-4 h-4" />
                          )}
                        </button>
                      </td>
                      <td className="py-3.5 px-4">
                        {prod.coverImage ? (
                          <button
                            type="button"
                            onClick={() => handleOpenImagePreview(prod.id)}
                            title={lang === 'zh' ? '点击放大预览产品图' : 'Click to zoom preview'}
                            className="group relative w-12 h-12 rounded-lg overflow-hidden bg-slate-950 border border-slate-800 hover:border-brand-accent flex-shrink-0 block cursor-zoom-in transition"
                          >
                            <Image src={prod.coverImage} alt={prod.name} fill className="object-cover" />
                            <span className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                              <ZoomIn className="w-4 h-4 keep-white text-white" />
                            </span>
                          </button>
                        ) : (
                          <div className="relative w-12 h-12 rounded-lg overflow-hidden bg-slate-950 border border-slate-800 flex-shrink-0 flex items-center justify-center text-slate-600">
                            <Package className="w-5 h-5" />
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="font-bold text-white block">{prod.name}</span>
                        <span className="text-[10px] text-slate-500 font-mono">
                          SKU: {prod.sku || 'N/A'} • /products/{prod.slug}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-medium text-brand-teal">
                        {prod.category?.name || 'Uncategorized'}
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-brand-accent">
                        {prod.inquiryCount || 0} {lang === 'zh' ? '次' : 'RFQs'}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap ${
                          prod.isPublished
                            ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                            : 'bg-slate-800 text-slate-400 border border-slate-700'
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${prod.isPublished ? 'bg-emerald-400' : 'bg-slate-500'}`} />
                          <span>{prod.isPublished ? (lang === 'zh' ? '已上架' : 'PUBLISHED') : (lang === 'zh' ? '已下架' : 'DRAFT')}</span>
                        </span>
                        {prod.isFeatured && (
                          <span className="ml-1.5 px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[10px] font-bold">
                            ★ {lang === 'zh' ? '精选' : 'Featured'}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right space-x-1.5 whitespace-nowrap">
                        <a
                          href={`/products/${prod.slug}`}
                          target="_blank"
                          rel="noreferrer"
                          title={lang === 'zh' ? '查看前台页面' : 'View Page'}
                          className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg inline-block transition"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </a>
                        <Link
                          href={`/admin/products/${prod.id}/edit`}
                          title={lang === 'zh' ? '编辑产品' : 'Edit Product'}
                          className="p-1.5 text-brand-teal hover:text-white hover:bg-brand-500/20 rounded-lg inline-block transition"
                        >
                          <Edit className="w-4 h-4" />
                        </Link>
                        <button
                          onClick={() => handleDelete(prod.id, prod.name)}
                          title={lang === 'zh' ? '删除产品' : 'Delete Product'}
                          className="p-1.5 text-slate-500 hover:text-red-400 hover:bg-slate-800 rounded-lg inline-block transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ImageLightbox
        items={previewItems}
        currentIndex={previewIndex}
        onClose={() => setPreviewIndex(null)}
        onNavigate={(idx) => setPreviewIndex(idx)}
      />
    </div>
  );
}
