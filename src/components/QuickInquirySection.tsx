'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Send,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Clock,
  Phone,
  Package,
  Video,
} from 'lucide-react';
import TurnstileWidget from '@/components/TurnstileWidget';
import { trackMetaEvent } from '@/lib/meta-pixel-client';

const VOLUME_TIERS = ['Free Sample Box', 'Trial / LCL', '1×20GP', '1×40HQ+', 'OEM Custom'];

export default function QuickInquirySection() {
  const [requestType, setRequestType] = useState<'quote' | 'sample' | 'tour'>('quote');
  const [volumeTier, setVolumeTier] = useState('1×40HQ+');
  const [materialSystem, setMaterialSystem] = useState('Glass Wool Insulation (Class A1)');
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    company: '',
    country: '',
    message: '',
  });

  const [hotline, setHotline] = useState('+86 138 0000 8888');
  const [turnstileToken, setTurnstileToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const handleTurnstileVerify = useCallback((t: string) => {
    setTurnstileToken(t);
  }, []);

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const res = await fetch('/api/settings');
        const data = await res.json();
        if (data?.settings) {
          setHotline(data.settings.whatsapp || data.settings.companyPhone || '+86 138 0000 8888');
        }
      } catch {
        // Fallback
      }
    };
    loadSettings();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const tag =
      requestType === 'sample'
        ? '[SAMPLE BOX]'
        : requestType === 'tour'
        ? '[LIVE VIDEO FACTORY TOUR]'
        : '[PROJECT RFQ]';

    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          productName: `${materialSystem} (${volumeTier})`,
          message: `${tag} [System: ${materialSystem}] [Volume: ${volumeTier}]\n${formData.message}`,
          turnstileToken,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to submit inquiry');

      trackMetaEvent('Lead', {
        email: formData.email,
        phone: formData.phone,
        firstName: formData.name.split(/\s+/)[0],
        customData: {
          content_name: materialSystem,
          content_category: `${requestType} · ${volumeTier}`,
          value: requestType === 'sample' ? 50 : 250,
          currency: 'USD',
        },
      });

      setSuccess(true);
      setFormData({ name: '', email: '', phone: '', company: '', country: '', message: '' });
    } catch (err: any) {
      setError(err.message || 'Submission error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id="rfq-desk" className="bg-surface border border-rule rounded overflow-hidden">
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Left Export Authority Info Panel */}
        <div className="lg:col-span-5 bg-ink text-white p-8 sm:p-10 flex flex-col justify-between gap-8">
          <div className="space-y-5">
            <div className="font-mono text-[11px] uppercase tracking-widest text-terracotta font-semibold">
              Direct Export Engineering Desk
            </div>
            <h2 className="font-display text-3xl font-bold text-white tracking-tight leading-tight">
              Request Ex-Factory Pricing, Free Samples, or a Live Video Plant Tour
            </h2>
            <p className="text-sm text-stone-400 leading-relaxed">
              Send your thermal specification, pipe schedule, or container requirement. Our engineers respond directly from the factory floor with ASTM/EN compliance reports and optimized 40HQ loading quotes.
            </p>
          </div>

          <div className="space-y-4 pt-6 border-t border-stone-800 text-xs text-stone-300">
            <div className="flex items-start gap-3">
              <Package className="w-4 h-4 text-terracotta flex-shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-white">3–5 Day Free Sample Box Dispatch</div>
                <div className="text-stone-400 mt-0.5">Physical glass wool, rubber foam & acoustic swatches via DHL/FedEx</div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Video className="w-4 h-4 text-terracotta flex-shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-white">Live WhatsApp / Zoom Factory Audit</div>
                <div className="text-stone-400 mt-0.5">Inspect our production lines, combustion lab & loading yard in real time</div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <ShieldCheck className="w-4 h-4 text-terracotta flex-shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-white">SGS / Intertek Pre-Shipment QC Supported</div>
                <div className="text-stone-400 mt-0.5">Full batch test certificates & NDA protection for OEM/ODM partners</div>
              </div>
            </div>
            <div className="flex items-center gap-3 pt-2 border-t border-stone-800">
              <Phone className="w-4 h-4 text-terracotta flex-shrink-0" />
              <span className="font-mono text-xs text-stone-200">
                WhatsApp Direct: <strong>{hotline}</strong>
              </span>
            </div>
          </div>
        </div>

        {/* Right Structured Project RFQ Form */}
        <div className="lg:col-span-7 p-8 sm:p-10 bg-surface">
          {success ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-4">
              <div className="w-14 h-14 rounded bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className="font-display text-2xl font-bold text-ink">
                Engineering Inquiry Received
              </h3>
              <p className="text-sm text-graphite max-w-md leading-relaxed">
                Thank you. Your request has been routed to our international export engineering desk. Expect a formal response and datasheet package within 24 business hours.
              </p>
              <button
                type="button"
                onClick={() => setSuccess(false)}
                className="px-5 py-2.5 bg-ink hover:bg-stone-800 text-xs font-semibold text-white rounded transition"
              >
                Submit Another Request
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Segmented Request Mode Selector */}
              <div className="grid grid-cols-3 gap-2 p-1 bg-wash border border-rule rounded">
                {[
                  { id: 'quote', label: 'Project Quotation' },
                  { id: 'sample', label: 'Free Sample Box' },
                  { id: 'tour', label: 'Video Factory Tour' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setRequestType(tab.id as 'quote' | 'sample' | 'tour');
                      if (tab.id === 'sample') setVolumeTier('Free Sample Box');
                    }}
                    className={`py-2 px-2 text-xs font-semibold rounded transition ${
                      requestType === tab.id
                        ? 'bg-surface text-ink shadow-hairline border border-rule'
                        : 'text-graphite hover:text-ink'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {error && (
                <div className="p-3 rounded bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-ink mb-1">
                    Material System
                  </label>
                  <select
                    value={materialSystem}
                    onChange={(e) => setMaterialSystem(e.target.value)}
                    className="w-full bg-surface border border-rule rounded px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:border-terracotta transition"
                  >
                    <option>Glass Wool Insulation (Class A1)</option>
                    <option>Closed-Cell Elastomeric Rubber Foam (Class 0)</option>
                    <option>Acoustic Soundproofing Panels (NRC 0.95)</option>
                    <option>Removable Valve & Flange Jackets (1000°C)</option>
                    <option>Multi-Product OEM / Container Mix</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-ink mb-1">
                    Estimated Order Volume
                  </label>
                  <select
                    value={volumeTier}
                    onChange={(e) => setVolumeTier(e.target.value)}
                    className="w-full bg-surface border border-rule rounded px-3.5 py-2.5 text-sm text-ink font-mono focus:outline-none focus:border-terracotta transition"
                  >
                    {VOLUME_TIERS.map((tier) => (
                      <option key={tier} value={tier}>
                        {tier}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-ink mb-1">
                    Full Name <span className="text-terracotta">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Your Name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full bg-surface border border-rule rounded px-3.5 py-2.5 text-sm text-ink placeholder-stone-400 focus:outline-none focus:border-terracotta transition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink mb-1">
                    Corporate Email <span className="text-terracotta">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="name@company.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full bg-surface border border-rule rounded px-3.5 py-2.5 text-sm text-ink placeholder-stone-400 focus:outline-none focus:border-terracotta transition"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-ink mb-1">
                    WhatsApp / Phone
                  </label>
                  <input
                    type="text"
                    placeholder="+1 / +49 / +971..."
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full bg-surface border border-rule rounded px-3.5 py-2.5 text-sm text-ink placeholder-stone-400 focus:outline-none focus:border-terracotta transition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink mb-1">Company</label>
                  <input
                    type="text"
                    placeholder="Company Name"
                    value={formData.company}
                    onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                    className="w-full bg-surface border border-rule rounded px-3.5 py-2.5 text-sm text-ink placeholder-stone-400 focus:outline-none focus:border-terracotta transition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink mb-1">
                    Destination Country
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Germany, UAE"
                    value={formData.country}
                    onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                    className="w-full bg-surface border border-rule rounded px-3.5 py-2.5 text-sm text-ink placeholder-stone-400 focus:outline-none focus:border-terracotta transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink mb-1">
                  Technical Specifications & Project Notes <span className="text-terracotta">*</span>
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="Share required thickness, density (kg/m³), foil facing, operating temp, target port, or preferred video tour time..."
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  className="w-full bg-surface border border-rule rounded p-3.5 text-sm text-ink placeholder-stone-400 focus:outline-none focus:border-terracotta transition resize-none"
                />
              </div>

              <TurnstileWidget onVerify={handleTurnstileVerify} theme="light" />

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
                <div className="flex items-center gap-2 text-xs font-mono text-graphite">
                  <Clock className="w-3.5 h-3.5 text-terracotta" />
                  <span>Direct factory response within 24h</span>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="py-3.5 px-7 bg-terracotta hover:bg-terracotta-hover text-white font-semibold rounded text-sm transition disabled:opacity-50 inline-flex items-center justify-center gap-2"
                >
                  <Send className="w-4 h-4" />
                  <span>{loading ? 'Submitting...' : 'Submit Engineering Inquiry'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
