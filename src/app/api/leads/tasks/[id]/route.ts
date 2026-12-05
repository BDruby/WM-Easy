import { NextRequest, NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { executeLeadDiscoveryTask } from '@/lib/cron';

export const maxDuration = 60;

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = getAdminSession(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { id } = params;
    const body = await req.json();

    const data: Record<string, any> = {};
    if (body.name !== undefined) data.name = String(body.name).trim();
    if (body.region !== undefined) data.region = String(body.region).trim();
    if (body.industry !== undefined) data.industry = String(body.industry).trim();
    if (body.intervalHours !== undefined) {
      const parsed = parseInt(String(body.intervalHours), 10);
      data.intervalHours = Math.max(6, Number.isFinite(parsed) ? parsed : 24);
    }
    if (body.maxLeadsPerRun !== undefined) {
      const parsedMax = parseInt(String(body.maxLeadsPerRun), 10);
      data.maxLeadsPerRun = Math.max(1, Math.min(25, Number.isFinite(parsedMax) ? parsedMax : 20));
    }
    if (body.autoEnrich !== undefined) data.autoEnrich = Boolean(body.autoEnrich);
    if (body.autoQualify !== undefined) data.autoQualify = Boolean(body.autoQualify);
    if (body.isEnabled !== undefined) data.isEnabled = Boolean(body.isEnabled);

    const updated = await prisma.leadDiscoveryTask.update({
      where: { id },
      data,
    });

    return NextResponse.json({ success: true, task: updated });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to update lead discovery task' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const session = getAdminSession(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { id } = params;
    await prisma.leadDiscoveryTask.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to delete lead discovery task' },
      { status: 500 }
    );
  }
}

/**
 * Manually trigger immediate execution of a scheduled compliant lead discovery task.
 */
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = getAdminSession(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { id } = params;
    const outcome = await executeLeadDiscoveryTask(id);
    return NextResponse.json({
      success: true,
      task: outcome.task,
      result: outcome.result,
    });
  } catch (error: any) {
    console.error('[API /leads/tasks/[id] POST] Error:', error);
    return NextResponse.json(
      { error: error.message || 'Task execution failed' },
      { status: 500 }
    );
  }
}
