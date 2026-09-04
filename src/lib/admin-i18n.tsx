'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';

export type AdminLang = 'zh' | 'en';

interface AdminI18nContextType {
  lang: AdminLang;
  setLang: (lang: AdminLang) => void;
  t: (key: string) => string;
}

const translations: Record<AdminLang, Record<string, string>> = {
  zh: {
    // Sidebar
    'nav.dashboard': '概览看板',
    'nav.inquiries': '询盘与报价 (RFQ)',
    'nav.products': '产品矩阵管理',
    'nav.categories': '分类与应用管理',
    'nav.articles': '技术白皮书与新闻',
    'nav.banners': '焦点图与轮播',
    'nav.ai_seo': 'AI SEO 自动发文',
    'nav.leads': '主动营销与潜客',
    'nav.email_marketing': 'EDM 邮件营销',
    'nav.media': 'Cloudflare R2 媒体库',
    'nav.settings': '系统与集成设置',
    'nav.logout': '退出登录',
    'nav.live_site': '访问前台网站',
    'nav.control_center': '外贸控制中枢',

    // Dashboard
    'dashboard.title': '外贸运营管理总览',
    'dashboard.desc': '实时掌控海外买家 RFQ 询盘、AI SEO 内容自动生成动态与产品矩阵数据。',
    'dashboard.btn_ai': '启动 AI SEO 发文',
    'dashboard.btn_new_product': '发布新产品',
    'dashboard.stat_inquiries': '总询盘量 (RFQs)',
    'dashboard.stat_unread': '待处理跟进',
    'dashboard.stat_products': '在线产品数',
    'dashboard.stat_articles': '技术白皮书 / SEO 文章',
    'dashboard.stat_ai_tasks': 'AI SEO 定时循环任务',
    'dashboard.stat_subscribers': 'EDM 邮件订阅买家',
    'dashboard.recent_rfq': '最新海外买家询盘 (RFQ)',
    'dashboard.view_all_rfq': '查看全部询盘',
    'dashboard.quick_actions': '常用快捷操作',
    'dashboard.no_rfq': '暂无新询盘，海外买家提交询盘后将在此实时显示。',

    // Settings
    'settings.title': '系统设置与集成矩阵',
    'settings.desc': '配置 Google TKD、GEO 规则、Cloudflare R2 密钥、OpenAI 大模型及企业 SMTP 邮箱。',
    'settings.save': '保存所有配置',
    'settings.saved_success': '设置已成功保存并刷新系统缓存！',
    'settings.tab_seo': 'Google SEO & GEO',
    'settings.tab_verification': '站点所有权验证与代码标签',
    'settings.tab_company': '企业资质与联系方式',
    'settings.tab_r2': 'Cloudflare R2 存储桶',
    'settings.tab_ai': 'AI 大模型集成 (OpenAI兼容)',
    'settings.tab_smtp': 'SMTP 邮件与询盘提醒',
    'settings.tab_turnstile': 'Cloudflare Turnstile 人机验证',
    'settings.tab_social': '全球社媒矩阵',
    'settings.tab_security': '管理员密码修改',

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
  },
  en: {
    // Sidebar
    'nav.dashboard': 'Dashboard',
    'nav.inquiries': 'Inquiries / RFQ',
    'nav.products': 'Product Catalog',
    'nav.categories': 'Categories & Uses',
    'nav.articles': 'Whitepapers & News',
    'nav.banners': 'Hero Banners',
    'nav.ai_seo': 'AI SEO Automation',
    'nav.leads': 'Active Leads Hunter',
    'nav.email_marketing': 'Email Marketing',
    'nav.media': 'Cloudflare R2 Media',
    'nav.settings': 'System Settings',
    'nav.logout': 'Sign Out',
    'nav.live_site': 'View Live Website',
    'nav.control_center': 'Control Center',

    // Dashboard
    'dashboard.title': 'Executive Operations Dashboard',
    'dashboard.desc': 'Real-time overview of international RFQ inquiries, AI SEO content generation, and product catalog.',
    'dashboard.btn_ai': 'Trigger AI SEO',
    'dashboard.btn_new_product': 'New Product',
    'dashboard.stat_inquiries': 'Total Inquiries (RFQs)',
    'dashboard.stat_unread': 'Pending Follow-up',
    'dashboard.stat_products': 'Active Products',
    'dashboard.stat_articles': 'Whitepapers & Articles',
    'dashboard.stat_ai_tasks': 'AI SEO Cron Tasks',
    'dashboard.stat_subscribers': 'Newsletter Subscribers',
    'dashboard.recent_rfq': 'Recent Overseas RFQ Inquiries',
    'dashboard.view_all_rfq': 'View All RFQs',
    'dashboard.quick_actions': 'Quick Shortcuts',
    'dashboard.no_rfq': 'No inquiries found. Overseas buyer submissions will appear here in real-time.',

    // Settings
    'settings.title': 'System Settings & Integration Matrix',
    'settings.desc': 'Configure Google TKD, GEO parameters, Cloudflare R2 credentials, OpenAI models, and SMTP mailer.',
    'settings.save': 'Save All Settings',
    'settings.saved_success': 'Settings saved successfully and cache refreshed!',
    'settings.tab_seo': 'Google SEO & GEO',
    'settings.tab_verification': 'Site Verification & Tags',
    'settings.tab_company': 'Company & Contact',
    'settings.tab_r2': 'Cloudflare R2 Storage',
    'settings.tab_ai': 'AI Engine Integration',
    'settings.tab_smtp': 'SMTP Mailer Config',
    'settings.tab_turnstile': 'Cloudflare Turnstile',
    'settings.tab_social': 'Social Matrix',
    'settings.tab_security': 'Admin Password',

    // Common
    'common.search': 'Search...',
    'common.status': 'Status',
    'common.actions': 'Actions',
    'common.edit': 'Edit',
    'common.delete': 'Delete',
    'common.create': 'Create',
    'common.save': 'Save',
    'common.cancel': 'Cancel',
    'common.loading': 'Loading...',
  },
};

const AdminI18nContext = createContext<AdminI18nContextType>({
  lang: 'zh',
  setLang: () => {},
  t: (key: string) => key,
});

export function AdminI18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<AdminLang>('zh');

  useEffect(() => {
    const saved = localStorage.getItem('armor_admin_lang') as AdminLang | null;
    if (saved === 'zh' || saved === 'en') {
      setLangState(saved);
    }
  }, []);

  const setLang = (newLang: AdminLang) => {
    setLangState(newLang);
    localStorage.setItem('armor_admin_lang', newLang);
  };

  const t = (key: string) => {
    return translations[lang]?.[key] || translations['en']?.[key] || key;
  };

  return (
    <AdminI18nContext.Provider value={{ lang, setLang, t }}>
      {children}
    </AdminI18nContext.Provider>
  );
}

export function useAdminI18n() {
  return useContext(AdminI18nContext);
}
