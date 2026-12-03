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
  Search,
} from 'lucide-react';
import Logo from '@/components/Logo';
import { AdminI18nProvider } from '@/lib/admin-i18n';

interface NavGroup {
  group: string;
  items: Array<{
    name: string;
    href: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string;
  }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    group: '核心概览',
    items: [{ name: '运营总览', href: '/admin', icon: LayoutDashboard }],
  },
  {
    group: '客户与商机',
    items: [
      { name: '询盘与寄样 CRM', href: '/admin/inquiries', icon: Inbox },
      { name: '主动获客雷达', href: '/admin/leads', icon: Crosshair },
      { name: '邮件营销 EDM', href: '/admin/email-marketing', icon: Mail },
    ],
  },
  {
    group: '产品与资料',
    items: [
      { name: '产品与规格书管理', href: '/admin/products', icon: Package },
      { name: '应用分类管理', href: '/admin/categories', icon: Layers },
      { name: '技术白皮书与案例', href: '/admin/articles', icon: FileText },
      { name: '首页横幅管理', href: '/admin/banners', icon: ImageIcon },
    ],
  },
  {
    group: '增长与系统',
    items: [
      { name: 'AI SEO / GEO 自动化', href: '/admin/ai-seo', icon: Sparkles, badge: 'AI' },
      { name: 'Cloudflare R2 媒体库', href: '/admin/media', icon: HardDrive },
      { name: '系统与集成设置', href: '/admin/settings', icon: Settings },
    ],
  },
];

const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

function AdminLayoutInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [quickQuery, setQuickQuery] = useState('');
  const [user, setUser] = useState<{ username: string; name: string } | null>(null);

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

  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/admin/login');
  };

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickQuery.trim()) return;
    router.push(`/admin/products?search=${encodeURIComponent(quickQuery.trim())}`);
  };

  if (isLoginPage) {
    return <>{children}</>;
  }

  const currentNavItem =
    ALL_NAV_ITEMS.find(
      (item) => pathname === item.href || (item.href !== '/admin' && pathname.startsWith(item.href))
    ) || ALL_NAV_ITEMS[0];

  const renderSidebarNav = () => (
    <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
      {NAV_GROUPS.map((group) => (
        <div key={group.group} className="space-y-1">
          <div className="px-3 pb-1 text-[10px] font-mono uppercase tracking-wider font-semibold text-graphite">
            {group.group}
          </div>
          {group.items.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== '/admin' && pathname.startsWith(item.href));
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative flex items-center justify-between px-3 py-2 rounded text-xs transition ${
                  isActive
                    ? 'bg-terracotta-wash text-ink font-bold'
                    : 'text-graphite font-semibold hover:text-ink hover:bg-stonebg'
                }`}
              >
                {isActive && (
                  <span className="absolute left-0 top-1 bottom-1 w-[3px] bg-terracotta rounded-r" />
                )}
                <div className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`w-4 h-4 flex-shrink-0 ${
                      isActive ? 'text-terracotta' : 'text-graphite'
                    }`}
                  />
                  <span className="truncate">{item.name}</span>
                </div>
                {item.badge && (
                  <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-wash border border-rule text-terracotta font-semibold">
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );

  return (
    <div className="admin-v2-shell min-h-screen bg-stonebg text-ink flex">
      {/* Desktop Fixed Left Sidebar (240px) */}
      <aside className="hidden lg:flex w-[240px] flex-col bg-surface border-r border-rule flex-shrink-0 sticky top-0 h-screen">
        {/* Brand Header */}
        <div className="h-[60px] px-4 border-b border-rule flex items-center">
          <Link href="/admin" className="block">
            <Logo size="sm" theme="light" subtitle="外贸运营后台" />
          </Link>
        </div>

        {renderSidebarNav()}

        {/* Admin User Footer */}
        <div className="p-3 border-t border-rule bg-stonebg/50 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded bg-ink text-white font-mono text-xs font-bold flex items-center justify-center flex-shrink-0 keep-white">
              {(user?.name || 'AD').slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-ink truncate">
                {user?.name || '外贸管理员'}
              </div>
              <div className="font-mono text-[10px] text-graphite truncate">
                @{user?.username || 'admin'}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title="退出登录"
            className="p-1.5 text-graphite hover:text-red-700 hover:bg-red-50 rounded transition"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* Mobile Drawer Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-ink/50"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative w-[260px] max-w-[85vw] bg-surface border-r border-rule flex flex-col h-full z-10">
            <div className="h-[60px] px-4 border-b border-rule flex items-center justify-between">
              <Logo size="sm" theme="light" subtitle="外贸运营后台" />
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="p-1.5 text-graphite hover:text-ink border border-rule rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {renderSidebarNav()}
            <div className="p-3 border-t border-rule flex items-center justify-between">
              <span className="text-xs font-semibold text-ink">
                {user?.name || '外贸管理员'}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 text-xs text-red-700 font-semibold px-2.5 py-1.5 rounded bg-red-50"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>退出</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Sticky 60px Pure Chinese Top Command Bar */}
        <header className="sticky top-0 z-40 h-[60px] bg-surface border-b border-rule px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 text-ink border border-rule rounded bg-stonebg"
              aria-label="打开菜单"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-xs text-graphite hidden sm:inline">管理后台 /</span>
              <span className="font-display text-sm font-bold text-ink truncate">
                {currentNavItem.name}
              </span>
              <span className="hidden md:inline-flex items-center gap-1.5 ml-2 px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                系统运行正常
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <form onSubmit={handleQuickSearch} className="hidden md:block relative w-64">
              <Search className="w-3.5 h-3.5 text-graphite absolute left-3 top-2.5" />
              <input
                type="text"
                value={quickQuery}
                onChange={(e) => setQuickQuery(e.target.value)}
                placeholder="快速搜索产品 SKU 或关键词..."
                className="w-full bg-stonebg border border-rule rounded pl-8 pr-3 py-1.5 text-xs text-ink placeholder-stone-400 focus:outline-none focus:border-terracotta"
              />
            </form>

            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-surface hover:bg-stonebg text-ink border border-rule hover:border-ink rounded text-xs font-semibold transition"
            >
              <ExternalLink className="w-3.5 h-3.5 text-terracotta" />
              <span className="hidden sm:inline">访问外贸官网</span>
            </a>
          </div>
        </header>

        {/* Main Workspace Container */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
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
