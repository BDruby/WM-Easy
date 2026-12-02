'use client';

import React, { useState } from 'react';
import { Plus, Minus } from 'lucide-react';
import { HOMEPAGE_ENGINEERING_FAQS } from '@/lib/homepage-faqs';

export default function EngineeringFaq() {
  const [openIndex, setOpenIndex] = useState<number>(0);

  return (
    <div className="divide-y divide-rule border-t border-b border-rule bg-surface">
      {HOMEPAGE_ENGINEERING_FAQS.map((item, idx) => {
        const isOpen = openIndex === idx;
        return (
          <div key={item.question} className="transition">
            <button
              type="button"
              onClick={() => setOpenIndex(isOpen ? -1 : idx)}
              aria-expanded={isOpen}
              className="w-full py-5 px-5 sm:px-6 text-left flex items-start justify-between gap-4 hover:bg-stonebg/60 transition"
            >
              <div className="flex items-start gap-3.5">
                <span className="font-mono text-xs font-semibold text-terracotta pt-0.5 flex-shrink-0">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span className="font-display text-sm sm:text-base font-bold text-ink leading-snug">
                  {item.question}
                </span>
              </div>
              <span className="p-1 border border-rule rounded text-graphite flex-shrink-0 mt-0.5 bg-surface">
                {isOpen ? <Minus className="w-3.5 h-3.5 text-terracotta" /> : <Plus className="w-3.5 h-3.5" />}
              </span>
            </button>
            {isOpen && (
              <div className="px-5 sm:px-6 pb-5 pl-12 sm:pl-14 text-sm text-graphite leading-relaxed">
                {item.answer}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
