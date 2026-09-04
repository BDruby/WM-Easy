'use client';

import React from 'react';
import Link from 'next/link';
import {
  Inbox,
  Package,
  FileText,
  Sparkles,
  TrendingUp,
  Clock,
  ArrowRight,
  Send,
  Plus,
  Users,
  AlertCircle
} from 'lucide-react';
import { useAdminI18n } from '@/lib/admin-i18n';

interface DashboardStats {
  inquiryCount: number;
  unreadInquiries: number;
  productCount: number;
  articleCount: number;
  aiTaskCount: number;
  subscribersCount: number;
  recentInquiries: any[];
  dbError?: boolean;
}

export default function DashboardClientWrapper({ stats }: { stats: DashboardStats }) {
  const { t } = useAdminI18n();

  const statCards = [
    {
      label: t('dashboard.stat_inquiries'),
      value: stats.inquiryCount,
      subValue: `${stats.unreadInquiries} ${t('dashboard.stat_unread')}`,
      icon: Inbox,
      href: '/admin/inquiries',
      color: 'text-amber-400',
      bg: 'bg-amber-500/10 border-amber-500/20',
    },
    {
      label: t('dashboard.stat_products'),
      value: stats.productCount,
      subValue: 'Glass Wool & Rubber Foam',
      icon: Package,
      href: '/admin/products',
      color: 'text-blue-400',
      bg: 'bg-blue-500/10 border-blue-500/20',
    },
    {
      label: t('dashboard.stat_articles'),
      value: stats.articleCount,
      subValue: 'Google & GEO Indexed',
      icon: FileText,
      href: '/admin/articles',
      color: 'text-emerald-400',
      bg: 'bg-emerald-500/10 border-emerald-500/20',
    },
    {
      label: t('dashboard.stat_ai_tasks'),
      value: stats.aiTaskCount,
      subValue: 'Automated Publishing',
      icon: Sparkles,
      href: '/admin/ai-seo',
      color: 'text-purple-400',
      bg: 'bg-purple-500/10 border-purple-500/20',
    },
    {
      label: t('dashboard.stat_subscribers'),
      value: stats.subscribersCount,
      subValue: 'EDM Marketing Leads',
      icon: Users,
      href: '/admin/email-marketing',
      color: 'text-cyan-400',
      bg: 'bg-cyan-500/10 border-cyan-500/20',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Top Greeting */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            {t('dashboard.title')}
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            {t('dashboard.desc')}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/admin/ai-seo"
            className="px-4 py-2 bg-gradient-to-r from-brand-accent to-orange-600 text-white rounded-xl text-xs font-bold transition shadow-lg shadow-orange-500/20 flex items-center gap-1.5 glow-accent"
          >
            <Sparkles className="w-4 h-4" />
            {t('dashboard.btn_ai')}
          </Link>
          <Link
            href="/admin/products/new"
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 border border-slate-700"
          >
            <Plus className="w-4 h-4 text-brand-teal" />
            {t('dashboard.btn_new_product')}
          </Link>
        </div>
      </div>

      {stats.dbError && (
        <div className="p-3.5 bg-amber-950/40 border border-amber-800/60 rounded-xl text-amber-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>Notice: Remote database connection is recovering. Latest metrics will automatically synchronize.</span>
        </div>
      )}

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              href={card.href}
              className={`p-5 rounded-2xl border ${card.bg} hover:border-slate-600 transition flex flex-col justify-between group glass-panel`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400">{card.label}</span>
                <div className={`p-2 rounded-xl bg-slate-900/60 ${card.color}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-4">
                <div className="text-2xl font-black text-white tracking-tight">{card.value}</div>
                <div className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1">
                  <TrendingUp className="w-3 h-3 text-brand-teal" />
                  {card.subValue}
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Main Grid: Recent RFQs & Quick Operations */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recent Inquiries List */}
        <div className="lg:col-span-8 glass-panel p-6 rounded-2xl border border-slate-800 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Inbox className="w-4 h-4 text-brand-accent" />
              <h2 className="text-sm font-bold text-white tracking-tight">
                {t('dashboard.recent_rfq')}
              </h2>
            </div>
            <Link
              href="/admin/inquiries"
              className="text-xs text-brand-teal hover:underline flex items-center gap-1 font-semibold"
            >
              {t('dashboard.view_all_rfq')} <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {stats.recentInquiries.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500">
              {t('dashboard.no_rfq')}
            </div>
          ) : (
            <div className="divide-y divide-slate-800/80">
              {stats.recentInquiries.map((inq: any) => (
                <div key={inq.id} className="py-3.5 flex items-center justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-white truncate">{inq.name}</span>
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-300 font-mono">
                        {inq.country || 'Global'}
                      </span>
                      {!inq.isRead && (
                        <span className="w-2 h-2 rounded-full bg-brand-accent animate-pulse" />
                      )}
                    </div>
                    <p className="text-xs text-slate-400 truncate max-w-md">
                      {inq.productName ? `[${inq.productName}] ` : ''}{inq.message}
                    </p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <span className="text-[11px] text-slate-500 block">
                      {new Date(inq.createdAt).toLocaleDateString()}
                    </span>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                      inq.status === 'NEW'
                        ? 'bg-amber-500/20 text-amber-300'
                        : inq.status === 'QUOTED'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-slate-800 text-slate-400'
                    }`}>
                      {inq.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quick Operations & System Health */}
        <div className="lg:col-span-4 space-y-4">
          <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-4">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider text-slate-400 border-b border-slate-800 pb-2">
              {t('dashboard.quick_actions')}
            </h3>

            <div className="space-y-2 text-xs">
              <Link
                href="/admin/ai-seo"
                className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 hover:border-brand-accent/50 transition flex items-center justify-between group"
              >
                <div className="flex items-center gap-2.5">
                  <Sparkles className="w-4 h-4 text-purple-400" />
                  <span className="text-slate-200 group-hover:text-white font-medium">AI SEO Article Generator</span>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-white group-hover:translate-x-0.5 transition" />
              </Link>

              <Link
                href="/admin/products/new"
                className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 hover:border-brand-accent/50 transition flex items-center justify-between group"
              >
                <div className="flex items-center gap-2.5">
                  <Package className="w-4 h-4 text-blue-400" />
                  <span className="text-slate-200 group-hover:text-white font-medium">Add Thermal Insulation Product</span>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-white group-hover:translate-x-0.5 transition" />
              </Link>

              <Link
                href="/admin/email-marketing"
                className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 hover:border-brand-accent/50 transition flex items-center justify-between group"
              >
                <div className="flex items-center gap-2.5">
                  <Send className="w-4 h-4 text-cyan-400" />
                  <span className="text-slate-200 group-hover:text-white font-medium">Send EDM Broadcast</span>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-white group-hover:translate-x-0.5 transition" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
