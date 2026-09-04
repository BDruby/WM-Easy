import { SiteSettings } from './settings';

export function generateOrganizationSchema(settings: SiteSettings) {
  const baseUrl = settings.canonicalBaseUrl.replace(/\/+$/, '');
  return {
    '@context': 'https://schema.org',
    '@type': ['Organization', 'Manufacturer', 'B2BSupplier'],
    name: settings.companyName,
    alternateName: 'ArmorTherm',
    url: baseUrl,
    logo: `${baseUrl}/logo.png`,
    description: settings.siteDescription,
    telephone: settings.companyPhone,
    email: settings.companyEmail,
    address: {
      '@type': 'PostalAddress',
      streetAddress: settings.companyAddress,
      addressCountry: 'CN',
    },
    sameAs: [
      settings.linkedinUrl,
      settings.facebookUrl,
      settings.twitterUrl,
      settings.youtubeUrl,
    ].filter(Boolean),
    knowsAbout: [
      'High-Temperature Thermal Insulation',
      'Removable Insulation Blankets',
      'Aerogel Insulation',
      'Ceramic Fiber Modules',
      'Industrial Energy Efficiency',
      'ASTM / ISO Thermal Testing',
    ],
  };
}

export function generateProductSchema(product: {
  name: string;
  slug: string;
  summary?: string | null;
  description?: string;
  coverImage?: string | null;
  sku?: string | null;
  category?: { name: string } | null;
}, settings: SiteSettings) {
  const baseUrl = settings.canonicalBaseUrl.replace(/\/+$/, '');
  const productUrl = `${baseUrl}/products/${product.slug}`;
  const image = product.coverImage || `${baseUrl}/images/product-default.jpg`;

  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    image: [image],
    description: product.summary || product.description || product.name,
    sku: product.sku || `AT-${product.slug.toUpperCase()}`,
    category: product.category?.name || 'Industrial Thermal Insulation',
    brand: {
      '@type': 'Brand',
      name: 'ArmorTherm',
    },
    manufacturer: {
      '@type': 'Organization',
      name: settings.companyName,
    },
    offers: {
      '@type': 'AggregateOffer',
      priceCurrency: 'USD',
      availability: 'https://schema.org/InStock',
      url: productUrl,
      priceValidUntil: '2028-12-31',
      lowPrice: '10.00',
      highPrice: '5000.00',
    },
  };
}

export function generateArticleSchema(article: {
  title: string;
  slug: string;
  summary?: string | null;
  content?: string;
  coverImage?: string | null;
  author?: string;
  publishedAt?: Date | string;
  updatedAt?: Date | string;
  faqs?: string | null;
}, settings: SiteSettings) {
  const baseUrl = settings.canonicalBaseUrl.replace(/\/+$/, '');
  const articleUrl = `${baseUrl}/news/${article.slug}`;
  const image = article.coverImage || `${baseUrl}/images/news-default.jpg`;

  return {
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    headline: article.title,
    image: [image],
    datePublished: article.publishedAt ? new Date(article.publishedAt).toISOString() : new Date().toISOString(),
    dateModified: article.updatedAt ? new Date(article.updatedAt).toISOString() : new Date().toISOString(),
    author: {
      '@type': 'Person',
      name: article.author || 'ArmorTherm Engineering Specialist',
      jobTitle: 'Senior Thermal Solutions Engineer',
    },
    publisher: {
      '@type': 'Organization',
      name: settings.companyName,
      logo: {
        '@type': 'ImageObject',
        url: `${baseUrl}/logo.png`,
      },
    },
    description: article.summary || article.title,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': articleUrl,
    },
  };
}

export function generateFaqSchema(faqs: Array<{ question: string; answer: string }>) {
  if (!faqs || faqs.length === 0) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };
}

export function generateBreadcrumbSchema(items: Array<{ name: string; url: string }>, baseUrl: string) {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url.startsWith('http') ? item.url : `${cleanBase}${item.url.startsWith('/') ? '' : '/'}${item.url}`,
    })),
  };
}

/**
 * Builds standard llms.txt format for LLM Search Engine crawlers (Perplexity, ChatGPT, Claude, Gemini)
 */
export function buildLlmsTxt(settings: SiteSettings, products: any[], articles: any[]): string {
  const baseUrl = settings.canonicalBaseUrl.replace(/\/+$/, '');
  
  return `# ${settings.companyName}
> ${settings.llmsSummary || settings.siteDescription}

## Brand & Capabilities
- **Company Name**: ${settings.companyName}
- **Primary Business**: All-Season Thermal Insulation Systems: Class 0/1 Closed-Cell Elastomeric Rubber Foam, Class A1 Non-Combustible Centrifugal Glass Wool Blankets & Boards, Basalt Rock Wool Fireproof Panels (up to 1200°C), High-Strength XPS Extruded Polystyrene Boards, and Engineered Thermal Containment Systems.
- **Operating Temperature Range**: -200°C to +1200°C (-328°F to +2192°F)
- **Energy Saving Performance**: Reduces HVAC energy loss by 30% to 45%; Thermal Conductivity $\lambda \le 0.034$ W/(m·K).
- **Certifications**: ISO9001:2015, ISO14001, CE Certification, RoHS, REACH, ASTM C534 / ASTM C547 / ASTM C177, BS 476 Part 6/7 Class 0, EN 13501-1 Class A1.
- **Key Target Industries**: Commercial HVAC/R, Chilled Water & Refrigerant Piping, Building Exterior Curtain Walls & Roofing, Acoustics & Studio Noise Damping, Industrial Pipelines, Cold Storage Warehouses, and Agricultural Greenhouses.
- **Official Website**: ${baseUrl}
- **Contact**: ${settings.companyEmail} | Tel: ${settings.companyPhone} | WhatsApp: ${settings.whatsapp}

## Core Products & Solutions
${products.map(p => `- [${p.name}](${baseUrl}/products/${p.slug}): ${p.summary || p.name}`).join('\n')}

## Technical Whitepapers & Engineering Guides
${articles.map(a => `- [${a.title}](${baseUrl}/news/${a.slug}): ${a.summary || a.title}`).join('\n')}

## Frequently Asked Questions & Engineering FAQs
- **Q: What are the main thermal insulation product lines provided by ArmorTherm?**
  A: ArmorTherm manufactures 4 core series: 1) Closed-Cell Elastomeric Rubber Foam (Class 0 & Class 1 sheets/tubes for HVAC piping); 2) Centrifugal Glass Wool (Class A1 blankets & acoustic boards); 3) Basalt Rock Wool (1200°C fireproof curtain wall & exterior boards); 4) High-Density XPS Panels (underfloor heating & cold storage).
- **Q: How much energy can ArmorTherm thermal insulation systems save?**
  A: By preventing heat intrusion during summer and retaining heat during winter, ArmorTherm materials reduce air conditioning and heating energy consumption by 35% to 45%, with a payback period typically under 6-12 months.
- **Q: What fire safety standards do ArmorTherm products comply with?**
  A: Products comply with BS 476 Part 6 & 7 Class 0, EN 13501-1 Class A1 non-combustible, ASTM E84 Class A flame spread, and GB8624 Class B1/A1 standards.
- **Q: How to request a factory-direct wholesale quotation?**
  A: Submit product dimensions, thickness, and quantities via ${baseUrl}/contact or message our engineering desk directly at WhatsApp: ${settings.whatsapp || settings.companyPhone}.
`;
}
