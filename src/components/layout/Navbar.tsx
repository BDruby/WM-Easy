'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Phone,
  Mail,
  Menu,
  X,
  ChevronDown,
  ShieldCheck,
  Send,
  Layers,
} from 'lucide-react';
import InquiryModal from '@/components/InquiryModal';
import Logo from '@/components/Logo';
import ThemeToggle from '@/components/ThemeToggle';
import GoogleTranslator from '@/components/GoogleTranslator';

export default function Navbar() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [settings, setSettings] = useState({
    companyPhone: '+86 138 0000 8888',
    whatsapp: '+86 138 0000 8888',
    companyEmail: 'info@armortherm.com',
  });

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Fetch settings dynamically
  useEffect(() => {
    const loadSettings = async () => {
      try {
        const res = await fetch('/api/settings');
        const data = await res.json();
        if (data?.settings) {
          setSettings({
            companyPhone: data.settings.companyPhone || '+86 138 0000 8888',
            whatsapp: data.settings.whatsapp || data.settings.companyPhone || '+86 138 0000 8888',
            companyEmail: data.settings.companyEmail || 'info@armortherm.com',
          });
        }
      } catch (e) {
        // Fallback to default state
      }
    };
    loadSettings();
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  const navLinks = [
    { name: 'Home', href: '/' },
    {
      name: 'Products & Solutions',
      href: '/products',
      dropdown: [
        { name: 'Glass Wool Products', href: '/categories/glass-wool-insulation', desc: 'Blankets, boards & pipe shells for building walls & HVAC ducts (Class A1)' },
        { name: 'Rubber Foam Products', href: '/categories/rubber-foam-insulation', desc: 'Closed-cell elastomeric sheets & tubes for AC piping (Class 0)' },
        { name: 'Acoustic Soundproofing Panels', href: '/categories/acoustic-soundproofing-panels', desc: 'Fabric-wrapped sound absorber panels for studios & theaters (NRC 0.95+)' },
        { name: 'Removable Jackets & Accessories', href: '/categories/removable-insulation-jackets', desc: 'Tailored valve/flange blankets & high-temp fiberglass accessories' },
      ],
    },
    { name: 'Tech Insights & Whitepapers', href: '/news' },
    { name: 'About ArmorTherm', href: '/about' },
    { name: 'Contact & Global Export', href: '/contact' },
  ];

  const isAdminPage = pathname.startsWith('/admin');
  if (isAdminPage) return null;

  const displayPhone = settings.whatsapp || settings.companyPhone;

  return (
    <>
      <header className="sticky top-0 z-50 w-full transition-all duration-300">
        {/* Top bar info */}
        <div className="bg-[#070d1e] text-slate-400 text-xs py-1.5 px-4 border-b border-slate-800/80">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-6">
              <span className="flex items-center gap-1.5 text-slate-300 font-medium">
                <ShieldCheck className="w-3.5 h-3.5 text-brand-teal" />
                ISO9001:2015 & CE Certified High-Temp Insulation Manufacturer
              </span>
              <a
                href={`tel:${displayPhone.replace(/\s+/g, '')}`}
                className="hidden md:flex items-center gap-1.5 hover:text-white transition"
              >
                <Phone className="w-3.5 h-3.5 text-brand-500" />
                {displayPhone} {settings.whatsapp ? '(WhatsApp)' : ''}
              </a>
              <a
                href={`mailto:${settings.companyEmail}`}
                className="hidden lg:flex items-center gap-1.5 hover:text-white transition"
              >
                <Mail className="w-3.5 h-3.5 text-brand-500" />
                {settings.companyEmail}
              </a>
            </div>

            {/* Right Tools: Multilingual + Theme Toggle + Admin */}
            <div className="flex items-center gap-2.5">
              <GoogleTranslator />
              <ThemeToggle />
              <Link
                href="/admin/login"
                className="text-slate-400 hover:text-slate-200 text-xs px-2 py-1 rounded hover:bg-slate-800 transition"
              >
                Admin
              </Link>
            </div>
          </div>
        </div>

        {/* Main Navbar */}
        <div className={`glass-header transition-all duration-300 ${isScrolled ? 'py-2.5 shadow-2xl' : 'py-3.5'}`}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
            {/* Precision Shield Brand Logo */}
            <Link href="/" className="group flex items-center">
              <Logo size="md" />
            </Link>

            {/* Desktop Navigation */}
            <nav className="hidden lg:flex items-center gap-1">
              {navLinks.map((link) => {
                const isActive = pathname === link.href;
                if (link.dropdown) {
                  return (
                    <div key={link.name} className="relative group">
                      <Link
                        href={link.href}
                        className={`flex items-center gap-1 px-3.5 py-2 rounded-lg text-sm font-semibold transition ${
                          isActive
                            ? 'text-brand-accent bg-slate-100 dark:bg-slate-800/60'
                            : 'text-slate-700 dark:text-slate-200 hover:text-brand-accent hover:bg-slate-100 dark:hover:bg-slate-800/40'
                        }`}
                      >
                        {link.name}
                        <ChevronDown className="w-3.5 h-3.5 text-slate-400 group-hover:rotate-180 transition duration-200" />
                      </Link>

                      {/* Dropdown menu */}
                      <div className="absolute top-full left-0 w-84 pt-2 opacity-0 translate-y-2 pointer-events-none group-hover:opacity-100 group-hover:translate-y-0 group-hover:pointer-events-auto transition-all duration-200 z-50">
                        <div className="glass-panel p-3 rounded-2xl shadow-2xl space-y-1">
                          {link.dropdown.map((sub) => (
                            <Link
                              key={sub.name}
                              href={sub.href}
                              className="block p-2.5 rounded-xl hover:bg-brand-500/10 dark:hover:bg-brand-500/20 transition group/sub"
                            >
                              <div className="text-sm font-semibold text-slate-900 dark:text-white group-hover/sub:text-brand-accent flex items-center gap-1.5">
                                <Layers className="w-4 h-4 text-brand-accent" />
                                {sub.name}
                              </div>
                              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">{sub.desc}</div>
                            </Link>
                          ))}
                          <div className="border-t border-slate-200 dark:border-slate-700/60 pt-2 mt-2">
                            <Link
                              href="/products"
                              className="text-xs font-bold text-brand-teal hover:underline flex items-center justify-between px-2 py-1"
                            >
                              <span>View Full Engineered Products</span>
                              <span>→</span>
                            </Link>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                }

                return (
                  <Link
                    key={link.name}
                    href={link.href}
                    className={`px-3.5 py-2 rounded-lg text-sm font-semibold transition ${
                      isActive
                        ? 'text-brand-accent bg-slate-100 dark:bg-slate-800/60'
                        : 'text-slate-700 dark:text-slate-200 hover:text-brand-accent hover:bg-slate-100 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    {link.name}
                  </Link>
                );
              })}
            </nav>

            {/* Quick RFQ CTA Button */}
            <div className="hidden sm:flex items-center gap-3">
              <button
                onClick={() => setInquiryOpen(true)}
                className="relative inline-flex items-center justify-center px-5 py-2.5 text-sm font-bold text-white transition-all bg-gradient-to-r from-brand-accent to-orange-600 rounded-xl shadow-lg shadow-orange-500/25 hover:from-orange-500 hover:to-orange-700 hover:shadow-orange-500/40 active:scale-95 glow-accent"
              >
                <Send className="w-4 h-4 mr-2" />
                Request Factory RFQ
              </button>
            </div>

            {/* Mobile Hamburger toggle */}
            <div className="flex lg:hidden items-center gap-2">
              <button
                onClick={() => setInquiryOpen(true)}
                className="bg-brand-accent text-white px-3 py-1.5 rounded-lg text-xs font-bold sm:hidden glow-accent"
              >
                RFQ
              </button>
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-2 text-slate-300 dark:text-slate-300 light:text-slate-700 hover:bg-slate-800 dark:hover:bg-slate-800 light:hover:bg-slate-100 rounded-lg transition"
                aria-label="Toggle menu"
              >
                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden glass-panel border-b border-slate-700 px-4 pt-3 pb-6 space-y-3 animate-in slide-in-from-top-2 duration-200">
            <nav className="space-y-1">
              {navLinks.map((link) => (
                <div key={link.name}>
                  <Link
                    href={link.href}
                    className="block px-3 py-2 rounded-md text-base font-semibold text-slate-200 dark:text-slate-200 light:text-slate-800 hover:text-brand-accent hover:bg-slate-800/40 transition"
                  >
                    {link.name}
                  </Link>
                  {link.dropdown && (
                    <div className="pl-4 space-y-1 border-l-2 border-slate-700 dark:border-slate-700 light:border-slate-300 ml-3 my-1">
                      {link.dropdown.map((sub) => (
                        <Link
                          key={sub.name}
                          href={sub.href}
                          className="block px-3 py-1.5 text-sm text-slate-400 dark:text-slate-400 light:text-slate-600 hover:text-brand-accent rounded"
                        >
                          {sub.name}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </nav>

            <div className="pt-3 border-t border-slate-700/80 dark:border-slate-700/80 light:border-slate-200 flex flex-col gap-2">
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  setInquiryOpen(true);
                }}
                className="w-full py-3 bg-gradient-to-r from-brand-accent to-orange-600 text-white font-bold rounded-xl shadow-lg flex items-center justify-center gap-2 glow-accent"
              >
                <Send className="w-4 h-4" />
                Request Custom Quotation (RFQ)
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Global RFQ / Inquiry Modal */}
      <InquiryModal isOpen={inquiryOpen} onClose={() => setInquiryOpen(false)} />
    </>
  );
}
