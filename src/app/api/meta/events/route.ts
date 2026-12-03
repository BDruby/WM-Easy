import { NextRequest, NextResponse } from 'next/server';
import { sendMetaCapiEvent } from '@/lib/meta-capi';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      eventName,
      eventId,
      eventSourceUrl,
      fbp,
      fbc,
      email,
      phone,
      firstName,
      country,
      customData,
    } = body || {};

    if (!eventName || typeof eventName !== 'string') {
      return NextResponse.json({ error: 'eventName is required' }, { status: 400 });
    }

    const forwardedFor = req.headers.get('x-forwarded-for') || '';
    const clientIp = forwardedFor.split(',')[0]?.trim() || req.headers.get('x-real-ip') || undefined;
    const userAgent = req.headers.get('user-agent') || undefined;

    const result = await sendMetaCapiEvent({
      eventName,
      eventId,
      eventSourceUrl: eventSourceUrl || req.headers.get('referer') || undefined,
      clientIp,
      userAgent,
      fbp: fbp || req.cookies.get('_fbp')?.value,
      fbc: fbc || req.cookies.get('_fbc')?.value,
      email,
      phone,
      firstName,
      country,
      customData: typeof customData === 'object' && customData !== null ? customData : {},
    });

    return NextResponse.json({ success: true, ...result });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'CAPI dispatch failed' },
      { status: 500 }
    );
  }
}
