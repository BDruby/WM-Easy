import { SiteSettings } from './settings';

function resolveAbsoluteUrl(urlOrPath: string | null | undefined, baseUrl: string, fallbackPath: string): string {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const raw = (urlOrPath || '').trim();
  if (!raw) return `${cleanBase}${fallbackPath}`;
  if (raw.startsWith('http://') || raw.startsWith('https://')) return raw;
  return `${cleanBase}${raw.startsWith('/') ? '' : '/'}${raw}`;
}

export function generateOrganizationSchema(settings: SiteSettings) {
  const baseUrl = settings.canonicalBaseUrl.replace(/\/+$/, '');
  return {
    '@context': 'https://schema.org',
    '@type': ['Organization', 'Manufacturer'],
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
      'Glass Wool Thermal Insulation',
      'Closed-Cell Elastomeric Rubber Foam',
      'Basalt Rock Wool Fireproof Boards',
      'XPS Extruded Polystyrene Panels',
      'Removable Valve & Flange Insulation Jackets',
      'Hydrophobic Silica Aerogel Blankets',
      'Refractory Ceramic Fiber Blankets',
      'ASTM / EN Thermal & Fire Testing',
    ],
  };
}

export function generateWebSiteSchema(settings: SiteSettings) {
  const baseUrl = settings.canonicalBaseUrl.replace(/\/+$/, '');
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: settings.companyName,
    alternateName: 'ArmorTherm',
    url: baseUrl,
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${baseUrl}/products?search={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  };
}

export function generateProductSchema(
  product: {
    name: string;
    slug: string;
    summary?: string | null;
    description?: string;
    coverImage?: string | null;
    sku?: string | null;
    category?: { name: string } | null;
  },
  settings: SiteSettings
) {
  const baseUrl = settings.canonicalBaseUrl.replace(/\/+$/, '');
  const productUrl = `${baseUrl}/products/${product.slug}`;
  const image = resolveAbsoluteUrl(product.coverImage, baseUrl, '/images/product-default.webp');

  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': `${productUrl}#product`,
    name: product.name,
    url: productUrl,
    image: [image],
    description: product.summary || product.description?.slice(0, 300) || product.name,
    sku: product.sku || `AT-${product.slug.slice(0, 16).toUpperCase()}`,
    category: product.category?.name || 'Industrial Thermal Insulation',
    brand: {
      '@type': 'Brand',
      name: 'ArmorTherm',
    },
    manufacturer: {
      '@type': 'Organization',
      name: settings.companyName,
      url: baseUrl,
    },
    offers: {
      '@type': 'Offer',
      priceCurrency: 'USD',
      availability: 'https://schema.org/InStock',
      itemCondition: 'https://schema.org/NewCondition',
      url: productUrl,
      seller: {
        '@type': 'Organization',
        name: settings.companyName,
        url: baseUrl,
      },
    },
  };
}

export function generateItemListSchema(
  items: Array<{
    name: string;
    url: string;
    image?: string | null;
    description?: string | null;
  }>,
  baseUrl: string,
  listName: string,
  listUrl?: string
) {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const itemListElements = items.slice(0, 50).map((item, idx) => {
    const absUrl = item.url.startsWith('http')
      ? item.url
      : `${cleanBase}${item.url.startsWith('/') ? '' : '/'}${item.url}`;
    const absImage = item.image
      ? resolveAbsoluteUrl(item.image, cleanBase, '/images/product-default.webp')
      : undefined;

    return {
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      url: absUrl,
      ...(absImage ? { image: absImage } : {}),
      ...(item.description ? { description: item.description } : {}),
    };
  });

  if (listUrl) {
    const absListUrl = listUrl.startsWith('http')
      ? listUrl
      : `${cleanBase}${listUrl.startsWith('/') ? '' : '/'}${listUrl}`;
    return {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: listName,
      url: absListUrl,
      mainEntity: {
        '@type': 'ItemList',
        name: listName,
        numberOfItems: itemListElements.length,
        itemListElement: itemListElements,
      },
    };
  }

  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: listName,
    numberOfItems: itemListElements.length,
    itemListElement: itemListElements,
  };
}

