'use client';

import React, { useState } from 'react';
import { Sliders, ArrowRight, Flame, Leaf } from 'lucide-react';
import InquiryModal from '@/components/InquiryModal';

export default function EnergyCalculator() {
  const [tempC, setTempC] = useState<number>(250);
  const [valveCount, setValveCount] = useState<number>(15);
  const [operatingHours, setOperatingHours] = useState<number>(8000);
  const [energyCostPerKwh, setEnergyCostPerKwh] = useState<number>(0.1);
  const [inquiryOpen, setInquiryOpen] = useState(false);

  // ASTM C1129 simplified heat-loss reduction model (bare 6" valve vs 35mm removable jacket)
  const bareLossWatts = Math.round(2.5 * Math.pow(Math.max(tempC - 25, 0), 1.22));
  const insulatedLossWatts = Math.round(bareLossWatts * 0.1);
  const savedWattsPerUnit = bareLossWatts - insulatedLossWatts;

  const totalKwhSavedYear = (savedWattsPerUnit * valveCount * operatingHours) / 1000;
  const annualDollarsSaved = Math.round(totalKwhSavedYear * energyCostPerKwh);
  const co2MetricTonsSaved = Math.max(1, Math.round((totalKwhSavedYear * 0.42) / 1000));
  const estimatedCostOfJackets = valveCount * 380;
  const paybackMonths = Math.max(
    1,
    Math.round((estimatedCostOfJackets / (annualDollarsSaved || 1)) * 12 * 10) / 10
  );

  return (
    <div id="roi-calculator" className="bg-surface border border-rule rounded overflow-hidden">
      {/* Header Bar */}
      <div className="px-6 sm:px-8 py-6 border-b border-rule bg-wash flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-terracotta font-semibold">
            <Sliders className="w-3.5 h-3.5" />
            <span>Interactive ASTM C1129 Thermal Energy Audit Tool</span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink tracking-tight">
            Calculate Annual Energy Savings & CO₂ Reduction
          </h2>
        </div>
        <p className="text-xs text-graphite max-w-md">
          Adjust operating surface temperature and uninsulated component count to model direct factory ROI before requesting a formal thermal audit.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Left 6 Columns: Input Parameters */}
        <div className="lg:col-span-6 p-6 sm:p-8 space-y-6 border-b lg:border-b-0 lg:border-r border-rule">
          <div className="font-mono text-[11px] uppercase tracking-wider font-semibold text-graphite">
            Operating Parameters
          </div>

          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs font-semibold text-ink">
              <span className="flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-terracotta" />
                Operating Surface Temperature
              </span>
              <span className="font-mono text-sm font-bold text-terracotta tabular-nums">
                {tempC}°C ({Math.round(tempC * 1.8 + 32)}°F)
              </span>
            </div>
            <input
              type="range"
              min={80}
              max={650}
              step={10}
              value={tempC}
              onChange={(e) => setTempC(Number(e.target.value))}
              className="w-full h-1.5 bg-wash rounded appearance-none cursor-pointer accent-terracotta"
            />
            <div className="flex justify-between font-mono text-[10px] text-graphite">
              <span>80°C (Steam)</span>
              <span>350°C (Thermal Oil)</span>
              <span>650°C (Exhaust)</span>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs font-semibold text-ink">
              <span>Uninsulated Valves / Flanges</span>
              <span className="font-mono text-sm font-bold text-ink tabular-nums">
                {valveCount} units
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={100}
              step={1}
              value={valveCount}
              onChange={(e) => setValveCount(Number(e.target.value))}
              className="w-full h-1.5 bg-wash rounded appearance-none cursor-pointer accent-ink"
            />
            <div className="flex justify-between font-mono text-[10px] text-graphite">
              <span>1 unit</span>
              <span>50 units</span>
              <span>100 units</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div>
              <label className="block font-mono text-[10px] uppercase tracking-wider text-graphite font-semibold mb-1.5">
                Annual Operating Hours
              </label>
              <select
                value={operatingHours}
                onChange={(e) => setOperatingHours(Number(e.target.value))}
                className="w-full bg-stonebg border border-rule rounded px-3 py-2.5 text-xs font-mono text-ink focus:outline-none focus:border-terracotta"
              >
                <option value={4000}>4,000 hrs (1–2 shifts)</option>
                <option value={6000}>6,000 hrs</option>
                <option value={8000}>8,000 hrs (24/7 Continuous)</option>
                <option value={8760}>8,760 hrs (Full Year)</option>
              </select>
            </div>

            <div>
              <label className="block font-mono text-[10px] uppercase tracking-wider text-graphite font-semibold mb-1.5">
                Energy Cost ($/kWh)
              </label>
              <select
                value={energyCostPerKwh}
                onChange={(e) => setEnergyCostPerKwh(Number(e.target.value))}
                className="w-full bg-stonebg border border-rule rounded px-3 py-2.5 text-xs font-mono text-ink focus:outline-none focus:border-terracotta"
              >
                <option value={0.06}>$0.06 / kWh (Industrial Low)</option>
                <option value={0.1}>$0.10 / kWh (US / APAC Avg)</option>
                <option value={0.18}>$0.18 / kWh (EU Industrial)</option>
                <option value={0.25}>$0.25 / kWh (High Tariff)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Right 6 Columns: Structured Audit Output Ledger */}
        <div className="lg:col-span-6 p-6 sm:p-8 bg-stonebg/50 flex flex-col justify-between gap-6">
          <div className="space-y-5">
            <div className="font-mono text-[11px] uppercase tracking-wider font-semibold text-graphite">
              Estimated Annual Audit Output
            </div>

            {/* Primary Savings Figure */}
            <div className="bg-surface border border-rule rounded p-5 flex items-baseline justify-between gap-4">
              <div>
                <div className="font-mono text-[10px] uppercase tracking-wider text-graphite">
                  Estimated Annual Cost Savings
                </div>
                <div className="font-brand text-4xl sm:text-5xl font-extrabold text-terracotta tabular-nums mt-1">
                  ${annualDollarsSaved.toLocaleString()}
                  <span className="font-mono text-xs font-normal text-graphite ml-1.5">/ year</span>
                </div>
              </div>
              <div className="text-right">
                <div className="font-mono text-[10px] uppercase tracking-wider text-graphite">
                  Heat Loss Cut
                </div>
                <div className="font-mono text-xl font-bold text-ink mt-1">90%</div>
              </div>
            </div>

            {/* Secondary Tabular Metrics */}
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-surface border border-rule rounded p-3.5">
                <div className="font-mono text-[10px] uppercase text-graphite">Payback ROI</div>
                <div className="font-mono text-lg font-bold text-ink tabular-nums mt-1">
                  {paybackMonths} <span className="text-[11px] font-normal text-graphite">mo</span>
                </div>
              </div>
              <div className="bg-surface border border-rule rounded p-3.5">
                <div className="font-mono text-[10px] uppercase text-graphite">Energy Saved</div>
                <div className="font-mono text-lg font-bold text-ink tabular-nums mt-1">
                  {Math.round(totalKwhSavedYear / 1000).toLocaleString()}
                  <span className="text-[11px] font-normal text-graphite ml-1">MWh</span>
                </div>
              </div>
              <div className="bg-surface border border-rule rounded p-3.5">
                <div className="font-mono text-[10px] uppercase text-graphite flex items-center gap-1">
                  <Leaf className="w-3 h-3 text-emerald-700" />
                  CO₂ Cut
                </div>
                <div className="font-mono text-lg font-bold text-emerald-800 tabular-nums mt-1">
                  {co2MetricTonsSaved}
                  <span className="text-[11px] font-normal text-graphite ml-1">t/yr</span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-rule">
            <span className="font-mono text-[11px] text-graphite">
              Est. bare loss: {bareLossWatts.toLocaleString()} W/unit → {insulatedLossWatts.toLocaleString()} W insulated
            </span>
            <button
              type="button"
              onClick={() => setInquiryOpen(true)}
              className="px-5 py-3 bg-ink hover:bg-stone-800 text-white text-xs font-semibold rounded transition inline-flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <span>Request Formal Thermal Audit</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      <InquiryModal
        isOpen={inquiryOpen}
        onClose={() => setInquiryOpen(false)}
        initialMode="quote"
        defaultProduct={{
          name: `Custom Thermal Audit (${valveCount} units @ ${tempC}°C)`,
        }}
      />
    </div>
  );
}
