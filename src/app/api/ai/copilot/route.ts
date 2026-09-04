import { NextRequest, NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/auth';
import {
  generateProductAiContent,
  generateFaqAiSchema,
  generateSeoTkd,
  generateSeoArticle
} from '@/lib/ai';

export async function POST(req: NextRequest) {
  const session = getAdminSession(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { action, name, topic, category, context, keywords } = body;

    if (action === 'product_all') {
      if (!name) {
        return NextResponse.json({ error: 'Product name is required' }, { status: 400 });
      }
      const data = await generateProductAiContent(name, category);
      return NextResponse.json({ success: true, data });
    }

    if (action === 'article_faqs') {
      const targetTopic = topic || name || 'Industrial Thermal Insulation';
      const faqs = await generateFaqAiSchema(targetTopic, context);
      return NextResponse.json({ success: true, faqs });
    }

    if (action === 'seo_tkd') {
      const target = name || topic || 'Thermal Insulation';
      const tkd = await generateSeoTkd(target, context);
      return NextResponse.json({ success: true, tkd });
    }

    if (action === 'article_whitepaper') {
      if (!topic) {
        return NextResponse.json({ error: 'Topic is required' }, { status: 400 });
      }
      const article = await generateSeoArticle({
        topic,
        keywords,
        category,
        language: body.language || 'English',
        customPrompt: body.customPrompt,
      });
      return NextResponse.json({ success: true, article });
    }

    return NextResponse.json({ error: 'Invalid action specified' }, { status: 400 });
  } catch (error: any) {
    console.error('AI Copilot error:', error);
    return NextResponse.json({ error: error.message || 'AI Copilot failed' }, { status: 500 });
  }
}
