'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { X, Send, CheckCircle2, AlertCircle, ShieldCheck, Clock, Package, Video } from 'lucide-react';
import TurnstileWidget from '@/components/TurnstileWidget';
import { trackMetaEvent } from '@/lib/meta-pixel-client';

interface InquiryModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: 'quote' | 'sample' | 'tour';
  defaultProduct?: {
    id?: string;
    name?: string;
  };
}

const VOLUME_TIERS = ['Free Sample Box', 'Trial / LCL', '1×20GP Container', '1×40HQ+ Bulk', 'OEM Custom'];

export default function InquiryModal({
  isOpen,
  onClose,
  initialMode = 'quote',
  defaultProduct,
}: InquiryModalProps) {
  const [mode, setMode] = useState<'quote' | 'sample' | 'tour'>(initialMode);
  const [volumeTier, setVolumeTier] = useState<string>(
    initialMode === 'sample' ? 'Free Sample Box' : '1×40HQ+ Bulk'
  );
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    company: '',
    country: '',
    message: '',
    productId: defaultProduct?.id || '',
    productName: defaultProduct?.name || '',
  });

  const [turnstileToken, setTurnstileToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    setMode(initialMode);
    if (initialMode === 'sample') setVolumeTier('Free Sample Box');
    else if (initialMode === 'quote') setVolumeTier('1×40HQ+ Bulk');
  }, [initialMode, isOpen]);

  const handleTurnstileVerify = useCallback((t: string) => {
    setTurnstileToken(t);
  }, []);

  if (!isOpen) return null;

  const modeLabels = {
    quote: {
      title: 'Request Factory Quotation (RFQ)',
      subtitle: defaultProduct?.name
        ? `Product: ${defaultProduct.name}`
        : 'Direct ex-factory pricing & technical proposal within 24 hours',
      prefix: '[RFQ]',
      placeholder:
        'Specify material type, thickness, density, facing foil, operating temperature, and target destination port...',
    },
    sample: {
      title: 'Request Free Engineering Sample Box',
      subtitle: 'Physical material swatches (Glass Wool / Rubber Foam / Acoustic / Jacket) dispatched in 3–5 days',
      prefix: '[SAMPLE BOX]',
      placeholder:
        'List the material swatches you need (e.g. 25mm rubber foam, 50mm Class A1 glass wool board) and your courier shipping address...',
    },
    tour: {
      title: 'Book Live Video Factory Inspection',
      subtitle: 'Real-time WhatsApp or Zoom walk-through of our spinning/extrusion lines, fire lab & 40HQ loading yard',
      prefix: '[LIVE FACTORY TOUR]',
      placeholder:
        'Share your preferred date/time (with timezone), WhatsApp/Zoom contact, and which production line or lab test you want to inspect...',
    },
  };

  const currentMeta = modeLabels[mode];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setStatus('idle');
    setErrorMessage('');

    const structuredMessage = `${currentMeta.prefix} [Volume: ${volumeTier}]\n${formData.message}`;

    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          productName:
            formData.productName ||
            (mode === 'tour'
              ? 'Live Video Factory Tour'
              : mode === 'sample'
              ? 'Free Sample Box'
              : 'Factory Quotation'),
          message: structuredMessage,
          turnstileToken,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to submit request');
      }

      trackMetaEvent('Lead', {
        email: formData.email,
        phone: formData.phone,
        firstName: formData.name.split(/\s+/)[0],
        customData: {
          content_name: formData.productName || currentMeta.title,
          content_category: volumeTier,
          value: mode === 'sample' ? 50 : 200,
          currency: 'USD',
        },
      });

      setStatus('success');
    } catch (err: any) {
      setStatus('error');
      setErrorMessage(err.message || 'Network error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/70 backdrop-blur-[2px]">
      <div className="relative w-full max-w-2xl bg-surface border border-rule rounded shadow-elevated overflow-hidden max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="px-6 py-4 bg-ink text-white flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="font-mono text-[10px] uppercase tracking-widest text-terracotta font-semibold">
              ArmorTherm Direct Export Desk
            </div>
            <h3 className="font-display text-lg font-bold text-white tracking-tight">
              {currentMeta.title}
            </h3>
            <p className="text-xs text-stone-400">{currentMeta.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-stone-400 hover:text-white border border-stone-700 hover:border-stone-500 rounded transition"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Switcher Tabs */}
        <div className="grid grid-cols-3 border-b border-rule bg-wash text-xs font-semibold">
          <button
            type="button"
            onClick={() => setMode('quote')}
            className={`py-2.5 px-3 flex items-center justify-center gap-1.5 border-b-2 transition ${
              mode === 'quote'
                ? 'bg-surface border-terracotta text-ink'
                : 'border-transparent text-graphite hover:text-ink'
            }`}
          >
            <Send className="w-3.5 h-3.5 text-terracotta" />
            <span>Project Quote</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('sample');
              setVolumeTier('Free Sample Box');
            }}
            className={`py-2.5 px-3 flex items-center justify-center gap-1.5 border-b-2 transition ${
              mode === 'sample'
                ? 'bg-surface border-terracotta text-ink'
                : 'border-transparent text-graphite hover:text-ink'
            }`}
          >
            <Package className="w-3.5 h-3.5 text-terracotta" />
            <span>Free Sample Box</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('tour')}
            className={`py-2.5 px-3 flex items-center justify-center gap-1.5 border-b-2 transition ${
              mode === 'tour'
                ? 'bg-surface border-terracotta text-ink'
                : 'border-transparent text-graphite hover:text-ink'
            }`}
          >
            <Video className="w-3.5 h-3.5 text-terracotta" />
            <span>Video Factory Tour</span>
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {status === 'success' ? (
            <div className="text-center py-8 space-y-4">
              <div className="w-14 h-14 bg-emerald-50 text-emerald-700 rounded border border-emerald-200 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h4 className="font-display text-xl font-bold text-ink">
                Request Logged with Export Engineering Desk
              </h4>
              <p className="text-graphite text-sm max-w-md mx-auto leading-relaxed">
                Our technical sales engineer will respond to{' '}
                <strong className="text-ink font-mono">{formData.email}</strong> within{' '}
                <strong className="text-ink">24 business hours</strong> with full documentation and quotation.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setStatus('idle');
                    onClose();
                  }}
                  className="px-6 py-2.5 bg-ink hover:bg-stone-800 text-white rounded text-xs font-semibold transition"
                >
                  Close Window
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {status === 'error' && (
                <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded text-red-700 text-xs">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* Order Volume Tier Selector */}
              {mode !== 'tour' && (
                <div>
                  <label className="block text-[11px] font-mono uppercase tracking-wider font-semibold text-graphite mb-1.5">
                    Estimated Order Volume / Scope
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {VOLUME_TIERS.map((tier) => (
                      <button
                        type="button"
                        key={tier}
                        onClick={() => setVolumeTier(tier)}
                        className={`px-2.5 py-1.5 text-xs font-mono rounded border transition ${
                          volumeTier === tier
                            ? 'bg-terracotta-wash border-terracotta text-terracotta font-semibold'
                            : 'bg-stonebg border-rule text-graphite hover:border-ink hover:text-ink'
                        }`}
                      >
                        {tier}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-ink mb-1">
                    Full Name <span className="text-terracotta">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Markus Weber"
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
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="name@company.com"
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
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="+49 170 000000"
                    className="w-full bg-surface border border-rule rounded px-3.5 py-2.5 text-sm text-ink placeholder-stone-400 focus:outline-none focus:border-terracotta transition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink mb-1">Company Name</label>
                  <input
                    type="text"
                    value={formData.company}
                    onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                    placeholder="RheinTech MEP GmbH"
                    className="w-full bg-surface border border-rule rounded px-3.5 py-2.5 text-sm text-ink placeholder-stone-400 focus:outline-none focus:border-terracotta transition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink mb-1">
                    Destination Country
                  </label>
                  <input
                    type="text"
                    value={formData.country}
                    onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                    placeholder="Germany / UAE / USA"
                    className="w-full bg-surface border border-rule rounded px-3.5 py-2.5 text-sm text-ink placeholder-stone-400 focus:outline-none focus:border-terracotta transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink mb-1">
                  Specifications & Project Notes <span className="text-terracotta">*</span>
                </label>
                <textarea
                  required
                  rows={3}
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  placeholder={currentMeta.placeholder}
                  className="w-full bg-surface border border-rule rounded p-3.5 text-sm text-ink placeholder-stone-400 focus:outline-none focus:border-terracotta transition resize-none"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-graphite bg-stonebg px-3 py-2 rounded border border-rule">
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-terracotta" />
                  Strict NDA & CAD Drawing Confidentiality
                </span>
                <span className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-terracotta" />
                  24h Direct Factory Response
                </span>
              </div>

              <TurnstileWidget onVerify={handleTurnstileVerify} theme="light" />

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 px-6 bg-terracotta hover:bg-terracotta-hover text-white font-semibold rounded text-sm transition disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <Send className="w-4 h-4" />
                <span>
                  {loading
                    ? 'Submitting Request...'
                    : mode === 'tour'
                    ? 'Confirm Video Factory Tour Slot'
                    : mode === 'sample'
                    ? 'Dispatch Free Sample Box Request'
                    : 'Submit Factory RFQ'}
                </span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
