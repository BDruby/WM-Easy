import { NextRequest, NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { getTransporter } from '@/lib/mailer';

export const maxDuration = 120; // Allow 2 minutes for outbound email batches

export async function POST(req: NextRequest) {
  const session = getAdminSession(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { leadIds, subject, templateHtml, campaignTitle } = body;

    if (!subject || !templateHtml) {
      return NextResponse.json({ error: 'Email subject and content template are required' }, { status: 400 });
    }

    if (!Array.isArray(leadIds) || leadIds.length === 0) {
      return NextResponse.json({ error: 'No target leads selected' }, { status: 400 });
    }

    // 1. Fetch target leads that have valid emails
    const targetLeads = await prisma.marketingLead.findMany({
      where: {
        id: { in: leadIds },
        email: { not: null },
      },
    });

    if (targetLeads.length === 0) {
      return NextResponse.json({
        error: 'None of the selected leads have an email address. Please enrich their emails first.',
      }, { status: 400 });
    }

    // 2. Validate SMTP configuration
    const mailConfig = await getTransporter();
    if (!mailConfig) {
      return NextResponse.json({
        error: 'SMTP email server is not configured in Settings. Please set SMTP host, user, and password first.',
      }, { status: 500 });
    }

    const { transporter, settings } = mailConfig;

    // 3. Create an EmailCampaign record for auditing & history
    const campaign = await prisma.emailCampaign.create({
      data: {
        title: campaignTitle || `Active Outreach - ${new Date().toLocaleDateString()} (${targetLeads.length} leads)`,
        subject: subject,
        content: templateHtml,
        recipientGroup: 'ACTIVE_LEADS',
        status: 'SENDING',
      },
    });

    let sentCount = 0;
    let failedCount = 0;
    const errors: Array<{ email: string; error: string }> = [];

    // 4. Batch send with template variable replacement and safe delay
    for (const lead of targetLeads) {
      if (!lead.email) continue;

      // Variable interpolation
      const personalizedSubject = subject
        .replace(/{{companyName}}/g, lead.companyName || 'Valued Business')
        .replace(/{{region}}/g, lead.region || 'your area')
        .replace(/{{industry}}/g, lead.industry || 'your industry');

      const personalizedHtml = templateHtml
        .replace(/{{companyName}}/g, lead.companyName || 'Valued Business')
        .replace(/{{region}}/g, lead.region || 'your area')
        .replace(/{{industry}}/g, lead.industry || 'your industry')
        .replace(/{{website}}/g, lead.website || '')
        .replace(/{{address}}/g, lead.address || '')
        .replace(/{{email}}/g, lead.email);

      try {
        await transporter.sendMail({
          from: `"${settings.companyName}" <${settings.smtpFrom}>`,
          to: lead.email,
          subject: personalizedSubject,
          html: personalizedHtml,
        });

        sentCount++;

        // Update lead status
        await prisma.marketingLead.update({
          where: { id: lead.id },
          data: {
            status: 'EMAILED',
            lastEmailedAt: new Date(),
          },
        });

        // Delay 500ms between sends to protect SMTP reputation
        await new Promise((resolve) => setTimeout(resolve, 500));
      } catch (err: any) {
        failedCount++;
        errors.push({ email: lead.email, error: err.message || 'Send failed' });
        console.error(`[Outreach] Failed to send email to ${lead.email}:`, err);
      }
    }

    // 5. Update campaign status
    await prisma.emailCampaign.update({
      where: { id: campaign.id },
      data: {
        status: sentCount > 0 ? 'SENT' : 'FAILED',
        sentCount: sentCount,
        sentAt: new Date(),
      },
    });

    return NextResponse.json({
      success: true,
      message: `Outreach completed: Successfully dispatched ${sentCount} marketing emails (${failedCount} failed).`,
      sentCount,
      failedCount,
      errors: errors.slice(0, 10),
    });
  } catch (error: any) {
    console.error('[API /leads/send-email] Error:', error);
    return NextResponse.json({ error: error.message || 'Failed to dispatch marketing emails' }, { status: 500 });
  }
}
