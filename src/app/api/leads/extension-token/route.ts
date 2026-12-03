import { NextRequest, NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/auth';
import { getOrCreateExtensionToken, rotateExtensionToken } from '@/lib/extension-auth';

export async function GET(req: NextRequest) {
  const session = getAdminSession(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const token = await getOrCreateExtensionToken();
    return NextResponse.json({ success: true, token });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to load extension token' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const session = getAdminSession(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const token = await rotateExtensionToken();
    return NextResponse.json({
      success: true,
      token,
      message: 'Extension sync token rotated successfully.',
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to rotate extension token' },
      { status: 500 }
    );
  }
}
