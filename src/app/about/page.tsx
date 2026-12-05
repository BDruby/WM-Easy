import React from 'react';
import Link from 'next/link';
import { getAllSettings } from '@/lib/settings';
import {
  ShieldCheck,
  Award,
  Factory,
  CheckCircle2,
  Globe2,
  ArrowRight,
  Flame,
  FileCheck,
  Video,
  ChevronRight,
} from 'lucide-react';
import LazyImage from '@/components/ui/LazyImage';
import { Metadata } from 'next';

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getAllSettings();
  const baseUrl = settings.canonicalBaseUrl.replace(/\/+$/, '');
  const title = 'Factory, Testing Lab & Certifications';
  const fullTitle = `${title} | ${settings.companyName}`;
  const description =
    'Inspect ArmorTherm direct manufacturing infrastructure, ISO 9001 certified R&D and combustion testing laboratory, ASTM C518 / EN 13501-1 compliance, and global 40HQ export operations.';

  return {
    title,
    description,
    alternates: {
      canonical: '/about',
    },
    openGraph: {
      title: fullTitle,
      description,
      url: `${baseUrl}/about`,
      siteName: settings.companyName,
      type: 'website',
      images: [`${baseUrl}/images/home/factory-lab-verification.webp`],
    },
    twitter: {
      card: 'summary_large_image',
      title: fullTitle,
      description,
      images: [`${baseUrl}/images/home/factory-lab-verification.webp`],
    },
  };
}

