'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Phone,
  Mail,
  MapPin,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  Linkedin,
  Facebook,
  Twitter,
  Youtube,
} from 'lucide-react';
import Logo from '@/components/Logo';

export default function Footer() {
  const pathname = usePathname();
  const [email, setEmail] = useState('');
  const [subscribing, setSubscribing] = useState(false);
  const [subSuccess, setSubSuccess] = useState(false);
  const [categories, setCategories] = useState<Array<{ id: string; name: string; slug: string }>>([
    { id: '1', name: 'Glass Wool Insulation', slug: 'glass-wool-insulation' },
    { id: '2', name: 'Closed-Cell Rubber Foam', slug: 'rubber-foam-insulation' },
    { id: '3', name: 'Basalt Rock Wool Insulation', slug: 'rock-wool-insulation' },
    { id: '4', name: 'XPS Insulation Board', slug: 'xps-insulation-board' },
    { id: '5', name: 'Acoustic Soundproofing Panels', slug: 'acoustic-soundproofing-panels' },
    { id: '6', name: 'Removable Valve Jackets', slug: 'removable-insulation-jackets' },
  ]);

  const [settings, setSettings] = useState({
    companyName: 'ArmorTherm Insulation Co., Ltd.',
    companyAddress: 'Industrial High-Tech Park, Export Processing Zone',
    companyPhone: '+86 138 0000 8888',
    whatsapp: '+86 138 0000 8888',
    companyEmail: 'info@armortherm.com',
    linkedinUrl: 'https://linkedin.com',
    facebookUrl: 'https://facebook.com',
    twitterUrl: 'https://x.com',
    youtubeUrl: 'https://youtube.com',
  });

  useEffect(() => {
    const loadData = async () => {
      try {
        const [catRes, setRes] = await Promise.all([
          fetch('/api/categories'),
          fetch('/api/settings'),
        ]);
        const catData = await catRes.json();
        if (catData?.categories && catData.categories.length > 0) {
          const coreSlugs = new Set([
            'glass-wool-insulation',
            'rubber-foam-insulation',
            'rock-wool-insulation',
            'xps-insulation-board',
            'acoustic-soundproofing-panels',
            'removable-insulation-jackets',
          ]);
          const coreCats = catData.categories.filter((c: any) => coreSlugs.has(c.slug));
          setCategories(coreCats.length >= 6 ? coreCats.slice(0, 6) : catData.categories.slice(0, 6));
        }
        const setData = await setRes.json();
        if (setData?.settings) {
          setSettings((prev) => ({
            ...prev,
            ...setData.settings,
          }));
        }
      } catch {
        // Fallback
      }
    };
    loadData();
  }, []);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    setSubscribing(true);
    try {
      const res = await fetch('/api/subscribers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, source: 'footer_newsletter' }),
      });
      if (res.ok) {
        setSubSuccess(true);
        setEmail('');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSubscribing(false);
    }
  };

  if (pathname.startsWith('/admin')) return null;

  return (
    <footer className="bg-ink text-stone-300 border-t border-stone-800">
      {/* Technical Bulletins & Price Index Bar */}
      <div className="border-b border-stone-800">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-1.5">
              <div className="font-mono text-[11px] uppercase tracking-widest text-terracotta font-semibold">
                Specifier Technical Bulletins
              </div>
              <h3 className="font-display text-2xl font-bold text-white tracking-tight">
                Receive ASTM / EN Compliance Updates & Export Freight Reports
              </h3>
              <p className="text-sm text-stone-400 max-w-2xl">
                Monthly technical datasheets, 40HQ container loading optimizations, and industrial energy-saving case studies for engineers and procurement teams.
              </p>
            </div>

            <div className="lg:col-span-5">
              {subSuccess ? (
                <div className="flex items-center gap-2.5 text-emerald-300 bg-emerald-950/50 border border-emerald-800/60 px-4 py-3.5 rounded text-sm">
                  <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                  <span>Subscribed. Technical bulletins will be sent to your inbox.</span>
                </div>
              ) : (
                <form onSubmit={handleSubscribe} className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Corporate email address"
                    className="flex-1 bg-stone-900 border border-stone-700 rounded px-4 py-3 text-sm text-white placeholder-stone-500 focus:outline-none focus:border-terracotta transition"
                  />
                  <button
                    type="submit"
                    disabled={subscribing}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-terracotta hover:bg-terracotta-hover text-white font-semibold rounded text-sm transition whitespace-nowrap disabled:opacity-50"
                  >
                    <span>{subscribing ? 'Joining...' : 'Subscribe'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main 4-Column Enterprise Directory */}
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-stone-800">
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-5">
            <Link href="/" className="inline-block">
              <Logo size="md" theme="dark" />
            </Link>
            <p className="text-sm text-stone-400 leading-relaxed max-w-sm">
              Direct manufacturer of EN 13501-1 Class A1 glass wool, BS 476 Class 0 closed-cell elastomeric rubber foam, high-NRC acoustic panels, and custom removable industrial valve jackets.
            </p>
            <div className="flex flex-wrap gap-2">
              {['ISO 9001:2015', 'CE Certified', 'ASTM C518', 'SGS Ready'].map((badge) => (
                <span
                  key={badge}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-stone-900 border border-stone-800 rounded font-mono text-[11px] text-stone-300"
                >
                  <ShieldCheck className="w-3 h-3 text-terracotta" />
                  {badge}
                </span>
              ))}
            </div>
            <div className="flex items-center gap-2 pt-1">
              {[
                { href: settings.linkedinUrl, icon: Linkedin, label: 'LinkedIn' },
                { href: settings.facebookUrl, icon: Facebook, label: 'Facebook' },
                { href: settings.twitterUrl, icon: Twitter, label: 'X' },
                { href: settings.youtubeUrl, icon: Youtube, label: 'YouTube' },
              ].map((social) => {
                const Icon = social.icon;
                return (
                  <a
                    key={social.label}
                    href={social.href || '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={social.label}
                    className="w-8 h-8 rounded bg-stone-900 border border-stone-800 flex items-center justify-center text-stone-400 hover:text-white hover:border-terracotta hover:bg-terracotta transition"
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </a>
                );
              })}
            </div>
          </div>

          {/* Product Systems */}
          <div className="lg:col-span-3 space-y-4">
            <h4 className="font-mono text-xs uppercase tracking-widest text-stone-400 font-semibold">
              Material Systems
            </h4>
            <ul className="space-y-2.5 text-sm">
              {categories.map((cat) => (
                <li key={cat.id}>
                  <Link
                    href={`/categories/${cat.slug}`}
                    className="text-stone-300 hover:text-white transition"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
              <li className="pt-1">
                <Link
                  href="/products"
                  className="text-terracotta hover:text-white font-semibold inline-flex items-center gap-1 transition"
                >
                  <span>Full Product Catalog</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </li>
            </ul>
          </div>

          {/* Specifier Resources */}
          <div className="lg:col-span-2 space-y-4">
            <h4 className="font-mono text-xs uppercase tracking-widest text-stone-400 font-semibold">
              Engineering Hub
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/#spec-matrix" className="text-stone-300 hover:text-white transition">
                  Material Comparison Matrix
                </Link>
              </li>
              <li>
                <Link href="/#roi-calculator" className="text-stone-300 hover:text-white transition">
                  ASTM ROI Calculator
                </Link>
              </li>
              <li>
                <Link href="/news" className="text-stone-300 hover:text-white transition">
                  Technical Whitepapers
                </Link>
              </li>
              <li>
                <Link href="/about" className="text-stone-300 hover:text-white transition">
                  Factory & Testing Lab
                </Link>
              </li>
              <li>
                <Link href="/llms.txt" className="text-stone-400 hover:text-white transition font-mono text-xs">
                  llms.txt (AI Spec Index)
                </Link>
              </li>
            </ul>
          </div>

          {/* Export Office */}
          <div className="lg:col-span-3 space-y-4">
            <h4 className="font-mono text-xs uppercase tracking-widest text-stone-400 font-semibold">
              Global Export Desk
            </h4>
            <ul className="space-y-3 text-sm text-stone-300">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-terracotta flex-shrink-0 mt-0.5" />
                <span className="text-stone-400 leading-relaxed">{settings.companyAddress}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-terracotta flex-shrink-0" />
                <a
                  href={`tel:${(settings.whatsapp || settings.companyPhone).replace(/\s+/g, '')}`}
                  className="font-mono text-xs hover:text-white transition"
                >
                  {settings.whatsapp || settings.companyPhone} (WhatsApp)
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-terracotta flex-shrink-0" />
                <a
                  href={`mailto:${settings.companyEmail}`}
                  className="font-mono text-xs hover:text-white transition"
                >
                  {settings.companyEmail}
                </a>
              </li>
            </ul>
            <Link
              href="/contact"
              className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-white border border-stone-700 hover:border-terracotta hover:bg-terracotta px-3.5 py-2 rounded transition"
            >
              <span>Schedule Video Factory Audit</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Bottom Copyright & Standards Row */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-stone-500 font-mono">
          <div>
            © {new Date().getFullYear()} {settings.companyName}. All rights reserved.
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <span>EN 13501-1 A1</span>
            <span>BS 476 CLASS 0</span>
            <span>ASTM C518</span>
            <Link href="/sitemap.xml" className="hover:text-stone-300 transition">
              Sitemap
            </Link>
            <Link href="/admin/login" className="hover:text-stone-300 transition">
              Admin Console
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
