import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getAdminSession } from '@/lib/auth';
import { getTransporter } from '@/lib/mailer';

const FACEBOOK_SOURCES = [
  'FACEBOOK_PUBLIC',
  'FACEBOOK_EXTENSION',
  'FACEBOOK_COMMENT',
  'FACEBOOK_LEAD_ADS',
];

function normalizeReachableEmail(raw?: string | null): string | null {
  if (!raw) return null;
  const email = raw.trim().toLowerCase();
  if (!email.includes('@') || email.length < 5) return null;
  if (
    email.endsWith('@placeholder.local') ||
    email.endsWith('@fb-prospect.local') ||
    email.endsWith('@example.com')
  ) {
    return null;
  }
  return email;
}

async function collectAudienceEmails() {
  const [subs, inqs, leads] = await Promise.all([
    prisma.subscriber.findMany({
      where: { status: 'ACTIVE' },
      select: { email: true },
    }),
    prisma.inquiry.findMany({
      select: { email: true },
    }),
    prisma.marketingLead.findMany({
      where: { email: { not: null } },
      select: { email: true, source: true },
    }),
  ]);

  const subscriberSet = new Set<string>();
  for (const s of subs) {
    const clean = normalizeReachableEmail(s.email);
    if (clean) subscriberSet.add(clean);
  }

  const inquirySet = new Set<string>();
  for (const i of inqs) {
    const clean = normalizeReachableEmail(i.email);
    if (clean) inquirySet.add(clean);
  }

  const leadsAllSet = new Set<string>();
  const leadsFacebookSet = new Set<string>();
  for (const l of leads) {
    const clean = normalizeReachableEmail(l.email);
    if (!clean) continue;
    leadsAllSet.add(clean);
    if (FACEBOOK_SOURCES.includes(l.source)) {
      leadsFacebookSet.add(clean);
    }
  }

  const allUniqueSet = new Set<string>([
    ...Array.from(subscriberSet),
    ...Array.from(inquirySet),
    ...Array.from(leadsAllSet),
  ]);

  return {
    subscriberSet,
    inquirySet,
    leadsAllSet,
    leadsFacebookSet,
    allUniqueSet,
    stats: {
      subscribers: subscriberSet.size,
      inquiryClients: inquirySet.size,
      leadsAll: leadsAllSet.size,
      leadsFacebook: leadsFacebookSet.size,
      allUnique: allUniqueSet.size,
    },
  };
}

export async function GET(req: NextRequest) {
  const session = getAdminSession(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const [campaigns, audience] = await Promise.all([
      prisma.emailCampaign.findMany({
        orderBy: { createdAt: 'desc' },
      }),
      collectAudienceEmails(),
    ]);
    return NextResponse.json({
      campaigns,
      audienceStats: audience.stats,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to fetch campaigns' },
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
    const body = await req.json();
    const { title, subject, content, recipientGroup } = body;

    if (!title || !subject || !content) {
      return NextResponse.json(
        { error: '任务名称、邮件主题和正文均为必填项' },
        { status: 400 }
      );
    }

    const group = String(recipientGroup || 'ALL').toUpperCase();
    const audience = await collectAudienceEmails();

    let targetSet: Set<string>;
    switch (group) {
      case 'SUBSCRIBERS':
        targetSet = audience.subscriberSet;
        break;
      case 'INQUIRY_CLIENTS':
        targetSet = audience.inquirySet;
        break;
      case 'LEADS_ALL':
        targetSet = audience.leadsAllSet;
        break;
      case 'LEADS_FACEBOOK':
        targetSet = audience.leadsFacebookSet;
        break;
      case 'ALL':
      default:
        targetSet = audience.allUniqueSet;
        break;
    }

    const uniqueEmails = Array.from(targetSet);

    if (uniqueEmails.length === 0) {
      return NextResponse.json(
        {
          error:
            '当前所选分组暂无有效可发邮箱（已自动过滤无邮箱及本地占位地址），请先采集邮箱或切换其他受众分组。',
        },
        { status: 400 }
      );
    }

    // 1. Create campaign record
    const campaign = await prisma.emailCampaign.create({
      data: {
        title,
        subject,
        content,
        recipientGroup: group,
        status: 'SENDING',
      },
    });

    // 2. Send in background & sync status back to MarketingLead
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
        const sentEmails: string[] = [];

        for (const email of uniqueEmails) {
          try {
            await transporter.sendMail({
              from: `"${settings.companyName}" <${settings.smtpFrom}>`,
              to: email,
              subject: subject,
              html: content,
            });
            sent++;
            sentEmails.push(email);
            // Gentle pacing to protect SMTP sender reputation
            await new Promise((resolve) => setTimeout(resolve, 400));
          } catch (e) {
            console.error(`[EDM Campaign] Failed to send email to ${email}:`, e);
          }
        }

        const now = new Date();
        await prisma.emailCampaign.update({
          where: { id: campaign.id },
          data: {
            status: 'SENT',
            sentCount: sent,
            sentAt: now,
          },
        });

        // Sync EDM delivery timestamp & status back to Leads Radar
        if (sentEmails.length > 0) {
          await prisma.marketingLead.updateMany({
            where: {
              email: { in: sentEmails },
              status: 'PENDING',
            },
            data: {
              status: 'EMAILED',
              lastEmailedAt: now,
            },
          });
          await prisma.marketingLead.updateMany({
            where: {
              email: { in: sentEmails },
            },
            data: {
              lastEmailedAt: now,
            },
          });
        }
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
      message: `群发任务已启动，正在向 ${uniqueEmails.length} 个去重有效邮箱依次投递，并自动同步触达记录至潜客雷达。`,
      campaign,
      totalRecipients: uniqueEmails.length,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to dispatch campaign' },
      { status: 500 }
    );
  }
}
