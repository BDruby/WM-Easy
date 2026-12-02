'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Inbox,
  Package,
  FileText,
  Sparkles,
  Users,
  ArrowRight,
  Plus,
  AlertCircle,
  Crosshair,
  HardDrive,
  CheckCircle2,
  Settings,
} from 'lucide-react';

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

const STATUS_MAP: Record<string, { label: string; style: string }> = {
  NEW: { label: '新询盘', style: 'bg-terracotta-wash text-terracotta border-terracotta-border' },
  CONTACTED: { label: '跟进中', style: 'bg-amber-50 text-amber-800 border-amber-200' },
  QUOTED: { label: '已报价', style: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  CLOSED: { label: '已归档', style: 'bg-wash text-graphite border-rule' },
};

export default function DashboardClientWrapper({ stats }: { stats: DashboardStats }) {
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  const filteredInquiries =
    statusFilter === 'ALL'
      ? stats.recentInquiries
      : stats.recentInquiries.filter((i) => i.status === statusFilter);

  const kpis = [
    {
      label: '海外询盘与寄样',
      value: stats.inquiryCount,
      sub: `待跟进未读 ${stats.unreadInquiries} 条`,
      href: '/admin/inquiries',
      icon: Inbox,
      highlight: stats.unreadInquiries > 0,
    },
    {
      label: '已上架产品 SKU',
      value: stats.productCount,
      sub: '玻璃棉 / 橡塑 / 声学 / 保温套',
      href: '/admin/products',
      icon: Package,
    },
    {
      label: '技术白皮书与案例',
      value: stats.articleCount,
      sub: 'Google SEO & GEO 已收录',
      href: '/admin/articles',
      icon: FileText,
    },
    {
      label: 'AI SEO 自动任务',
      value: stats.aiTaskCount,
      sub: '定时长尾词自动发文',
      href: '/admin/ai-seo',
      icon: Sparkles,
    },
    {
      label: 'EDM 海外买家库',
      value: stats.subscribersCount,
      sub: '官网与邮件订阅客户',
      href: '/admin/email-marketing',
      icon: Users,
    },
  ];

  const quickLaunchers = [
    {
      title: '发布新产品并录入规格表',
      desc: '添加玻璃棉、橡塑或阀门保温套 SKU 与技术参数',
      href: '/admin/products/new',
      icon: Package,
    },
    {
      title: '撰写技术白皮书或工程案例',
      desc: '发布含 FAQ Schema 的工程指南，拉升 Google 与 AI 搜索流量',
      href: '/admin/articles/new',
      icon: FileText,
    },
    {
      title: '运行主动获客雷达开发海外买家',
      desc: '定向检索欧美/中东 HVAC 承包商与建材进口商邮箱',
      href: '/admin/leads',
      icon: Crosshair,
    },
    {
      title: '管理 Cloudflare R2 图床与系统配置',
      desc: '上传高清工厂实拍、产品图片及检查 SMTP/AI 集成状态',
      href: '/admin/media',
      icon: HardDrive,
    },
  ];

  const systemHealth = [
    { label: 'Product & FAQPage Schema', status: '已启用 · 结构化索引' },
    { label: 'llms.txt AI 搜索发现协议', status: '实时在线' },
    { label: 'Cloudflare R2 全球图片加速', status: '接口就绪' },
    { label: '企业外贸 SMTP 询盘提醒', status: '自动触发' },
  ];

  return (
    <div className="space-y-6">
      {/* Workspace Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="font-mono text-[11px] uppercase tracking-widest text-terracotta font-semibold">
            EXPORT OPERATIONS & GROWTH COCKPIT
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink tracking-tight mt-1">
            外贸运营与增长控制台
          </h1>
          <p className="text-xs sm:text-sm text-graphite mt-1">
            集中处理海外工程询盘与寄样申请，监控产品规格书、AI SEO 自动发文与 GEO 索引状态。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/admin/products/new"
            className="px-4 py-2.5 bg-surface hover:bg-wash text-ink border border-rule hover:border-ink rounded text-xs font-semibold transition inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4 text-terracotta" />
            <span>新增产品 / 规格书</span>
          </Link>
          <Link
            href="/admin/ai-seo"
            className="px-4 py-2.5 bg-terracotta hover:bg-terracotta-hover text-white rounded text-xs font-semibold transition inline-flex items-center gap-1.5"
          >
            <Sparkles className="w-4 h-4" />
            <span>启动 AI SEO 任务</span>
          </Link>
        </div>
      </div>

      {stats.dbError && (
        <div className="p-3.5 bg-amber-50 border border-amber-200 rounded text-amber-900 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0 text-amber-700" />
          <span>提示：数据库连接正在重连中，稍后刷新将自动同步最新业务指标。</span>
        </div>
      )}

      {/* Unified 5-Column Architectural KPI Strip */}
      <div className="bg-surface border border-rule rounded overflow-hidden">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-rule">
          {kpis.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.label}
                href={item.href}
                className="p-5 hover:bg-stonebg/70 transition flex flex-col justify-between gap-4 group"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-graphite group-hover:text-ink transition">
                    {item.label}
                  </span>
                  <Icon className="w-4 h-4 text-graphite group-hover:text-terracotta transition" />
                </div>
                <div>
                  <div className="font-mono text-3xl font-bold text-ink tabular-nums tracking-tight">
                    {item.value}
                  </div>
                  <div
                    className={`text-[11px] mt-1 font-medium ${
                      item.highlight ? 'text-terracotta font-semibold' : 'text-graphite'
                    }`}
                  >
                    {item.sub}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Main 12-Column Split Workspace (8 Left / 4 Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 8 Columns: Recent Buyer Inquiries & RFQ Pipeline Table */}
        <div className="lg:col-span-8 bg-surface border border-rule rounded overflow-hidden">
          <div className="px-5 py-4 bg-wash border-b border-rule flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Inbox className="w-4 h-4 text-terracotta" />
              <h2 className="font-display text-sm font-bold text-ink">
                最新海外买家询盘与寄样流水
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <div className="inline-flex bg-surface border border-rule rounded p-0.5 text-[11px]">
                {[
                  { id: 'ALL', label: '全部' },
                  { id: 'NEW', label: '新询盘' },
                  { id: 'QUOTED', label: '已报价' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStatusFilter(tab.id)}
                    className={`px-2.5 py-1 rounded font-semibold transition ${
                      statusFilter === tab.id
                        ? 'bg-terracotta text-white'
                        : 'text-graphite hover:text-ink'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <Link
                href="/admin/inquiries"
                className="text-xs font-semibold text-terracotta hover:underline inline-flex items-center gap-1 ml-1"
              >
                <span>完整 CRM</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {filteredInquiries.length === 0 ? (
            <div className="py-14 px-6 text-center space-y-2">
              <p className="text-sm font-semibold text-ink">当前筛选下暂无海外询盘记录</p>
              <p className="text-xs text-graphite">
                海外买家通过官网 RFQ 表单、免费寄样或视频验厂入口提交后将实时呈现在此。
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[600px]">
                <thead>
                  <tr className="border-b border-rule bg-stonebg/60 text-[11px] font-semibold text-graphite">
                    <th className="py-2.5 px-5">买家与国家</th>
                    <th className="py-2.5 px-4">意向产品与需求摘要</th>
                    <th className="py-2.5 px-4">跟进状态</th>
                    <th className="py-2.5 px-4">提交时间</th>
                    <th className="py-2.5 px-5 text-right">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-rule text-xs">
                  {filteredInquiries.map((inq: any) => {
                    const st = STATUS_MAP[inq.status] || {
                      label: inq.status,
                      style: 'bg-wash text-graphite border-rule',
                    };
                    return (
                      <tr key={inq.id} className="hover:bg-stonebg/60 transition">
                        <td className="py-3.5 px-5">
                          <div className="flex items-center gap-2">
                            {!inq.isRead && (
                              <span
                                className="w-1.5 h-1.5 rounded-full bg-terracotta flex-shrink-0"
                                title="未读"
                              />
                            )}
                            <span className="font-bold text-ink">{inq.name}</span>
                          </div>
                          <div className="text-[11px] text-graphite mt-0.5 flex items-center gap-1.5">
                            <span className="truncate max-w-[140px]">
                              {inq.company || inq.email}
                            </span>
                            {inq.country && (
                              <span className="font-mono text-[10px] px-1.5 py-0.2 bg-wash border border-rule rounded text-ink">
                                {inq.country}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 max-w-xs">
                          <div className="font-semibold text-ink truncate">
                            {inq.productName || inq.product?.name || '通用外贸询盘'}
                          </div>
                          <div className="text-[11px] text-graphite truncate mt-0.5">
                            {inq.message}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span
                            className={`inline-block text-[11px] font-semibold px-2 py-0.5 rounded border ${st.style}`}
                          >
                            {st.label}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-mono text-[11px] text-graphite whitespace-nowrap">
                          {new Date(inq.createdAt).toLocaleDateString('zh-CN')}
                        </td>
                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          <Link
                            href="/admin/inquiries"
                            className="font-semibold text-ink hover:text-terracotta transition"
                          >
                            查看详情 →
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right 4 Columns: Quick Operations + SEO/GEO Health */}
        <div className="lg:col-span-4 space-y-6">
          {/* Quick Launchers */}
          <div className="bg-surface border border-rule rounded overflow-hidden">
            <div className="px-5 py-3.5 bg-wash border-b border-rule">
              <h2 className="font-display text-sm font-bold text-ink">高频快捷操作</h2>
            </div>
            <div className="divide-y divide-rule">
              {quickLaunchers.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="p-4 hover:bg-stonebg/70 transition flex items-start justify-between gap-3 group"
                  >
                    <div className="flex items-start gap-3">
                      <div className="p-2 bg-stonebg border border-rule rounded text-graphite group-hover:border-terracotta group-hover:text-terracotta transition flex-shrink-0">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-ink group-hover:text-terracotta transition">
                          {item.title}
                        </div>
                        <div className="text-[11px] text-graphite mt-0.5 leading-relaxed">
                          {item.desc}
                        </div>
                      </div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-graphite group-hover:text-terracotta flex-shrink-0 mt-1" />
                  </Link>
                );
              })}
            </div>
          </div>

          {/* SEO/GEO & Infrastructure Status */}
          <div className="bg-surface border border-rule rounded overflow-hidden">
            <div className="px-5 py-3.5 bg-wash border-b border-rule flex items-center justify-between">
              <h2 className="font-display text-sm font-bold text-ink">
                SEO / GEO 与基础设施状态
              </h2>
              <Link
                href="/admin/settings"
                className="text-[11px] font-semibold text-terracotta hover:underline inline-flex items-center gap-1"
              >
                <Settings className="w-3 h-3" />
                <span>配置</span>
              </Link>
            </div>
            <div className="divide-y divide-rule">
              {systemHealth.map((row) => (
                <div
                  key={row.label}
                  className="px-5 py-3 flex items-center justify-between gap-3 text-xs"
                >
                  <span className="text-graphite font-medium">{row.label}</span>
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-emerald-800">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                    {row.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
