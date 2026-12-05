'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { SlidersHorizontal, ArrowRight } from 'lucide-react';

const APPLICATIONS = [
  {
    label: 'Building Walls, Roofs & HVAC Glass Wool',
    slug: 'glass-wool-insulation',
  },
  {
    label: 'HVAC Ducts & Chilled-Water Piping',
    slug: 'rubber-foam-insulation',
  },
  {
    label: 'Curtain Wall & Roof Fireproof Rock Wool',
    slug: 'rock-wool-insulation',
  },
  {
    label: 'Underfloor Heating & Cold Storage XPS',
    slug: 'xps-insulation-board',
  },
  {
    label: 'Architectural Acoustic Soundproofing',
    slug: 'acoustic-soundproofing-panels',
  },
  {
    label: 'Industrial Steam Valves & High-Temp Flanges',
    slug: 'removable-insulation-jackets',
  },
];

const STANDARDS = [
  { label: 'EN 13501-1 Euroclass A1 (Glass Wool)', slug: 'glass-wool-insulation' },
  { label: 'BS 476 Class 0 / µ ≥ 10,000 (Rubber Foam)', slug: 'rubber-foam-insulation' },
  { label: '1200°C Non-Combustible Basalt (Rock Wool)', slug: 'rock-wool-insulation' },
  { label: 'Class B1 / 250–500 kPa Compressive (XPS)', slug: 'xps-insulation-board' },
  { label: 'Acoustic Rating NRC 0.90 – 1.00 (ASTM C423)', slug: 'acoustic-soundproofing-panels' },
  { label: 'High-Temperature Continuous Up to 1000°C', slug: 'removable-insulation-jackets' },
];

const ROLES = [
  'Architect / Specifier',
  'HVAC / MEP Contractor',
  'Industrial EPC Engineer',
  'Distributor / OEM Importer',
];

export default function SolutionFinder() {
  const router = useRouter();
  const [selectedApp, setSelectedApp] = useState(APPLICATIONS[0].slug);
  const [selectedStd, setSelectedStd] = useState(STANDARDS[0].label);
  const [selectedRole, setSelectedRole] = useState(ROLES[0]);

  const handleFind = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(`/products?category=${encodeURIComponent(selectedApp)}`);
  };

  return (
    <section aria-label="Parametric Insulation Solution Finder" className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 -mt-6 relative z-20">
      <form
        onSubmit={handleFind}
        className="bg-surface border border-rule rounded shadow-elevated p-5 sm:p-6"
      >
        <div className="flex items-center justify-between gap-4 pb-4 mb-4 border-b border-rule">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-terracotta" />
            <span className="font-mono text-xs uppercase tracking-wider font-semibold text-ink">
              Parametric Insulation Solution Finder
            </span>
          </div>
          <span className="hidden sm:inline font-mono text-[11px] text-graphite">
            Match by Application · Compliance Standard · Buyer Role
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-4 items-end">
          <div className="lg:col-span-4">
            <label className="block font-mono text-[10px] uppercase tracking-wider text-graphite font-semibold mb-1.5">
              01 · Application System
            </label>
            <select
              value={selectedApp}
              onChange={(e) => setSelectedApp(e.target.value)}
              className="w-full bg-stonebg border border-rule rounded px-3.5 py-2.5 text-sm font-medium text-ink focus:outline-none focus:border-terracotta transition"
            >
              {APPLICATIONS.map((app) => (
                <option key={app.slug} value={app.slug}>
                  {app.label}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-3">
            <label className="block font-mono text-[10px] uppercase tracking-wider text-graphite font-semibold mb-1.5">
              02 · Fire / Thermal Class
            </label>
            <select
              value={selectedStd}
              onChange={(e) => {
                const label = e.target.value;
                setSelectedStd(label);
                const match = STANDARDS.find((s) => s.label === label);
                if (match) setSelectedApp(match.slug);
              }}
              className="w-full bg-stonebg border border-rule rounded px-3.5 py-2.5 text-sm font-medium text-ink focus:outline-none focus:border-terracotta transition"
            >
              {STANDARDS.map((std) => (
                <option key={std.label} value={std.label}>
                  {std.label}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <label className="block font-mono text-[10px] uppercase tracking-wider text-graphite font-semibold mb-1.5">
              03 · Your Role
            </label>
            <select
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value)}
              className="w-full bg-stonebg border border-rule rounded px-3.5 py-2.5 text-sm font-medium text-ink focus:outline-none focus:border-terracotta transition"
            >
              {ROLES.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-3">
            <button
              type="submit"
              className="w-full py-2.5 px-5 bg-terracotta hover:bg-terracotta-hover text-white font-semibold text-sm rounded transition inline-flex items-center justify-center gap-2 h-[42px]"
            >
              <span>Find Matching Systems</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </form>
    </section>
  );
}
