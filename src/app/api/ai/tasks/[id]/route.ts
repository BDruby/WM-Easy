import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getAdminSession } from '@/lib/auth';
import { executeAiSeoTask } from '@/lib/cron';

export const maxDuration = 120;

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const session = getAdminSession(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { id } = params;
    const body = await req.json();

    const updated = await prisma.aiSeoTask.update({
      where: { id },
      data: {
        ...body,
        intervalHours: body.intervalHours ? parseInt(body.intervalHours, 10) : undefined,
      },
    });

    return NextResponse.json({ success: true, task: updated });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to update AI task' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const session = getAdminSession(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { id } = params;
    await prisma.aiSeoTask.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to delete AI task' }, { status: 500 });
  }
}

// POST to manually trigger immediate execution of a task
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = getAdminSession(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { id } = params;
    const article = await executeAiSeoTask(id);
    return NextResponse.json({ success: true, article });
  } catch (error: any) {
    console.error('[Execute Task Error]', error);
    return NextResponse.json({ error: error.message || 'Execution failed' }, { status: 500 });
  }
}
