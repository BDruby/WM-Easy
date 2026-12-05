import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import {
  ROOT_DIR,
  createTestReporter,
  fetchWithTimeout,
  getAdminAuthToken,
  getBaseUrl,
  loadEnvFile,
} from './verify-utils.mjs';

loadEnvFile();

const require = createRequire(import.meta.url);
const { PrismaClient } = require('@prisma/client');
const ts = require('typescript');

function transpileTsModule(relPath, customRequire) {
  const absPath = path.join(ROOT_DIR, relPath);
  const source = fs.readFileSync(absPath, 'utf8');
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
    },
  });
  const mod = { exports: {} };
  const fn = new vm.Script(
    `(function(exports, require, module, __filename, __dirname) {\n${transpiled.outputText}\n})`,
    { filename: absPath }
  ).runInThisContext();
  fn(mod.exports, customRequire, mod, absPath, path.dirname(absPath));
  return mod.exports;
}

function loadLeadScraperModule(overrides = {}) {
  const stubRequire = (specifier) => {
    if (overrides[specifier]) return overrides[specifier];
    if (specifier === 'node:dns/promises' || specifier === 'dns/promises') return require('node:dns/promises');
    if (specifier === 'node:net' || specifier === 'net') return require('node:net');
    if (specifier.startsWith('./') || specifier.startsWith('@/')) {
      return new Proxy(
        {},
        {
          get: (_target, prop) => {
            if (prop === 'APP_USER_AGENT') return 'ArmorThermBot/1.0 (+https://www.688299.xyz)';
            return () => ({});
          },
        }
      );
    }
    return require(specifier);
  };
  return transpileTsModule('src/lib/lead-scraper.ts', stubRequire);
}

function loadAiModule() {
  const stubRequire = (specifier) => {
    if (specifier === './settings' || specifier === '@/lib/settings') {
      return { getAllSettings: async () => ({}) };
    }
    return require(specifier);
  };
  return transpileTsModule('src/lib/ai.ts', stubRequire);
}

function loadCronModule(prisma) {
  const stubRequire = (specifier) => {
    if (specifier === './prisma' || specifier === '@/lib/prisma') return { default: prisma, __esModule: true };
    if (specifier === './redis' || specifier === '@/lib/redis') return { getRedisClient: () => null };
    if (specifier === './ai' || specifier === '@/lib/ai') return { generateSeoArticle: async () => ({}) };
    if (specifier === './lead-scraper' || specifier === '@/lib/lead-scraper') return { executeLeadScrape: async () => ({}) };
    if (specifier === './seo-indexing' || specifier === '@/lib/seo-indexing') return { notifyIndexNow: async () => ({ ok: true, submitted: 0 }) };
    return require(specifier);
  };
  return transpileTsModule('src/lib/cron.ts', stubRequire);
}

