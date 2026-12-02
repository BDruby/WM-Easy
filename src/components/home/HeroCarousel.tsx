'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Video,
  Factory,
  FlaskConical,
  ShieldCheck,
  Ship,
} from 'lucide-react';
import LazyImage from '@/components/ui/LazyImage';
import InquiryModal from '@/components/InquiryModal';

export interface BannerItem {
  id?: string;
  title: string;
  subtitle?: string | null;
  link?: string | null;
  imageUrl: string;
  mobileImageUrl?: string | null;
  buttonText?: string | null;
  sortOrder?: number;
  isActive?: boolean;
}

interface HeroCarouselProps {
  banners: BannerItem[];
}

export default function HeroCarousel({ banners }: HeroCarouselProps) {
  const defaultBanner: BannerItem = {
    title: 'Factory-Direct Thermal & Acoustic Insulation Built to European & ASTM Standards',
    subtitle:
      'Engineered Euroclass A1 glass wool, BS 476 Class 0 closed-cell elastomeric rubber foam, high-NRC acoustic panels, and 3D-tailored removable valve jackets for global commercial and industrial projects.',
    link: '/products',
    buttonText: 'Explore Material Systems',
    imageUrl:
      '/api/media/view?key=uploads%2F2026%2F08%2F1787042349292-armortherm-high-tech-manufacturing-facility.jpg',
  };

  const slideList = banners && banners.length > 0 ? banners : [defaultBanner];
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'quote' | 'sample' | 'tour'>('quote');

  const nextSlide = useCallback(() => {
    setCurrentIndex((prev) => (prev + 1) % slideList.length);
  }, [slideList.length]);

  const prevSlide = useCallback(() => {
    setCurrentIndex((prev) => (prev - 1 + slideList.length) % slideList.length);
  }, [slideList.length]);

  useEffect(() => {
    if (slideList.length <= 1 || isPaused) return;
    const timer = setInterval(nextSlide, 7000);
    return () => clearInterval(timer);
  }, [slideList.length, isPaused, nextSlide]);

  const currentBanner = slideList[currentIndex] || slideList[0];

  const openModal = (mode: 'quote' | 'sample' | 'tour') => {
    setModalMode(mode);
    setModalOpen(true);
  };

  const proofPillars = [
    {
      icon: Factory,
      title: 'Direct Automated Production Lines',
      sub: 'Glass Wool Spinning & Foam Extrusion',
    },
    {
      icon: FlaskConical,
      title: 'In-House Fire & Lambda Lab',
      sub: 'ASTM C518 · EN 13501-1 Batch Testing',
    },
    {
      icon: ShieldCheck,
      title: 'Third-Party QC Ready',
      sub: 'SGS / Intertek / BV Pre-Shipment Welcome',
    },
    {
      icon: Ship,
      title: 'Vacuum-Compressed 40HQ Export',
      sub: 'Up to 50% Ocean Freight Volume Savings',
    },
  ];

  return (
    <>
      <section
        className="bg-surface border-b border-rule bg-arch-grid"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
      >
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left 7 Columns: Editorial Authority & Direct Factory CTAs */}
            <div className="lg:col-span-7 space-y-7">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-terracotta-wash border border-terracotta-border rounded font-mono text-[11px] uppercase tracking-wider font-semibold text-terracotta">
                <span>DIRECT MANUFACTURER · EN 13501-1 A1 · BS 476 CLASS 0 · ISO 9001</span>
              </div>

              <h1 className="font-display text-3xl sm:text-5xl lg:text-[52px] font-bold text-ink tracking-tight leading-[1.08]">
                {currentBanner.title}
              </h1>

              <p className="text-base text-graphite leading-relaxed max-w-2xl">
                {currentBanner.subtitle || defaultBanner.subtitle}
              </p>

              {/* Primary + High-Trust Video Factory Tour CTA */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => openModal('quote')}
                  className="px-6 py-3.5 bg-terracotta hover:bg-terracotta-hover text-white font-semibold text-sm rounded transition inline-flex items-center justify-center gap-2"
                >
                  <span>Request Factory Quote & Sample</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => openModal('tour')}
                  className="px-6 py-3.5 bg-surface hover:bg-stonebg text-ink border border-ink font-semibold text-sm rounded transition inline-flex items-center justify-center gap-2"
                >
                  <Video className="w-4 h-4 text-terracotta" />
                  <span>Book Live Video Factory Tour</span>
                </button>
                {currentBanner.link && (
                  <Link
                    href={currentBanner.link}
                    className="px-4 py-3.5 text-sm font-semibold text-graphite hover:text-terracotta transition inline-flex items-center justify-center gap-1"
                  >
                    <span>{currentBanner.buttonText || 'Catalog'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>

              {/* Structured 3-Column Technical Specification Strip */}
              <div className="grid grid-cols-3 border-t border-rule pt-6 gap-4 sm:gap-6">
                <div className="space-y-1">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-graphite">
                    Thermal Conductivity (λ)
                  </div>
                  <div className="font-mono text-lg sm:text-xl font-bold text-ink tabular-nums">
                    0.032 <span className="text-xs font-normal text-graphite">W/m·K</span>
                  </div>
                </div>
                <div className="space-y-1 border-l border-rule pl-4 sm:pl-6">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-graphite">
                    Fire Classification
                  </div>
                  <div className="font-mono text-lg sm:text-xl font-bold text-ink">
                    Class A1 <span className="text-xs font-normal text-graphite">/ Class 0</span>
                  </div>
                </div>
                <div className="space-y-1 border-l border-rule pl-4 sm:pl-6">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-graphite">
                    Acoustic Absorption
                  </div>
                  <div className="font-mono text-lg sm:text-xl font-bold text-ink tabular-nums">
                    NRC 0.95<span className="text-xs font-normal text-graphite">+</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right 5 Columns: Clean Unobstructed Architectural Visual + External Caption Bar */}
            <div className="lg:col-span-5">
              <div className="bg-surface border border-rule rounded overflow-hidden shadow-hairline">
                <div className="relative aspect-[4/3] w-full bg-wash overflow-hidden">
                  {slideList.map((banner, idx) => (
                    <div
                      key={banner.id || idx}
                      className={`absolute inset-0 transition-opacity duration-500 ${
                        idx === currentIndex ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
                      }`}
                    >
                      <LazyImage
                        src={banner.imageUrl || defaultBanner.imageUrl}
                        alt={banner.title}
                        fill
                        priority={idx === 0}
                        sizes="(max-width: 1024px) 100vw, 42vw"
                        className="object-cover"
                      />
                    </div>
                  ))}
                </div>

                {/* External Metadata Caption & Carousel Controls (Never Overlapping Image) */}
                <div className="px-4 py-3 bg-surface border-t border-rule flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-mono text-[10px] uppercase tracking-wider text-terracotta font-semibold">
                      ARMORTHERM PRODUCTION SPEC · {String(currentIndex + 1).padStart(2, '0')} /{' '}
                      {String(slideList.length).padStart(2, '0')}
                    </div>
                    <div className="text-xs font-medium text-ink truncate mt-0.5">
                      {currentBanner.title}
                    </div>
                  </div>

                  {slideList.length > 1 && (
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <button
                        type="button"
                        onClick={prevSlide}
                        className="p-1.5 border border-rule hover:border-ink rounded text-ink transition"
                        aria-label="Previous slide"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={nextSlide}
                        className="p-1.5 border border-rule hover:border-ink rounded text-ink transition"
                        aria-label="Next slide"
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 4-Column Deep Charcoal Factory Authority Proof Ribbon */}
        <div className="bg-ink text-white border-t border-stone-800">
          <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-stone-800">
              {proofPillars.map((pillar) => {
                const Icon = pillar.icon;
                return (
                  <div key={pillar.title} className="py-5 px-4 first:pl-0 flex items-start gap-3.5">
                    <Icon className="w-5 h-5 text-terracotta flex-shrink-0 mt-0.5" />
                    <div>
                      <div className="font-display text-xs font-bold uppercase tracking-wide text-white">
                        {pillar.title}
                      </div>
                      <div className="text-xs text-stone-400 mt-0.5 font-mono">{pillar.sub}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <InquiryModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        initialMode={modalMode}
      />
    </>
  );
}
