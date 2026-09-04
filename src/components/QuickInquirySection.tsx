'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Send, CheckCircle2, AlertCircle, ShieldCheck, Clock, Mail, Phone } from 'lucide-react';
import TurnstileWidget from '@/components/TurnstileWidget';

export default function QuickInquirySection() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    company: '',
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
      } catch (e) {
        // Fallback
      }
    };
    loadSettings();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...formData, turnstileToken }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to submit inquiry');

      setSuccess(true);
      setFormData({ name: '', email: '', phone: '', company: '', message: '' });
    } catch (err: any) {
      setError(err.message || 'Submission error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="glass-panel rounded-3xl p-8 sm:p-12 border border-slate-700/80 bg-gradient-to-r from-slate-900/95 via-[#1c2541]/90 to-slate-900/95 shadow-2xl">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5 space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-500/20 text-brand-teal text-xs font-semibold">
            <Mail className="w-3.5 h-3.5" />
            24-Hour International Engineering Desk
          </div>
          <h2 className="text-3xl font-extrabold text-white tracking-tight">
            Ready to Cut Thermal Energy Costs?
          </h2>
          <p className="text-slate-300 text-sm leading-relaxed">
            Send us your operating temperature, equipment dimensions, or CAD drawings. Our thermal engineers will calculate precise heat savings and provide a competitive factory-direct quote.
          </p>

          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-3 text-xs text-slate-300">
              <ShieldCheck className="w-4 h-4 text-brand-teal" />
              <span>Full confidentiality and proprietary CAD protection guaranteed</span>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-300">
              <Clock className="w-4 h-4 text-brand-accent" />
              <span>Customized technical proposals delivered in 24 business hours</span>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-300">
              <Phone className="w-4 h-4 text-brand-teal" />
              <span>Direct WhatsApp Engineering Hotline: <strong>{hotline}</strong></span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          {success ? (
            <div className="p-8 rounded-2xl bg-slate-950/80 border border-emerald-500/40 text-center space-y-4">
              <div className="w-14 h-14 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold text-white">Inquiry Successfully Submitted!</h3>
              <p className="text-sm text-slate-300 max-w-md mx-auto">
                Thank you! Our international sales team has received your project details and will email you the engineering quotation within 24 hours.
              </p>
              <button
                onClick={() => setSuccess(false)}
                className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white rounded-lg transition"
              >
                Send Another Inquiry
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3 rounded-xl bg-red-950/40 border border-red-800/50 text-red-300 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <input
                    type="text"
                    required
                    placeholder="Your Name *"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full bg-slate-950/80 border border-slate-700 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-brand-accent transition"
                  />
                </div>
                <div>
                  <input
                    type="email"
                    required
                    placeholder="Business Email *"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full bg-slate-950/80 border border-slate-700 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-brand-accent transition"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <input
                    type="text"
                    placeholder="WhatsApp / Phone"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full bg-slate-950/80 border border-slate-700 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-brand-accent transition"
                  />
                </div>
                <div>
                  <input
                    type="text"
                    placeholder="Company & Country"
                    value={formData.company}
                    onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                    className="w-full bg-slate-950/80 border border-slate-700 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-brand-accent transition"
                  />
                </div>
              </div>

              <div>
                <textarea
                  required
                  rows={3}
                  placeholder="Describe your equipment (e.g. 6-inch steam valve, 350°C, 20 units required)... *"
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  className="w-full bg-slate-950/80 border border-slate-700 rounded-xl p-4 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-brand-accent transition resize-none"
                />
              </div>

              <TurnstileWidget onVerify={handleTurnstileVerify} theme="dark" />

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 px-6 bg-gradient-to-r from-brand-accent to-orange-600 hover:from-orange-500 hover:to-orange-700 text-white font-bold rounded-xl text-sm transition shadow-xl shadow-orange-500/25 active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2 glow-accent"
              >
                <Send className="w-4 h-4" />
                {loading ? 'Transmitting Request...' : 'Send Inquiry to Engineering Team'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
