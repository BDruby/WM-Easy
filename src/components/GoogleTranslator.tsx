'use client';

import React, { useState, useEffect } from 'react';
import { Globe, ChevronDown, Check, X } from 'lucide-react';

export const SUPPORTED_LANGUAGES = [
  { code: 'en', label: 'English', flag: '🇺🇸', name: 'English' },
  { code: 'es', label: 'Español', flag: '🇪🇸', name: 'Spanish' },
  { code: 'de', label: 'Deutsch', flag: '🇩🇪', name: 'German' },
  { code: 'fr', label: 'Français', flag: '🇫🇷', name: 'French' },
  { code: 'ar', label: 'العربية', flag: '🇸🇦', name: 'Arabic', rtl: true },
  { code: 'ru', label: 'Русский', flag: '🇷🇺', name: 'Russian' },
  { code: 'zh-CN', label: '中文 (简体)', flag: '🇨🇳', name: 'Chinese' },
  { code: 'pt', label: 'Português', flag: '🇧🇷', name: 'Portuguese' },
  { code: 'ja', label: '日本語', flag: '🇯🇵', name: 'Japanese' },
];

export default function GoogleTranslator() {
  const [currentLang, setCurrentLang] = useState('en');
  const [dropdownOpen, setDropdownOpen] = useState(false);

  useEffect(() => {
    // Read from cookie or localStorage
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

    // Set cookie for root domain and current domain
    const host = window.location.hostname;
    document.cookie = `googtrans=${cookieVal}; path=/;`;
    document.cookie = `googtrans=${cookieVal}; path=/; domain=${host};`;
    
    // Also try subdomain stripping if on domain
    const domainParts = host.split('.');
    if (domainParts.length > 2) {
      const rootDomain = domainParts.slice(-2).join('.');
      document.cookie = `googtrans=${cookieVal}; path=/; domain=.${rootDomain};`;
    }

    // Set document direction for RTL (Arabic)
    if (langCode === 'ar') {
      document.documentElement.dir = 'rtl';
    } else {
      document.documentElement.dir = 'ltr';
    }

    // Check if Google Translate combobox is already on the page
    const select = document.querySelector('.goog-te-combo') as HTMLSelectElement | null;
    if (select) {
      select.value = langTarget;
      select.dispatchEvent(new Event('change'));
    } else {
      // Reload page to apply google translate cookie
      window.location.reload();
    }
  };

  const activeLangObj = SUPPORTED_LANGUAGES.find((l) => l.code === currentLang || (currentLang === 'zh' && l.code === 'zh-CN')) || SUPPORTED_LANGUAGES[0];

  return (
    <div className="relative">
      <button
        onClick={() => setDropdownOpen(!dropdownOpen)}
        className="flex items-center gap-1.5 bg-slate-800/90 hover:bg-slate-700 text-slate-200 dark:text-slate-200 light:bg-slate-100 light:text-slate-800 light:hover:bg-slate-200 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition border border-slate-700/80 light:border-slate-300 shadow-sm active:scale-95"
        aria-label="Change Language"
      >
        <Globe className="w-3.5 h-3.5 text-brand-teal flex-shrink-0" />
        <span className="text-sm leading-none">{activeLangObj.flag}</span>
        <span className="hidden sm:inline">{activeLangObj.label}</span>
        <ChevronDown className={`w-3 h-3 opacity-60 ml-0.5 transition-transform duration-200 ${dropdownOpen ? 'rotate-180' : ''}`} />
      </button>

      {dropdownOpen && (
        <>
          {/* Backdrop Overlay to prevent touch propagation and ensure smooth closing */}
          <div
            className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm sm:bg-transparent sm:backdrop-blur-none"
            onClick={() => setDropdownOpen(false)}
          />

          {/* Responsive Dropdown Menu */}
          <div className="fixed sm:absolute left-1/2 sm:left-auto right-auto sm:right-0 -translate-x-1/2 sm:translate-x-0 top-16 sm:top-full sm:mt-1.5 w-[calc(100vw-32px)] max-w-[280px] sm:w-48 bg-[#0f172a] dark:bg-[#0f172a] light:bg-white border border-slate-700/80 dark:border-slate-700/80 light:border-slate-200 rounded-2xl sm:rounded-xl shadow-2xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="px-3.5 py-2.5 sm:py-2 text-[11px] sm:text-[10px] uppercase tracking-wider font-bold text-slate-400 dark:text-slate-400 light:text-slate-500 border-b border-slate-800 dark:border-slate-800 light:border-slate-100 flex items-center justify-between bg-slate-900/60 dark:bg-slate-900/60 light:bg-slate-50">
              <span className="flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-brand-teal" />
                Select Language
              </span>
              <button
                type="button"
                onClick={() => setDropdownOpen(false)}
                className="p-1 text-slate-400 hover:text-white rounded-lg sm:hidden"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Language Options List */}
            <div className="max-h-[60vh] sm:max-h-72 overflow-y-auto py-1 divide-y divide-slate-800/30">
              {SUPPORTED_LANGUAGES.map((lang) => {
                const isSelected = currentLang === lang.code || (currentLang === 'zh' && lang.code === 'zh-CN');
                return (
                  <button
                    key={lang.code}
                    onClick={() => changeLanguage(lang.code)}
                    className={`w-full text-left px-3.5 py-2.5 sm:py-2 text-xs flex items-center justify-between transition ${
                      isSelected
                        ? 'bg-brand-500/20 text-brand-teal font-bold'
                        : 'text-slate-200 dark:text-slate-200 light:text-slate-700 hover:bg-slate-800/70 dark:hover:bg-slate-800/70 light:hover:bg-slate-100'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="text-base sm:text-sm leading-none">{lang.flag}</span>
                      <span className="font-medium">{lang.label}</span>
                    </div>
                    {isSelected && <Check className="w-4 h-4 text-brand-teal flex-shrink-0" />}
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
