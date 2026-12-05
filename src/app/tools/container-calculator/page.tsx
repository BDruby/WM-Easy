import React from 'react';
import Link from 'next/link';
import { Metadata } from 'next';
import { ChevronRight } from 'lucide-react';
import { getAllSettings } from '@/lib/settings';
import ContainerCalculatorClient from '@/components/tools/ContainerCalculatorClient';

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getAllSettings();
  const baseUrl = settings.canonicalBaseUrl.replace(/\/+$/, '');
  const title = '40HQ Vacuum-Compressed Container Loading & Freight Savings Calculator';
  const description =
    'Calculate exact 40HQ and 20GP container loading capacity for vacuum-compressed Class A1 glass wool rolls, Class 0 elastomeric rubber foam, HVAC pipe tubes, and NRC 0.95 acoustic panels. Claim a free physical sample swatch box.';

  return {
    title,
    description,
    alternates: {
      canonical: '/tools/container-calculator',
    },
    openGraph: {
      title,
      description,
      url: `${baseUrl}/tools/container-calculator`,
      siteName: settings.companyName,
      type: 'website',
      images: [`${baseUrl}/images/og-cover.jpg`],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [`${baseUrl}/images/og-cover.jpg`],
    },
  };
}

export default async function ContainerCalculatorPage() {
  const settings = await getAllSettings();

  return (
    <div className="pb-24 space-y-10">
      {/* Architectural Header */}
      <section className="bg-surface border-b border-rule bg-arch-grid">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-4">
          <nav className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-graphite">
            <Link href="/" className="hover:text-terracotta transition">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-ink font-semibold">40HQ Container &amp; Sample Calculator</span>
          </nav>

          <div className="max-w-3xl space-y-3">
            <div className="font-mono text-[11px] uppercase tracking-widest text-terracotta font-semibold">
              EXPORT LOGISTICS TOOL · VACUUM-COMPRESSED 40HQ LOADING · FREE SAMPLE BOX
            </div>
            <h1 className="font-display text-3xl sm:text-5xl font-bold text-ink tracking-tight leading-tight">
              40HQ Container Loading &amp; Ocean Freight Savings Calculator
            </h1>
            <p className="text-sm sm:text-base text-graphite leading-relaxed">
              Model exact container load volume for Class A1 glass wool, Class 0 closed-cell rubber foam, HVAC pipe tubes, and acoustic panels—then lock in your FOB/CIF packing list or request a complimentary physical sample swatch box.
            </p>
          </div>
        </div>
      </section>

      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8">
        <ContainerCalculatorClient
          whatsapp={settings.whatsapp || settings.companyPhone}
          companyEmail={settings.companyEmail}
        />
      </div>
    </div>
  );
}
