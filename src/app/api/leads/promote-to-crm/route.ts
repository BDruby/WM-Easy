import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getAdminSession } from '@/lib/auth';

interface ParsedSocial {
  facebook?: string;
  messenger?: string;
  whatsapp?: string;
  icpScore?: number;
  icpTier?: string;
  matchedProducts?: string[];
  recentContext?: string;
}

function parseSocial(raw?: string | null): ParsedSocial {
  if (!raw) return {};
  try {
    return JSON.parse(raw) || {};
  } catch {
    return {};
  }
}

export async function POST(req: NextRequest) {
  const session = getAdminSession(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const leadIds: string[] = Array.isArray(body?.leadIds)
      ? body.leadIds.filter((id: unknown): id is string => typeof id === 'string' && id.trim().length > 0)
      : [];

    if (leadIds.length === 0) {
      return NextResponse.json({ error: '请选择至少一条潜客线索' }, { status: 400 });
    }

    const leads = await prisma.marketingLead.findMany({
      where: { id: { in: leadIds } },
    });

    if (leads.length === 0) {
      return NextResponse.json({ error: '未找到对应的潜客记录' }, { status: 404 });
    }

    let promotedCount = 0;
    let skippedCount = 0;
    const createdInquiryIds: string[] = [];

    for (const lead of leads) {
      const marker = `LeadID: ${lead.id}`;
      const existing = await prisma.inquiry.findFirst({
        where: {
          OR: [
            { notes: { contains: marker } },
            ...(lead.email
              ? [{ email: lead.email, company: lead.companyName }]
              : []),
          ],
        },
        select: { id: true },
      });

      if (existing) {
        skippedCount++;
        // Ensure lead is still marked as active/REPLIED in radar
        if (lead.status === 'PENDING') {
          await prisma.marketingLead.update({
            where: { id: lead.id },
            data: { status: 'REPLIED' },
          });
        }
        continue;
      }

      const social = parseSocial(lead.socialLinks);
      const messageLines = [
        `[由主动获客雷达一键转入 CRM]`,
        `线索来源: ${lead.source}`,
        lead.industry ? `目标行业: ${lead.industry}` : null,
        lead.website ? `企业官网: ${lead.website}` : null,
        social.facebook ? `Facebook 主页: ${social.facebook}` : null,
        social.messenger ? `Messenger 直达: ${social.messenger}` : null,
        typeof social.icpScore === 'number'
          ? `ICP 匹配评分: ${social.icpScore} (${social.icpTier || 'MEDIUM'})`
          : null,
        lead.notes ? `线索备注 / 评论原文:\n${lead.notes}` : null,
      ].filter(Boolean);

      const safeEmail =
        lead.email && lead.email.includes('@')
          ? lead.email.trim()
          : `lead-${lead.id.slice(0, 8)}@fb-prospect.local`;

      const noteParts = [
        `来源：主动获客雷达 (${lead.source})`,
        marker,
        social.facebook ? `FB: ${social.facebook}` : null,
        social.messenger ? `Messenger: ${social.messenger}` : null,
      ].filter(Boolean);

      const created = await prisma.inquiry.create({
        data: {
          name: lead.companyName,
          company: lead.companyName,
          email: safeEmail,
          phone: lead.phone || null,
          country: lead.region || null,
          productName: lead.industry || 'B2B Thermal Insulation Prospect',
          message: messageLines.join('\n'),
          notes: noteParts.join(' | '),
          status: 'NEW',
          isRead: false,
        },
      });

      createdInquiryIds.push(created.id);
      promotedCount++;

      await prisma.marketingLead.update({
        where: { id: lead.id },
        data: { status: 'REPLIED' },
      });
    }

    return NextResponse.json({
      success: true,
      promotedCount,
      skippedCount,
      createdInquiryIds,
      message:
        promotedCount > 0
          ? `已成功将 ${promotedCount} 位潜客转入「海外询盘 CRM」${skippedCount > 0 ? `（跳过 ${skippedCount} 条已存在记录）` : ''}。`
          : `所选 ${skippedCount} 位潜客此前已在 CRM 询盘库中，无需重复创建。`,
    });
  } catch (error: any) {
    console.error('[Promote To CRM Error]', error);
    return NextResponse.json(
      { error: error.message || '转入 CRM 失败' },
      { status: 500 }
    );
  }
}
