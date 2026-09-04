import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getAdminSession } from '@/lib/auth';
import { sendInquiryNotification, sendAutoReplyToClient } from '@/lib/mailer';
import { verifyTurnstileToken } from '@/lib/turnstile';

export async function GET(req: NextRequest) {
  const session = getAdminSession(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status');
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '50', 10);
    const skip = (page - 1) * limit;

    const where: any = {};
    if (status) {
      where.status = status;
    }

    const [inquiries, total, unreadCount] = await Promise.all([
      prisma.inquiry.findMany({
        where,
        include: { product: true },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.inquiry.count({ where }),
      prisma.inquiry.count({ where: { isRead: false } }),
    ]);

    return NextResponse.json({ inquiries, total, unreadCount, page, limit });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch inquiries' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, email, phone, country, company, message, productId, productName, turnstileToken } = body;

    const ipAddress = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'Unknown';
    const userAgent = req.headers.get('user-agent') || 'Unknown';

    // Verify Turnstile Captcha
    const turnstileCheck = await verifyTurnstileToken(turnstileToken, ipAddress);
    if (!turnstileCheck.success) {
      return NextResponse.json({ error: turnstileCheck.message || 'Captcha verification failed' }, { status: 400 });
    }

    if (!name || !email || !message) {
      return NextResponse.json({ error: 'Name, email, and message are required' }, { status: 400 });
    }

    const inquiry = await prisma.inquiry.create({
      data: {
        name,
        email,
        phone,
        country,
        company,
        message,
        productId: productId || null,
        productName: productName || (productId ? undefined : 'General Inquiry'),
        ipAddress,
        userAgent,
        status: 'NEW',
        isRead: false,
      },
    });

    if (productId) {
      prisma.product.update({
        where: { id: productId },
        data: { inquiryCount: { increment: 1 } },
      }).catch(() => {});
    }

    // Trigger instant email notification asynchronously
    sendInquiryNotification({
      name,
      email,
      phone,
      country,
      company,
      productName,
      message,
    }).catch((err) => console.error('[Mailer Async Warning]', err));

    sendAutoReplyToClient({ name, email }).catch((err) =>
      console.error('[Mailer AutoReply Async Warning]', err)
    );

    return NextResponse.json({
      success: true,
      message: 'Thank you! Your inquiry has been received. Our sales engineer will contact you within 24 hours.',
      inquiryId: inquiry.id,
    });
  } catch (error: any) {
    console.error('[Submit Inquiry Error]', error);
    return NextResponse.json({ error: error.message || 'Failed to submit inquiry' }, { status: 500 });
  }
}
