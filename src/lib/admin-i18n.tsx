'use client';

import React, { createContext, useContext } from 'react';

export type AdminLang = 'zh' | 'en';

interface AdminI18nContextType {
  lang: AdminLang;
  setLang: (lang: AdminLang) => void;
  t: (key: string) => string;
}

const zhTranslations: Record<string, string> = {
  // Sidebar
  'nav.dashboard': '运营总览',
  'nav.inquiries': '询盘与寄样 CRM',
  'nav.products': '产品与规格书管理',
  'nav.categories': '应用分类管理',
  'nav.articles': '技术白皮书与案例',
  'nav.banners': '首页横幅管理',
  'nav.ai_seo': 'AI SEO / GEO 自动化',
  'nav.leads': '主动获客雷达',
  'nav.email_marketing': '邮件营销 EDM',
  'nav.media': 'Cloudflare R2 媒体库',
  'nav.settings': '系统与集成设置',
  'nav.logout': '退出登录',
  'nav.live_site': '访问外贸官网',
  'nav.control_center': '外贸运营后台',

  // Dashboard
  'dashboard.title': '外贸运营与增长控制台',
  'dashboard.desc': '集中处理海外工程询盘、样品寄送、产品规格书及 Google SEO / AI 搜索索引状态。',
  'dashboard.btn_ai': '启动 AI SEO 任务',
  'dashboard.btn_new_product': '新增产品 / 规格书',
  'dashboard.stat_inquiries': '海外询盘与寄样',
  'dashboard.stat_unread': '条待跟进',
  'dashboard.stat_products': '已上架产品 SKU',
  'dashboard.stat_articles': '技术白皮书与案例',
  'dashboard.stat_ai_tasks': 'AI SEO 自动任务',
  'dashboard.stat_subscribers': 'EDM 海外买家库',
  'dashboard.recent_rfq': '最新海外买家询盘与寄样',
  'dashboard.view_all_rfq': '进入完整 CRM',
  'dashboard.quick_actions': '高频快捷操作',
  'dashboard.no_rfq': '暂无新询盘，海外买家提交报价或寄样申请后将在此实时显示。',

  // Settings
  'settings.title': '系统设置与集成配置',
  'settings.desc': '统一配置 Google TKD、GEO 规则、Cloudflare R2 图床、AI 大模型及企业 SMTP 邮箱。',
  'settings.save': '保存全部配置',
  'settings.saved_success': '系统配置已保存并立即生效！',
  'settings.tab_seo': 'Google SEO & GEO',
  'settings.tab_verification': '站点验证与统计代码',
  'settings.tab_company': '企业信息与联系方式',
  'settings.tab_r2': 'Cloudflare R2 图床',
  'settings.tab_ai': 'AI 大模型配置',
  'settings.tab_smtp': 'SMTP 邮件与通知',
  'settings.tab_turnstile': 'Turnstile 人机验证',
  'settings.tab_social': '社媒账号链接',
  'settings.tab_security': '修改管理员密码',

  // Common
  'common.search': '搜索...',
  'common.status': '状态',
  'common.actions': '操作',
  'common.edit': '编辑',
  'common.delete': '删除',
  'common.create': '新建',
  'common.save': '保存',
  'common.cancel': '取消',
  'common.loading': '加载中...',
};

const AdminI18nContext = createContext<AdminI18nContextType>({
  lang: 'zh',
  setLang: () => {},
  t: (key: string) => zhTranslations[key] || key,
});

export function AdminI18nProvider({ children }: { children: React.ReactNode }) {
  const t = (key: string) => zhTranslations[key] || key;

  return (
    <AdminI18nContext.Provider value={{ lang: 'zh', setLang: () => {}, t }}>
      {children}
    </AdminI18nContext.Provider>
  );
}

export function useAdminI18n() {
  return useContext(AdminI18nContext);
}
