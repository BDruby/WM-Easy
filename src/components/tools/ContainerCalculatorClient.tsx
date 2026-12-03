'use client';

import React, { useState, useMemo, useRef } from 'react';
import Link from 'next/link';
import {
  Container,
  Ship,
  Package,
  CheckCircle2,
  Send,
  MessageCircle,
  ShieldCheck,
  ArrowRight,
  Sliders,
  AlertCircle,
  TrendingDown,
} from 'lucide-react';
import { trackMetaEvent } from '@/lib/meta-pixel-client';

type MaterialKey = 'glass_wool' | 'rubber_foam' | 'pipe_tube' | 'acoustic_panel';

interface ContainerCalculatorClientProps {
  whatsapp: string;
  companyEmail: string;
}

const FREIGHT_PRESETS = [
  { label: 'Dubai / Jebel Ali', rate: 2200 },
  { label: 'Singapore / KL', rate: 1350 },
  { label: 'Rotterdam / EU', rate: 3800 },
  { label: 'Houston / US', rate: 4600 },
  { label: 'Sydney / AU', rate: 2900 },
];

export default function ContainerCalculatorClient({
  whatsapp,
  companyEmail,
}: ContainerCalculatorClientProps) {
  const [material, setMaterial] = useState<MaterialKey>('glass_wool');
  const [containerType, setContainerType] = useState<'40HQ' | '20GP'>('40HQ');
  const [thicknessMm, setThicknessMm] = useState<number>(50);
  const [densityKg, setDensityKg] = useState<number>(24);
  const [facing, setFacing] = useState<string>('FSK Aluminum Foil');
  const [freightRate, setFreightRate] = useState<number>(2200);
  const [destPort, setDestPort] = useState<string>('Dubai / Jebel Ali');

  // Dual Conversion Form State
  const [formMode, setFormMode] = useState<'packing_quote' | 'sample_box'>('packing_quote');
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    company: '',
    country: 'UAE',
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const trackedCustomizeRef = useRef(false);

  const fireCustomizeOnce = (mat: string) => {
    if (trackedCustomizeRef.current) return;
    trackedCustomizeRef.current = true;
    trackMetaEvent('CustomizeProduct', {
      customData: {
        content_name: `40HQ Container Calculator (${mat})`,
        content_category: 'Export Calculator',
      },
    });
  };

  const handleMaterialChange = (next: MaterialKey) => {
    setMaterial(next);
    if (next === 'glass_wool') {
      setThicknessMm(50);
      setDensityKg(24);
      setFacing('FSK Aluminum Foil');
    } else if (next === 'rubber_foam') {
      setThicknessMm(25);
      setFacing('Self-Adhesive + Foil');
    } else if (next === 'pipe_tube') {
      setThicknessMm(19);
      setFacing('Pre-Slit + Self-Seal');
    } else {
      setThicknessMm(25);
      setFacing('Acoustic Fabric Wrap');
    }
    fireCustomizeOnce(next);
  };

  const calc = useMemo(() => {
    const usableCbm = containerType === '40HQ' ? 68 : 28;
    const thicknessM = thicknessMm / 1000;

    if (material === 'glass_wool') {
      // Vacuum-compressed glass wool roll: compression factor varies by density
      const compressionFactor = densityKg <= 16 ? 2.15 : densityKg <= 24 ? 1.95 : densityKg <= 32 ? 1.75 : 1.48;
      const effectiveCbm = usableCbm * 0.94;
      const uncompressedArea = Math.round(effectiveCbm / thicknessM);
      const compressedArea = Math.round((effectiveCbm * compressionFactor) / thicknessM);
      const rollArea = thicknessMm <= 50 ? 24 : 14.4; // 1.2m × 20m or 1.2m × 12m
      const rollCount = Math.round(compressedArea / rollArea);
      const volumeSavedPct = Math.round((1 - 1 / compressionFactor) * 100);
      const freightSavedUsd = Math.round(freightRate * (compressionFactor - 1));
      const freightPerUnit = (freightRate / Math.max(1, compressedArea)).toFixed(2);

      return {
        primaryMetricLabel: `Total Loaded Area (${containerType})`,
        primaryMetricValue: `${compressedArea.toLocaleString()} m²`,
        unitLabel: 'm²',
        packMetricLabel: 'Vacuum-Compressed Rolls',
        packMetricValue: `${rollCount.toLocaleString()} Rolls`,
        comparisonText: `vs. ${uncompressedArea.toLocaleString()} m² uncompressed`,
        volumeSavedPct,
        freightSavedUsd,
        freightPerUnit: `$${freightPerUnit} / m²`,
        productLabel: `Euroclass A1 Glass Wool Roll (${densityKg} kg/m³, ${thicknessMm}mm, ${facing})`,
      };
    }

    if (material === 'rubber_foam') {
      const effectiveCbm = usableCbm * 0.9;
      const loadedArea = Math.round(effectiveCbm / thicknessM);
      const rollArea = thicknessMm <= 13 ? 15 : thicknessMm <= 25 ? 10 : 8;
      const rollCount = Math.round(loadedArea / rollArea);
      const volumeSavedPct = 18; // Nesting & tight-core factory palletless export loading
      const freightSavedUsd = Math.round(freightRate * 0.18);
      const freightPerUnit = (freightRate / Math.max(1, loadedArea)).toFixed(2);

      return {
        primaryMetricLabel: `Total Loaded Sheet Area (${containerType})`,
        primaryMetricValue: `${loadedArea.toLocaleString()} m²`,
        unitLabel: 'm²',
        packMetricLabel: 'Export Rolls / Cartons',
        packMetricValue: `${rollCount.toLocaleString()} Rolls`,
        comparisonText: `Palletless tight-core loading (+18% capacity)`,
        volumeSavedPct,
        freightSavedUsd,
        freightPerUnit: `$${freightPerUnit} / m²`,
        productLabel: `Class 0 Closed-Cell Rubber Foam (${thicknessMm}mm, ${facing})`,
      };
    }

    if (material === 'pipe_tube') {
      // Standard 1.8m/2.0m cartons (~0.19 cbm per carton)
      const cartons = Math.round((usableCbm * 0.93) / 0.19);
      const metersPerCarton = thicknessMm <= 13 ? 110 : thicknessMm <= 19 ? 76 : 52;
      const totalMeters = cartons * metersPerCarton;
      const volumeSavedPct = 24; // Multi-diameter telescoping nested tube packing
      const freightSavedUsd = Math.round(freightRate * 0.24);
      const freightPerUnit = (freightRate / Math.max(1, totalMeters)).toFixed(3);

      return {
        primaryMetricLabel: `Total Pipe Insulation Length (${containerType})`,
        primaryMetricValue: `${totalMeters.toLocaleString()} m`,
        unitLabel: 'linear m',
        packMetricLabel: 'Export Master Cartons',
        packMetricValue: `${cartons.toLocaleString()} Cartons`,
        comparisonText: `Nested multi-ID packing (+24% capacity)`,
        volumeSavedPct,
        freightSavedUsd,
        freightPerUnit: `$${freightPerUnit} / m`,
        productLabel: `Class 0 Pre-Slit HVAC Rubber Pipe Tubes (${thicknessMm}mm wall, ${facing})`,
      };
    }

    // Acoustic Panels (600x1200mm = 0.72 m2/panel)
    const effectiveCbm = usableCbm * 0.86;
    const loadedArea = Math.round(effectiveCbm / thicknessM);
    const panelCount = Math.round(loadedArea / 0.72);
    const volumeSavedPct = 15;
    const freightSavedUsd = Math.round(freightRate * 0.15);
    const freightPerUnit = (freightRate / Math.max(1, loadedArea)).toFixed(2);

    return {
      primaryMetricLabel: `Total Wall/Ceiling Coverage (${containerType})`,
      primaryMetricValue: `${loadedArea.toLocaleString()} m²`,
      unitLabel: 'm²',
      packMetricLabel: '600×1200mm Acoustic Panels',
      packMetricValue: `${panelCount.toLocaleString()} Panels`,
      comparisonText: `Corner-protected export cartons (NRC 0.95)`,
      volumeSavedPct,
      freightSavedUsd,
      freightPerUnit: `$${freightPerUnit} / m²`,
      productLabel: `NRC 0.95 Acoustic Glass Wool Panels (${thicknessMm}mm, ${facing})`,
    };
  }, [material, containerType, thicknessMm, densityKg, facing, freightRate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError('');

    const specSummary = `${calc.productLabel} | ${containerType} (${calc.primaryMetricValue}, ${calc.packMetricValue}) | Dest: ${destPort} ($${freightRate})`;
    const prefix =
      formMode === 'sample_box'
        ? '[40HQ LANDING · FREE SAMPLE BOX]'
        : '[40HQ LANDING · PACKING LIST & FOB/CIF QUOTE]';

    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          phone: form.phone,
          company: form.company,
          country: form.country,
          productName: calc.productLabel,
          message: `${prefix}\nCalculated Loading Plan: ${specSummary}\nBuyer Notes: ${form.notes || 'Please send exact FOB/CIF quotation and packing list.'}`,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Submission failed');

      // Fire Meta Pixel + Server CAPI deduplicated Lead event
      trackMetaEvent('Lead', {
        email: form.email,
        phone: form.phone,
        firstName: form.name.split(/\s+/)[0],
        customData: {
          content_name: calc.productLabel,
          content_category: formMode === 'sample_box' ? 'Free Sample Box' : `${containerType} Packing Quote`,
          value: formMode === 'sample_box' ? 50 : 250,
          currency: 'USD',
        },
      });

      setSubmitted(true);
    } catch (err: any) {
      setSubmitError(err.message || 'Network error, please try WhatsApp below.');
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappDigits = (whatsapp || '+8613800008888').replace(/\D/g, '');
  const handleWhatsAppHandoff = () => {
    trackMetaEvent('Contact', {
      customData: {
        content_name: calc.productLabel,
        channel: 'WhatsApp',
        container: containerType,
      },
    });
    const text = `Hi ArmorTherm Export Desk, I used your ${containerType} Loading Calculator:\n• Material: ${calc.productLabel}\n• Estimated Load: ${calc.primaryMetricValue} (${calc.packMetricValue})\n• Target Port: ${destPort}\nPlease send me the exact factory quote and free sample box details.`;
    window.open(
      `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(text)}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  return (
    <div className="space-y-10">
      {/* Main 12-Col Calculator + Instant Lead Capture */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7 Cols: Interactive Engineering Calculator */}
        <div className="lg:col-span-7 bg-surface border border-rule rounded overflow-hidden">
          <div className="px-6 py-4 bg-wash border-b border-rule flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-terracotta" />
              <h2 className="font-display text-base font-bold text-ink">
                1. Configure Material &amp; Container Loading
              </h2>
            </div>
            <div className="flex items-center gap-1">
              {(['40HQ', '20GP'] as const).map((ct) => (
                <button
                  key={ct}
                  type="button"
                  onClick={() => {
                    setContainerType(ct);
                    fireCustomizeOnce(ct);
                  }}
                  className={`px-3 py-1 rounded font-mono text-xs font-bold border transition ${
                    containerType === ct
                      ? 'bg-ink text-white border-ink'
                      : 'bg-surface text-graphite border-rule hover:border-ink'
                  }`}
                >
                  {ct} ({ct === '40HQ' ? '68 m³' : '28 m³'})
                </button>
              ))}
            </div>
          </div>

          <div className="p-6 space-y-6">
            {/* Material System Tabs */}
            <div className="space-y-2">
              <label className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-graphite">
                Select Insulation Material System
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { id: 'glass_wool', label: 'Glass Wool Roll', sub: 'Vacuum 50% Saved' },
                  { id: 'rubber_foam', label: 'Rubber Foam Sheet', sub: 'Class 0 HVAC' },
                  { id: 'pipe_tube', label: 'HVAC Pipe Tubes', sub: 'Nested Packing' },
                  { id: 'acoustic_panel', label: 'Acoustic Panels', sub: 'NRC 0.95' },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleMaterialChange(item.id as MaterialKey)}
                    className={`p-3 rounded border text-left transition ${
                      material === item.id
                        ? 'bg-terracotta-wash border-terracotta text-ink'
                        : 'bg-stonebg border-rule text-graphite hover:border-ink'
                    }`}
                  >
                    <div className="font-bold text-xs text-ink">{item.label}</div>
                    <div className="font-mono text-[10px] text-terracotta mt-0.5">{item.sub}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Specification Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-ink mb-1.5">Thickness (mm)</label>
                <select
                  value={thicknessMm}
                  onChange={(e) => {
                    setThicknessMm(Number(e.target.value));
                    fireCustomizeOnce(material);
                  }}
                  className="w-full px-3 py-2 bg-stonebg border border-rule rounded text-xs font-mono text-ink"
                >
                  {material === 'glass_wool' && (
                    <>
                      <option value={25}>25 mm (1&quot;)</option>
                      <option value={50}>50 mm (2&quot;)</option>
                      <option value={75}>75 mm (3&quot;)</option>
                      <option value={100}>100 mm (4&quot;)</option>
                    </>
                  )}
                  {material === 'rubber_foam' && (
                    <>
                      <option value={9}>9 mm</option>
                      <option value={13}>13 mm</option>
                      <option value={19}>19 mm</option>
                      <option value={25}>25 mm</option>
                      <option value={32}>32 mm</option>
                    </>
                  )}
                  {material === 'pipe_tube' && (
                    <>
                      <option value={13}>13 mm Wall</option>
                      <option value={19}>19 mm Wall</option>
                      <option value={25}>25 mm Wall</option>
                    </>
                  )}
                  {material === 'acoustic_panel' && (
                    <>
                      <option value={25}>25 mm (NRC 0.90)</option>
                      <option value={50}>50 mm (NRC 0.98)</option>
                    </>
                  )}
                </select>
              </div>

              {material === 'glass_wool' && (
                <div>
                  <label className="block text-xs font-semibold text-ink mb-1.5">Density (kg/m³)</label>
                  <select
                    value={densityKg}
                    onChange={(e) => setDensityKg(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-stonebg border border-rule rounded text-xs font-mono text-ink"
                  >
                    <option value={16}>16 kg/m³ (Roof / Economy)</option>
                    <option value={24}>24 kg/m³ (Standard HVAC/Wall)</option>
                    <option value={32}>32 kg/m³ (High-Density Duct)</option>
                    <option value={48}>48 kg/m³ (Heavy Acoustic)</option>
                  </select>
                </div>
              )}

              <div className={material === 'glass_wool' ? '' : 'sm:col-span-2'}>
                <label className="block text-xs font-semibold text-ink mb-1.5">Facing / OEM Finish</label>
                <select
                  value={facing}
                  onChange={(e) => setFacing(e.target.value)}
                  className="w-full px-3 py-2 bg-stonebg border border-rule rounded text-xs text-ink"
                >
                  <option value="FSK Aluminum Foil">FSK Reinforced Aluminum Foil</option>
                  <option value="WMP White Foil">WMP White Polypropylene Foil</option>
                  <option value="Self-Adhesive + Foil">Self-Adhesive Peel &amp; Stick + Foil</option>
                  <option value="Unfaced Plain">Unfaced / Standard Plain</option>
                  <option value="OEM Private Label">Custom OEM Private-Label Packaging</option>
                </select>
              </div>
            </div>

            {/* Destination Freight Rate Slider */}
            <div className="p-4 bg-stonebg border border-rule rounded space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-semibold text-ink flex items-center gap-1.5">
                  <Ship className="w-4 h-4 text-terracotta" />
                  Est. Ocean Freight ({containerType} to {destPort})
                </label>
                <span className="font-mono text-sm font-bold text-terracotta tabular-nums">
                  ${freightRate.toLocaleString()} / {containerType}
                </span>
              </div>

              <input
                type="range"
                min={1000}
                max={7000}
                step={100}
                value={freightRate}
                onChange={(e) => setFreightRate(Number(e.target.value))}
                className="w-full accent-[#C83E1B] cursor-pointer"
              />

              <div className="flex flex-wrap gap-1.5">
                {FREIGHT_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => {
                      setDestPort(p.label);
                      setFreightRate(p.rate);
                    }}
                    className={`px-2.5 py-1 rounded font-mono text-[10px] font-semibold border transition ${
                      destPort === p.label
                        ? 'bg-ink text-white border-ink'
                        : 'bg-surface text-graphite border-rule hover:border-ink'
                    }`}
                  >
                    {p.label} (${p.rate})
                  </button>
                ))}
              </div>
            </div>

            {/* Live Engineering Readout Ledger */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-px bg-rule border border-rule rounded overflow-hidden">
              <div className="bg-surface p-4">
                <div className="font-mono text-[10px] uppercase text-graphite">
                  {calc.primaryMetricLabel}
                </div>
                <div className="font-mono text-2xl font-bold text-ink mt-1 tabular-nums">
                  {calc.primaryMetricValue}
                </div>
                <div className="text-[11px] text-emerald-700 font-semibold mt-0.5">
                  {calc.comparisonText}
                </div>
              </div>

              <div className="bg-surface p-4">
                <div className="font-mono text-[10px] uppercase text-graphite">
                  {calc.packMetricLabel}
                </div>
                <div className="font-mono text-2xl font-bold text-ink mt-1 tabular-nums">
                  {calc.packMetricValue}
                </div>
                <div className="text-[11px] text-graphite mt-0.5">
                  Est. Freight / Unit: <strong className="font-mono text-ink">{calc.freightPerUnit}</strong>
                </div>
              </div>

              <div className="bg-terracotta-wash p-4">
                <div className="font-mono text-[10px] uppercase text-terracotta font-semibold flex items-center gap-1">
                  <TrendingDown className="w-3.5 h-3.5" />
                  Direct Ocean Freight Saved
                </div>
                <div className="font-mono text-2xl font-bold text-terracotta mt-1 tabular-nums">
                  ${calc.freightSavedUsd.toLocaleString()}
                  <span className="text-xs font-normal text-ink ml-1">/ {containerType}</span>
                </div>
              </div>

              <div className="bg-surface p-4">
                <div className="font-mono text-[10px] uppercase text-graphite">
                  Container Space Utilization Gain
                </div>
                <div className="font-mono text-2xl font-bold text-emerald-800 mt-1 tabular-nums">
                  +{calc.volumeSavedPct}%
                </div>
                <div className="text-[11px] text-graphite mt-0.5">
                  Automated vacuum compression &amp; export nesting
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right 5 Cols: High-Conversion Packing List Quote & Free Sample Box Form */}
        <div className="lg:col-span-5 bg-surface border border-rule rounded overflow-hidden">
          <div className="bg-ink text-white px-6 py-4 space-y-1">
            <div className="font-mono text-[10px] uppercase tracking-widest text-terracotta font-bold">
              2. Lock In Your Factory Quotation or Free Sample Box
            </div>
            <h2 className="font-display text-lg font-bold">
              Receive Exact {containerType} Packing List &amp; FOB/CIF Pricing
            </h2>
          </div>

          {/* Mode Tabs */}
          <div className="grid grid-cols-2 border-b border-rule bg-stonebg">
            <button
              type="button"
              onClick={() => setFormMode('packing_quote')}
              className={`py-3 px-3 text-xs font-bold border-b-2 transition flex items-center justify-center gap-1.5 ${
                formMode === 'packing_quote'
                  ? 'border-terracotta bg-surface text-ink'
                  : 'border-transparent text-graphite hover:text-ink'
              }`}
            >
              <Container className="w-3.5 h-3.5 text-terracotta" />
              {containerType} Packing &amp; Quote
            </button>
            <button
              type="button"
              onClick={() => setFormMode('sample_box')}
              className={`py-3 px-3 text-xs font-bold border-b-2 transition flex items-center justify-center gap-1.5 ${
                formMode === 'sample_box'
                  ? 'border-terracotta bg-surface text-ink'
                  : 'border-transparent text-graphite hover:text-ink'
              }`}
            >
              <Package className="w-3.5 h-3.5 text-terracotta" />
              Free Sample Swatch Box
            </button>
          </div>

          <div className="p-6">
            {submitted ? (
              <div className="py-8 text-center space-y-4">
                <CheckCircle2 className="w-10 h-10 text-emerald-700 mx-auto" />
                <div className="space-y-1">
                  <h3 className="font-display text-lg font-bold text-ink">
                    Request Received by Our Factory Engineering Desk
                  </h3>
                  <p className="text-xs text-graphite leading-relaxed">
                    Your {containerType} configuration ({calc.primaryMetricValue}) has been logged. Our export manager will email your detailed packing list &amp; TDS within 4 business hours.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleWhatsAppHandoff}
                  className="w-full py-3 px-4 rounded bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition"
                >
                  <MessageCircle className="w-4 h-4" />
                  Need Faster Pricing? Chat Directly on WhatsApp
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
                {/* Auto-attached spec summary */}
                <div className="p-3 rounded bg-stonebg border border-rule text-[11px]">
                  <div className="font-mono uppercase text-[10px] text-terracotta font-bold">
                    Attached Configuration
                  </div>
                  <div className="font-semibold text-ink mt-0.5">{calc.productLabel}</div>
                  <div className="font-mono text-graphite mt-0.5">
                    {containerType} · {calc.primaryMetricValue} · {calc.packMetricValue}
                  </div>
                </div>

                {submitError && (
                  <div className="p-2.5 rounded bg-red-50 border border-red-200 text-red-700 flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    <span>{submitError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-ink mb-1">Full Name *</label>
                    <input
                      type="text"
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      placeholder="Your name"
                      className="w-full px-3 py-2 bg-stonebg border border-rule rounded text-ink focus:outline-none focus:border-terracotta"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-ink mb-1">Business Email *</label>
                    <input
                      type="email"
                      required
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="name@company.com"
                      className="w-full px-3 py-2 bg-stonebg border border-rule rounded text-ink focus:outline-none focus:border-terracotta"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-ink mb-1">WhatsApp / Phone *</label>
                    <input
                      type="text"
                      required
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder="+971 / +49 / +1 ..."
                      className="w-full px-3 py-2 bg-stonebg border border-rule rounded text-ink font-mono focus:outline-none focus:border-terracotta"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-ink mb-1">Destination Country / Port</label>
                    <input
                      type="text"
                      value={form.country}
                      onChange={(e) => setForm({ ...form, country: e.target.value })}
                      placeholder="e.g. Dubai, Germany, USA"
                      className="w-full px-3 py-2 bg-stonebg border border-rule rounded text-ink focus:outline-none focus:border-terracotta"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-ink mb-1">Company Name</label>
                  <input
                    type="text"
                    value={form.company}
                    onChange={(e) => setForm({ ...form, company: e.target.value })}
                    placeholder="Contractor / Distributor / Engineering firm"
                    className="w-full px-3 py-2 bg-stonebg border border-rule rounded text-ink focus:outline-none focus:border-terracotta"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-ink mb-1">
                    {formMode === 'sample_box'
                      ? 'Courier Shipping Address & Swatches Needed'
                      : 'Additional Project Specs (Optional)'}
                  </label>
                  <textarea
                    rows={2}
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    placeholder={
                      formMode === 'sample_box'
                        ? 'Enter courier address and specific thicknesses you want in your free sample box...'
                        : 'Mixed container loading? Custom OEM logo printing? Required ASTM/EN certificates?'
                    }
                    className="w-full p-2.5 bg-stonebg border border-rule rounded text-ink resize-none focus:outline-none focus:border-terracotta"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 px-4 rounded bg-terracotta hover:bg-terracotta-hover text-white font-bold text-xs inline-flex items-center justify-center gap-2 transition disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                  {submitting
                    ? 'Submitting...'
                    : formMode === 'sample_box'
                      ? 'Dispatch My Free Physical Sample Box'
                      : `Send Exact ${containerType} Packing List & FOB Quote`}
                </button>

                <button
                  type="button"
                  onClick={handleWhatsAppHandoff}
                  className="w-full py-2.5 px-4 rounded bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs inline-flex items-center justify-center gap-2 transition"
                >
                  <MessageCircle className="w-4 h-4" />
                  Or Send This {containerType} Plan Instantly via WhatsApp
                </button>

                <div className="pt-2 flex items-center justify-between text-[11px] text-graphite">
                  <span className="inline-flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-terracotta" />
                    ISO 9001 &amp; CE Factory Direct
                  </span>
                  <span className="font-mono">{companyEmail}</span>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Trust Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          {
            code: '01 · VACUUM COMPRESSION',
            title: 'Up to 50% Ocean Freight Savings',
            desc: 'Automated high-pressure vacuum roll compression shrinks glass wool volume without compromising fiber recovery or λ thermal conductivity.',
          },
          {
            code: '02 · MIXED 40HQ LOADING',
            title: 'Combine Glass Wool + Rubber Foam + Foil Tape',
            desc: 'Consolidate multiple insulation systems and HVAC accessories inside a single 40HQ container to cut landed inventory costs.',
          },
          {
            code: '03 · 3–5 DAY SAMPLE BOX',
            title: 'Verify Fire & Density Firsthand',
            desc: 'Every physical swatch box includes ASTM C518 / EN 13501-1 A1 / BS 476 Class 0 lab test summaries for immediate specifier approval.',
          },
        ].map((card) => (
          <div key={card.code} className="bg-surface border border-rule rounded p-5 space-y-2">
            <div className="font-mono text-[10px] font-bold text-terracotta uppercase tracking-wider">
              {card.code}
            </div>
            <h3 className="font-display text-sm font-bold text-ink">{card.title}</h3>
            <p className="text-xs text-graphite leading-relaxed">{card.desc}</p>
          </div>
        ))}
      </div>

      <div className="text-center">
        <Link
          href="/products"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink hover:text-terracotta transition"
        >
          <span>Browse Full Ungated Product Specifications &amp; Technical Data Sheets</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
}
