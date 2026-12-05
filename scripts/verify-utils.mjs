import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const jwt = require('jsonwebtoken');

export const ROOT_DIR = path.resolve(process.cwd());

export function loadEnvFile() {
  const envPath = path.join(ROOT_DIR, '.env');
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

export function getBaseUrl() {
  const argIdx = process.argv.indexOf('--base-url');
  if (argIdx !== -1 && process.argv[argIdx + 1]) {
    return process.argv[argIdx + 1].replace(/\/+$/, '');
  }
  if (process.env.VERIFY_BASE_URL) {
    return process.env.VERIFY_BASE_URL.replace(/\/+$/, '');
  }
  return 'http://127.0.0.1:3000';
}

export function createTestReporter(suiteName) {
  const checks = [];
  let passed = 0;
  let failed = 0;

  return {
    suiteName,
    pass(name, detail = '') {
      passed++;
      checks.push({ status: 'PASS', name, detail });
      console.log(`  [PASS] ${name}${detail ? ` — ${detail}` : ''}`);
    },
    fail(name, detail = '') {
      failed++;
      checks.push({ status: 'FAIL', name, detail });
      console.error(`  [FAIL] ${name}${detail ? ` — ${detail}` : ''}`);
    },
    assert(cond, name, detail = '') {
      if (cond) {
        this.pass(name, detail);
      } else {
        this.fail(name, detail);
      }
      return Boolean(cond);
    },
    summary() {
      return { suiteName, passed, failed, total: passed + failed, checks };
    },
  };
}

export async function fetchWithTimeout(url, options = {}, timeoutMs = 15000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      ...options,
      signal: ctrl.signal,
    });
    return res;
  } finally {
    clearTimeout(timer);
  }
}

export async function getAdminAuthToken(prisma) {
  const secret = process.env.JWT_SECRET || 'armor_therm_super_secret_jwt_key_2026_xxyc';
  const adminUser = await prisma.adminUser.findFirst({
    where: { isActive: true },
    orderBy: { createdAt: 'asc' },
  });
  const payload = adminUser
    ? {
        userId: adminUser.id,
        username: adminUser.username,
        role: adminUser.role,
        name: adminUser.name,
      }
    : {
        userId: 'qa-verifier',
        username: 'admin',
        role: 'ADMIN',
        name: 'QA Verifier',
      };
  return jwt.sign(payload, secret, { expiresIn: '1h' });
}

export function decodeHtmlEntities(str) {
  if (!str) return '';
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/gi, "'")
    .replace(/&#x2F;/gi, '/')
    .replace(/&nbsp;/g, ' ');
}

export function parseHtmlAttributes(tagStr) {
  const attrs = {};
  const attrRegex = /([a-zA-Z0-9_:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g;
  let match;
  while ((match = attrRegex.exec(tagStr)) !== null) {
    const key = match[1].toLowerCase();
    const rawVal = match[2] ?? match[3] ?? match[4] ?? '';
    attrs[key] = decodeHtmlEntities(rawVal);
  }
  return attrs;
}

export function stripTagsAndScripts(html) {
  return decodeHtmlEntities(
    html
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  );
}
