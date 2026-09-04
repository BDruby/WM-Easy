import React from 'react';
import { getAllSettings } from '@/lib/settings';
import {
  MapPin,
  Phone,
  Mail,
  Clock,
  ShieldCheck,
  Globe2,
  Send,
  MessageSquare
} from 'lucide-react';
import QuickInquirySection from '@/components/QuickInquirySection';
import { Metadata } from 'next';

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getAllSettings();
  return {
    title: `Contact & RFQ Quotation | ${settings.companyName}`,
    description: `Get in touch with ArmorTherm international sales engineering department. Direct factory quotes within 24 hours.`,
  };
}

export default async function ContactPage() {
  const settings = await getAllSettings();

  return (
    <div className="py-12 space-y-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="glass-panel rounded-3xl p-8 sm:p-12 border border-slate-700/80 bg-gradient-to-r from-slate-900 via-[#1c2541] to-slate-900 text-center space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-500/20 text-brand-teal text-xs font-semibold">
          <MessageSquare className="w-3.5 h-3.5" />
          Global Export & Engineering Inquiry Desk
        </div>
        <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
          Contact ArmorTherm
        </h1>
        <p className="text-slate-300 text-sm sm:text-base max-w-2xl mx-auto">
          Need a fast quotation, CAD drawing consultation, or product sample? Reach out to our technical sales engineers today.
        </p>
      </div>

      {/* 3 Contact Info Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-3">
          <div className="w-10 h-10 rounded-xl bg-brand-500/20 text-brand-teal flex items-center justify-center">
            <Phone className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-white text-base">Direct Hotline & WhatsApp</h3>
          <p className="text-xs text-slate-400">Instant messaging for urgent engineering inquiries.</p>
          <div className="pt-1">
            <a
              href={`tel:${(settings.whatsapp || settings.companyPhone || '').replace(/\s+/g, '')}`}
              className="text-sm font-semibold text-brand-teal hover:underline block"
            >
              {settings.whatsapp || settings.companyPhone}
            </a>
          </div>
        </div>

        <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-3">
          <div className="w-10 h-10 rounded-xl bg-brand-accent/20 text-brand-accent flex items-center justify-center">
            <Mail className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-white text-base">Corporate Email</h3>
          <p className="text-xs text-slate-400">Send drawings (STEP/CAD), RFQ lists, and project specifications.</p>
          <div className="pt-1">
            <a href={`mailto:${settings.companyEmail}`} className="text-sm font-semibold text-brand-accent hover:underline block">
              {settings.companyEmail}
            </a>
          </div>
        </div>

        <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
            <MapPin className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-white text-base">Factory & Export Office</h3>
          <p className="text-xs text-slate-400">{settings.companyAddress}</p>
          <div className="pt-1 text-xs text-emerald-400 font-medium">
            Response Time: Within 24 Hours
          </div>
        </div>
      </div>

      {/* Main Interactive RFQ Form */}
      <QuickInquirySection />
    </div>
  );
}
