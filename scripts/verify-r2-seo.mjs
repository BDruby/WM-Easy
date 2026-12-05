import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import {
  ROOT_DIR,
  createTestReporter,
  decodeHtmlEntities,
  fetchWithTimeout,
  getAdminAuthToken,
  getBaseUrl,
  loadEnvFile,
  parseHtmlAttributes,
  stripTagsAndScripts,
} from './verify-utils.mjs';

loadEnvFile();

const require = createRequire(import.meta.url);
const { PrismaClient } = require('@prisma/client');
const ts = require('typescript');

function loadParseProductSpecs() {
  const specsPath = path.join(ROOT_DIR, 'src', 'lib', 'specs.ts');
  const source = fs.readFileSync(specsPath, 'utf8');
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
    { filename: specsPath }
  ).runInThisContext();
  fn(mod.exports, require, mod, specsPath, path.dirname(specsPath));
  return mod.exports.parseProductSpecs;
}

function parseRobotsBlocks(robotsTxt) {
  const blocks = new Map();
  let currentAgents = [];
  for (const rawLine of robotsTxt.split(/\r?\n/)) {
    const line = rawLine.split('#')[0].trim();
    if (!line) {
      currentAgents = [];
      continue;
    }
    const colon = line.indexOf(':');
    if (colon === -1) continue;
    const key = line.slice(0, colon).trim().toLowerCase();
    const val = line.slice(colon + 1).trim();
    if (key === 'user-agent') {
      if (!blocks.has(val)) blocks.set(val, []);
      currentAgents.push(val);
    } else if (currentAgents.length > 0) {
      for (const agent of currentAgents) {
        blocks.get(agent).push({ key, val });
      }
    }
  }
  return blocks;
}

const CANONICAL_ORIGIN = 'https://www.688299.xyz';

function normalizeUrlForCompare(u) {
  if (!u) return '';
  const trimmed = u.trim();
  if (trimmed === CANONICAL_ORIGIN || trimmed === `${CANONICAL_ORIGIN}/`) {
    return `${CANONICAL_ORIGIN}/`;
  }
  return trimmed.replace(/\/+$/, '');
}

function extractMetaTags(html) {
  const metas = [];
  const tagRegex = /<meta\b[^>]*>/gi;
  let match;
  while ((match = tagRegex.exec(html)) !== null) {
    metas.push(parseHtmlAttributes(match[0]));
  }
  return metas;
}

function extractLinkTags(html) {
  const links = [];
  const tagRegex = /<link\b[^>]*>/gi;
  let match;
  while ((match = tagRegex.exec(html)) !== null) {
    links.push(parseHtmlAttributes(match[0]));
  }
  return links;
}

function extractJsonLdBlocks(html) {
  const blocks = [];
  const regex = /<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let match;
  while ((match = regex.exec(html)) !== null) {
    blocks.push(match[1].trim());
  }
  return blocks;
}

function flattenJsonLdNodes(parsed) {
  const nodes = [];
  const visit = (item) => {
    if (!item || typeof item !== 'object') return;
    if (Array.isArray(item)) {
      item.forEach(visit);
      return;
    }
    if (Array.isArray(item['@graph'])) {
      item['@graph'].forEach(visit);
    }
    if (item['@type']) {
      nodes.push(item);
    }
  };
  visit(parsed);
  return nodes;
}

function hasType(node, typeName) {
  const t = node?.['@type'];
  if (!t) return false;
  if (Array.isArray(t)) return t.includes(typeName);
  return t === typeName;
}

function parseDbSpecs(raw) {
  if (!raw) return [];
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (Array.isArray(parsed)) {
      return parsed
        .map((item) => ({
          label: String(item?.label || item?.key || '').trim(),
          value: String(item?.value ?? '').trim(),
        }))
        .filter((x) => x.label && x.value);
    }
    if (parsed && typeof parsed === 'object') {
      return Object.entries(parsed)
        .map(([k, v]) => ({ label: String(k).trim(), value: String(v ?? '').trim() }))
        .filter((x) => x.label && x.value);
    }
  } catch {
    return [];
  }
  return [];
}