export default async function AboutPage() {
  const certifications = [
    { icon: ShieldCheck, code: 'ISO 9001:2015', desc: 'Quality Management System' },
    { icon: Award, code: 'CE MARK', desc: 'European Conformity Compliance' },
    { icon: Flame, code: 'EN 13501-1 A1', desc: 'Euroclass Non-Combustible' },
    { icon: CheckCircle2, code: 'BS 476 CLASS 0', desc: 'Flame Spread & Propagation' },
  ];

  return (
    <div className="pb-24 space-y-16">
      {/* Header */}
      <section className="bg-surface border-b border-rule bg-arch-grid">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-5">
          <nav className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-graphite">
            <Link href="/" className="hover:text-terracotta transition">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-ink font-semibold">Factory & Testing Lab</span>
          </nav>

          <div className="font-mono text-[11px] uppercase tracking-widest text-terracotta font-semibold">
            DIRECT INDUSTRIAL INSULATION MANUFACTURER
          </div>
          <h1 className="font-display text-3xl sm:text-5xl font-bold text-ink tracking-tight max-w-4xl">
            Automated Thermal Insulation Manufacturing & In-House ASTM / EN Testing
          </h1>
          <p className="text-base text-graphite max-w-3xl leading-relaxed">
            ArmorTherm operates continuous centrifugal glass wool spinning lines, closed-cell elastomeric rubber foam extrusion lines, acoustic panel fabrication workshops, and 3D-CAD removable valve jacket sewing cells serving global EPCs, HVAC contractors, and architectural distributors.
          </p>
        </div>
      </section>

      {/* Factory Visual + Pillars */}
      <section className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="bg-surface border border-rule rounded overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-7 relative min-h-[320px] lg:min-h-[420px] bg-wash">
            <LazyImage
              src="/images/home/factory-lab-verification.webp"
              alt="ArmorTherm Automated Manufacturing Facility and Batch Testing Laboratory"
              fill
              sizes="(max-width: 1024px) 100vw, 60vw"
              className="object-cover"
            />
          </div>
          <div className="lg:col-span-5 p-8 sm:p-10 flex flex-col justify-between gap-6 border-t lg:border-t-0 lg:border-l border-rule">
            <div className="space-y-4">
              <div className="font-mono text-[11px] uppercase tracking-widest text-terracotta font-semibold">
                LIVE TRANSPARENCY GUARANTEE
              </div>
              <h2 className="font-display text-2xl font-bold text-ink">
                Inspect Our Factory Floor Live via WhatsApp or Zoom
              </h2>
              <p className="text-sm text-graphite leading-relaxed">
                Before placing your first 20GP or 40HQ order, walk our spinning lines, extrusion ovens, thermal conductivity lab, and vacuum-compression loading bay live with our export engineers. SGS, Intertek, and Bureau Veritas inspectors are welcome at any production milestone.
              </p>
            </div>
            <Link
              href="/contact"
              className="px-5 py-3.5 bg-terracotta hover:bg-terracotta-hover text-white text-xs font-semibold rounded transition inline-flex items-center justify-center gap-2"
            >
              <Video className="w-4 h-4" />
              <span>Schedule Live Video Factory Audit</span>
            </Link>
          </div>
        </div>

        {/* 3 Core Infrastructure Columns */}
        <div className="grid grid-cols-1 md:grid-cols-3 border border-rule rounded overflow-hidden bg-rule gap-px">
          <div className="bg-surface p-8 space-y-4">
            <div className="w-10 h-10 rounded bg-stonebg border border-rule text-terracotta flex items-center justify-center">
              <Factory className="w-5 h-5" />
            </div>
            <h3 className="font-display text-xl font-bold text-ink">Modern Production Lines</h3>
            <p className="text-sm text-graphite leading-relaxed">
              Automated centrifugal glass wool spinning, closed-cell rubber foam extrusion, precision foil lamination (FSK / WMPVR), CNC cutting, and vacuum roll compression.
            </p>
          </div>

          <div className="bg-surface p-8 space-y-4">
            <div className="w-10 h-10 rounded bg-stonebg border border-rule text-terracotta flex items-center justify-center">
              <FileCheck className="w-5 h-5" />
            </div>
            <h3 className="font-display text-xl font-bold text-ink">In-House ASTM / ISO Lab</h3>
            <p className="text-sm text-graphite leading-relaxed">
              Guarded Hot Plate & Heat Flow Meter (ASTM C518 / ISO 8302) verify batch thermal conductivity (λ), fire resistance, smoke density, and thickness recovery prior to dispatch.
            </p>
          </div>

          <div className="bg-surface p-8 space-y-4">
            <div className="w-10 h-10 rounded bg-stonebg border border-rule text-terracotta flex items-center justify-center">
              <Globe2 className="w-5 h-5" />
            </div>
            <h3 className="font-display text-xl font-bold text-ink">Global 40HQ Export Supply</h3>
            <p className="text-sm text-graphite leading-relaxed">
              Serving commercial architects, HVAC MEP contractors, petrochemical plants, and regional distributors across Europe, Middle East, North America, and Southeast Asia.
            </p>
          </div>
        </div>
      </section>

      {/* Certifications Matrix */}
      <section className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-surface border border-rule rounded overflow-hidden">
          <div className="px-6 sm:px-8 py-6 bg-wash border-b border-rule">
            <h2 className="font-display text-2xl font-bold text-ink">
              International Compliance & Fire Safety Standards
            </h2>
            <p className="text-sm text-graphite mt-1">
              Batch test reports and compliance certificates are supplied with every export shipment.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-rule">
            {certifications.map((cert) => {
              const Icon = cert.icon;
              return (
                <div key={cert.code} className="p-6 space-y-2.5">
                  <Icon className="w-6 h-6 text-terracotta" />
                  <div className="font-mono text-sm font-bold text-ink">{cert.code}</div>
                  <p className="text-xs text-graphite">{cert.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-ink text-white rounded p-8 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="font-mono text-[11px] uppercase tracking-widest text-terracotta font-semibold">
              OEM & Distributor Partnerships
            </div>
            <h3 className="font-display text-2xl sm:text-3xl font-bold text-white">
              Partner Directly with the ArmorTherm Manufacturing Base
            </h3>
          </div>
          <Link
            href="/contact"
            className="px-7 py-3.5 bg-terracotta hover:bg-terracotta-hover text-white font-semibold rounded text-sm transition inline-flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <span>Request Factory Quotation</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
