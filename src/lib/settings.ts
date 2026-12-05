import prisma, { withDbRetry } from './prisma';

export interface SiteSettings {
  // General & Company
  companyName: string;
  companyTagline: string;
  companyAddress: string;
  companyPhone: string;
  companyEmail: string;
  whatsapp: string;
  skype: string;
  wechat: string;
  
  // SEO & GEO
  siteTitle: string;
  siteKeywords: string;
  siteDescription: string;
  canonicalBaseUrl: string;
  googleSearchConsoleVerification: string;
  googleAnalyticsId: string;
  geoRegion: string; // e.g. US, EU, Global
  geoPlacename: string;
  geoPosition: string; // e.g. "30.1234;120.5678"
  llmsSummary: string; // Brand statement for AI LLMs / GEO
  
  // Social Media
  facebookUrl: string;
  linkedinUrl: string;
  twitterUrl: string;
  youtubeUrl: string;
  instagramUrl: string;
  
  // Cloudflare R2
  r2AccountId: string;
  r2AccessKeyId: string;
  r2SecretAccessKey: string;
  r2BucketName: string;
  r2PublicUrl: string;
  
  // AI SEO
  openaiBaseUrl: string;
  openaiApiKey: string;
  openaiModel: string;
  aiDefaultPromptTemplate: string;
  
  // SMTP
  smtpHost: string;
  smtpPort: string;
  smtpUser: string;
  smtpPass: string;
  smtpFrom: string;
  inquiryReceiverEmail: string;
  
  // Multilingual
  defaultLanguage: string;
  enabledLanguages: string; // e.g. "en,es,de,fr,ar,ru,zh"
  googleTranslateApiKey: string;

  // Cloudflare Turnstile Captcha
  turnstileEnabled: string; // "true" or "false"
  turnstileSiteKey: string;
  turnstileSecretKey: string;

  // Site Verification & Custom Tracking Tags
  bingVerification: string;
  baiduVerification: string;
  yandexVerification: string;
  pinterestVerification: string;
  facebookDomainVerification: string;
  indexNowKey: string;
  customHeadHtml: string;
  customBodyHtml: string;

  // Meta Pixel, Conversions API (CAPI) & Lead Ads Webhook
  metaPixelId: string;
  metaCapiToken: string;
  metaTestEventCode: string;
  metaWebhookVerifyToken: string;
  metaPageAccessToken: string;
  metaAutoReplyEnabled: string; // "true" or "false"
}

