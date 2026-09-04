'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  Send,
  FileText,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  ArrowRight
} from 'lucide-react';
import LazyImage from '@/components/ui/LazyImage';
import dynamic from 'next/dynamic';

const ThermalShieldCanvas = dynamic(() => import('@/components/3d/ThermalShieldCanvas'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full min-h-[380px] flex items-center justify-center text-xs text-slate-500 animate-pulse font-mono">
      Initializing 3D Matrix...
    </div>
  ),
});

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
    title: 'High-Performance Glass Wool & Flexible Rubber Foam Insulation Solutions',
    subtitle:
      'Engineered thermal insulation & acoustic absorption for building interior/exterior walls, HVAC air conditioning ducts, and soundproofing panels. Class A1 / Class 0 Fireproof, ISO9001 & CE Certified.',
    link: '/products',
    buttonText: 'Explore Product Catalog',
    imageUrl: 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&w=1920&q=85',
  };

  const slideList = banners && banners.length > 0 ? banners : [defaultBanner];
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [touchEnd, setTouchEnd] = useState<number | null>(null);

  const nextSlide = useCallback(() => {
    setCurrentIndex((prev) => (prev + 1) % slideList.length);
  }, [slideList.length]);

  const prevSlide = useCallback(() => {
    setCurrentIndex((prev) => (prev - 1 + slideList.length) % slideList.length);
  }, [slideList.length]);

  const goToSlide = (index: number) => {
    setCurrentIndex(index);
  };

  // Auto-play timer
  useEffect(() => {
    if (slideList.length <= 1 || isPaused) return;

    const timer = setInterval(() => {
      nextSlide();
    }, 6000);

    return () => clearInterval(timer);
  }, [slideList.length, isPaused, nextSlide, currentIndex]);

  // Touch swipe support for mobile
  const minSwipeDistance = 50;
  const onTouchStart = (e: React.TouchEvent) => {
    setTouchEnd(null);
    setTouchStart(e.targetTouches[0].clientX);
  };

  const onTouchMove = (e: React.TouchEvent) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const onTouchEnd = () => {
    if (!touchStart || !touchEnd) return;
    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > minSwipeDistance;
    const isRightSwipe = distance < -minSwipeDistance;
    if (isLeftSwipe) nextSlide();
    if (isRightSwipe) prevSlide();
  };

  const currentBanner = slideList[currentIndex] || slideList[0];

  return (
    <section
      className="relative min-h-[640px] lg:min-h-[720px] flex items-center justify-center overflow-hidden bg-[#070d1e]"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
    >
      {/* Background Images with Cross-Fade */}
      {slideList.map((banner, index) => {
        const isActive = index === currentIndex;
        return (
          <div
            key={banner.id || index}
            className={`absolute inset-0 z-0 transition-opacity duration-1000 ease-in-out ${
              isActive ? 'opacity-100' : 'opacity-0 pointer-events-none'
            }`}
          >
            <LazyImage
              src={banner.imageUrl}
              alt={banner.title}
              fill
              priority={index === 0}
              className="object-cover opacity-25 filter brightness-90 contrast-125 scale-105 transition-transform duration-10000 ease-out"
            />
            {/* Multi-layered cinematic gradients */}
            <div className="absolute inset-0 bg-gradient-to-t from-[#070d1e] via-[#070d1e]/80 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#070d1e] via-[#070d1e]/60 to-transparent" />
          </div>
        );
      })}

      {/* Main Container Content */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 space-y-10 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Content Column */}
          <div className="lg:col-span-7 text-left space-y-6">
            {/* Trust Pill */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-brand-500/20 border border-brand-500/40 text-brand-teal text-xs font-semibold backdrop-blur-md">
              <ShieldCheck className="w-4 h-4 text-brand-teal flex-shrink-0" />
              <span>All-Season Climate Shield • Winter Warmth & Summer Heat Repel • Up to 45% HVAC Savings</span>
            </div>

            {/* Dynamic Hero Heading with Keyframe Transition */}
            <div key={`content-${currentIndex}`} className="space-y-4 animate-in fade-in slide-in-from-left-4 duration-500">
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight leading-tight min-h-[70px] sm:min-h-[90px]">
                {currentBanner.title}
              </h1>

              {/* Dynamic Subtitle */}
              <p className="text-sm sm:text-base lg:text-lg text-slate-300 font-normal leading-relaxed max-w-2xl min-h-[50px]">
                {currentBanner.subtitle || defaultBanner.subtitle}
              </p>

              {/* CTA Buttons */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 pt-2">
                <Link
                  href={currentBanner.link || '/products'}
                  className="inline-flex items-center justify-center px-8 py-3.5 text-sm font-bold text-white transition-all bg-gradient-to-r from-brand-accent to-orange-600 rounded-xl shadow-xl shadow-orange-500/25 hover:from-orange-500 hover:to-orange-700 active:scale-95 glow-accent"
                >
                  <Send className="w-4 h-4 mr-2" />
                  {currentBanner.buttonText || 'Request Factory Quotation'}
                </Link>
                <Link
                  href="/news"
                  className="inline-flex items-center justify-center px-6 py-3.5 text-sm font-semibold text-slate-200 bg-slate-800/80 hover:bg-slate-800 hover:text-white rounded-xl border border-slate-700 backdrop-blur-md transition"
                >
                  <FileText className="w-4 h-4 mr-2 text-brand-teal" />
                  Technical Whitepapers
                </Link>
              </div>
            </div>

            {/* Verified Badges */}
            <div className="flex flex-wrap items-center gap-4 pt-2 text-xs text-slate-400">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>ASTM C518 & ISO 12241 Certified</span>
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Class A1 / Class 0 Fireproof</span>
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Eco Zero-ODP / Low Carbon</span>
              </span>
            </div>
          </div>

          {/* Right Column: 3D Interactive WebGL Thermal Shield */}
          <div className="hidden lg:flex lg:col-span-5 relative items-center justify-center w-full min-h-[480px] xl:min-h-[540px]">
            <ThermalShieldCanvas />
          </div>
        </div>

        {/* Carousel Navigation & Indicators (when multiple banners exist) */}
        {slideList.length > 1 && (
          <div className="flex items-center justify-between pt-2">
            {/* Dots / Progress Bars */}
            <div className="flex items-center gap-2">
              {slideList.map((_, idx) => {
                const isCurrent = idx === currentIndex;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => goToSlide(idx)}
                    className={`h-2 rounded-full transition-all duration-300 ${
                      isCurrent
                        ? 'w-8 bg-gradient-to-r from-brand-accent to-orange-500 shadow-md shadow-orange-500/50'
                        : 'w-2 bg-slate-700 hover:bg-slate-500'
                    }`}
                    aria-label={`Go to slide ${idx + 1}`}
                  />
                );
              })}
              <span className="text-[11px] font-mono text-slate-400 ml-2">
                0{currentIndex + 1} / 0{slideList.length}
              </span>
            </div>

            {/* Arrow Controls */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={prevSlide}
                className="p-2 rounded-xl bg-slate-900/80 border border-slate-700 text-slate-300 hover:text-white hover:border-brand-teal transition active:scale-95 shadow-lg"
                aria-label="Previous Slide"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={nextSlide}
                className="p-2 rounded-xl bg-slate-900/80 border border-slate-700 text-slate-300 hover:text-white hover:border-brand-accent transition active:scale-95 shadow-lg"
                aria-label="Next Slide"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Key Metric Counters */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-6 border-t border-slate-800/80">
          <div className="p-4 rounded-2xl glass-panel text-center">
            <div className="text-3xl font-black text-brand-accent">45%+</div>
            <div className="text-xs text-slate-400 mt-1 uppercase font-medium">HVAC Energy Conserved</div>
          </div>
          <div className="p-4 rounded-2xl glass-panel text-center">
            <div className="text-3xl font-black text-brand-teal">Class A1</div>
            <div className="text-xs text-slate-400 mt-1 uppercase font-medium">Non-Combustible Fireproof</div>
          </div>
          <div className="p-4 rounded-2xl glass-panel text-center">
            <div className="text-3xl font-black text-amber-400">0.031</div>
            <div className="text-xs text-slate-400 mt-1 uppercase font-medium">W/(m·K) Thermal Lambda</div>
          </div>
          <div className="p-4 rounded-2xl glass-panel text-center">
            <div className="text-3xl font-black text-emerald-400">Zero ODP</div>
            <div className="text-xs text-slate-400 mt-1 uppercase font-medium">Eco Low Carbon Footprint</div>
          </div>
        </div>
      </div>
    </section>
  );
}
