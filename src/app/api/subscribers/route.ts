import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getAdminSession } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const session = getAdminSession(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const subscribers = await prisma.subscriber.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json({ subscribers });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch subscribers' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, source } = body;

    if (!email || !email.includes('@')) {
      return NextResponse.json({ error: 'Valid email is required' }, { status: 400 });
    }

    const ipAddress = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'Unknown';

    const sub = await prisma.subscriber.upsert({
      where: { email: email.toLowerCase().trim() },
      update: { status: 'ACTIVE' },
      create: {
        email: email.toLowerCase().trim(),
        source: source || 'website_footer',
        ipAddress,
        status: 'ACTIVE',
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Thank you for subscribing to ArmorTherm technical updates!',
      subscriber: sub,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to subscribe' }, { status: 500 });
  }
}
