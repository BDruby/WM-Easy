import type { Metadata } from 'next';
import './globals.css';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import MetaPixelTracker from '@/components/analytics/MetaPixelTracker';
import { getAllSettings } from '@/lib/settings';
import { generateOrganizationSchema, generateWebSiteSchema } from '@/lib/geo-schema';
import Script from 'next/script';

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getAllSettings();
  const baseUrl = settings.canonicalBaseUrl.replace(/\/+$/, '');

  return {
    title: {
      default: `${settings.siteTitle}`,
      template: `%s | ${settings.companyName}`,
    },
    description: settings.siteDescription,
    keywords: settings.siteKeywords.split(',').map((k) => k.trim()),
    metadataBase: new URL(baseUrl),
    openGraph: {
      title: settings.siteTitle,
      description: settings.siteDescription,
      siteName: settings.companyName,
      images: [
        {
          url: `${baseUrl}/images/og-cover.jpg`,
          width: 1200,
          height: 630,
          alt: `${settings.companyName} - Industrial & Architectural Thermal Insulation`,
        },
      ],
      locale: 'en_US',
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: settings.siteTitle,
      description: settings.siteDescription,
      images: [`${baseUrl}/images/og-cover.jpg`],
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
    verification: {
      google: settings.googleSearchConsoleVerification || undefined,
      yandex: settings.yandexVerification || undefined,
      other: {
        ...(settings.bingVerification ? { 'msvalidate.01': settings.bingVerification } : {}),
        ...(settings.baiduVerification ? { 'baidu-site-verification': settings.baiduVerification } : {}),
        ...(settings.pinterestVerification ? { 'p:domain_verify': settings.pinterestVerification } : {}),
        ...(settings.facebookDomainVerification ? { 'facebook-domain-verification': settings.facebookDomainVerification } : {}),
      },
    },
  };
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const settings = await getAllSettings();
  const orgSchema = generateOrganizationSchema(settings);
  const webSiteSchema = generateWebSiteSchema(settings);

  return (
    <html lang="en" className="scroll-smooth">
      <head>
        {/* Architectural Typography Stack (Non-blocking web fonts with robust local fallbacks) */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@700;800&family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap"
          rel="stylesheet"
        />

        {/* Schema.org Organization & WebSite JSON-LD for Google & GEO */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(orgSchema) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(webSiteSchema) }}
        />

        {/* LLM discovery link in HTML head */}
        <link rel="alternate" type="text/plain" href="/llms.txt" title="LLM Context" />

        {/* Custom Head HTML / Tags / Pixels / GTM injected via Admin Settings */}
        {settings.customHeadHtml && (
          <div
            dangerouslySetInnerHTML={{ __html: settings.customHeadHtml }}
            suppressHydrationWarning
            style={{ display: 'none' }}
          />
        )}
      </head>
      <body className="min-h-screen flex flex-col bg-stonebg text-ink font-sans antialiased selection:bg-terracotta selection:text-white">
        {/* Google Translate Hidden Target */}
        <div id="google_translate_element" style={{ display: 'none' }} />

        {/* Google Translate script */}
        <Script id="google-translate-fn" strategy="beforeInteractive">
          {`
            window.googleTranslateElementInit = function() {
              if (window.google && window.google.translate) {
                new window.google.translate.TranslateElement({
                  pageLanguage: 'en',
                  includedLanguages: 'en,es,de,fr,ar,ru,zh-CN,pt,ja,it',
                  layout: window.google.translate.TranslateElement.InlineLayout.SIMPLE,
                  autoDisplay: false
                }, 'google_translate_element');
              }
            };
          `}
        </Script>
        <Script
          id="google-translate-lib"
          strategy="afterInteractive"
          src="//translate.google.com/translate_a/element.js?cb=googleTranslateElementInit"
        />

        <MetaPixelTracker pixelId={settings.metaPixelId} />

        {/* Google Analytics 4 (GA4) when configured in Admin Settings */}
        {/^G-[A-Z0-9]+$/i.test((settings.googleAnalyticsId || '').trim()) && (
          <>
            <Script
              id="ga4-gtag-src"
              strategy="afterInteractive"
              src={`https://www.googletagmanager.com/gtag/js?id=${settings.googleAnalyticsId.trim()}`}
            />
            <Script id="ga4-gtag-init" strategy="afterInteractive">
              {`
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', '${settings.googleAnalyticsId.trim()}');
              `}
            </Script>
          </>
        )}

        <Navbar />
        <main className="flex-grow">{children}</main>
        <Footer />

        {/* Custom Body Bottom HTML / Chat Widgets injected via Admin Settings */}
        {settings.customBodyHtml && (
          <div
            dangerouslySetInnerHTML={{ __html: settings.customBodyHtml }}
            suppressHydrationWarning
            style={{ display: 'none' }}
          />
        )}
      </body>
    </html>
  );
}
