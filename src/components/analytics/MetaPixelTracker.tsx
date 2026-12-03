'use client';

import React, { useEffect, useRef } from 'react';
import Script from 'next/script';
import { usePathname } from 'next/navigation';
import { trackMetaEvent } from '@/lib/meta-pixel-client';

interface MetaPixelTrackerProps {
  pixelId?: string;
}

export default function MetaPixelTracker({ pixelId }: MetaPixelTrackerProps) {
  const pathname = usePathname();
  const initializedRef = useRef(false);

  const cleanPixelId = (pixelId || '').trim();
  const isAdmin = pathname?.startsWith('/admin');

  useEffect(() => {
    if (!cleanPixelId || isAdmin) return;
    // Skip duplicate first PageView handled by inline bootstrap, track subsequent SPA transitions
    if (!initializedRef.current) {
      initializedRef.current = true;
      trackMetaEvent('PageView', { customData: { path: pathname } });
      return;
    }
    trackMetaEvent('PageView', { customData: { path: pathname } });
  }, [pathname, cleanPixelId, isAdmin]);

  if (!cleanPixelId || isAdmin) return null;

  return (
    <Script id="meta-pixel-base" strategy="afterInteractive">
      {`
        !function(f,b,e,v,n,t,s)
        {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
        n.callMethod.apply(n,arguments):n.queue.push(arguments)};
        if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
        n.queue=[];t=b.createElement(e);t.async=!0;
        t.src=v;s=b.getElementsByTagName(e)[0];
        s.parentNode.insertBefore(t,s)}(window, document,'script',
        'https://connect.facebook.net/en_US/fbevents.js');
        fbq('init', '${cleanPixelId.replace(/[^0-9]/g, '')}');
      `}
    </Script>
  );
}
