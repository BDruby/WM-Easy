import cron from 'node-cron';
import prisma from './prisma';
import { generateSeoArticle } from './ai';

let isCronRunning = false;

export function initScheduler() {
  if (isCronRunning) return;
  isCronRunning = true;

  console.log('[Scheduler] AI SEO Task Scheduler initialized.');

  // Run a check every hour
  cron.schedule('0 * * * *', async () => {
    try {
      await runDueAiSeoTasks();
    } catch (error) {
      console.error('[Scheduler] Error running due AI SEO tasks:', error);
    }
  });
}

export async function runDueAiSeoTasks() {
  const now = new Date();
  const tasks = await prisma.aiSeoTask.findMany({
    where: {
      isEnabled: true,
      OR: [
        { nextRunAt: null },
        { nextRunAt: { lte: now } },
      ],
    },
  });

  for (const task of tasks) {
    try {
      console.log(`[Scheduler] Executing AI SEO Task: "${task.name}"`);
      await executeAiSeoTask(task.id);
    } catch (err) {
      console.error(`[Scheduler] Task "${task.name}" failed:`, err);
    }
  }
}

export async function executeAiSeoTask(taskId: string) {
  const task = await prisma.aiSeoTask.findUnique({ where: { id: taskId } });
  if (!task) throw new Error('Task not found');

  const generated = await generateSeoArticle({
    topic: task.targetTopic,
    keywords: task.keywords,
    category: task.category,
    language: task.targetLanguage,
    customPrompt: task.promptTemplate || undefined,
  });

  // Ensure unique slug
  let finalSlug = generated.slug;
  const existing = await prisma.article.findUnique({ where: { slug: finalSlug } });
  if (existing) {
    finalSlug = `${finalSlug}-${Date.now().toString().slice(-4)}`;
  }

  // Create article
  const newArticle = await prisma.article.create({
    data: {
      title: generated.title,
      slug: finalSlug,
      summary: generated.summary,
      content: generated.content,
      category: generated.category || task.category,
      tags: JSON.stringify(generated.tags || []),
      metaTitle: generated.metaTitle,
      metaKeywords: generated.metaKeywords,
      metaDescription: generated.metaDescription,
      faqs: JSON.stringify(generated.faqs || []),
      isPublished: true,
      isAiGenerated: true,
      aiPromptUsed: task.promptTemplate || `Topic: ${task.targetTopic}`,
    },
  });

  const nextRun = new Date(Date.now() + task.intervalHours * 60 * 60 * 1000);

  await prisma.aiSeoTask.update({
    where: { id: taskId },
    data: {
      lastRunAt: new Date(),
      nextRunAt: nextRun,
      articlesGenerated: { increment: 1 },
    },
  });

  return newArticle;
}
