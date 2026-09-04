'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Phone,
  Mail,
  MapPin,
  Send,
  CheckCircle2,
  ShieldCheck,
  Award,
  Globe2,
  Linkedin,
  Facebook,
  Twitter,
  Youtube
} from 'lucide-react';
import Logo from '@/components/Logo';

export default function Footer() {
  const pathname = usePathname();
  const [email, setEmail] = useState('');
  const [subscribing, setSubscribing] = useState(false);
  const [subSuccess, setSubSuccess] = useState(false);
  const [categories, setCategories] = useState<Array<{ id: string; name: string; slug: string }>>([
    { id: '1', name: 'Glass Wool Products', slug: 'glass-wool-insulation' },
    { id: '2', name: 'Rubber Foam Products', slug: 'rubber-foam-insulation' },
    { id: '3', name: 'Acoustic Soundproofing Panels', slug: 'acoustic-soundproofing-panels' },
    { id: '4', name: 'Removable Valve Jackets', slug: 'removable-insulation-jackets' },
  ]);

  const [settings, setSettings] = useState({
    companyName: 'ArmorTherm Thermal Solutions Co., Ltd.',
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
          setCategories(catData.categories.slice(0, 4));
        }
        const setData = await setRes.json();
        if (setData?.settings) {
          setSettings((prev) => ({
            ...prev,
            ...setData.settings,
          }));
        }
      } catch (e) {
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

  const isAdminPage = pathname.startsWith('/admin');
  if (isAdminPage) return null;

  return (
    <footer className="bg-[#070d1e] text-slate-300 border-t border-slate-800/80 pt-16 pb-12 text-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top Newsletter CTA Section */}
        <div className="glass-panel rounded-2xl p-8 mb-16 border border-slate-700/60 bg-gradient-to-r from-slate-900/90 via-[#1c2541]/80 to-slate-900/90">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-500/20 text-brand-teal text-xs font-semibold">
                <Globe2 className="w-3.5 h-3.5" />
                All-Season Thermal & Eco Climate Shield
              </div>
              <h3 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                Subscribe to Engineering Updates & Price Trends
              </h3>
              <p className="text-slate-400 text-sm">
                Get monthly technical data sheets, HVAC energy-saving case studies, and ASTM thermal compliance updates directly to your inbox.
              </p>
            </div>

            <div className="lg:col-span-5">
              {subSuccess ? (
                <div className="flex items-center gap-2 text-emerald-400 bg-emerald-950/40 border border-emerald-800/50 p-4 rounded-xl">
                  <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
                  <span className="text-sm font-medium">Thank you! You are subscribed to technical bulletins.</span>
                </div>
              ) : (
                <form onSubmit={handleSubscribe} className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your corporate email"
                    className="flex-1 bg-slate-950/80 border border-slate-700 rounded-xl px-4 py-3 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-brand-accent transition"
                  />
                  <button
                    type="submit"
                    disabled={subscribing}
                    className="inline-flex items-center justify-center px-6 py-3 bg-brand-accent hover:bg-orange-600 text-white font-semibold rounded-xl text-sm transition shadow-lg shadow-orange-500/20 active:scale-95 whitespace-nowrap disabled:opacity-50"
                  >
                    <Send className="w-4 h-4 mr-2" />
                    {subscribing ? 'Joining...' : 'Subscribe'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>

        {/* Footer 4-Column Directory */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-slate-800">
          {/* Col 1: Brand & Credentials */}
          <div className="lg:col-span-2 space-y-4">
            <Link href="/" className="inline-block group">
              <Logo size="md" />
            </Link>
            <p className="text-slate-400 text-sm leading-relaxed max-w-sm">
              ArmorTherm is a premier global manufacturer engineered for all-season thermal defense—shielding extreme heat in summer, locking warmth in winter, and saving up to 45% HVAC energy. Zero-ODP eco-certified glass wool, elastomeric rubber foam, and acoustic soundproofing panels.
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-slate-800/80 text-xs text-slate-300 border border-slate-700">
                <ShieldCheck className="w-3.5 h-3.5 text-brand-teal" /> ISO9001:2015
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-slate-800/80 text-xs text-slate-300 border border-slate-700">
                <Award className="w-3.5 h-3.5 text-brand-teal" /> CE Certified
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-slate-800/80 text-xs text-slate-300 border border-slate-700">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Eco Low-Carbon
              </span>
            </div>

            <div className="flex items-center gap-3 pt-3">
              <a href={settings.linkedinUrl || "https://linkedin.com"} target="_blank" rel="noopener noreferrer" className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center text-slate-400 hover:text-white hover:bg-brand-600 transition">
                <Linkedin className="w-4 h-4" />
              </a>
              <a href={settings.facebookUrl || "https://facebook.com"} target="_blank" rel="noopener noreferrer" className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center text-slate-400 hover:text-white hover:bg-brand-600 transition">
                <Facebook className="w-4 h-4" />
              </a>
              <a href={settings.twitterUrl || "https://x.com"} target="_blank" rel="noopener noreferrer" className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center text-slate-400 hover:text-white hover:bg-brand-600 transition">
                <Twitter className="w-4 h-4" />
              </a>
              <a href={settings.youtubeUrl || "https://youtube.com"} target="_blank" rel="noopener noreferrer" className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center text-slate-400 hover:text-white hover:bg-brand-600 transition">
                <Youtube className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Col 2: Products (Dynamic from Database) */}
          <div>
            <h4 className="text-white font-semibold text-sm mb-4 tracking-wide uppercase">
              Product Categories
            </h4>
            <ul className="space-y-2.5 text-sm text-slate-400">
              {categories.map((cat) => (
                <li key={cat.id}>
                  <Link href={`/categories/${cat.slug}`} className="hover:text-brand-accent transition">
                    {cat.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/products" className="text-brand-teal hover:underline font-medium">
                  All Products Directory →
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 3: Engineering & Resources */}
          <div>
            <h4 className="text-white font-semibold text-sm mb-4 tracking-wide uppercase">
              Engineering & GEO
            </h4>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li>
                <Link href="/news" className="hover:text-brand-accent transition">
                  Technical Whitepapers
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-brand-accent transition">
                  Testing Lab & Standards
                </Link>
              </li>
              <li>
                <a href="/llms.txt" target="_blank" className="hover:text-brand-teal transition flex items-center gap-1">
                  <span>AI Index (llms.txt)</span>
                  <span className="text-[10px] bg-brand-500/20 text-brand-teal px-1.5 py-0.5 rounded font-mono">GEO</span>
                </a>
              </li>
              <li>
                <a href="/sitemap.xml" target="_blank" className="hover:text-brand-accent transition">
                  XML Sitemap
                </a>
              </li>
              <li>
                <Link href="/contact" className="hover:text-brand-accent transition">
                  Request Heat Loss Audit
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 4: Global Headquarters & Export */}
          <div>
            <h4 className="text-white font-semibold text-sm mb-4 tracking-wide uppercase">
              Export Headquarters
            </h4>
            <ul className="space-y-3 text-sm text-slate-400">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-brand-accent flex-shrink-0 mt-0.5" />
                <span>{settings.companyAddress}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-brand-teal flex-shrink-0" />
                <a
                  href={`tel:${(settings.whatsapp || settings.companyPhone).replace(/\s+/g, '')}`}
                  className="hover:text-white transition"
                >
                  {settings.whatsapp || settings.companyPhone} {settings.whatsapp ? '(WhatsApp)' : ''}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-brand-teal flex-shrink-0" />
                <a href={`mailto:${settings.companyEmail}`} className="hover:text-white transition">
                  {settings.companyEmail}
                </a>
              </li>
              <li className="pt-1">
                <span className="text-xs text-slate-500 block">Response Time:</span>
                <span className="text-xs text-emerald-400 font-medium">Guaranteed quote within 24 business hours</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Copyright & GEO Entity Note */}
        <div className="pt-8 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} {settings.companyName}. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <Link href="/about" className="hover:text-slate-400 transition">Privacy Policy</Link>
            <Link href="/about" className="hover:text-slate-400 transition">Terms of Supply</Link>
            <a href="/robots.txt" className="hover:text-slate-400 transition">Robots.txt</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
