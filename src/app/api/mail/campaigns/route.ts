import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getAdminSession } from '@/lib/auth';
import { getTransporter } from '@/lib/mailer';

export async function GET(req: NextRequest) {
  const session = getAdminSession(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const campaigns = await prisma.emailCampaign.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json({ campaigns });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch campaigns' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = getAdminSession(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { title, subject, content, recipientGroup } = body;

    if (!title || !subject || !content) {
      return NextResponse.json({ error: 'Title, subject, and content are required' }, { status: 400 });
    }

    // 1. Create campaign record
    const campaign = await prisma.emailCampaign.create({
      data: {
        title,
        subject,
        content,
        recipientGroup: recipientGroup || 'ALL',
        status: 'SENDING',
      },
    });

    // 2. Fetch recipients
    let recipients: string[] = [];
    if (recipientGroup === 'SUBSCRIBERS' || recipientGroup === 'ALL') {
      const subs = await prisma.subscriber.findMany({
        where: { status: 'ACTIVE' },
        select: { email: true },
      });
      recipients.push(...subs.map((s) => s.email));
    }
    if (recipientGroup === 'INQUIRY_CLIENTS' || recipientGroup === 'ALL') {
      const inqs = await prisma.inquiry.findMany({
        select: { email: true },
      });
      recipients.push(...inqs.map((i) => i.email));
    }

    // Deduplicate
    const uniqueEmails = Array.from(new Set(recipients.filter(Boolean)));

    // 3. Send in background
    (async () => {
      try {
        const mailConfig = await getTransporter();
        if (!mailConfig) {
          await prisma.emailCampaign.update({
            where: { id: campaign.id },
            data: { status: 'FAILED' },
          });
          return;
        }

        const { transporter, settings } = mailConfig;
        let sent = 0;

        for (const email of uniqueEmails) {
          try {
            await transporter.sendMail({
              from: `"${settings.companyName}" <${settings.smtpFrom}>`,
              to: email,
              subject: subject,
              html: content,
            });
            sent++;
          } catch (e) {
            console.error(`[EDM Campaign] Failed to send email to ${email}:`, e);
          }
        }

        await prisma.emailCampaign.update({
          where: { id: campaign.id },
          data: {
            status: 'SENT',
            sentCount: sent,
            sentAt: new Date(),
          },
        });
      } catch (err) {
        console.error('[EDM Campaign Background Error]', err);
        await prisma.emailCampaign.update({
          where: { id: campaign.id },
          data: { status: 'FAILED' },
        });
      }
    })();

    return NextResponse.json({
      success: true,
      message: `Campaign started. Sending to ${uniqueEmails.length} recipients.`,
      campaign,
      totalRecipients: uniqueEmails.length,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to dispatch campaign' }, { status: 500 });
  }
}
