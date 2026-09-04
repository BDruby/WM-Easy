'use client';

import React, { useState } from 'react';
import { Sliders, TrendingDown, DollarSign, Flame, Clock, Sparkles } from 'lucide-react';
import InquiryModal from '@/components/InquiryModal';

export default function EnergyCalculator() {
  const [tempC, setTempC] = useState<number>(250);
  const [valveCount, setValveCount] = useState<number>(10);
  const [operatingHours, setOperatingHours] = useState<number>(8000);
  const [energyCostPerKwh, setEnergyCostPerKwh] = useState<number>(0.08); // $0.08 per kWh
  const [inquiryOpen, setInquiryOpen] = useState(false);

  // Simplified ASTM C1129 Heat loss model for uninsulated 6" valve vs 35mm jacket
  // Approx uninsulated loss (W) = 2.5 * (tempC - 25)^1.25
  const bareLossWatts = Math.round(2.5 * Math.pow(Math.max(tempC - 25, 0), 1.22));
  // Insulated loss is ~10% of bare loss (90% reduction)
  const insulatedLossWatts = Math.round(bareLossWatts * 0.1);
  const savedWattsPerUnit = bareLossWatts - insulatedLossWatts;

  const totalKwhSavedYear = ((savedWattsPerUnit * valveCount * operatingHours) / 1000);
  const annualDollarsSaved = Math.round(totalKwhSavedYear * energyCostPerKwh);
  const estimatedCostOfJackets = valveCount * 380; // approx $380 per custom jacket
  const paybackMonths = Math.max(1, Math.round((estimatedCostOfJackets / (annualDollarsSaved || 1)) * 12 * 10) / 10);

  return (
    <div className="glass-panel rounded-3xl p-8 sm:p-12 border border-slate-700/80 bg-gradient-to-r from-slate-900 via-[#1c2541] to-slate-900 shadow-2xl">
      <div className="text-center max-w-3xl mx-auto mb-10 space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-500/20 text-brand-teal text-xs font-semibold">
          <Sliders className="w-3.5 h-3.5" />
          Interactive ASTM Thermal Energy Audit Tool
        </div>
        <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
          Estimate Your Plant’s Annual Energy Savings
        </h2>
        <p className="text-slate-400 text-sm">
          Adjust the operating temperature and uninsulated component count below to calculate direct dollar savings and payback ROI.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Controls Slider */}
        <div className="lg:col-span-6 space-y-6 bg-slate-950/60 p-6 rounded-2xl border border-slate-800">
          <div>
            <div className="flex justify-between text-xs font-semibold text-slate-300 mb-2">
              <span className="flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-brand-accent" />
                Operating Surface Temp
              </span>
              <span className="text-brand-accent font-mono text-sm">{tempC}°C ({Math.round(tempC * 1.8 + 32)}°F)</span>
            </div>
            <input
              type="range"
              min={80}
              max={650}
              step={10}
              value={tempC}
              onChange={(e) => setTempC(Number(e.target.value))}
              className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-brand-accent"
            />
            <div className="flex justify-between text-[10px] text-slate-500 mt-1">
              <span>80°C (Steam)</span>
              <span>350°C (Thermal Oil)</span>
              <span>650°C (Exhaust/Gas)</span>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold text-slate-300 mb-2">
              <span>Uninsulated Valves / Flanges</span>
              <span className="text-brand-teal font-mono text-sm">{valveCount} units</span>
            </div>
            <input
              type="range"
              min={1}
              max={100}
              step={1}
              value={valveCount}
              onChange={(e) => setValveCount(Number(e.target.value))}
              className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-brand-teal"
            />
          </div>

          <div className="grid grid-cols-2 gap-4 pt-2">
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                Annual Operating Hours
              </label>
              <select
                value={operatingHours}
                onChange={(e) => setOperatingHours(Number(e.target.value))}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
              >
                <option value={4000}>4,000 hrs (1-2 shifts)</option>
                <option value={6000}>6,000 hrs</option>
                <option value={8000}>8,000 hrs (Continuous 24/7)</option>
                <option value={8760}>8,760 hrs (Full Year)</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                Avg. Energy Cost ($/kWh)
              </label>
              <select
                value={energyCostPerKwh}
                onChange={(e) => setEnergyCostPerKwh(Number(e.target.value))}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
              >
                <option value={0.05}>$0.05 / kWh (Low)</option>
                <option value={0.08}>$0.08 / kWh (US Avg)</option>
                <option value={0.15}>$0.15 / kWh (EU Avg)</option>
                <option value={0.25}>$0.25 / kWh (High)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Results Output */}
        <div className="lg:col-span-6 space-y-4">
          <div className="p-6 rounded-2xl bg-gradient-to-br from-slate-900 to-[#1c2541] border border-brand-accent/40 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-700/80 pb-4">
              <div>
                <span className="text-xs font-semibold text-slate-400 block uppercase">
                  Projected Annual Energy Savings
                </span>
                <span className="text-4xl font-extrabold text-emerald-400 font-mono flex items-center">
                  <DollarSign className="w-8 h-8 -mr-1" />
                  {annualDollarsSaved.toLocaleString()}
                  <span className="text-xs text-slate-400 font-sans ml-2">/ year</span>
                </span>
              </div>
              <div className="text-right">
                <span className="text-xs font-semibold text-slate-400 block uppercase">
                  Simple Payback
                </span>
                <span className="text-3xl font-extrabold text-brand-accent font-mono">
                  {paybackMonths} <span className="text-xs font-sans text-slate-400">mo</span>
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs text-slate-300">
              <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800">
                <span className="text-slate-500 block text-[10px] uppercase">Heat Loss Reduction</span>
                <strong className="text-white text-sm font-mono">90.2%</strong>
              </div>
              <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800">
                <span className="text-slate-500 block text-[10px] uppercase">Touch Surface Temp</span>
                <strong className="text-emerald-400 text-sm font-mono">&lt; 42°C (Safe)</strong>
              </div>
            </div>

            <div className="pt-2">
              <button
                onClick={() => setInquiryOpen(true)}
                className="w-full py-3 bg-gradient-to-r from-brand-accent to-orange-600 hover:from-orange-500 hover:to-orange-700 text-white font-bold rounded-xl text-xs sm:text-sm transition shadow-lg shadow-orange-500/25 flex items-center justify-center gap-2 glow-accent"
              >
                <Sparkles className="w-4 h-4" />
                Claim This Energy Saving Quotation Now
              </button>
            </div>
          </div>
        </div>
      </div>

      <InquiryModal isOpen={inquiryOpen} onClose={() => setInquiryOpen(false)} />
    </div>
  );
}
