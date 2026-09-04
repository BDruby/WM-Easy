'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  FileText,
  Plus,
  Trash2,
  Edit,
  ExternalLink,
  Sparkles,
  Calendar,
  Eye,
  CheckCircle2,
  Search,
  CheckSquare,
  Square,
  EyeOff,
  Star,
  X,
  Layers
} from 'lucide-react';
import { useAdminI18n } from '@/lib/admin-i18n';

export default function AdminArticlesPage() {
  const { lang, t } = useAdminI18n();
  const [articles, setArticles] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');

  // Batch Selection State
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [batchActionLoading, setBatchActionLoading] = useState(false);
  const [batchTargetCategory, setBatchTargetCategory] = useState('');

  const fetchCategories = async () => {
    try {
      const res = await fetch('/api/article-categories');
      const data = await res.json();
      if (data?.categories) setCategories(data.categories);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchArticles = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (selectedCategory) params.append('category', selectedCategory);

      const url = `/api/articles?${params.toString()}`;
      const res = await fetch(url);
      const data = await res.json();
      if (data?.articles) setArticles(data.articles);
      setSelectedIds([]); // Clear selection on refetch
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
    fetchArticles();
  }, [search, selectedCategory]);

  const handleDelete = async (id: string, title: string) => {
    if (!confirm(lang === 'zh' ? `确认删除文章 "${title}" 吗？` : `Are you sure you want to delete article "${title}"?`)) return;
    try {
      await fetch(`/api/articles/${id}`, { method: 'DELETE' });
      fetchArticles();
    } catch (e) {
      console.error(e);
    }
  };

  // Batch Handlers
  const handleSelectAll = () => {
    if (selectedIds.length === articles.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(articles.map((a) => a.id));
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
        ? `⚠️ 高风险操作：确定要批量删除选中的 ${selectedIds.length} 篇文章吗？`
        : `⚠️ Danger: Are you sure you want to permanently delete ${selectedIds.length} selected articles?`;
      if (!confirm(msg)) return;
    }

    setBatchActionLoading(true);
    try {
      const res = await fetch('/api/articles/batch', {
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
        fetchArticles();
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
            <FileText className="w-7 h-7 text-brand-teal" />
            {lang === 'zh' ? '新闻与工程白皮书管理' : 'Technical Articles & SEO Whitepapers'}
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            {lang === 'zh'
              ? '管理发布的技术白皮书、行业新闻、Google 结构化 FAQ 与 AI 定时 SEO 文章。'
              : 'Manage published engineering whitepapers, GEO FAQs, and Google indexed technical guides.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Category Filter */}
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="bg-slate-900 border border-slate-700 text-xs rounded-xl px-3 py-2 text-white focus:outline-none focus:border-brand-accent"
          >
            <option value="">{lang === 'zh' ? '全部分类' : 'All Categories'}</option>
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
              placeholder={lang === 'zh' ? '搜索文章标题或关键词...' : 'Search articles or keywords...'}
              className="bg-slate-900 border border-slate-700 text-xs rounded-xl pl-9 pr-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-brand-accent w-48 sm:w-60"
            />
          </div>

          <Link
            href="/admin/articles/categories"
            className="px-3.5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-bold transition border border-slate-700 flex items-center gap-1.5"
          >
            <Edit className="w-4 h-4 text-brand-teal" />
            {lang === 'zh' ? '分类管理' : 'Categories'}
          </Link>

          <Link
            href="/admin/ai-seo"
            className="px-3.5 py-2.5 bg-slate-800 hover:bg-slate-700 text-brand-teal rounded-xl text-xs font-bold transition border border-slate-700 flex items-center gap-1.5"
          >
            <Sparkles className="w-4 h-4" />
            {lang === 'zh' ? 'AI 批量发布' : 'AI SEO Tool'}
          </Link>

          <Link
            href="/admin/articles/new"
            className="px-4 py-2.5 bg-gradient-to-r from-brand-accent to-orange-600 hover:from-orange-500 hover:to-orange-700 text-white rounded-xl text-xs font-bold transition shadow-lg shadow-orange-500/20 flex items-center gap-1.5 glow-accent whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            {lang === 'zh' ? '撰写新文章' : 'Write Article'}
          </Link>
        </div>
      </div>

      {/* Batch Operations Bar */}
      {selectedIds.length > 0 && (
        <div className="p-4 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 border border-brand-teal/40 rounded-2xl shadow-xl flex flex-wrap items-center justify-between gap-3 animate-in fade-in slide-in-from-top-2 duration-300">
          <div className="flex items-center gap-2.5 text-xs text-white">
            <span className="px-2.5 py-1 bg-brand-teal/20 text-brand-teal font-bold rounded-lg border border-brand-teal/30 font-mono">
              {selectedIds.length}
            </span>
            <span className="font-semibold">
              {lang === 'zh' ? `已勾选 ${selectedIds.length} 篇文章` : `${selectedIds.length} articles selected`}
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
              {lang === 'zh' ? '批量发布' : 'Batch Publish'}
            </button>

            {/* Batch Draft */}
            <button
              onClick={() => handleBatchAction('draft')}
              disabled={batchActionLoading}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-600 rounded-lg text-xs font-bold transition flex items-center gap-1.5 disabled:opacity-50"
            >
              <EyeOff className="w-3.5 h-3.5" />
              {lang === 'zh' ? '设为草稿' : 'Batch Draft'}
            </button>

            {/* Batch Set Featured */}
            <button
              onClick={() => handleBatchAction('feature')}
              disabled={batchActionLoading}
              className="px-3 py-1.5 bg-amber-500/20 hover:bg-amber-500/40 text-amber-300 border border-amber-500/40 rounded-lg text-xs font-bold transition flex items-center gap-1.5 disabled:opacity-50"
            >
              <Star className="w-3.5 h-3.5" />
              {lang === 'zh' ? '批量推荐' : 'Batch Feature'}
            </button>

            {/* Batch Change Category */}
            <div className="flex items-center gap-1">
              <select
                value={batchTargetCategory}
                onChange={(e) => setBatchTargetCategory(e.target.value)}
                className="bg-slate-950 border border-slate-700 text-xs rounded-lg px-2.5 py-1.5 text-white focus:outline-none"
              >
                <option value="">{lang === 'zh' ? '移至分类...' : 'Move category...'}</option>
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
                className="px-3 py-1.5 bg-brand-teal/30 hover:bg-brand-teal/50 text-brand-teal border border-brand-teal/40 rounded-lg text-xs font-bold transition disabled:opacity-50"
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

      {/* Articles Table */}
      <div className="glass-panel rounded-2xl border border-slate-800 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/60 text-slate-400">
                <th className="py-3.5 px-4 w-10">
                  <button
                    onClick={handleSelectAll}
                    className="flex items-center text-slate-400 hover:text-white transition"
                    title={selectedIds.length === articles.length ? 'Deselect All' : 'Select All'}
                  >
                    {articles.length > 0 && selectedIds.length === articles.length ? (
                      <CheckSquare className="w-4 h-4 text-brand-teal" />
                    ) : (
                      <Square className="w-4 h-4" />
                    )}
                  </button>
                </th>
                <th className="py-3.5 px-4 font-semibold">{lang === 'zh' ? '文章标题 & 路径' : 'Article Title & Slug'}</th>
                <th className="py-3.5 px-4 font-semibold">{lang === 'zh' ? '分类' : 'Category'}</th>
                <th className="py-3.5 px-4 font-semibold">{lang === 'zh' ? '发布来源' : 'Source'}</th>
                <th className="py-3.5 px-4 font-semibold">{lang === 'zh' ? '浏览量' : 'Views'}</th>
                <th className="py-3.5 px-4 font-semibold">{lang === 'zh' ? '状态 & 发布日期' : 'Status & Date'}</th>
                <th className="py-3.5 px-4 font-semibold text-right">{lang === 'zh' ? '操作' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    {lang === 'zh' ? '加载文章列表中...' : 'Loading articles...'}
                  </td>
                </tr>
              ) : articles.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    {lang === 'zh' ? '未找到符合条件的文章' : 'No articles found.'}
                  </td>
                </tr>
              ) : (
                articles.map((art) => {
                  const isSelected = selectedIds.includes(art.id);
                  return (
                    <tr
                      key={art.id}
                      className={`hover:bg-slate-900/60 transition ${
                        isSelected ? 'bg-brand-teal/5' : ''
                      }`}
                    >
                      <td className="py-3.5 px-4">
                        <button
                          onClick={() => handleToggleSelect(art.id)}
                          className="flex items-center text-slate-400 hover:text-white transition"
                        >
                          {isSelected ? (
                            <CheckSquare className="w-4 h-4 text-brand-teal" />
                          ) : (
                            <Square className="w-4 h-4" />
                          )}
                        </button>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="font-bold text-white block hover:text-brand-accent transition line-clamp-1">
                          {art.title}
                        </span>
                        <span className="text-[10px] text-slate-500 font-mono">
                          /news/{art.slug}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-medium text-slate-400">
                        {typeof art.category === 'object' ? art.category?.name : (art.category || 'Technical Insights')}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-md bg-slate-800 border border-slate-700 text-slate-300">
                          {art.isAiGenerated || art.source === 'ai_auto' ? (
                            <>
                              <Sparkles className="w-3 h-3 text-brand-teal" />
                              <span>AI Automated</span>
                            </>
                          ) : (
                            <>
                              <FileText className="w-3 h-3 text-brand-accent" />
                              <span>Manual / Custom</span>
                            </>
                          )}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-400">
                        <span className="flex items-center gap-1">
                          <Eye className="w-3 h-3 text-slate-500" />
                          {art.viewCount || 0}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          art.isPublished
                            ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                            : 'bg-slate-800 text-slate-400 border border-slate-700'
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${art.isPublished ? 'bg-emerald-400' : 'bg-slate-500'}`} />
                          <span>{art.isPublished ? (lang === 'zh' ? '已发布' : 'PUBLISHED') : (lang === 'zh' ? '草稿' : 'DRAFT')}</span>
                        </span>
                        <span className="block text-[10px] text-slate-500 mt-0.5">
                          {new Date(art.publishedAt || art.createdAt).toLocaleDateString()}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right space-x-1.5 whitespace-nowrap">
                        <a
                          href={`/news/${art.slug}`}
                          target="_blank"
                          rel="noreferrer"
                          title={lang === 'zh' ? '前台预览' : 'View Page'}
                          className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg inline-block transition"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </a>
                        <Link
                          href={`/admin/articles/${art.id}/edit`}
                          title={lang === 'zh' ? '编辑文章' : 'Edit Article'}
                          className="p-1.5 text-brand-teal hover:text-white hover:bg-brand-500/20 rounded-lg inline-block transition"
                        >
                          <Edit className="w-4 h-4" />
                        </Link>
                        <button
                          onClick={() => handleDelete(art.id, art.title)}
                          title={lang === 'zh' ? '删除文章' : 'Delete Article'}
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
    </div>
  );
}
