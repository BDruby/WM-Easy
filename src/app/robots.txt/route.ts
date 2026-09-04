import { NextResponse } from 'next/server';
import { getAllSettings } from '@/lib/settings';

export async function GET() {
  const settings = await getAllSettings();
  const baseUrl = settings.canonicalBaseUrl.replace(/\/+$/, '');

  const robots = `# Allow all ethical search engines and AI crawlers
User-agent: *
Allow: /
Disallow: /admin
Disallow: /api/auth
Disallow: /api/settings
Disallow: /api/media

# AI Search Engines & GEO Crawlers (GPTBot, ClaudeBot, PerplexityBot, Google-Extended)
User-agent: GPTBot
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: ClaudeBot
Allow: /

User-agent: Google-Extended
Allow: /

# Sitemaps & LLM standard indices
Sitemap: ${baseUrl}/sitemap.xml
`;

  return new NextResponse(robots, {
    headers: {
      'Content-Type': 'text/plain',
      'Cache-Control': 'public, max-age=86400',
    },
  });
}
