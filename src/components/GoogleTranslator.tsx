'use client';

import React, { useState, useEffect } from 'react';
import { Globe, ChevronDown, Check, X } from 'lucide-react';

export const SUPPORTED_LANGUAGES = [
  { code: 'en', short: 'EN', label: 'English', name: 'English' },
  { code: 'de', short: 'DE', label: 'Deutsch', name: 'German' },
  { code: 'es', short: 'ES', label: 'Español', name: 'Spanish' },
  { code: 'fr', short: 'FR', label: 'Français', name: 'French' },
  { code: 'ar', short: 'AR', label: 'العربية', name: 'Arabic', rtl: true },
  { code: 'ru', short: 'RU', label: 'Русский', name: 'Russian' },
  { code: 'zh-CN', short: 'ZH', label: '中文 (简体)', name: 'Chinese' },
  { code: 'pt', short: 'PT', label: 'Português', name: 'Portuguese' },
  { code: 'ja', short: 'JA', label: '日本語', name: 'Japanese' },
];

export default function GoogleTranslator() {
  const [currentLang, setCurrentLang] = useState('en');
  const [dropdownOpen, setDropdownOpen] = useState(false);

  useEffect(() => {
    const getCookie = (name: string) => {
      const match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
      return match ? match[2] : null;
    };

    const cookieVal = getCookie('googtrans');
    if (cookieVal) {
      const parts = cookieVal.split('/');
      const code = parts[parts.length - 1];
      if (code) setCurrentLang(code);
    } else {
      const saved = localStorage.getItem('armor_lang');
      if (saved) setCurrentLang(saved);
    }
  }, []);

  const changeLanguage = (langCode: string) => {
    setCurrentLang(langCode);
    setDropdownOpen(false);
    localStorage.setItem('armor_lang', langCode);

    const langTarget = langCode === 'zh' ? 'zh-CN' : langCode;
    const cookieVal = `/en/${langTarget}`;

    const host = window.location.hostname;
    document.cookie = `googtrans=${cookieVal}; path=/;`;
    document.cookie = `googtrans=${cookieVal}; path=/; domain=${host};`;

    const domainParts = host.split('.');
    if (domainParts.length > 2) {
      const rootDomain = domainParts.slice(-2).join('.');
      document.cookie = `googtrans=${cookieVal}; path=/; domain=.${rootDomain};`;
    }

    document.documentElement.dir = langCode === 'ar' ? 'rtl' : 'ltr';

    const select = document.querySelector('.goog-te-combo') as HTMLSelectElement | null;
    if (select) {
      select.value = langTarget;
      select.dispatchEvent(new Event('change'));
    } else {
      window.location.reload();
    }
  };

  const activeLangObj =
    SUPPORTED_LANGUAGES.find(
      (l) => l.code === currentLang || (currentLang === 'zh' && l.code === 'zh-CN')
    ) || SUPPORTED_LANGUAGES[0];

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setDropdownOpen(!dropdownOpen)}
        className="flex items-center gap-1.5 px-2 py-1 text-[11px] font-mono font-medium text-stone-300 hover:text-white border border-stone-700 hover:border-stone-500 rounded transition"
        aria-label="Change Language"
      >
        <Globe className="w-3 h-3 text-terracotta flex-shrink-0" />
        <span>{activeLangObj.short}</span>
        <ChevronDown
          className={`w-3 h-3 opacity-70 transition-transform duration-200 ${
            dropdownOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {dropdownOpen && (
        <>
          <div
            className="fixed inset-0 z-40 bg-ink/40 sm:bg-transparent"
            onClick={() => setDropdownOpen(false)}
          />
          <div className="fixed sm:absolute left-1/2 sm:left-auto right-auto sm:right-0 -translate-x-1/2 sm:translate-x-0 top-16 sm:top-full sm:mt-1.5 w-[calc(100vw-32px)] max-w-[260px] sm:w-48 bg-surface border border-rule rounded shadow-elevated z-50 overflow-hidden">
            <div className="px-3 py-2 text-[10px] font-mono uppercase tracking-wider font-semibold text-graphite border-b border-rule bg-wash flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Globe className="w-3 h-3 text-terracotta" />
                Region / Language
              </span>
              <button
                type="button"
                onClick={() => setDropdownOpen(false)}
                className="p-0.5 text-graphite hover:text-ink sm:hidden"
                aria-label="Close"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="max-h-72 overflow-y-auto py-1 divide-y divide-rule/60">
              {SUPPORTED_LANGUAGES.map((lang) => {
                const isSelected =
                  currentLang === lang.code || (currentLang === 'zh' && lang.code === 'zh-CN');
                return (
                  <button
                    type="button"
                    key={lang.code}
                    onClick={() => changeLanguage(lang.code)}
                    className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between transition ${
                      isSelected
                        ? 'bg-terracotta-wash text-terracotta font-semibold'
                        : 'text-ink hover:bg-stonebg'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] text-graphite w-5">{lang.short}</span>
                      <span>{lang.label}</span>
                    </div>
                    {isSelected && <Check className="w-3.5 h-3.5 text-terracotta flex-shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
