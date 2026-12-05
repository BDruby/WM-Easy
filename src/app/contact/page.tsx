import React from 'react';
import Link from 'next/link';
import { getAllSettings } from '@/lib/settings';
import { MapPin, Phone, Mail, ChevronRight, Clock } from 'lucide-react';
import QuickInquirySection from '@/components/QuickInquirySection';
import { Metadata } from 'next';

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getAllSettings();
  const baseUrl = settings.canonicalBaseUrl.replace(/\/+$/, '');
  const title = 'Contact, RFQ Quotation & Video Factory Tour';
  const fullTitle = `${title} | ${settings.companyName}`;
  const description =
    'Contact ArmorTherm international engineering desk for direct factory quotations, free material sample boxes, or a live WhatsApp/Zoom factory inspection.';

  return {
    title,
    description,
    alternates: {
      canonical: '/contact',
    },
    openGraph: {
      title: fullTitle,
      description,
      url: `${baseUrl}/contact`,
      siteName: settings.companyName,
      type: 'website',
      images: [`${baseUrl}/images/og-cover.jpg`],
    },
    twitter: {
      card: 'summary_large_image',
      title: fullTitle,
      description,
      images: [`${baseUrl}/images/og-cover.jpg`],
    },
  };
}

export default async function ContactPage() {
  const settings = await getAllSettings();
  const displayPhone = settings.whatsapp || settings.companyPhone || '+86 138 0000 8888';

  return (
    <div className="pb-24 space-y-12">
      {/* Header */}
      <section className="bg-surface border-b border-rule bg-arch-grid">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-4">
          <nav className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-graphite">
            <Link href="/" className="hover:text-terracotta transition">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-ink font-semibold">Contact & Export Desk</span>
          </nav>

          <div className="font-mono text-[11px] uppercase tracking-widest text-terracotta font-semibold">
            GLOBAL EXPORT & TECHNICAL ENGINEERING DESK
          </div>
          <h1 className="font-display text-3xl sm:text-5xl font-bold text-ink tracking-tight">
            Contact ArmorTherm Direct Factory
          </h1>
          <p className="text-sm sm:text-base text-graphite max-w-2xl leading-relaxed">
            Request ex-factory 20GP/40HQ quotations, order a free physical sample swatch box, or schedule a live WhatsApp/Zoom video walk-through of our production base.
          </p>
        </div>
      </section>

      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* 3 Direct Contact Columns */}
        <div className="grid grid-cols-1 md:grid-cols-3 border border-rule rounded overflow-hidden bg-rule gap-px">
          <div className="bg-surface p-6 space-y-2.5">
            <div className="w-9 h-9 rounded bg-stonebg border border-rule text-terracotta flex items-center justify-center">
              <Phone className="w-4 h-4" />
            </div>
            <h2 className="font-display font-bold text-ink text-base">Direct Hotline & WhatsApp</h2>
            <p className="text-xs text-graphite">
              Instant messaging & live video factory inspection scheduling.
            </p>
            <a
              href={`tel:${displayPhone.replace(/\s+/g, '')}`}
              className="font-mono text-sm font-semibold text-terracotta hover:underline block pt-1"
            >
              {displayPhone}
            </a>
          </div>

          <div className="bg-surface p-6 space-y-2.5">
            <div className="w-9 h-9 rounded bg-stonebg border border-rule text-terracotta flex items-center justify-center">
              <Mail className="w-4 h-4" />
            </div>
            <h2 className="font-display font-bold text-ink text-base">Engineering & RFQ Email</h2>
            <p className="text-xs text-graphite">
              Send BOQs, pipe schedules, CAD drawings, or OEM specifications.
            </p>
            <a
              href={`mailto:${settings.companyEmail}`}
              className="font-mono text-sm font-semibold text-terracotta hover:underline block pt-1"
            >
              {settings.companyEmail}
            </a>
          </div>

          <div className="bg-surface p-6 space-y-2.5">
            <div className="w-9 h-9 rounded bg-stonebg border border-rule text-terracotta flex items-center justify-center">
              <MapPin className="w-4 h-4" />
            </div>
            <h2 className="font-display font-bold text-ink text-base">Manufacturing & Export Base</h2>
            <p className="text-xs text-graphite">{settings.companyAddress}</p>
            <div className="pt-1 font-mono text-xs text-ink flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-terracotta" />
              <span>Guaranteed Response Within 24 Hours</span>
            </div>
          </div>
        </div>

        {/* Structured Project RFQ & Sample Request Form */}
        <QuickInquirySection />
      </div>
    </div>
  );
}
