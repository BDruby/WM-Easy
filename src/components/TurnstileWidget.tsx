'use client';

import React, { useEffect, useRef, useState, memo } from 'react';

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: string | HTMLElement,
        options: {
          sitekey: string;
          callback?: (token: string) => void;
          'error-callback'?: (error: any) => void;
          'expired-callback'?: () => void;
          theme?: 'auto' | 'light' | 'dark';
          size?: 'normal' | 'compact' | 'flexible';
        }
      ) => string;
      reset: (widgetId?: string) => void;
      remove: (widgetId?: string) => void;
    };
  }
}

interface TurnstileWidgetProps {
  onVerify: (token: string) => void;
  siteKey?: string;
  theme?: 'auto' | 'light' | 'dark';
}

function TurnstileWidgetComponent({
  onVerify,
  siteKey: propSiteKey,
  theme = 'dark',
}: TurnstileWidgetProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [siteKey, setSiteKey] = useState<string>(propSiteKey || '');
  const [enabled, setEnabled] = useState<boolean>(true);
  const widgetIdRef = useRef<string | null>(null);
  const isRenderedRef = useRef<boolean>(false);

  // Store onVerify in a ref to decouple parent re-renders (e.g. typing in inputs) from Turnstile lifecycle
  const onVerifyRef = useRef(onVerify);
  useEffect(() => {
    onVerifyRef.current = onVerify;
  }, [onVerify]);

  // Fetch settings once on mount if propSiteKey is not passed directly
  useEffect(() => {
    if (!propSiteKey) {
      fetch('/api/settings')
        .then((res) => res.json())
        .then((data) => {
          if (data?.settings) {
            if (data.settings.turnstileEnabled === 'false') {
              setEnabled(false);
              onVerifyRef.current?.('DISABLED');
            } else {
              const k = data.settings.turnstileSiteKey || '';
              setSiteKey(k);
              if (!k) {
                setEnabled(false);
                onVerifyRef.current?.('NO_KEY_CONFIGURED');
              }
            }
          }
        })
        .catch(() => {
          setEnabled(false);
          onVerifyRef.current?.('ERROR');
        });
    }
  }, [propSiteKey]);

  // Render Turnstile widget once when siteKey & script are ready
  useEffect(() => {
    if (!enabled || !siteKey) return;
    if (isRenderedRef.current) return;

    const scriptId = 'cloudflare-turnstile-script';
    let script = document.getElementById(scriptId) as HTMLScriptElement | null;

    const renderWidget = () => {
      if (
        window.turnstile &&
        containerRef.current &&
        !isRenderedRef.current
      ) {
        try {
          // Clear any stale children inside container before rendering
          containerRef.current.innerHTML = '';
          const id = window.turnstile.render(containerRef.current, {
            sitekey: siteKey,
            theme: theme,
            callback: (token: string) => {
              onVerifyRef.current?.(token);
            },
            'error-callback': (err) => {
              console.warn('[Turnstile Error]', err);
            },
            'expired-callback': () => {
              onVerifyRef.current?.('');
            },
          });
          widgetIdRef.current = id;
          isRenderedRef.current = true;
        } catch (e) {
          console.warn('[Turnstile Render Error]', e);
        }
      }
    };

    if (!script) {
      script = document.createElement('script');
      script.id = scriptId;
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async = true;
      script.defer = true;
      script.onload = () => {
        renderWidget();
      };
      document.head.appendChild(script);
    } else {
      if (window.turnstile) {
        renderWidget();
      } else {
        script.addEventListener('load', renderWidget);
      }
    }

    return () => {
      if (widgetIdRef.current && window.turnstile) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch (e) {}
        widgetIdRef.current = null;
        isRenderedRef.current = false;
      }
    };
  }, [siteKey, enabled, theme]); // Note: onVerify is intentionally NOT in dependency array

  if (!enabled || !siteKey) {
    return null;
  }

  return (
    <div className="my-3 flex justify-center w-full">
      <div
        ref={containerRef}
        className="cf-turnstile-container min-h-[65px] min-w-[300px] flex items-center justify-center transition-opacity duration-300"
      />
    </div>
  );
}

// Memoize to prevent unnecessary re-rendering
const TurnstileWidget = memo(TurnstileWidgetComponent);
export default TurnstileWidget;
