import { NextRequest, NextResponse } from 'next/server';
import { getAllSettings, updateSettings, SiteSettings } from '@/lib/settings';
import { getAdminSession } from '@/lib/auth';

const PUBLIC_SETTINGS_ALLOWLIST: Array<keyof SiteSettings> = [
  'companyName',
  'companyTagline',
  'companyAddress',
  'companyPhone',
  'companyEmail',
  'whatsapp',
  'skype',
  'wechat',
  'siteTitle',
  'siteKeywords',
  'siteDescription',
  'canonicalBaseUrl',
  'googleAnalyticsId',
  'geoRegion',
  'geoPlacename',
  'geoPosition',
  'facebookUrl',
  'linkedinUrl',
  'twitterUrl',
  'youtubeUrl',
  'instagramUrl',
  'defaultLanguage',
  'enabledLanguages',
  'turnstileEnabled',
  'turnstileSiteKey',
  'metaPixelId',
];

export async function GET(req: NextRequest) {
  try {
    const settings = await getAllSettings();
    const session = getAdminSession(req);
    if (!session) {
      // Return only explicit public storefront keys for unauthenticated requests
      const publicSettings: Partial<SiteSettings> = {};
      for (const key of PUBLIC_SETTINGS_ALLOWLIST) {
        publicSettings[key] = settings[key];
      }
      return NextResponse.json({ settings: publicSettings });
    }
    return NextResponse.json({ settings });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch settings' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = getAdminSession(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const updated = await updateSettings(body);
    return NextResponse.json({ success: true, settings: updated });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to update settings' }, { status: 500 });
  }
}