export async function runR2Verification(baseUrl = getBaseUrl()) {
  const reporter = createTestReporter('R2: Google Indexing, SEO, Canonical, Sitemap & JSON-LD');
  console.log(`\n=== ${reporter.suiteName} (${baseUrl}) ===`);

  const prisma = new PrismaClient();

  try {
    // 1. robots.txt
    const robotsRes = await fetchWithTimeout(`${baseUrl}/robots.txt`, {}, 15000);
    const robotsTxt = robotsRes.status === 200 ? await robotsRes.text() : '';
    reporter.assert(robotsRes.status === 200, 'GET /robots.txt returns 200', `status=${robotsRes.status}`);
    reporter.assert(
      /Allow:\s*\/\s*$/im.test(robotsTxt) && /Allow:\s*\/api\/media\/view/i.test(robotsTxt),
      'robots.txt allows / and /api/media/view'
    );
    const requiredDisallows = ['/admin', '/api/auth', '/api/settings', '/api/media/upload', '/api/leads', '/api/inquiries', '/api/ai', '/api/mail'];
    const missingDisallows = requiredDisallows.filter((p) => !robotsTxt.includes(`Disallow: ${p}`));
    reporter.assert(
      missingDisallows.length === 0,
      'robots.txt disallows /admin and sensitive /api/* endpoints',
      missingDisallows.length ? `Missing: ${missingDisallows.join(', ')}` : ''
    );
    const robotsBlocks = parseRobotsBlocks(robotsTxt);
    const aiAgents = ['GPTBot', 'PerplexityBot', 'ClaudeBot', 'Google-Extended'];
    const aiBlockErrors = [];
    for (const agent of aiAgents) {
      const rules = robotsBlocks.get(agent) || [];
      const disallows = new Set(rules.filter((r) => r.key === 'disallow').map((r) => r.val));
      const missingForAgent = requiredDisallows.filter((p) => !disallows.has(p));
      if (rules.length === 0 || missingForAgent.length > 0) {
        aiBlockErrors.push(`${agent}: missing ${missingForAgent.join(', ') || 'entire block'}`);
      }
    }
    reporter.assert(
      aiBlockErrors.length === 0,
      'robots.txt dedicated AI crawler blocks (GPTBot, PerplexityBot, ClaudeBot, Google-Extended) disallow /admin & private /api/*',
      aiBlockErrors.join(' | ')
    );
    reporter.assert(
      robotsTxt.includes(`Sitemap: ${CANONICAL_ORIGIN}/sitemap.xml`),
      `robots.txt points Sitemap to ${CANONICAL_ORIGIN}/sitemap.xml`
    );

    // 2. sitemap.xml
    const sitemapRes = await fetchWithTimeout(`${baseUrl}/sitemap.xml`, {}, 15000);
    const sitemapXml = sitemapRes.status === 200 ? await sitemapRes.text() : '';
    reporter.assert(sitemapRes.status === 200, 'GET /sitemap.xml returns 200', `status=${sitemapRes.status}`);
    reporter.assert(
      sitemapXml.includes('<urlset') && sitemapXml.includes('xmlns:image='),
      'sitemap.xml includes <urlset> and xmlns:image namespace'
    );

    const unescapedAmp = sitemapXml.match(/&(?!(amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/g);
    reporter.assert(!unescapedAmp, 'sitemap.xml has zero unescaped XML ampersands');

    const locs = [...sitemapXml.matchAll(/<loc>([\s\S]*?)<\/loc>/gi)].map((m) => m[1].trim());
    const imageLocs = [...sitemapXml.matchAll(/<image:loc>([\s\S]*?)<\/image:loc>/gi)].map((m) => m[1].trim());

    reporter.assert(locs.length > 0, `sitemap.xml contains URLs (${locs.length})`);
    reporter.assert(imageLocs.length > 0, `sitemap.xml contains <image:loc> entries (${imageLocs.length})`);

    const badDomainLocs = [...locs, ...imageLocs].filter(
      (u) => !u.startsWith(CANONICAL_ORIGIN) || u.includes('localhost') || u.includes('armortherm.com')
    );
    reporter.assert(
      badDomainLocs.length === 0,
      `All sitemap <loc> and <image:loc> start with ${CANONICAL_ORIGIN}`,
      badDomainLocs.length ? `Invalid: ${badDomainLocs.slice(0, 5).join(', ')}` : ''
    );

    const publishedProducts = await prisma.product.findMany({ where: { isPublished: true } });
    const publishedArticles = await prisma.article.findMany({ where: { isPublished: true } });
    const allCategories = await prisma.category.findMany({
      include: { _count: { select: { products: { where: { isPublished: true } } } } },
    });

    const locSet = new Set(locs.map(normalizeUrlForCompare));
    const expectedStatic = ['/', '/products', '/news', '/about', '/contact', '/tools/container-calculator'];
    const missingStatic = expectedStatic.filter((r) => !locSet.has(normalizeUrlForCompare(`${CANONICAL_ORIGIN}${r}`)));
    reporter.assert(
      missingStatic.length === 0,
      'sitemap.xml covers all static routes',
      missingStatic.length ? `Missing: ${missingStatic.join(', ')}` : ''
    );

    const missingProductLocs = publishedProducts
      .map((p) => `${CANONICAL_ORIGIN}/products/${p.slug}`)
      .filter((u) => !locSet.has(normalizeUrlForCompare(u)));
    reporter.assert(
      missingProductLocs.length === 0,
      `sitemap.xml covers all ${publishedProducts.length} published products`,
      missingProductLocs.length ? `Missing: ${missingProductLocs.slice(0, 5).join(', ')}` : ''
    );

    const nonEmptyCats = allCategories.filter((c) => c._count.products > 0);
    const emptyCats = allCategories.filter((c) => c._count.products === 0);
    const missingCatLocs = nonEmptyCats
      .map((c) => `${CANONICAL_ORIGIN}/categories/${c.slug}`)
      .filter((u) => !locSet.has(normalizeUrlForCompare(u)));
    const leakedEmptyCats = emptyCats
      .map((c) => `${CANONICAL_ORIGIN}/categories/${c.slug}`)
      .filter((u) => locSet.has(normalizeUrlForCompare(u)));
    reporter.assert(
      missingCatLocs.length === 0 && leakedEmptyCats.length === 0,
      'sitemap.xml includes all non-empty categories and excludes empty categories',
      `missing=${missingCatLocs.length}, emptyLeaked=${leakedEmptyCats.length}`
    );

    const missingArticleLocs = publishedArticles
      .map((a) => `${CANONICAL_ORIGIN}/news/${a.slug}`)
      .filter((u) => !locSet.has(normalizeUrlForCompare(u)));
    reporter.assert(
      missingArticleLocs.length === 0,
      `sitemap.xml covers all ${publishedArticles.length} published articles`,
      missingArticleLocs.length ? `Missing: ${missingArticleLocs.slice(0, 5).join(', ')}` : ''
    );

    // 3. llms.txt
    const llmsRes = await fetchWithTimeout(`${baseUrl}/llms.txt`, {}, 15000);
    const llmsTxt = llmsRes.status === 200 ? await llmsRes.text() : '';
    reporter.assert(
      llmsRes.status === 200 &&
        llmsTxt.includes(CANONICAL_ORIGIN) &&
        !llmsTxt.toLowerCase().includes('armortherm.com') &&
        !llmsTxt.includes('localhost'),
      `GET /llms.txt returns 200 and uses ${CANONICAL_ORIGIN}`
    );

    // 4. HTML TDK, Canonical, OG, Twitter, JSON-LD across core & sampled routes
    const sampleProductSlugs = [
      'glass-wool-blanket',
      'class-0-mlex-rubber-foam-sheet',
      'curtain-wall-fireproof-rock-wool-panel',
      'non-combustible-class-b1-xps',
      'custom-valve-flange-insulation-jacket',
      'silica-aerogel-thermal-insulation-blanket',
    ].filter((slug) => publishedProducts.some((p) => p.slug === slug));

    const routesToAudit = [
      '/',
      '/products',
      '/news',
      '/about',
      '/contact',
      '/tools/container-calculator',
      '/categories/rock-wool-insulation',
      '/categories/xps-insulation-board',
      ...sampleProductSlugs.map((s) => `/products/${s}`),
      ...(publishedArticles[0] ? [`/news/${publishedArticles[0].slug}`] : []),
    ];

    for (const route of routesToAudit) {
      const res = await fetchWithTimeout(`${baseUrl}${route}`, {}, 15000);
      if (!reporter.assert(res.status === 200, `SEO HTML GET ${route} returns 200`, `status=${res.status}`)) {
        continue;
      }
      const xRobots = (res.headers.get('x-robots-tag') || '').toLowerCase();
      reporter.assert(!xRobots.includes('noindex'), `No X-Robots-Tag noindex on ${route}`);

      const html = await res.text();
      const titleMatch = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
      const title = titleMatch ? decodeHtmlEntities(titleMatch[1]).trim() : '';
      const metas = extractMetaTags(html);
      const links = extractLinkTags(html);

      const getMeta = (key) => {
        const found = metas.find(
          (m) => (m.name || '').toLowerCase() === key || (m.property || '').toLowerCase() === key
        );
        return found ? found.content || '' : '';
      };

      const desc = getMeta('description');
      const robotsMeta = getMeta('robots').toLowerCase();
      const ogUrl = getMeta('og:url');
      const ogTitle = getMeta('og:title');
      const ogDesc = getMeta('og:description');
      const ogImage = getMeta('og:image');
      const twitterCard = getMeta('twitter:card');
      const canonicalLink = links.find((l) => (l.rel || '').toLowerCase().split(/\s+/).includes('canonical'));
      const canonicalHref = canonicalLink?.href || '';

      const expectedCanonical = normalizeUrlForCompare(`${CANONICAL_ORIGIN}${route}`);
      const actualCanonical = normalizeUrlForCompare(canonicalHref);
      const actualOgUrl = normalizeUrlForCompare(ogUrl);

      reporter.assert(
        title.length > 5 && desc.length > 10,
        `Title & meta description present on ${route}`,
        `titleLen=${title.length}, descLen=${desc.length}`
      );
      if (route !== '/') {
        const hasDoubledSuffix = /\|\s*ArmorTherm[^|]*\|\s*ArmorTherm/i.test(title);
        const armorThermCount = (title.match(/ArmorTherm/gi) || []).length;
        const dbProd = route.startsWith('/products/')
          ? publishedProducts.find((p) => p.slug === route.replace('/products/', ''))
          : null;
        const nameStartsWithBrand = Boolean(dbProd && /^ArmorTherm\b/i.test(dbProd.name));
        const maxAllowedMentions = nameStartsWithBrand ? 2 : 1;
        reporter.assert(
          !hasDoubledSuffix && armorThermCount <= maxAllowedMentions,
          `No doubled ArmorTherm title suffix on ${route}`,
          `title="${title}"`
        );
      }
      reporter.assert(!robotsMeta.includes('noindex'), `No <meta name="robots" content="noindex"> on ${route}`);
      reporter.assert(
        actualCanonical === expectedCanonical,
        `Self-referencing canonical on ${route}`,
        `expected=${expectedCanonical}, actual=${canonicalHref}`
      );
      reporter.assert(
        actualOgUrl === expectedCanonical && Boolean(ogTitle) && Boolean(ogDesc) && Boolean(ogImage) && Boolean(twitterCard),
        `OpenGraph & Twitter parity on ${route}`,
        `og:url=${ogUrl}, twitter:card=${twitterCard}`
      );
      reporter.assert(
        !canonicalHref.includes('armortherm.com') &&
          !canonicalHref.includes('localhost') &&
          !ogUrl.includes('armortherm.com') &&
          !ogUrl.includes('localhost'),
        `Zero legacy domain in canonical/OG on ${route}`
      );

      // JSON-LD parsing & validation
      const jsonLdBlocks = extractJsonLdBlocks(html);
      reporter.assert(jsonLdBlocks.length > 0, `JSON-LD present on ${route}`, `blocks=${jsonLdBlocks.length}`);

      const parsedNodes = [];
      let jsonLdParseOk = true;
      for (const rawBlock of jsonLdBlocks) {
        if (rawBlock.includes('armortherm.com') || rawBlock.includes('http://localhost')) {
          reporter.fail(`JSON-LD domain check on ${route}`, 'Contains armortherm.com or localhost');
        }
        try {
          const parsed = JSON.parse(rawBlock);
          parsedNodes.push(...flattenJsonLdNodes(parsed));
        } catch (err) {
          jsonLdParseOk = false;
          reporter.fail(`JSON-LD valid JSON on ${route}`, err.message);
        }
      }
      if (jsonLdParseOk && jsonLdBlocks.length > 0) {
        reporter.pass(`JSON-LD valid JSON syntax on ${route}`);
      }

      if (route === '/') {
        const hasWebsite = parsedNodes.some((n) => hasType(n, 'WebSite') && Boolean(n.potentialAction));
        const hasOrg = parsedNodes.some((n) => hasType(n, 'Organization') && Boolean(n.logo));
        reporter.assert(hasWebsite, 'Homepage JSON-LD includes WebSite with SearchAction');
        reporter.assert(hasOrg, 'Homepage JSON-LD includes Organization with logo');

        // Internal linking check for all 6 core categories
        const requiredCatLinks = [
          '/categories/glass-wool-insulation',
          '/categories/rubber-foam-insulation',
          '/categories/rock-wool-insulation',
          '/categories/xps-insulation-board',
          '/categories/acoustic-soundproofing-panels',
          '/categories/removable-insulation-jackets',
        ];
        const missingLinks = requiredCatLinks.filter((href) => !html.includes(href));
        reporter.assert(
          missingLinks.length === 0,
          'Homepage internal links include all 6 core insulation categories',
          missingLinks.length ? `Missing: ${missingLinks.join(', ')}` : ''
        );
      }

      if (route.startsWith('/products/')) {
        const slug = route.replace('/products/', '');
        const prodNodes = parsedNodes.filter((n) => hasType(n, 'Product'));
        reporter.assert(prodNodes.length > 0, `Product JSON-LD present on ${route}`);

        for (const pNode of prodNodes) {
          reporter.assert(
            !pNode.aggregateRating,
            `No fabricated AggregateRating on ${route}`
          );
          const offers = Array.isArray(pNode.offers) ? pNode.offers : pNode.offers ? [pNode.offers] : [];
          const hasValidOffer =
            offers.length > 0 &&
            offers.every((o) => {
              const noFakeStringPrice =
                o.price === undefined || o.price === null || Number.isFinite(Number(o.price));
              return Boolean(o.availability) && noFakeStringPrice;
            });
          reporter.assert(
            hasValidOffer,
            `Valid Product Offer without non-numeric price string on ${route}`
          );
        }

        // Specs table visibility check against DB Product.specs
        const dbProd = publishedProducts.find((p) => p.slug === slug);
        const specEntries = parseDbSpecs(dbProd?.specs);
        if (specEntries.length > 0) {
          const visibleText = stripTagsAndScripts(html);
          const missingSpec = specEntries.find(
            (s) => !visibleText.includes(s.label) || !visibleText.includes(s.value)
          );
          reporter.assert(
            !missingSpec,
            `Product Technical Data Sheet specs visibly rendered on ${route}`,
            missingSpec
              ? `Missing spec row: ${missingSpec.label} = ${missingSpec.value}`
              : `${specEntries.length} spec rows visible`
          );
        }
      }

      // Strict FAQPage HTML parity check
      const faqNodes = parsedNodes.filter((n) => hasType(n, 'FAQPage'));
      if (faqNodes.length > 0) {
        const visibleText = stripTagsAndScripts(html).toLowerCase();
        const questions = faqNodes.flatMap((fn) =>
          Array.isArray(fn.mainEntity) ? fn.mainEntity.map((q) => String(q?.name || '').trim()).filter(Boolean) : []
        );
        const hiddenQuestions = questions.filter((q) => !visibleText.includes(q.toLowerCase()));
        reporter.assert(
          questions.length > 0 && hiddenQuestions.length === 0,
          `FAQPage JSON-LD matches visible FAQ text on ${route}`,
          hiddenQuestions.length ? `Not visible in DOM: ${hiddenQuestions[0]}` : `${questions.length} FAQs visible`
        );
      }
    }

    // 5. parseProductSpecs nested object flattening & non-empty specs on all published products
    const parseProductSpecs = loadParseProductSpecs();
    const flattened = parseProductSpecs({
      Thermal: { Conductivity: '0.032 W/m·K', Range: ['-50C', '120C'] },
      Certifications: { Fire: 'EN 13501-1 A1' },
    });
    const flattenedText = JSON.stringify(flattened);
    reporter.assert(
      flattened.length === 2 &&
        !flattenedText.includes('[object Object]') &&
        flattened[0].value.includes('Conductivity: 0.032 W/m·K'),
      'parseProductSpecs flattens nested objects without [object Object]',
      flattenedText
    );
    const emptySpecProducts = publishedProducts.filter((p) => parseProductSpecs(p.specs).length === 0);
    reporter.assert(
      emptySpecProducts.length === 0,
      `All ${publishedProducts.length} published DB products have non-empty normalized specs`,
      emptySpecProducts.length ? `Empty specs: ${emptySpecProducts.map((p) => p.slug).join(', ')}` : ''
    );

    // 6. Docs, IndexNow key file, settings masking, and /api/seo/indexnow
    const guidePath = path.join(ROOT_DIR, 'docs', 'GSC_AND_SEO_OPERATIONS_GUIDE.md');
    reporter.assert(
      fs.existsSync(guidePath) && fs.readFileSync(guidePath, 'utf8').trim().length > 200,
      'docs/GSC_AND_SEO_OPERATIONS_GUIDE.md exists and is populated'
    );

    const keyFilePath = path.join(ROOT_DIR, 'public', 'armortherm-indexnow-688299.txt');
    const keyFileExists = fs.existsSync(keyFilePath);
    const keyFileContent = keyFileExists ? fs.readFileSync(keyFilePath, 'utf8').trim() : '';
    const keyHttpRes = await fetchWithTimeout(`${baseUrl}/armortherm-indexnow-688299.txt`, {}, 10000);
    const keyHttpBody = keyHttpRes.status === 200 ? (await keyHttpRes.text()).trim() : '';
    reporter.assert(
      keyFileExists && keyFileContent.length >= 8 && keyHttpRes.status === 200 && keyHttpBody === keyFileContent,
      'IndexNow key verification file served cleanly at /armortherm-indexnow-688299.txt'
    );

    // Unauthenticated GET /api/settings must omit/mask sensitive & internal keys
    const pubSettingsRes = await fetchWithTimeout(`${baseUrl}/api/settings`, {}, 10000);
    const pubSettingsJson = pubSettingsRes.status === 200 ? await pubSettingsRes.json() : {};
    const s = pubSettingsJson?.settings || {};
    const sensitiveKeys = [
      'r2AccessKeyId',
      'r2AccountId',
      'r2BucketName',
      'r2PublicUrl',
      'r2SecretAccessKey',
      'smtpUser',
      'smtpHost',
      'smtpPort',
      'smtpFrom',
      'smtpPass',
      'inquiryReceiverEmail',
      'googleTranslateApiKey',
      'openaiApiKey',
      'indexNowKey',
      'serper_api_key',
      'serpapi_key',
      'google_places_api_key',
      'brave_search_api_key',
    ];
    const leakedKeys = sensitiveKeys.filter((k) => s[k] !== undefined && s[k] !== '');
    reporter.assert(
      pubSettingsRes.status === 200 && leakedKeys.length === 0,
      'GET /api/settings omits/masks all sensitive & internal settings for unauthenticated requests',
      leakedKeys.length ? `Leaked: ${leakedKeys.join(', ')}` : `Checked ${sensitiveKeys.length} keys`
    );

    // /api/seo/indexnow auth & handler check
    const unauthIdx = await fetchWithTimeout(
      `${baseUrl}/api/seo/indexnow`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ urls: [`${CANONICAL_ORIGIN}/`] }),
      },
      10000
    );
    reporter.assert(unauthIdx.status === 401, 'POST /api/seo/indexnow rejects unauthenticated callers (401)');

    const adminToken = await getAdminAuthToken(prisma);
    const authIdx = await fetchWithTimeout(
      `${baseUrl}/api/seo/indexnow`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ urls: [`${CANONICAL_ORIGIN}/`], dryRun: true }),
      },
      15000
    );
    const idxData = await authIdx.json().catch(() => null);
    reporter.assert(
      authIdx.status >= 200 && authIdx.status < 500 && idxData !== null,
      'POST /api/seo/indexnow responds cleanly with admin auth',
      `status=${authIdx.status}`
    );
  } finally {
    await prisma.$disconnect();
  }

  const summary = reporter.summary();
  console.log(`R2 Summary: ${summary.passed}/${summary.total} passed, ${summary.failed} failed.`);
  return summary;
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
  runR2Verification()
    .then((summary) => {
      process.exit(summary.failed > 0 ? 1 : 0);
    })
    .catch((err) => {
      console.error('R2 verification crashed:', err);
      process.exit(1);
    });
}
