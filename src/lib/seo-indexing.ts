import prisma, { withDbRetry } from './prisma';
import { getAllSettings } from './settings';

export interface IndexNowResult {
  submitted: number;
  ok: boolean;
  status?: number;
  error?: string;
}

const DEFAULT_INDEXNOW_KEY = 'armortherm-indexnow-688299';

export async function notifyIndexNow(urls: string[]): Promise<IndexNowResult> {
  try {
    const settings = await getAllSettings();
    const baseUrl = (settings.canonicalBaseUrl || 'https://www.688299.xyz').replace(/\/+$/, '');
    const key = (settings.indexNowKey || DEFAULT_INDEXNOW_KEY).trim();

    if (!key) {
      return { submitted: 0, ok: false, error: 'IndexNow key is not configured.' };
    }

    let parsedBase: URL;
    try {
      parsedBase = new URL(baseUrl);
    } catch {
      return { submitted: 0, ok: false, error: `Invalid canonicalBaseUrl: ${baseUrl}` };
    }

    if (
      parsedBase.hostname === 'localhost' ||
      parsedBase.hostname === '127.0.0.1' ||
      parsedBase.protocol !== 'https:'
    ) {
      return {
        submitted: 0,
        ok: false,
        error: `IndexNow skipped for non-production host (${baseUrl}).`,
      };
    }

    const normalizedSet = new Set<string>();
    for (const raw of urls) {
      if (!raw || typeof raw !== 'string') continue;
      const trimmed = raw.trim();
      if (!trimmed) continue;
      const fullUrl = trimmed.startsWith('http')
        ? trimmed
        : `${baseUrl}${trimmed.startsWith('/') ? '' : '/'}${trimmed}`;
      try {
        const u = new URL(fullUrl);
        if (u.hostname === parsedBase.hostname) {
          normalizedSet.add(u.toString());
        }
      } catch {
        // skip invalid url
      }
    }

    const urlList = Array.from(normalizedSet).slice(0, 10000);
    if (urlList.length === 0) {
      return { submitted: 0, ok: true };
    }

    const payload = {
      host: parsedBase.hostname,
      key,
      keyLocation: `${baseUrl}/${key}.txt`,
      urlList,
    };

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);

    try {
      const response = await fetch('https://api.indexnow.org/indexnow', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      const ok = response.status === 200 || response.status === 202;
      if (!ok) {
        const bodyText = await response.text().catch(() => '');
        return {
          submitted: urlList.length,
          ok: false,
          status: response.status,
          error: bodyText.slice(0, 300) || `HTTP ${response.status}`,
        };
      }

      return {
        submitted: urlList.length,
        ok: true,
        status: response.status,
      };
    } finally {
      clearTimeout(timer);
    }
  } catch (err: any) {
    return {
      submitted: 0,
      ok: false,
      error: err?.message || 'IndexNow request failed',
    };
  }
}

export async function collectAllIndexableUrls(): Promise<string[]> {
  const settings = await getAllSettings();
  const baseUrl = (settings.canonicalBaseUrl || 'https://www.688299.xyz').replace(/\/+$/, '');

  const [products, articles, categories] = await Promise.all([
    withDbRetry((db) =>
      db.product.findMany({
        where: { isPublished: true },
        select: { slug: true },
      })
    ).catch(() => []),
    withDbRetry((db) =>
      db.article.findMany({
        where: { isPublished: true },
        select: { slug: true },
      })
    ).catch(() => []),
    withDbRetry((db) =>
      db.category.findMany({
        where: { products: { some: { isPublished: true } } },
        select: { slug: true },
      })
    ).catch(() => []),
  ]);

  const staticRoutes = [
    '',
    '/products',
    '/tools/container-calculator',
    '/news',
    '/about',
    '/contact',
  ];

  const urls = [
    ...staticRoutes.map((r) => `${baseUrl}${r}`),
    ...categories.map((c) => `${baseUrl}/categories/${c.slug}`),
    ...products.map((p) => `${baseUrl}/products/${p.slug}`),
    ...articles.map((a) => `${baseUrl}/news/${a.slug}`),
  ];

  return Array.from(new Set(urls));
}
