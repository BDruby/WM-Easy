import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { getAllSettings } from '@/lib/settings';
import {
  ShieldCheck,
  Award,
  Factory,
  CheckCircle2,
  Globe2,
  Send,
  Users,
  Flame,
  FileCheck
} from 'lucide-react';
import { Metadata } from 'next';

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getAllSettings();
  return {
    title: `About ${settings.companyName} | Global Thermal Insulation Manufacturer`,
    description: `Learn about ArmorTherm manufacturing capabilities, ISO9001 certified R&D laboratories, ASTM testing, and worldwide export presence.`,
  };
}

export default async function AboutPage() {
  const settings = await getAllSettings();

  return (
    <div className="py-12 space-y-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Hero Header */}
      <div className="glass-panel rounded-3xl p-8 sm:p-12 border border-slate-700/80 bg-gradient-to-r from-slate-900 via-[#1c2541] to-slate-900 text-center space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-500/20 text-brand-teal text-xs font-semibold">
          <Factory className="w-3.5 h-3.5" />
          Engineered Thermal Containment Systems
        </div>
        <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
          About ArmorTherm Thermal Solutions
        </h1>
        <p className="text-slate-300 text-sm sm:text-base max-w-3xl mx-auto leading-relaxed">
          Headquartered in a high-tech industrial export zone, ArmorTherm is a premier global manufacturer dedicated to engineered high-temperature insulation jackets, silica aerogel blankets, and refractory ceramic fiber products rated up to 1400°C.
        </p>
      </div>

      {/* 2. Core Pillars */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="glass-panel p-8 rounded-2xl border border-slate-800 space-y-4">
          <div className="w-12 h-12 rounded-xl bg-brand-500/20 text-brand-teal flex items-center justify-center">
            <Factory className="w-6 h-6" />
          </div>
          <h3 className="text-xl font-bold text-white">Modern Manufacturing Base</h3>
          <p className="text-sm text-slate-400 leading-relaxed">
            Our 25,000 m² facility features computer-controlled laser fabric cutting, ultrasonic sewing, high-pressure aerogel impregnation autoclaves, and automated needle-punching lines.
          </p>
        </div>

        <div className="glass-panel p-8 rounded-2xl border border-slate-800 space-y-4">
          <div className="w-12 h-12 rounded-xl bg-brand-accent/20 text-brand-accent flex items-center justify-center">
            <FileCheck className="w-6 h-6" />
          </div>
          <h3 className="text-xl font-bold text-white">ASTM / ISO Testing Lab</h3>
          <p className="text-sm text-slate-400 leading-relaxed">
            In-house Guarded Hot Plate apparatus (ASTM C177 / ISO 8302) verifies precise thermal conductivity lambda values from cryogenic -200°C to extreme heat 1400°C.
          </p>
        </div>

        <div className="glass-panel p-8 rounded-2xl border border-slate-800 space-y-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
            <Globe2 className="w-6 h-6" />
          </div>
          <h3 className="text-xl font-bold text-white">Worldwide Export Supply</h3>
          <p className="text-sm text-slate-400 leading-relaxed">
            Trusted by EPC contractors, oil refineries, power plants, and marine vessel builders across North America, Europe, the Middle East, and Southeast Asia.
          </p>
        </div>
      </div>

      {/* 3. Quality & Certifications Section */}
      <div className="glass-panel rounded-3xl p-8 sm:p-12 border border-slate-700 space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h2 className="text-2xl sm:text-3xl font-bold text-white">
            International Compliance & Certifications
          </h2>
          <p className="text-slate-400 text-sm">
            ArmorTherm thermal materials are certified to international quality and fire safety standards.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
          <div className="p-6 rounded-xl bg-slate-950/60 border border-slate-800 text-center space-y-2">
            <ShieldCheck className="w-8 h-8 text-brand-teal mx-auto" />
            <div className="font-bold text-white text-sm">ISO9001:2015</div>
            <p className="text-[11px] text-slate-400">Quality Management System</p>
          </div>
          <div className="p-6 rounded-xl bg-slate-950/60 border border-slate-800 text-center space-y-2">
            <Award className="w-8 h-8 text-brand-accent mx-auto" />
            <div className="font-bold text-white text-sm">CE Certification</div>
            <p className="text-[11px] text-slate-400">European Conformity Compliance</p>
          </div>
          <div className="p-6 rounded-xl bg-slate-950/60 border border-slate-800 text-center space-y-2">
            <Flame className="w-8 h-8 text-orange-400 mx-auto" />
            <div className="font-bold text-white text-sm">Class A1 Fireproof</div>
            <p className="text-[11px] text-slate-400">EN 13501-1 Non-Combustible</p>
          </div>
          <div className="p-6 rounded-xl bg-slate-950/60 border border-slate-800 text-center space-y-2">
            <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
            <div className="font-bold text-white text-sm">RoHS & REACH</div>
            <p className="text-[11px] text-slate-400">Eco-Friendly Inorganic Formula</p>
          </div>
        </div>
      </div>

      {/* 4. Global Contact CTA */}
      <div className="text-center space-y-4">
        <h3 className="text-2xl font-bold text-white">Partner with ArmorTherm Today</h3>
        <p className="text-slate-400 text-sm max-w-lg mx-auto">
          Contact our international engineering desk for bespoke 3D CAD design, sample testing, or volume wholesale quotations.
        </p>
        <Link
          href="/contact"
          className="inline-flex items-center justify-center px-8 py-3.5 bg-gradient-to-r from-brand-accent to-orange-600 text-white font-bold rounded-xl text-sm transition shadow-lg shadow-orange-500/25 active:scale-95"
        >
          <Send className="w-4 h-4 mr-2" />
          Contact International Sales
        </Link>
      </div>
    </div>
  );
}