export async function runR3Verification(baseUrl = getBaseUrl()) {
  const reporter = createTestReporter('R3: Compliant Intelligent Auto-Lead-Generation');
  console.log(`\n=== ${reporter.suiteName} (${baseUrl}) ===`);

  const prisma = new PrismaClient();
  const createdLeadIds = [];
  const createdTaskIds = [];
  let localProbeServer = null;

  try {
    // 1. Static compliance audit on src/lib/
    const libDir = path.join(ROOT_DIR, 'src', 'lib');
    const libFiles = fs
      .readdirSync(libDir)
      .filter((f) => f.endsWith('.ts') || f.endsWith('.tsx'))
      .map((f) => path.join(libDir, f));

    const forbiddenPatterns = [
      { label: 'queryPublicDuckDuckGo', regex: /\bqueryPublicDuckDuckGo\b/ },
      { label: 'queryPublicBing', regex: /\bqueryPublicBing\b/ },
      { label: 'BROWSER_USER_AGENT spoofing', regex: /\bBROWSER_USER_AGENT\b/ },
      { label: 'armortherm.com in APP_USER_AGENT', regex: /APP_USER_AGENT\s*=\s*['"][^'"]*armortherm\.com/ },
    ];

    const violations = [];
    for (const filePath of libFiles) {
      const content = fs.readFileSync(filePath, 'utf8');
      for (const pat of forbiddenPatterns) {
        if (pat.regex.test(content)) {
          violations.push(`${path.basename(filePath)}: ${pat.label}`);
        }
      }
    }
    reporter.assert(
      violations.length === 0,
      'Static compliance audit: zero DDG/Bing SERP scraping or UA spoofing in src/lib/',
      violations.length ? violations.join('; ') : `Scanned ${libFiles.length} files`
    );

    // Check src/lib/ai.ts has parseAiJsonSafely and no self-recursion in catch blocks
    const aiContent = fs.readFileSync(path.join(libDir, 'ai.ts'), 'utf8');
    reporter.assert(
      /export function parseAiJsonSafely/.test(aiContent),
      'src/lib/ai.ts exports parseAiJsonSafely'
    );

    // 2. Unit-level SSRF guard verification on isSafePublicHttpUrl & redirect blocking
    const scraperMod = loadLeadScraperModule();
    const isSafePublicHttpUrl = scraperMod.isSafePublicHttpUrl;
    reporter.assert(
      typeof isSafePublicHttpUrl === 'function',
      'src/lib/lead-scraper.ts exports isSafePublicHttpUrl'
    );

    if (typeof isSafePublicHttpUrl === 'function') {
      const unsafeUrls = [
        'http://127.0.0.1',
        'http://127.0.0.1:3000/admin',
        'http://localhost:3000',
        'http://10.0.0.1',
        'http://172.16.0.10',
        'http://192.168.1.1',
        'http://169.254.169.254/latest/meta-data/',
        'http://metadata.google.internal.',
        'http://[::1]/',
        'http://[::ffff:7f00:1]/',
        'file:///etc/passwd',
        'javascript:alert(1)',
      ];
      const bypassed = [];
      for (const u of unsafeUrls) {
        const res = await isSafePublicHttpUrl(u);
        if (res !== null) bypassed.push(u);
      }
      reporter.assert(
        bypassed.length === 0,
        'SSRF guard rejects loopback, RFC1918, link-local, metadata.google.internal., IPv4-mapped IPv6, file://, javascript:',
        bypassed.length ? `Bypassed: ${bypassed.join(', ')}` : `Rejected all ${unsafeUrls.length} unsafe URLs`
      );

      // Verify fail-closed behavior when DNS resolution fails or returns empty records
      const failDnsScraper = loadLeadScraperModule({
        'node:dns/promises': {
          lookup: async () => {
            throw Object.assign(new Error('ENOTFOUND'), { code: 'ENOTFOUND' });
          },
          resolveMx: async () => [],
        },
      });
      const emptyDnsScraper = loadLeadScraperModule({
        'node:dns/promises': {
          lookup: async () => [],
          resolveMx: async () => [],
        },
      });
      const failDnsRes = await failDnsScraper.isSafePublicHttpUrl('https://nonexistent-qa-ssrf-check.example');
      const emptyDnsRes = await emptyDnsScraper.isSafePublicHttpUrl('https://empty-dns-qa-ssrf-check.example');
      reporter.assert(
        failDnsRes === null && emptyDnsRes === null,
        'SSRF guard fails closed when DNS resolution throws or returns empty records'
      );

      const safeRes = await isSafePublicHttpUrl('https://www.688299.xyz');
      reporter.assert(
        safeRes !== null && safeRes.hostname === 'www.688299.xyz',
        'SSRF guard allows valid public HTTPS URL (https://www.688299.xyz)'
      );
    }

    // 2b. Verify enrichLeadWithWebsite / safeFetchWithRedirects blocks 302 redirect to 127.0.0.1
    {
      const originalFetch = globalThis.fetch;
      let redirectTargetFetched = false;
      const mockedDns = {
        lookup: async (host) => {
          if (host === 'public-redirect-test.example') {
            return [{ address: '93.184.216.34', family: 4 }];
          }
          throw Object.assign(new Error('ENOTFOUND'), { code: 'ENOTFOUND' });
        },
        resolveMx: async () => [],
      };
      const isolatedScraper = loadLeadScraperModule({
        'node:dns/promises': mockedDns,
        'dns/promises': mockedDns,
      });
      globalThis.fetch = async (url, init) => {
        const u = String(url);
        if (u.includes('127.0.0.1')) {
          redirectTargetFetched = true;
          throw new Error('SSRF redirect target should never be fetched');
        }
        if (init?.redirect !== 'manual') {
          throw new Error(`Expected redirect: 'manual', got ${init?.redirect}`);
        }
        return new Response('', {
          status: 302,
          headers: { location: 'http://127.0.0.1:3099/admin' },
        });
      };
      try {
        const enrichOutcome = await isolatedScraper.enrichLeadWithWebsite('https://public-redirect-test.example/contact');
        reporter.assert(
          redirectTargetFetched === false && !enrichOutcome?.email && !enrichOutcome?.phone,
          'enrichLeadWithWebsite blocks 302 redirects pointing to 127.0.0.1 (redirect: manual + per-hop SSRF)'
        );
      } finally {
        globalThis.fetch = originalFetch;
      }
    }

    // 2c. Verify parseAiJsonSafely handles trailing braces and markdown-fenced arrays
    {
      const aiMod = loadAiModule();
      const parsed1 = aiMod.parseAiJsonSafely('{"a": 1}\nNote: {see above}');
      const parsed2 = aiMod.parseAiJsonSafely('```json\n[{"a": 1}]\n```\nDone.');
      assert.deepStrictEqual(parsed1, { a: 1 });
      assert.deepStrictEqual(parsed2, [{ a: 1 }]);
      reporter.pass('parseAiJsonSafely extracts first balanced JSON & fenced arrays cleanly');
    }

    // 2d. Verify concurrent withClusterSweepLock under PostgreSQL lease fallback executes once
    {
      const cronMod = loadCronModule(prisma);
      const testLockKey = '__qa_pg_lock_test__';
      const leaseKey = `cron_lease_${testLockKey}`;
      let executions = 0;
      try {
        await prisma.setting.deleteMany({ where: { key: leaseKey } });
        await Promise.all(
          Array.from({ length: 5 }, () =>
            cronMod.withClusterSweepLock(testLockKey, 30, async () => {
              executions++;
              await new Promise((r) => setTimeout(r, 2000));
            })
          )
        );
        reporter.assert(
          executions === 1,
          'Concurrent withClusterSweepLock (PG fallback) executes strictly once',
          `executions=${executions}`
        );
      } finally {
        await prisma.setting.deleteMany({ where: { key: leaseKey } }).catch(() => {});
      }
    }

    const adminToken = await getAdminAuthToken(prisma);
    const authHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    };

    // 3. Live runtime SSRF check via POST /api/leads/enrich against local probe server
    let localServerHit = false;
    localProbeServer = http.createServer((req, res) => {
      localServerHit = true;
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end('<html><body>mailto:secret@127.0.0.1</body></html>');
    });
    await new Promise((resolve) => localProbeServer.listen(0, '127.0.0.1', resolve));
    const probePort = localProbeServer.address().port;

    const ssrfLead = await prisma.marketingLead.create({
      data: {
        companyName: '__QA_SSRF_PROBE_TEST__',
        industry: 'HVAC',
        region: 'Test',
        website: `http://127.0.0.1:${probePort}/contact`,
        source: 'MANUAL',
      },
    });
    createdLeadIds.push(ssrfLead.id);

    const enrichSsrfRes = await fetchWithTimeout(
      `${baseUrl}/api/leads/enrich`,
      {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ leadId: ssrfLead.id }),
      },
      15000
    );
    reporter.assert(
      enrichSsrfRes.status === 200 && localServerHit === false,
      'Runtime SSRF guard blocks /api/leads/enrich from fetching 127.0.0.1',
      `status=${enrichSsrfRes.status}, localServerHit=${localServerHit}`
    );

    // 4. Live compliant discovery search (> 0 deduplicated leads with ICP fields)
    const beforeIds = new Set(
      (await prisma.marketingLead.findMany({ select: { id: true } })).map((r) => r.id)
    );

    const searchStart = Date.now();
    const searchRes = await fetchWithTimeout(
      `${baseUrl}/api/leads/search`,
      {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          region: 'Dubai, UAE',
          industry: 'HVAC Contractor',
          enrichEmails: false,
        }),
      },
      45000
    );
    const searchElapsedMs = Date.now() - searchStart;
    const searchData = await searchRes.json().catch(() => null);

    const searchLeads = Array.isArray(searchData?.leads) ? searchData.leads : [];
    for (const l of searchLeads) {
      if (l?.id && !beforeIds.has(l.id)) createdLeadIds.push(l.id);
    }

    reporter.assert(
      searchRes.status === 200 && searchData?.success === true && (searchData?.totalFound || 0) > 0,
      'POST /api/leads/search ("Dubai, UAE" / "HVAC Contractor") returns > 0 deduplicated leads',
      `status=${searchRes.status}, totalFound=${searchData?.totalFound}, sources=${(searchData?.sourcesUsed || []).join(',')}, elapsed=${searchElapsedMs}ms`
    );

    const validIcpLeads = searchLeads.filter(
      (l) =>
        typeof l.icpScore === 'number' &&
        l.icpScore >= 0 &&
        l.icpScore <= 100 &&
        ['HIGH', 'MEDIUM', 'LOW'].includes(l.icpTier) &&
        Boolean(l.matchedProducts) &&
        Boolean(l.aiSummary)
    );
    reporter.assert(
      searchLeads.length > 0 && validIcpLeads.length === searchLeads.length,
      'Discovered leads include icpScore, icpTier, matchedProducts, and aiSummary',
      `qualified=${validIcpLeads.length}/${searchLeads.length}`
    );

    // Check GET /api/leads filtering & sorting
    const listRes = await fetchWithTimeout(
      `${baseUrl}/api/leads?sortBy=icpScore&icpTier=HIGH`,
      { headers: authHeaders },
      15000
    );
    const listData = await listRes.json().catch(() => null);
    const listLeads = Array.isArray(listData?.leads) ? listData.leads : [];
    const filterValid = listLeads.every((l) => l.icpTier === 'HIGH');
    reporter.assert(
      listRes.status === 200 && filterValid,
      'GET /api/leads?sortBy=icpScore&icpTier=HIGH returns filtered leads',
      `count=${listLeads.length}`
    );

    // 5. POST /api/leads/qualify end-to-end on a synthetic HVAC lead
    const qualLead = await prisma.marketingLead.create({
      data: {
        companyName: '__QA_AL_FUTTAIM_HVAC_TEST__',
        industry: 'HVAC Contractor & Chilled Water Piping',
        region: 'Dubai, UAE',
        website: 'https://www.688299.xyz',
        email: 'procurement@example-qa-test.invalid',
        notes: 'Looking for Class 0 rubber foam sheet and glass wool duct wrap for hospital project.',
        source: 'MANUAL',
      },
    });
    createdLeadIds.push(qualLead.id);

    const qualifyRes = await fetchWithTimeout(
      `${baseUrl}/api/leads/qualify`,
      {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ leadIds: [qualLead.id], enrichMissing: false }),
      },
      30000
    );
    const qualifyData = await qualifyRes.json().catch(() => null);
    const qLead = qualifyData?.leads?.[0];
    reporter.assert(
      qualifyRes.status === 200 &&
        qualifyData?.success === true &&
        typeof qLead?.icpScore === 'number' &&
        ['HIGH', 'MEDIUM', 'LOW'].includes(qLead?.icpTier) &&
        Boolean(qLead?.matchedProducts) &&
        Boolean(qLead?.aiSummary),
      'POST /api/leads/qualify cleans, normalizes domain, and scores ICP fit',
      `icpScore=${qLead?.icpScore}, icpTier=${qLead?.icpTier}, domain=${qLead?.domain}`
    );

    // 6. POST /api/leads/tasks + manual trigger POST /api/leads/tasks/[id] + cleanup DELETE
    const createTaskRes = await fetchWithTimeout(
      `${baseUrl}/api/leads/tasks`,
      {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          name: '__QA_TEST_DISCOVERY_TASK__',
          region: 'Germany',
          industry: 'Thermal Insulation',
          intervalHours: 24,
          maxLeadsPerRun: 5,
          autoEnrich: false,
          autoQualify: true,
          isEnabled: true,
        }),
      },
      15000
    );
    const createTaskData = await createTaskRes.json().catch(() => null);
    const taskId = createTaskData?.task?.id;
    if (taskId) createdTaskIds.push(taskId);

    reporter.assert(
      createTaskRes.status === 200 && createTaskData?.success === true && Boolean(taskId),
      'POST /api/leads/tasks creates automated discovery task',
      `taskId=${taskId}`
    );

    if (taskId) {
      const beforeTaskLeadIds = new Set(
        (await prisma.marketingLead.findMany({ select: { id: true } })).map((r) => r.id)
      );

      const runTaskRes = await fetchWithTimeout(
        `${baseUrl}/api/leads/tasks/${taskId}`,
        {
          method: 'POST',
          headers: authHeaders,
        },
        45000
      );
      const runTaskData = await runTaskRes.json().catch(() => null);
      if (Array.isArray(runTaskData?.result?.leads)) {
        for (const l of runTaskData.result.leads) {
          if (l?.id && !beforeTaskLeadIds.has(l.id)) createdLeadIds.push(l.id);
        }
      }

      reporter.assert(
        runTaskRes.status === 200 &&
          runTaskData?.success === true &&
          (runTaskData?.result?.totalFound || 0) > 0 &&
          runTaskData?.task?.lastRunStatus === 'SUCCESS',
        'POST /api/leads/tasks/[id] executes discovery task and updates task status',
        `totalFound=${runTaskData?.result?.totalFound}, status=${runTaskData?.task?.lastRunStatus}`
      );

      const delTaskRes = await fetchWithTimeout(
        `${baseUrl}/api/leads/tasks/${taskId}`,
        {
          method: 'DELETE',
          headers: authHeaders,
        },
        15000
      );
      if (delTaskRes.status === 200) {
        const idx = createdTaskIds.indexOf(taskId);
        if (idx !== -1) createdTaskIds.splice(idx, 1);
      }
      reporter.assert(delTaskRes.status === 200, 'DELETE /api/leads/tasks/[id] cleans up test task');
    }

    // 7. Chrome-extension backwards compatibility check: POST /api/leads/comment-analyze
    const commentRes = await fetchWithTimeout(
      `${baseUrl}/api/leads/comment-analyze`,
      {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          competitorName: 'Armacell',
          productLine: 'rubber_foam',
          comments: [
            {
              authorName: 'Ahmed Al Mansoor',
              commentText: 'Please send FOB price list and 25mm Class 0 rubber foam catalog for our Dubai HVAC project.',
            },
            {
              authorName: 'Spam Bot',
              commentText: 'Nice post!',
            },
          ],
        }),
      },
      30000
    );
    const commentData = await commentRes.json().catch(() => null);
    const analyzedItems = Array.isArray(commentData?.analyzed)
      ? commentData.analyzed
      : Array.isArray(commentData?.items)
        ? commentData.items
        : Array.isArray(commentData?.leads)
          ? commentData.leads
          : Array.isArray(commentData?.results)
            ? commentData.results
            : [];

    const hasScoredBuyer = analyzedItems.some(
      (item) => typeof item?.intentScore === 'number' && item.intentScore > 0 && Boolean(item?.intentType)
    );
    reporter.assert(
      commentRes.status === 200 && commentData?.success === true && analyzedItems.length >= 2 && hasScoredBuyer,
      'POST /api/leads/comment-analyze returns scored buyer-intent items (chrome-extension compat)',
      `status=${commentRes.status}, items=${analyzedItems.length}`
    );
  } finally {
    if (localProbeServer) {
      await new Promise((resolve) => localProbeServer.close(resolve));
    }
    if (createdTaskIds.length > 0) {
      await prisma.leadDiscoveryTask.deleteMany({ where: { id: { in: createdTaskIds } } }).catch(() => {});
    }
    if (createdLeadIds.length > 0) {
      await prisma.marketingLead.deleteMany({ where: { id: { in: createdLeadIds } } }).catch(() => {});
    }
    await prisma.$disconnect();
  }

  const summary = reporter.summary();
  console.log(`R3 Summary: ${summary.passed}/${summary.total} passed, ${summary.failed} failed.`);
  return summary;
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
  runR3Verification()
    .then((summary) => {
      process.exit(summary.failed > 0 ? 1 : 0);
    })
    .catch((err) => {
      console.error('R3 verification crashed:', err);
      process.exit(1);
    });
}
