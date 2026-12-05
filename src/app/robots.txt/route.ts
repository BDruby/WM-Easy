import { NextResponse } from 'next/server';
import { getAllSettings } from '@/lib/settings';

export const dynamic = 'force-dynamic';

const SHARED_CRAWL_RULES = `Allow: /
Allow: /api/media/view
Disallow: /admin
Disallow: /api/auth
Disallow: /api/settings
Disallow: /api/media/upload
Disallow: /api/leads
Disallow: /api/inquiries
Disallow: /api/ai
Disallow: /api/mail`;

export async function GET() {
  const settings = await getAllSettings();
  const baseUrl = (settings.canonicalBaseUrl || 'https://www.688299.xyz').replace(/\/+$/, '');

  const robots = `# ArmorTherm Production Robots Policy
User-agent: *
${SHARED_CRAWL_RULES}

# AI Search Engines & GEO Crawlers (RFC 9309 requires repeating Disallow rules per User-agent group)
User-agent: GPTBot
${SHARED_CRAWL_RULES}

User-agent: PerplexityBot
${SHARED_CRAWL_RULES}

User-agent: ClaudeBot
${SHARED_CRAWL_RULES}

User-agent: Google-Extended
${SHARED_CRAWL_RULES}

# Sitemaps & LLM standard indices
Sitemap: ${baseUrl}/sitemap.xml
`;

  return new NextResponse(robots, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
