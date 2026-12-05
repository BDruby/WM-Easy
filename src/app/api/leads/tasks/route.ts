import { NextRequest, NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function GET(req: NextRequest) {
  const session = getAdminSession(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const tasks = await prisma.leadDiscoveryTask.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json({ tasks });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to load lead discovery tasks' },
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
    const name = String(body?.name || '').trim();
    const region = String(body?.region || '').trim();
    const industry = String(body?.industry || '').trim();

    if (!name || !region || !industry) {
      return NextResponse.json(
        { error: '任务名称、目标地区、行业关键词均为必填项。' },
        { status: 400 }
      );
    }

    const rawInterval = parseInt(String(body?.intervalHours ?? '24'), 10);
    const intervalHours = Math.max(6, Number.isFinite(rawInterval) ? rawInterval : 24);
    const rawMax = parseInt(String(body?.maxLeadsPerRun ?? '20'), 10);
    const maxLeadsPerRun = Math.max(1, Math.min(25, Number.isFinite(rawMax) ? rawMax : 20));

    const nextRunAt = new Date(Date.now() + intervalHours * 60 * 60 * 1000);

    const task = await prisma.leadDiscoveryTask.create({
      data: {
        name,
        region,
        industry,
        intervalHours,
        maxLeadsPerRun,
        autoEnrich: body?.autoEnrich !== false,
        autoQualify: body?.autoQualify !== false,
        isEnabled: body?.isEnabled !== false,
        nextRunAt,
      },
    });

    return NextResponse.json({ success: true, task });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to create lead discovery task' },
      { status: 500 }
    );
  }
}
