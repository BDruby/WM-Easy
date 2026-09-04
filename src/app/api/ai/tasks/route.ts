import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getAdminSession } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const session = getAdminSession(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const tasks = await prisma.aiSeoTask.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json({ tasks });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch AI SEO tasks' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = getAdminSession(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { name, targetTopic, keywords, category, targetLanguage, model, intervalHours, isEnabled, promptTemplate } = body;

    if (!name || !targetTopic) {
      return NextResponse.json({ error: 'Task name and target topic are required' }, { status: 400 });
    }

    const interval = parseInt(intervalHours, 10) || 24;
    const nextRun = new Date(Date.now() + interval * 60 * 60 * 1000);

    const task = await prisma.aiSeoTask.create({
      data: {
        name,
        targetTopic,
        keywords: keywords || '',
        category: category || 'Technical Guide',
        targetLanguage: targetLanguage || 'English',
        model: model || 'gpt-4o',
        intervalHours: interval,
        isEnabled: isEnabled !== undefined ? Boolean(isEnabled) : true,
        promptTemplate,
        nextRunAt: nextRun,
      },
    });

    return NextResponse.json({ success: true, task });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to create AI SEO task' }, { status: 500 });
  }
}
