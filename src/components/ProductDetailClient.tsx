'use client';

import React, { useState, useEffect } from 'react';
import { Send, Package, Video } from 'lucide-react';
import InquiryModal from '@/components/InquiryModal';
import { trackMetaEvent } from '@/lib/meta-pixel-client';

export default function ProductDetailClient({
  product,
  autoOpenRfq,
}: {
  product: { id: string; name: string; sku?: string | null };
  autoOpenRfq?: boolean;
}) {
  const [inquiryOpen, setInquiryOpen] = useState(autoOpenRfq || false);
  const [mode, setMode] = useState<'quote' | 'sample' | 'tour'>('quote');

  useEffect(() => {
    trackMetaEvent('ViewContent', {
      customData: {
        content_ids: [product.sku || product.id],
        content_name: product.name,
        content_type: 'product',
      },
    });
  }, [product.id, product.name, product.sku]);

  useEffect(() => {
    if (autoOpenRfq) {
      setMode('quote');
      setInquiryOpen(true);
    }
  }, [autoOpenRfq]);

  const openModal = (targetMode: 'quote' | 'sample' | 'tour') => {
    trackMetaEvent('InitiateCheckout', {
      customData: {
        content_name: product.name,
        content_category: targetMode,
      },
    });
    setMode(targetMode);
    setInquiryOpen(true);
  };

  return (
    <div className="space-y-3 pt-4 border-t border-rule">
      <div className="flex flex-col sm:flex-row gap-2.5">
        <button
          type="button"
          onClick={() => openModal('quote')}
          className="flex-1 py-3.5 px-5 bg-terracotta hover:bg-terracotta-hover text-white font-semibold rounded text-sm transition flex items-center justify-center gap-2"
        >
          <Send className="w-4 h-4" />
          <span>Request Factory Quotation (RFQ)</span>
        </button>

        <button
          type="button"
          onClick={() => openModal('sample')}
          className="py-3.5 px-5 bg-surface hover:bg-stonebg text-ink border border-ink font-semibold rounded text-sm transition flex items-center justify-center gap-2"
        >
          <Package className="w-4 h-4 text-terracotta" />
          <span>Free Sample Swatch</span>
        </button>
      </div>

      <button
        type="button"
        onClick={() => openModal('tour')}
        className="w-full py-2.5 px-4 bg-stonebg hover:bg-wash text-ink border border-rule rounded text-xs font-mono uppercase tracking-wider font-semibold transition flex items-center justify-center gap-2"
      >
        <Video className="w-3.5 h-3.5 text-terracotta" />
        <span>Schedule Live Video Factory & Lab Inspection for This SKU</span>
      </button>

      <InquiryModal
        isOpen={inquiryOpen}
        onClose={() => setInquiryOpen(false)}
        initialMode={mode}
        defaultProduct={{ id: product.id, name: product.name }}
      />
    </div>
  );
}
