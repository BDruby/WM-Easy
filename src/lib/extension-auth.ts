import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getAdminSession, AdminPayload } from '@/lib/auth';
import prisma from '@/lib/prisma';

export const EXTENSION_TOKEN_SETTING_KEY = 'fb_copilot_extension_token';

/**
 * Retrieve existing extension sync token or auto-generate a secure 48-char hex token.
 */
export async function getOrCreateExtensionToken(): Promise<string> {
  const existing = await prisma.setting.findUnique({
    where: { key: EXTENSION_TOKEN_SETTING_KEY },
  });
  if (existing?.value && existing.value.trim().length >= 24) {
    return existing.value.trim();
  }
  const freshToken = `at_ext_${crypto.randomBytes(24).toString('hex')}`;
  await prisma.setting.upsert({
    where: { key: EXTENSION_TOKEN_SETTING_KEY },
    update: { value: freshToken },
    create: { key: EXTENSION_TOKEN_SETTING_KEY, value: freshToken },
  });
  return freshToken;
}

/**
 * Rotate the extension sync token (invalidates previously configured extensions).
 */
export async function rotateExtensionToken(): Promise<string> {
  const freshToken = `at_ext_${crypto.randomBytes(24).toString('hex')}`;
  await prisma.setting.upsert({
    where: { key: EXTENSION_TOKEN_SETTING_KEY },
    update: { value: freshToken },
    create: { key: EXTENSION_TOKEN_SETTING_KEY, value: freshToken },
  });
  return freshToken;
}

/**
 * Authorize either a logged-in Admin (cookie/JWT) OR the Chrome SidePanel Extension via `x-armortherm-token`.
 */
export async function authorizeAdminOrExtension(
  req: NextRequest
): Promise<{ authorized: boolean; mode: 'admin' | 'extension' | 'none'; session?: AdminPayload | null }> {
  const session = getAdminSession(req);
  if (session) {
    return { authorized: true, mode: 'admin', session };
  }

  const headerToken = req.headers.get('x-armortherm-token')?.trim() || '';
  if (!headerToken) {
    return { authorized: false, mode: 'none' };
  }

  const stored = await prisma.setting.findUnique({
    where: { key: EXTENSION_TOKEN_SETTING_KEY },
  });

  if (!stored?.value) {
    return { authorized: false, mode: 'none' };
  }

  const a = Buffer.from(headerToken);
  const b = Buffer.from(stored.value.trim());
  if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
    return { authorized: true, mode: 'extension' };
  }

  return { authorized: false, mode: 'none' };
}

/**
 * Attach safe CORS headers for Chrome Extension (`chrome-extension://*`) and same-origin requests.
 */
export function buildExtensionCorsHeaders(req: NextRequest): Record<string, string> {
  const origin = req.headers.get('origin') || '';
  const allowOrigin =
    origin.startsWith('chrome-extension://') ||
    origin.startsWith('http://localhost:') ||
    origin.startsWith('http://127.0.0.1:')
      ? origin
      : '*';

  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-armortherm-token',
    'Access-Control-Max-Age': '86400',
  };
}

export function extensionJsonResponse(
  req: NextRequest,
  body: unknown,
  status = 200
): NextResponse {
  return NextResponse.json(body, {
    status,
    headers: buildExtensionCorsHeaders(req),
  });
}

export function extensionOptionsResponse(req: NextRequest): NextResponse {
  return new NextResponse(null, {
    status: 204,
    headers: buildExtensionCorsHeaders(req),
  });
}
