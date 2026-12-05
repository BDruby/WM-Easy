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
  ArrowUpRight,
  Video,
  FileText,
  Layers,
} from 'lucide-react';
import InquiryModal from '@/components/InquiryModal';
import Logo from '@/components/Logo';
import GoogleTranslator from '@/components/GoogleTranslator';

export default function Navbar() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const [inquiryMode, setInquiryMode] = useState<'quote' | 'sample' | 'tour'>('quote');
  const [isScrolled, setIsScrolled] = useState(false);
  const [settings, setSettings] = useState({
    companyPhone: '+86 138 0000 8888',
    whatsapp: '+86 138 0000 8888',
    companyEmail: 'info@armortherm.com',
  });

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 12);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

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
      } catch {
        // Keep fallback
      }
    };
    loadSettings();
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  const isAdminPage = pathname.startsWith('/admin');
  if (isAdminPage) return null;

  const openModal = (mode: 'quote' | 'sample' | 'tour') => {
    setInquiryMode(mode);
    setInquiryOpen(true);
    setMobileMenuOpen(false);
  };

  const navLinks = [
    {
      name: 'Systems & Products',
      href: '/products',
      dropdown: [
        {
          name: 'Glass Wool Insulation',
          spec: 'EN 13501-1 CLASS A1',
          href: '/categories/glass-wool-insulation',
          desc: 'High-density boards, blankets & pipe shells for commercial walls & roofs',
        },
        {
          name: 'Closed-Cell Rubber Foam',
          spec: 'BS 476 CLASS 0 · µ ≥ 10,000',
          href: '/categories/rubber-foam-insulation',
          desc: 'Elastomeric sheets, cryogenic tubes & foil rolls for HVAC condensation control',
        },
        {
          name: 'Basalt Rock Wool Insulation',
          spec: '1200°C FIRESTOP · A1',
          href: '/categories/rock-wool-insulation',
          desc: 'Hydrophobic curtain wall fireproof slabs & high-strength roof boards',
        },
        {
          name: 'XPS Insulation Boards',
          spec: 'CLASS B1 · 250–500 kPa',
          href: '/categories/xps-insulation-board',
          desc: 'Double-slotted underfloor heating panels & high-load cold storage sheets',
        },
        {
          name: 'Acoustic Soundproofing Panels',
          spec: 'NRC 0.90–1.00',
          href: '/categories/acoustic-soundproofing-panels',
          desc: 'Fabric-wrapped architectural sound absorbers for studios & auditoriums',
        },
        {
          name: 'Removable Valve Jackets',
          spec: 'UP TO 1000°C',
          href: '/categories/removable-insulation-jackets',
          desc: '3D-tailored industrial steam valve, flange & pump thermal blankets',
        },
      ],
    },
    { name: '40HQ Calculator', href: '/tools/container-calculator' },
    { name: 'Factory & Lab', href: '/about' },
    { name: 'Technical Library', href: '/news' },
    { name: 'Contact & Export', href: '/contact' },
  ];

  const displayPhone = settings.whatsapp || settings.companyPhone;

  return (
    <>
      <header className="sticky top-0 z-50 w-full">
        {/* Top Verified Factory Utility Strip */}
        <div className="bg-ink text-stone-300 text-[11px] border-b border-stone-800">
          <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 h-9 flex items-center justify-between gap-4">
            <div className="flex items-center gap-5 min-w-0">
              <span className="flex items-center gap-1.5 font-mono uppercase tracking-wider text-stone-200 truncate">
                <ShieldCheck className="w-3.5 h-3.5 text-terracotta flex-shrink-0" />
                <span className="truncate">DIRECT EXPORT FACTORY · ISO 9001:2015 · CE · EN 13501-1 A1 · ASTM C518</span>
              </span>
              <a
                href={`tel:${displayPhone.replace(/\s+/g, '')}`}
                className="hidden xl:flex items-center gap-1.5 text-stone-300 hover:text-white transition font-mono"
              >
                <Phone className="w-3 h-3 text-terracotta" />
                {displayPhone}
              </a>
              <a
                href={`mailto:${settings.companyEmail}`}
                className="hidden 2xl:flex items-center gap-1.5 text-stone-300 hover:text-white transition font-mono"
              >
                <Mail className="w-3 h-3 text-terracotta" />
                {settings.companyEmail}
              </a>
            </div>

            <div className="flex items-center gap-3 flex-shrink-0">
              <button
                type="button"
                onClick={() => openModal('tour')}
                className="hidden md:inline-flex items-center gap-1.5 text-stone-200 hover:text-white transition font-medium"
              >
                <Video className="w-3.5 h-3.5 text-terracotta" />
                <span>Live Video Factory Tour</span>
              </button>
              <Link
                href="/#spec-matrix"
                className="hidden lg:inline-flex items-center gap-1.5 text-stone-300 hover:text-white transition"
              >
                <FileText className="w-3 h-3 text-stone-400" />
                <span>Ungated TDS</span>
              </Link>
              <span className="hidden md:inline-block h-3.5 w-px bg-stone-700" />
              <GoogleTranslator />
              <Link
                href="/admin/login"
                className="text-stone-400 hover:text-white font-mono text-[11px] transition px-1.5 py-0.5"
              >
                Admin
              </Link>
            </div>
          </div>
        </div>

        {/* Main Architectural Navigation Bar */}
        <div
          className={`bg-surface border-b border-rule transition-shadow duration-200 ${
            isScrolled ? 'shadow-elevated' : ''
          }`}
        >
          <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 h-[72px] flex items-center justify-between gap-4">
            <Link href="/" className="flex-shrink-0">
              <Logo size="md" theme="light" />
            </Link>

            {/* Desktop Nav */}
            <nav className="hidden lg:flex items-center gap-1">
              <Link
                href="/"
                className={`px-3.5 py-2 text-sm font-semibold rounded transition ${
                  pathname === '/'
                    ? 'text-terracotta bg-terracotta-wash'
                    : 'text-ink hover:text-terracotta hover:bg-stonebg'
                }`}
              >
                Overview
              </Link>
              {navLinks.map((link) => {
                const isActive =
                  pathname === link.href ||
                  (link.href === '/products' && pathname.startsWith('/categories'));

                if (link.dropdown) {
                  return (
                    <div key={link.name} className="relative group">
                      <Link
                        href={link.href}
                        className={`flex items-center gap-1 px-3.5 py-2 text-sm font-semibold rounded transition ${
                          isActive
                            ? 'text-terracotta bg-terracotta-wash'
                            : 'text-ink hover:text-terracotta hover:bg-stonebg'
                        }`}
                      >
                        {link.name}
                        <ChevronDown className="w-3.5 h-3.5 text-graphite group-hover:rotate-180 transition-transform duration-200" />
                      </Link>

                      <div className="absolute top-full left-0 w-[440px] pt-2 opacity-0 translate-y-1 pointer-events-none group-hover:opacity-100 group-hover:translate-y-0 group-hover:pointer-events-auto transition-all duration-150 z-50">
                        <div className="bg-surface border border-rule rounded shadow-elevated overflow-hidden">
                          <div className="px-4 py-2.5 bg-wash border-b border-rule flex items-center justify-between">
                            <span className="text-[11px] font-mono uppercase tracking-wider font-semibold text-graphite">
                              Engineered Material Systems
                            </span>
                            <Layers className="w-3.5 h-3.5 text-terracotta" />
                          </div>
                          <div className="divide-y divide-rule">
                            {link.dropdown.map((sub) => (
                              <Link
                                key={sub.name}
                                href={sub.href}
                                className="block px-4 py-3 hover:bg-stonebg transition group/sub"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-sm font-display font-bold text-ink group-hover/sub:text-terracotta transition">
                                    {sub.name}
                                  </span>
                                  <span className="text-[10px] font-mono font-semibold text-terracotta bg-terracotta-wash px-1.5 py-0.5 rounded">
                                    {sub.spec}
                                  </span>
                                </div>
                                <p className="text-xs text-graphite mt-1 leading-relaxed">
                                  {sub.desc}
                                </p>
                              </Link>
                            ))}
                          </div>
                          <div className="px-4 py-2.5 bg-stonebg border-t border-rule flex items-center justify-between">
                            <Link
                              href="/products"
                              className="text-xs font-semibold text-ink hover:text-terracotta transition inline-flex items-center gap-1"
                            >
                              <span>Browse Full Industrial Catalog</span>
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </Link>
                            <Link
                              href="/#spec-matrix"
                              className="text-xs font-mono text-graphite hover:text-terracotta transition"
                            >
                              Compare Specs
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
                    className={`px-3.5 py-2 text-sm font-semibold rounded transition ${
                      isActive
                        ? 'text-terracotta bg-terracotta-wash'
                        : 'text-ink hover:text-terracotta hover:bg-stonebg'
                    }`}
                  >
                    {link.name}
                  </Link>
                );
              })}
            </nav>

            {/* Desktop Dual B2B CTAs */}
            <div className="hidden lg:flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => openModal('sample')}
                className="px-4 py-2.5 text-xs font-semibold text-ink bg-surface border border-rule hover:border-ink rounded transition"
              >
                Free Sample Box
              </button>
              <button
                type="button"
                onClick={() => openModal('quote')}
                className="px-4 py-2.5 text-xs font-semibold text-white bg-terracotta hover:bg-terracotta-hover rounded transition inline-flex items-center gap-1.5"
              >
                <span>Request Factory Quote</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Mobile Hamburger */}
            <div className="flex lg:hidden items-center gap-2">
              <button
                type="button"
                onClick={() => openModal('quote')}
                className="px-3 py-2 text-xs font-semibold text-white bg-terracotta rounded"
              >
                Get Quote
              </button>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-2 text-ink border border-rule rounded bg-surface"
                aria-label="Toggle navigation"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* Mobile Drawer */}
          {mobileMenuOpen && (
            <div className="lg:hidden border-t border-rule bg-surface px-4 py-4 space-y-4">
              <div className="space-y-1">
                <Link
                  href="/"
                  className="block px-3 py-2.5 text-sm font-semibold text-ink hover:bg-stonebg rounded"
                >
                  Overview
                </Link>
                <Link
                  href="/products"
                  className="block px-3 py-2.5 text-sm font-semibold text-ink hover:bg-stonebg rounded"
                >
                  Systems & Products Catalog
                </Link>
                <div className="pl-4 space-y-1 border-l border-rule ml-3">
                  <Link href="/categories/glass-wool-insulation" className="block py-1.5 text-xs text-graphite hover:text-terracotta">
                    Glass Wool Insulation (Class A1)
                  </Link>
                  <Link href="/categories/rubber-foam-insulation" className="block py-1.5 text-xs text-graphite hover:text-terracotta">
                    Closed-Cell Rubber Foam (Class 0)
                  </Link>
                  <Link href="/categories/rock-wool-insulation" className="block py-1.5 text-xs text-graphite hover:text-terracotta">
                    Basalt Rock Wool (1200°C Firestop)
                  </Link>
                  <Link href="/categories/xps-insulation-board" className="block py-1.5 text-xs text-graphite hover:text-terracotta">
                    XPS Insulation Boards (Class B1)
                  </Link>
                  <Link href="/categories/acoustic-soundproofing-panels" className="block py-1.5 text-xs text-graphite hover:text-terracotta">
                    Acoustic Soundproofing Panels (NRC 0.95)
                  </Link>
                  <Link href="/categories/removable-insulation-jackets" className="block py-1.5 text-xs text-graphite hover:text-terracotta">
                    Removable Valve Jackets (1000°C)
                  </Link>
                </div>
                <Link
                  href="/about"
                  className="block px-3 py-2.5 text-sm font-semibold text-ink hover:bg-stonebg rounded"
                >
                  Factory & Testing Lab
                </Link>
                <Link
                  href="/news"
                  className="block px-3 py-2.5 text-sm font-semibold text-ink hover:bg-stonebg rounded"
                >
                  Technical Library & Whitepapers
                </Link>
                <Link
                  href="/contact"
                  className="block px-3 py-2.5 text-sm font-semibold text-ink hover:bg-stonebg rounded"
                >
                  Contact & Global Export
                </Link>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-3 border-t border-rule">
                <button
                  type="button"
                  onClick={() => openModal('sample')}
                  className="py-2.5 px-3 text-xs font-semibold text-ink bg-stonebg border border-rule rounded"
                >
                  Free Sample Box
                </button>
                <button
                  type="button"
                  onClick={() => openModal('tour')}
                  className="py-2.5 px-3 text-xs font-semibold text-ink bg-stonebg border border-rule rounded"
                >
                  Video Factory Tour
                </button>
              </div>
            </div>
          )}
        </div>
      </header>

      <InquiryModal
        isOpen={inquiryOpen}
        onClose={() => setInquiryOpen(false)}
        initialMode={inquiryMode}
      />
    </>
  );
}
