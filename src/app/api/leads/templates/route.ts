import { NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import {
  authorizeAdminOrExtension,
  extensionJsonResponse,
  extensionOptionsResponse,
} from '@/lib/extension-auth';
import {
  DEFAULT_ICEBREAKER_TEMPLATES,
  IcebreakerTemplate,
} from '@/lib/icebreaker-templates';

const SETTING_KEY = 'icebreaker_playbook_templates';

export async function OPTIONS(req: NextRequest) {
  return extensionOptionsResponse(req);
}

async function getStoredTemplates(): Promise<IcebreakerTemplate[]> {
  try {
    const row = await prisma.setting.findUnique({ where: { key: SETTING_KEY } });
    if (row?.value) {
      const parsed = JSON.parse(row.value);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // fallback to defaults
  }
  return DEFAULT_ICEBREAKER_TEMPLATES;
}

export async function GET(req: NextRequest) {
  const auth = await authorizeAdminOrExtension(req);
  if (!auth.authorized) {
    return extensionJsonResponse(req, { error: 'Unauthorized' }, 401);
  }

  const templates = await getStoredTemplates();
  return extensionJsonResponse(req, { success: true, templates });
}

export async function POST(req: NextRequest) {
  const auth = await authorizeAdminOrExtension(req);
  if (!auth.authorized) {
    return extensionJsonResponse(req, { error: 'Unauthorized' }, 401);
  }

  try {
    const body = await req.json();
    const { action = 'save', template, id } = body;
    const current = await getStoredTemplates();

    if (action === 'delete' && id) {
      const next = current.filter((t) => t.id !== id);
      const finalList = next.length > 0 ? next : DEFAULT_ICEBREAKER_TEMPLATES;
      await prisma.setting.upsert({
        where: { key: SETTING_KEY },
        update: { value: JSON.stringify(finalList) },
        create: { key: SETTING_KEY, value: JSON.stringify(finalList) },
      });
      return extensionJsonResponse(req, { success: true, templates: finalList });
    }

    if (!template?.label || !template?.message) {
      return extensionJsonResponse(req, { error: 'Template label and message are required' }, 400);
    }

    const newTpl: IcebreakerTemplate = {
      id: template.id || `tpl-custom-${Date.now()}`,
      segment: template.segment || 'custom',
      label: String(template.label).trim(),
      productTag: String(template.productTag || '自定义复用模板').trim(),
      subject: String(template.subject || 'ArmorTherm Factory-Direct Inquiry for {{company}}').trim(),
      message: String(template.message).trim(),
      isDefault: false,
    };

    const existingIdx = current.findIndex((t) => t.id === newTpl.id);
    const updated =
      existingIdx >= 0
        ? current.map((t, i) => (i === existingIdx ? newTpl : t))
        : [newTpl, ...current];

    await prisma.setting.upsert({
      where: { key: SETTING_KEY },
      update: { value: JSON.stringify(updated) },
      create: { key: SETTING_KEY, value: JSON.stringify(updated) },
    });

    return extensionJsonResponse(req, {
      success: true,
      template: newTpl,
      templates: updated,
    });
  } catch (error: any) {
    return extensionJsonResponse(req, { error: error.message || 'Failed to save template' }, 500);
  }
}
