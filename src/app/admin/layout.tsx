'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Inbox,
  Package,
  Layers,
  FileText,
  Image as ImageIcon,
  Sparkles,
  Crosshair,
  Mail,
  HardDrive,
  Settings,
  LogOut,
  Menu,
  X,
  ExternalLink,
  Languages,
} from 'lucide-react';
import Logo from '@/components/Logo';
import { AdminI18nProvider, useAdminI18n } from '@/lib/admin-i18n';

function AdminLayoutInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [user, setUser] = useState<{ username: string; name: string } | null>(null);
  const { lang, setLang, t } = useAdminI18n();

  // If on login page, don't show admin sidebar
  const isLoginPage = pathname === '/admin/login';

  useEffect(() => {
    if (isLoginPage) return;

    fetch('/api/auth/me')
      .then((res) => {
        if (!res.ok) {
          router.push('/admin/login');
        } else {
          return res.json();
        }
      })
      .then((data) => {
        if (data?.user) setUser(data.user);
      })
      .catch(() => {
        router.push('/admin/login');
      });
  }, [pathname, isLoginPage, router]);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/admin/login');
  };

  if (isLoginPage) {
    return <>{children}</>;
  }

  const navItems = [
    { key: 'nav.dashboard', defaultName: 'Dashboard', href: '/admin', icon: LayoutDashboard },
    { key: 'nav.inquiries', defaultName: 'Inquiries & RFQ', href: '/admin/inquiries', icon: Inbox },
    { key: 'nav.products', defaultName: 'Products Manager', href: '/admin/products', icon: Package },
    { key: 'nav.categories', defaultName: 'Categories & Uses', href: '/admin/categories', icon: Layers },
    { key: 'nav.articles', defaultName: 'Articles & Whitepapers', href: '/admin/articles', icon: FileText },
    { key: 'nav.banners', defaultName: 'Banners & Hero', href: '/admin/banners', icon: ImageIcon },
    { key: 'nav.ai_seo', defaultName: 'AI SEO Automation', href: '/admin/ai-seo', icon: Sparkles, badge: 'AI' },
    { key: 'nav.leads', defaultName: 'Active Leads Hunter', href: '/admin/leads', icon: Crosshair, badge: 'HOT' },
    { key: 'nav.email_marketing', defaultName: 'Email Marketing', href: '/admin/email-marketing', icon: Mail },
    { key: 'nav.media', defaultName: 'Cloudflare R2 Media', href: '/admin/media', icon: HardDrive },
    { key: 'nav.settings', defaultName: 'System Settings', href: '/admin/settings', icon: Settings },
  ];

  const currentNavItem = navItems.find(
    (item) => pathname === item.href || (item.href !== '/admin' && pathname.startsWith(item.href))
  ) || navItems[0];

  return (
    <div className="min-h-screen bg-[#070d1e] text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 flex-col bg-[#0b132b] border-r border-slate-800 p-4 space-y-6 flex-shrink-0">
        {/* Brand Header */}
        <div className="flex items-center justify-between px-2 pt-2">
          <Link href="/admin" className="flex items-center gap-2">
            <Logo size="sm" showTagline={false} theme="dark" />
          </Link>
        </div>

        {/* Navigation items */}
        <nav className="space-y-1 flex-1">
          {navItems.map((item) => {
            const isActive = pathname === item.href || (item.href !== '/admin' && pathname.startsWith(item.href));
            const Icon = item.icon;
            const label = t(item.key);
            return (
              <Link
                key={item.key}
                href={item.href}
                className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition ${
                  isActive
                    ? 'bg-brand-accent text-white shadow-lg shadow-orange-500/20 glow-accent'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                  <span>{label}</span>
                </div>
                {item.badge && (
                  <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-bold ${
                    isActive ? 'bg-black/30 text-white' : 'bg-brand-500/20 text-brand-teal'
                  }`}>
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* User Card */}
        <div className="pt-4 border-t border-slate-800 flex items-center justify-between px-2">
          <div className="text-xs truncate">
            <span className="text-white font-semibold block truncate">{user?.name || 'Administrator'}</span>
            <span className="text-slate-500 text-[10px]">@{user?.username || 'admin'}</span>
          </div>
          <button
            onClick={handleLogout}
            title={t('nav.logout')}
            className="p-2 text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded-lg transition"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* Main Content Area with Topbar */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Desktop & Mobile Admin Topbar Header */}
        <header className="sticky top-0 z-40 bg-[#0b132b]/95 backdrop-blur-md border-b border-slate-800 px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4">
          {/* Left: Mobile Toggle & Page Title */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 text-slate-400 hover:text-white bg-slate-800/80 rounded-xl"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-400 hidden sm:inline">Admin /</span>
              <span className="text-sm font-extrabold text-white">{t(currentNavItem.key)}</span>
              <span className="inline-flex items-center gap-1.5 ml-2 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                {lang === 'zh' ? '系统正常' : 'Online'}
              </span>
            </div>
          </div>

          {/* Right: Language Switcher + Live Site Button + Profile */}
          <div className="flex items-center gap-2.5 sm:gap-3.5">
            {/* Bilingual Segmented Switcher */}
            <div className="flex items-center bg-slate-900 border border-slate-700/80 rounded-xl p-0.5 shadow-inner">
              <button
                type="button"
                onClick={() => setLang('zh')}
                className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all ${
                  lang === 'zh'
                    ? 'bg-brand-accent text-white shadow-md glow-accent'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                中文
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all ${
                  lang === 'en'
                    ? 'bg-brand-accent text-white shadow-md glow-accent'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                English
              </button>
            </div>

            {/* Visit Live Website Button */}
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white rounded-xl text-xs font-bold border border-slate-700 hover:border-slate-600 transition shadow-sm"
            >
              <ExternalLink className="w-3.5 h-3.5 text-brand-teal" />
              <span className="hidden md:inline">{t('nav.live_site')}</span>
              <span className="md:hidden">{lang === 'zh' ? '官网' : 'Site'}</span>
            </a>

            {/* Quick Logout Button */}
            <button
              onClick={handleLogout}
              title={t('nav.logout')}
              className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-slate-800/80 rounded-xl transition border border-transparent hover:border-slate-700"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Mobile Sidebar Drawer */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-black/80 backdrop-blur-sm"
              onClick={() => setSidebarOpen(false)}
            />
            <div className="relative w-64 bg-[#0b132b] border-r border-slate-800 p-4 space-y-6 flex flex-col justify-between">
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <Logo size="sm" showTagline={false} theme="dark" />
                  <button
                    onClick={() => setSidebarOpen(false)}
                    className="p-1 text-slate-400 hover:text-white"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <nav className="space-y-1">
                  {navItems.map((item) => {
                    const isActive = pathname === item.href || (item.href !== '/admin' && pathname.startsWith(item.href));
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.key}
                        href={item.href}
                        onClick={() => setSidebarOpen(false)}
                        className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold ${
                          isActive
                            ? 'bg-brand-accent text-white'
                            : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        <span>{t(item.key)}</span>
                      </Link>
                    );
                  })}
                </nav>
              </div>

              <div className="pt-4 border-t border-slate-800 flex items-center justify-between">
                <div className="text-xs">
                  <span className="text-white font-semibold block">{user?.name}</span>
                  <span className="text-slate-500 text-[10px]">@{user?.username}</span>
                </div>
                <button
                  onClick={handleLogout}
                  className="p-2 text-slate-400 hover:text-red-400"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Page Children Container */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AdminI18nProvider>
      <AdminLayoutInner>{children}</AdminLayoutInner>
    </AdminI18nProvider>
  );
}
