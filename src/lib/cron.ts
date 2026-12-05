import crypto from 'node:crypto';
import cron from 'node-cron';
import prisma from './prisma';
import { generateSeoArticle } from './ai';
import { getRedisClient } from './redis';
import { executeLeadScrape } from './lead-scraper';
import { notifyIndexNow } from './seo-indexing';

let isCronRunning = false;

/**
 * Acquire a distributed sweep lock across PM2 cluster workers.
 * Tries Redis `SET key token EX ttl NX` first, then falls back to a pool-safe
 * atomic PostgreSQL lease row in the Setting table (never session advisory locks).
 */
export async function withClusterSweepLock(
  lockKey: string,
  ttlSeconds: number,
  fn: () => Promise<void>
): Promise<boolean> {
  const redis = getRedisClient();
  const ownerToken = crypto.randomUUID();
  const REDIS_TIMEOUT = Symbol('REDIS_TIMEOUT');
  let acquiredRedis = false;

  if (redis) {
    try {
      const res = await Promise.race([
        redis.set(lockKey, ownerToken, 'EX', ttlSeconds, 'NX'),
        new Promise<typeof REDIS_TIMEOUT>((resolve) =>
          setTimeout(() => resolve(REDIS_TIMEOUT), 1500)
        ),
      ]);
      if (res === 'OK') {
        acquiredRedis = true;
      } else if (res === null) {
        return false; // Another cluster worker legitimately holds the Redis lock
      }
      // On REDIS_TIMEOUT, fall through to PostgreSQL atomic lease
    } catch {
      // Redis unavailable, fall through to PostgreSQL atomic lease
    }
  }

  const leaseKey = `cron_lease_${lockKey}`;
  const nowMs = Date.now();
  const leaseUntilMs = nowMs + ttlSeconds * 1000;
  const leaseValue = `${ownerToken}|${leaseUntilMs}`;
  let acquiredPgLease = false;

  if (!acquiredRedis) {
    try {
      const rowId = crypto.randomUUID();
      const rows = await prisma.$queryRaw<Array<{ value: string }>>`
        INSERT INTO "Setting" ("id", "key", "value", "category", "description", "updatedAt")
        VALUES (${rowId}, ${leaseKey}, ${leaseValue}, 'system', 'Distributed cron lease', NOW())
        ON CONFLICT ("key") DO UPDATE
          SET "value" = EXCLUDED."value",
              "updatedAt" = NOW()
          WHERE
            COALESCE(NULLIF(split_part("Setting"."value", '|', 2), ''), '0')::bigint <= ${nowMs}
        RETURNING "value"
      `;
      acquiredPgLease = rows?.[0]?.value === leaseValue;
      if (!acquiredPgLease) {
        return false; // Another worker holds the active PostgreSQL lease
      }
    } catch (err) {
      console.warn('[Scheduler] PostgreSQL lease acquisition failed:', err);
      return false;
    }
  }

  try {
    await fn();
    return true;
  } finally {
    if (acquiredRedis && redis) {
      try {
        await Promise.race([
          redis.eval(
            `if redis.call("get", KEYS[1]) == ARGV[1] then return redis.call("del", KEYS[1]) else return 0 end`,
            1,
            lockKey,
            ownerToken
          ),
          new Promise<void>((resolve) => setTimeout(resolve, 1000)),
        ]);
      } catch {
        // ignore Redis release failure; TTL will expire
      }
    }
    if (acquiredPgLease) {
      try {
        await prisma.$executeRaw`
          DELETE FROM "Setting" WHERE "key" = ${leaseKey} AND "value" = ${leaseValue}
        `;
      } catch {
        // ignore lease cleanup failure; TTL will expire
      }
    }
  }
}