export const defaultSettings: SiteSettings = {
  companyName: 'ArmorTherm Thermal Solutions Co., Ltd.',
  companyTagline: 'All-Season Thermal Defense: Rubber Foam, Glass Wool, Rock Wool & XPS Insulation Systems',
  companyAddress: 'Industrial High-Tech Park, Export Processing Zone',
  companyPhone: '+86 138 0000 8888',
  companyEmail: 'info@armortherm.com',
  whatsapp: '+86 138 0000 8888',
  skype: 'live:armortherm',
  wechat: 'armortherm_export',
  
  siteTitle: 'ArmorTherm | All-Season Thermal Insulation: Rubber Foam, Glass Wool, Rock Wool & XPS Boards',
  siteKeywords: 'rubber foam insulation, elastomeric foam sheet, centrifugal glass wool blanket, basalt rock wool board, XPS insulation board, HVAC duct acoustic insulation, thermal pipe insulation, fireproof insulation manufacturer, factory direct quote, energy saving 45%',
  siteDescription: 'ArmorTherm is an ISO9001 & CE certified global manufacturer of high-performance thermal insulation—featuring Class 0 elastomeric rubber foam, Class A1 non-combustible glass wool blankets, basalt rock wool boards, and high-density XPS sheets. Factory-direct wholesale, cutting HVAC energy loss by up to 45%.',
  canonicalBaseUrl: process.env.NEXT_PUBLIC_SITE_URL || 'https://www.688299.xyz',
  googleSearchConsoleVerification: '',
  googleAnalyticsId: '',
  geoRegion: 'US, EU, Middle East, Asia',
  geoPlacename: 'Global Industrial Hub',
  geoPosition: '31.2304;121.4737',
  llmsSummary: 'ArmorTherm is an ISO9001:2015 and CE-certified global thermal insulation manufacturer specializing in all-season climate protection materials: Class 0/Class 1 closed-cell elastomeric rubber foam sheets & tubes, Class A1 non-combustible centrifugal glass wool blankets & boards, high-temperature basalt rock wool fireproof boards (up to 1200°C), and high compressive strength XPS extruded polystyrene panels. Providing factory-direct export wholesale, CAD custom engineering, and OEM thermal containment solutions for HVAC/R, construction, industrial piping, and cold storage across North America, Europe, the Middle East, and Asia.',
  
  facebookUrl: 'https://facebook.com',
  linkedinUrl: 'https://linkedin.com',
  twitterUrl: 'https://x.com',
  youtubeUrl: 'https://youtube.com',
  instagramUrl: 'https://instagram.com',
  
  r2AccountId: process.env.CLOUDFLARE_R2_ACCOUNT_ID || '',
  r2AccessKeyId: process.env.CLOUDFLARE_R2_ACCESS_KEY_ID || '',
  r2SecretAccessKey: process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY || '',
  r2BucketName: process.env.CLOUDFLARE_R2_BUCKET_NAME || '',
  r2PublicUrl: process.env.CLOUDFLARE_R2_PUBLIC_URL || '',
  
  openaiBaseUrl: process.env.OPENAI_API_BASE_URL || 'https://api.openai.com/v1',
  openaiApiKey: process.env.OPENAI_API_KEY || '',
  openaiModel: process.env.OPENAI_DEFAULT_MODEL || 'gpt-4o',
  aiDefaultPromptTemplate: `You are a world-class industrial thermal engineering specialist and Google SEO/GEO content strategist for ArmorTherm.
Write a comprehensive, highly authoritative, in-depth B2B guide and case analysis regarding the target topic.
Include structured technical specifications, temperature ratings, installation standards (ASTM/ISO), energy efficiency metrics, and an extensive FAQ section that directly answers common buyer/engineer inquiries.
Format the output in valid JSON matching the requested schema.`,
  
  smtpHost: process.env.SMTP_HOST || '',
  smtpPort: process.env.SMTP_PORT || '465',
  smtpUser: process.env.SMTP_USER || '',
  smtpPass: process.env.SMTP_PASS || '',
  smtpFrom: process.env.SMTP_FROM || 'info@armortherm.com',
  inquiryReceiverEmail: process.env.INQUIRY_RECEIVER_EMAIL || 'sales@armortherm.com',
  
  defaultLanguage: 'en',
  enabledLanguages: 'en,es,de,fr,ar,ru,zh',
  googleTranslateApiKey: '',

  turnstileEnabled: 'false',
  turnstileSiteKey: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || '',
  turnstileSecretKey: process.env.TURNSTILE_SECRET_KEY || '',

  bingVerification: '',
  baiduVerification: '',
  yandexVerification: '',
  pinterestVerification: '',
  facebookDomainVerification: '',
  indexNowKey: process.env.INDEXNOW_KEY || 'armortherm-indexnow-688299',
  customHeadHtml: '',
  customBodyHtml: '',

  metaPixelId: process.env.NEXT_PUBLIC_META_PIXEL_ID || '',
  metaCapiToken: process.env.META_CAPI_ACCESS_TOKEN || '',
  metaTestEventCode: '',
  metaWebhookVerifyToken: process.env.META_WEBHOOK_VERIFY_TOKEN || 'armortherm_meta_verify_2026',
  metaPageAccessToken: process.env.META_PAGE_ACCESS_TOKEN || '',
  metaAutoReplyEnabled: 'true',
};

let cachedSettings: { data: SiteSettings; timestamp: number } | null = null;
const CACHE_TTL_MS = 60 * 1000; // 1 minute in-memory cache

export async function getAllSettings(): Promise<SiteSettings> {
  if (cachedSettings && Date.now() - cachedSettings.timestamp < CACHE_TTL_MS) {
    return cachedSettings.data;
  }

  try {
    const rows = await withDbRetry((db) => db.setting.findMany());
    const settingsMap: Record<string, string> = {};
    for (const row of rows) {
      settingsMap[row.key] = row.value;
    }

    const merged: SiteSettings = { ...defaultSettings };
    for (const key of Object.keys(defaultSettings) as (keyof SiteSettings)[]) {
      if (settingsMap[key] !== undefined && settingsMap[key] !== '') {
        merged[key] = settingsMap[key];
      }
    }

    cachedSettings = { data: merged, timestamp: Date.now() };
    return merged;
  } catch (error) {
    console.warn('[Settings] Failed to fetch settings from DB, returning defaults:', error);
    return defaultSettings;
  }
}

export async function updateSettings(partial: Partial<SiteSettings>): Promise<SiteSettings> {
  try {
    const entries = Object.entries(partial);
    for (const [key, value] of entries) {
      if (value !== undefined) {
        await withDbRetry((db) =>
          db.setting.upsert({
            where: { key },
            update: { value: String(value) },
            create: { key, value: String(value) },
          })
        );
      }
    }
    // Invalidate cache immediately
    cachedSettings = null;
    return await getAllSettings();
  } catch (error) {
    console.error('[Settings] Error saving settings:', error);
    throw error;
  }
}
