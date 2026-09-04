'use client';

import React, { useState, useEffect } from 'react';
import { Send, Download, Phone, Mail } from 'lucide-react';
import InquiryModal from '@/components/InquiryModal';

export default function ProductDetailClient({
  product,
  autoOpenRfq,
}: {
  product: { id: string; name: string; sku?: string | null };
  autoOpenRfq?: boolean;
}) {
  const [inquiryOpen, setInquiryOpen] = useState(autoOpenRfq || false);

  useEffect(() => {
    if (autoOpenRfq) {
      setInquiryOpen(true);
    }
  }, [autoOpenRfq]);

  return (
    <div className="space-y-4 pt-4 border-t border-slate-800">
      <div className="flex flex-col sm:flex-row gap-3">
        <button
          onClick={() => setInquiryOpen(true)}
          className="flex-1 py-3.5 px-6 bg-gradient-to-r from-brand-accent to-orange-600 hover:from-orange-500 hover:to-orange-700 text-white font-bold rounded-xl text-sm transition shadow-xl shadow-orange-500/25 active:scale-95 flex items-center justify-center gap-2 glow-accent"
        >
          <Send className="w-4 h-4" />
          Request Factory Quotation (RFQ)
        </button>

        <button
          onClick={() => setInquiryOpen(true)}
          className="py-3.5 px-5 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white rounded-xl text-sm font-semibold transition border border-slate-700 flex items-center justify-center gap-2"
        >
          <Download className="w-4 h-4 text-brand-teal" />
          PDF Datasheet
        </button>
      </div>

      <InquiryModal
        isOpen={inquiryOpen}
        onClose={() => setInquiryOpen(false)}
        defaultProduct={{ id: product.id, name: product.name }}
      />
    </div>
  );
}
