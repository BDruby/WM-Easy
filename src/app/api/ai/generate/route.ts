import { NextRequest, NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/auth';
import { generateSeoArticle } from '@/lib/ai';
import prisma from '@/lib/prisma';

export const maxDuration = 120;

export async function POST(req: NextRequest) {
  const session = getAdminSession(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { topic, keywords, category, language, customPrompt, autoPublish } = body;

    if (!topic || !String(topic).trim()) {
      return NextResponse.json({ error: 'Topic is required' }, { status: 400 });
    }

    const result = await generateSeoArticle({
      topic: String(topic).trim(),
      keywords: keywords ? String(keywords).trim() : undefined,
      category: category ? String(category).trim() : undefined,
      language: language ? String(language).trim() : 'English',
      customPrompt: customPrompt ? String(customPrompt) : undefined,
    });

    let savedArticle = null;
    if (autoPublish) {
      // Ensure non-empty unique slug
      let finalSlug = (result.slug || `article-${Date.now()}`)
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/(^-|-$)/g, '') || `article-${Date.now()}`;

      const existing = await prisma.article.findUnique({ where: { slug: finalSlug } });
      if (existing) {
        finalSlug = `${finalSlug}-${Date.now().toString().slice(-4)}`;
      }

      savedArticle = await prisma.article.create({
        data: {
          title: result.title,
          slug: finalSlug,
          summary: result.summary,
          content: result.content,
          category: result.category || category || 'Technical Guide',
          tags: JSON.stringify(result.tags || []),
          author: 'ArmorTherm AI Technical Strategist',
          metaTitle: result.metaTitle,
          metaKeywords: result.metaKeywords,
          metaDescription: result.metaDescription,
          faqs: JSON.stringify(result.faqs || []),
          isPublished: true,
          isAiGenerated: true,
          aiPromptUsed: customPrompt || `Topic: ${topic}`,
        },
      });
    }

    return NextResponse.json({
      success: true,
      article: savedArticle ? { ...result, slug: savedArticle.slug, id: savedArticle.id } : result,
      savedArticle,
    });
  } catch (error: any) {
    console.error('[AI Generate Route Error]', error);
    return NextResponse.json({ error: error.message || 'AI Generation failed' }, { status: 500 });
  }
}