export function initScheduler() {
  if (isCronRunning) return;
  isCronRunning = true;

  console.log('[Scheduler] ArmorTherm AI SEO & Compliant Lead Discovery Scheduler initialized.');

  // Run a sweep every hour
  cron.schedule('0 * * * *', async () => {
    await withClusterSweepLock('armortherm:cron:hourly_sweep', 300, async () => {
      try {
        await runDueAiSeoTasks();
      } catch (error) {
        console.error('[Scheduler] Error running due AI SEO tasks:', error);
      }

      try {
        await runDueLeadDiscoveryTasks();
      } catch (error) {
        console.error('[Scheduler] Error running due Lead Discovery tasks:', error);
      }
    });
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
      // Atomic claim across PM2 cluster workers
      const claimedNext = new Date(Date.now() + Math.max(1, task.intervalHours) * 60 * 60 * 1000);
      const claim = await prisma.aiSeoTask.updateMany({
        where: {
          id: task.id,
          isEnabled: true,
          OR: [{ nextRunAt: null }, { nextRunAt: { lte: now } }],
        },
        data: { nextRunAt: claimedNext },
      });
      if (claim.count === 0) continue;

      console.log(`[Scheduler] Executing AI SEO Task: "${task.name}"`);
      await executeAiSeoTask(task.id);
    } catch (err) {
      console.error(`[Scheduler] AI SEO Task "${task.name}" failed:`, err);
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

  if (newArticle.isPublished) {
    notifyIndexNow([`/news/${newArticle.slug}`, '/news', '/sitemap.xml']).catch(() => {});
  }

  return newArticle;
}

export async function runDueLeadDiscoveryTasks() {
  const now = new Date();
  const tasks = await prisma.leadDiscoveryTask.findMany({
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
      const safeIntervalHours = Math.max(6, task.intervalHours || 24);
      const claimedNext = new Date(Date.now() + safeIntervalHours * 60 * 60 * 1000);

      // Atomic claim across PM2 cluster workers
      const claim = await prisma.leadDiscoveryTask.updateMany({
        where: {
          id: task.id,
          isEnabled: true,
          OR: [{ nextRunAt: null }, { nextRunAt: { lte: now } }],
        },
        data: { nextRunAt: claimedNext },
      });
      if (claim.count === 0) continue;

      console.log(`[Scheduler] Executing Compliant Lead Discovery Task: "${task.name}"`);
      await executeLeadDiscoveryTask(task.id);
    } catch (err) {
      console.error(`[Scheduler] Lead Discovery Task "${task.name}" failed:`, err);
    }
  }
}

export async function executeLeadDiscoveryTask(taskId: string) {
  const task = await prisma.leadDiscoveryTask.findUnique({ where: { id: taskId } });
  if (!task) throw new Error('Lead discovery task not found');

  const safeIntervalHours = Math.max(6, task.intervalHours || 24);
  const safeMaxLeads = Math.max(1, Math.min(25, task.maxLeadsPerRun || 20));
  const nextRun = new Date(Date.now() + safeIntervalHours * 60 * 60 * 1000);

  try {
    const dbKeys = await prisma.setting.findMany({
      where: {
        key: {
          in: ['google_places_api_key', 'serper_api_key', 'serpapi_key', 'brave_search_api_key'],
        },
      },
    });
    const keyMap: Record<string, string> = {};
    for (const row of dbKeys) {
      if (row.value) keyMap[row.key] = row.value.trim();
    }

    const result = await executeLeadScrape({
      region: task.region,
      industry: task.industry,
      apiKey: keyMap.google_places_api_key || undefined,
      serperApiKey: keyMap.serper_api_key || undefined,
      serpApiKey: keyMap.serpapi_key || undefined,
      braveApiKey: keyMap.brave_search_api_key || undefined,
      enrichEmails: task.autoEnrich,
      autoQualify: task.autoQualify,
      maxLeads: safeMaxLeads,
    });

    const status = result.totalFound > 0 ? 'SUCCESS' : 'EMPTY';
    const message =
      result.totalFound > 0
        ? `发现 ${result.totalFound} 条（新增 ${result.newAdded}，富化邮箱 ${result.enrichedCount}，AI评分 ${result.qualifiedCount}），数据源：${result.sourcesUsed.join(', ') || 'OPEN_DIRECTORY'}`
        : '本次合规扫描未命中新线索，将在下个周期自动重试。';

    const updatedTask = await prisma.leadDiscoveryTask.update({
      where: { id: taskId },
      data: {
        lastRunAt: new Date(),
        nextRunAt: nextRun,
        lastRunStatus: status,
        lastRunMessage: message,
        leadsGenerated: { increment: result.newAdded },
      },
    });

    return { task: updatedTask, result };
  } catch (err: any) {
    await prisma.leadDiscoveryTask.update({
      where: { id: taskId },
      data: {
        lastRunAt: new Date(),
        nextRunAt: nextRun,
        lastRunStatus: 'FAILED',
        lastRunMessage: String(err?.message || 'Task execution failed').slice(0, 500),
      },
    });
    throw err;
  }
}
