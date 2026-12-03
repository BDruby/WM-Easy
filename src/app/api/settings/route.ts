import { NextRequest, NextResponse } from 'next/server';
import { getAllSettings, updateSettings } from '@/lib/settings';
import { getAdminSession } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const settings = await getAllSettings();
    const session = getAdminSession(req);
    if (!session) {
      // Mask sensitive server-only credentials for public storefront requests
      const sanitized = {
        ...settings,
        metaCapiToken: '',
        metaPageAccessToken: '',
        metaWebhookVerifyToken: '',
        openaiApiKey: '',
        smtpPass: '',
        r2SecretAccessKey: '',
        turnstileSecretKey: '',
      };
      return NextResponse.json({ settings: sanitized });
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