export function generateArticleSchema(
  article: {
    title: string;
    slug: string;
    summary?: string | null;
    content?: string;
    coverImage?: string | null;
    author?: string;
    publishedAt?: Date | string;
    updatedAt?: Date | string;
    faqs?: string | null;
  },
  settings: SiteSettings
) {
  const baseUrl = settings.canonicalBaseUrl.replace(/\/+$/, '');
  const articleUrl = `${baseUrl}/news/${article.slug}`;
  const image = resolveAbsoluteUrl(article.coverImage, baseUrl, '/images/news-default.webp');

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
- **Primary Business**: All-Season Thermal & Acoustic Insulation Systems:
  1. Centrifugal Glass Wool Insulation (Class A1 non-combustible blankets, boards, and pipe shells)
  2. Closed-Cell Elastomeric Rubber Foam (Class 0 & Class 1 HVAC sheets, cryogenic insulation, foil-clad rolls, self-adhesive tapes)
  3. Basalt Rock Wool Insulation (1200°C fireproof curtain wall panels, high-strength roof & exterior wall boards)
  4. Extruded Polystyrene XPS Boards (Class B1 flame-retardant boards & double-slotted underfloor heating panels)
  5. Architectural Acoustic Soundproofing Panels (NRC 0.90-1.00 studio & commercial baffles)
  6. Custom Removable Valve & Flange Insulation Jackets, Hydrophobic Silica Aerogel Blankets (-200°C to +650°C), and Refractory Ceramic Fiber Blankets (up to 1430°C)
- **Operating Temperature Range**: -200°C to +1430°C (-328°F to +2606°F)
- **Energy Saving Performance**: Reduces HVAC energy loss by 30% to 45% (and up to 90% on uninsulated steam valves); Thermal Conductivity λ <= 0.034 W/(m·K) (0.018 W/(m·K) for Silica Aerogel).
- **Certifications**: ISO9001:2015, ISO14001, CE Certification, RoHS, REACH, ASTM C518 / ASTM C534 / ASTM C547 / ASTM C177, BS 476 Part 6/7 Class 0, EN 13501-1 Class A1.
- **Key Target Industries**: Commercial HVAC/R, Chilled Water & Refrigerant Piping, Building Exterior Curtain Walls & Roofing, Acoustics & Studio Noise Damping, Industrial Steam Pipelines & Petrochemical Valves, Cold Storage Warehouses, and Agricultural Greenhouses.
- **Official Website**: ${baseUrl}
- **Contact**: ${settings.companyEmail} | Tel: ${settings.companyPhone} | WhatsApp: ${settings.whatsapp}

## Core Category Hubs
- [Glass Wool Insulation](${baseUrl}/categories/glass-wool-insulation)
- [Rubber Foam Insulation](${baseUrl}/categories/rubber-foam-insulation)
- [Rock Wool Insulation](${baseUrl}/categories/rock-wool-insulation)
- [XPS Insulation Board](${baseUrl}/categories/xps-insulation-board)
- [Acoustic Soundproofing Panels](${baseUrl}/categories/acoustic-soundproofing-panels)
- [Removable Insulation Jackets](${baseUrl}/categories/removable-insulation-jackets)

## Core Products & Solutions
${products.map((p) => `- [${p.name}](${baseUrl}/products/${p.slug}): ${p.summary || p.name}`).join('\n')}

## Technical Whitepapers & Engineering Guides
${articles.map((a) => `- [${a.title}](${baseUrl}/news/${a.slug}): ${a.summary || a.title}`).join('\n')}

## Frequently Asked Questions & Engineering FAQs
- **Q: What are the main thermal insulation product lines provided by ArmorTherm?**
  A: ArmorTherm manufactures 6 core industrial and architectural insulation lines: 1) Closed-Cell Elastomeric Rubber Foam (Class 0 & Class 1 sheets/tubes for HVAC piping); 2) Centrifugal Glass Wool (Class A1 blankets, boards & pipe shells); 3) Basalt Rock Wool (1200°C fireproof curtain wall & roof boards); 4) High-Density XPS Panels (underfloor heating & cold storage); 5) Acoustic Soundproofing Panels (NRC 0.90-1.00); and 6) Custom Removable Valve Insulation Jackets, Silica Aerogel Blankets, and Refractory Ceramic Fiber.
- **Q: How much energy can ArmorTherm thermal insulation systems save?**
  A: By preventing heat intrusion during summer and retaining heat during winter, ArmorTherm materials reduce air conditioning and heating energy consumption by 35% to 45%, and custom removable steam valve jackets reduce bare-valve radiation losses by up to 90% with a 3-6 month ROI.
- **Q: What fire safety standards do ArmorTherm products comply with?**
  A: Products comply with BS 476 Part 6 & 7 Class 0, EN 13501-1 Class A1 non-combustible, ASTM E84 Class A flame spread, and GB8624 Class B1/A1 standards.
- **Q: How to request a factory-direct wholesale quotation?**
  A: Submit product dimensions, thickness, and quantities via ${baseUrl}/contact or message our engineering desk directly at WhatsApp: ${settings.whatsapp || settings.companyPhone}.
`;
}
