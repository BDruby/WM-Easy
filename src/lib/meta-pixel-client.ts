'use client';

declare global {
  interface Window {
    fbq?: (...args: any[]) => void;
    _fbq?: any;
  }
}

function getCookie(name: string): string | undefined {
  if (typeof document === 'undefined') return undefined;
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : undefined;
}

export interface TrackMetaEventOptions {
  email?: string;
  phone?: string;
  firstName?: string;
  country?: string;
  customData?: Record<string, unknown>;
}

/**
 * Fires BOTH Browser Meta Pixel (fbq) AND Server-Side Conversions API (/api/meta/events)
 * with a shared eventId for exact Meta deduplication.
 */
export function trackMetaEvent(
  eventName: 'PageView' | 'ViewContent' | 'Lead' | 'Contact' | 'CustomizeProduct' | 'InitiateCheckout' | string,
  options: TrackMetaEventOptions = {}
): string {
  const eventId = `at_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;

  if (typeof window !== 'undefined' && typeof window.fbq === 'function') {
    try {
      window.fbq('track', eventName, options.customData || {}, { eventID: eventId });
    } catch {
      // Ignore pixel blockers
    }
  }

  if (typeof window !== 'undefined') {
    const payload = {
      eventName,
      eventId,
      eventSourceUrl: window.location.href,
      fbp: getCookie('_fbp'),
      fbc: getCookie('_fbc'),
      email: options.email,
      phone: options.phone,
      firstName: options.firstName,
      country: options.country,
      customData: options.customData || {},
    };

    // Fire-and-forget CAPI mirror (keepalive survives navigation)
    fetch('/api/meta/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => {});
  }

  return eventId;
}
