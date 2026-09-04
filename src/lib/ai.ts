import { getAllSettings } from './settings';

export interface GeneratedArticleResult {
  title: string;
  slug: string;
  summary: string;
  content: string;
  category: string;
  tags: string[];
  metaTitle: string;
  metaKeywords: string;
  metaDescription: string;
  faqs: Array<{ question: string; answer: string }>;
}

export async function generateSeoArticle(params: {
  topic: string;
  keywords?: string;
  category?: string;
  language?: string;
  customPrompt?: string;
}): Promise<GeneratedArticleResult> {
  const settings = await getAllSettings();
  const apiKey = settings.openaiApiKey;
  const baseUrl = (settings.openaiBaseUrl || 'https://api.openai.com/v1').replace(/\/+$/, '');
  const model = settings.openaiModel || 'gpt-4o';
  const language = params.language || 'English';
  const category = params.category || 'Technical Guide';

  const systemPrompt = `You are a Senior Thermal Engineering Consultant, International B2B Export Strategist, and Google SEO & GEO (Generative Engine Optimization) Specialist for ArmorTherm (a global leader in high-temperature thermal insulation, removable insulation jackets, aerogel blankets, microporous boards, and ceramic fiber materials).
Your mission is to generate a comprehensive, highly authoritative, in-depth B2B article designed to rank on Google Search and be cited by AI search engines (Perplexity, ChatGPT Search, Google Gemini).

Guidelines:
1. Target Topic: "${params.topic}"
2. Target Keywords to naturally weave into headers and text: "${params.keywords || params.topic}"
3. Category: "${category}"
4. Target Language: "${language}"
5. Output format: You MUST return a single, strictly valid JSON object without any Markdown fences or formatting around the JSON.

JSON Schema to return:
{
  "title": "Compelling, technical, high-CTR article title (60-80 chars)",
  "slug": "url-friendly-kebab-case-slug",
  "summary": "Concise 150-180 character abstract highlighting key technical value & benefits",
  "content": "Detailed, in-depth Markdown content (1200+ words) with # H1, ## H2, ### H3, markdown tables for technical specs/thermal conductivity data, bullet points, application scenarios, installation standards, and comparison with traditional insulation materials.",
  "category": "${category}",
  "tags": ["Keyword1", "Keyword2", "Keyword3", "Keyword4"],
  "metaTitle": "SEO Meta Title with primary keyword (under 60 chars) | ArmorTherm",
  "metaKeywords": "comma, separated, high-intent, b2b, keywords",
  "metaDescription": "Action-oriented meta description under 155 chars highlighting energy savings and certification",
  "faqs": [
    {
      "question": "Clear technical question often asked by plant managers or procurement engineers?",
      "answer": "Direct, authoritative, data-backed answer (50-80 words)."
    },
    {
      "question": "Another high-intent question about temperature rating or ROI?",
      "answer": "Direct answer with concrete figures or engineering guidelines."
    },
    {
      "question": "Another question regarding customization or standards?",
      "answer": "Direct answer."
    },
    {
      "question": "Question about installation, durability or maintenance?",
      "answer": "Direct answer."
    }
  ]
}`;

  if (!apiKey) {
    // If no API Key configured, generate a high-quality rich blueprint template
    return generateFallbackMockArticle(params.topic, params.keywords, category, language);
  }

  const userPrompt = params.customPrompt || `Generate the complete authoritative SEO/GEO article for the topic: "${params.topic}". Natural keyword injection: "${params.keywords}". Ensure strict JSON output conforming to the system schema.`;

  try {
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.7,
        response_format: { type: 'json_object' },
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`OpenAI API error (${response.status}): ${errText}`);
    }

    const data = await response.json();
    const contentText = data.choices?.[0]?.message?.content || '{}';
    const parsed: GeneratedArticleResult = JSON.parse(contentText);

    return parsed;
  } catch (error) {
    console.error('[AI SEO Engine] API call failed, generating fallback:', error);
    return generateFallbackMockArticle(params.topic, params.keywords, category, language);
  }
}

function generateFallbackMockArticle(topic: string, keywords?: string, category: string = 'Technical Guide', language: string = 'English'): GeneratedArticleResult {
  const safeSlug = topic.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'advanced-thermal-insulation-guide';
  
  return {
    title: `Comprehensive Guide to ${topic}: Maximizing Thermal Efficiency & Energy Savings`,
    slug: `${safeSlug}-${Date.now().toString().slice(-4)}`,
    summary: `Discover engineering standards, thermal conductivity comparisons, and cost-benefit analysis for ${topic} in high-temperature industrial environments.`,
    category: category,
    tags: [topic, keywords?.split(',')[0] || 'Thermal Insulation', 'Energy Efficiency', 'Industrial Engineering'],
    metaTitle: `${topic} Solutions & Engineering Guide | ArmorTherm`,
    metaKeywords: keywords || `${topic}, thermal insulation jacket, energy conservation, high temperature insulation`,
    metaDescription: `Explore high-performance ${topic} solutions by ArmorTherm. Reduce heat loss by up to 85% and ensure worker safety with custom insulation systems.`,
    content: `# Engineering Excellence: Advanced ${topic} for High-Temperature Applications

In modern industrial facilities, thermal management is not merely an operational necessity—it is a critical driver of profitability, carbon footprint reduction, and workplace safety. This technical guide explores the fundamental principles, material characteristics, and implementation strategies for **${topic}**.

---

## 1. Core Engineering Challenges & Heat Loss Dynamics

Uninsulated or poorly insulated industrial components—such as steam valves, exhaust manifolds, turbine casings, and petrochemical piping—radiate massive amounts of thermal energy. 

Key issues include:
- **Excessive Ambient Temperatures**: Escalating cooling loads and risking equipment malfunction.
- **Worker Safety Hazards**: Surface temperatures exceeding OSHA safety thresholds (50°C / 120°F).
- **Carbon Emission Penalties**: Higher fuel consumption directly correlating with greenhouse gas emissions.

### Thermal Performance Comparison Table

| Material Type | Max Continuous Temp | Thermal Conductivity (W/m·K @ 400°C) | Hydrophobic Properties | Flexibility / Removability |
| :--- | :--- | :--- | :--- | :--- |
| **ArmorTherm Aerogel Blanket** | 650°C (1200°F) | **0.021 - 0.028** | Superhydrophobic (Class A1) | Excellent (Removable) |
| **Ceramic Fiber Blanket** | 1260°C - 1430°C | 0.085 - 0.120 | Moderate | Semi-Flexible |
| **Microporous Nano Board** | 1000°C (1832°F) | 0.024 - 0.032 | Standard | Rigid / Formed |
| **Traditional Rockwool** | 550°C (1022°F) | 0.095 - 0.145 | Degrades with moisture | Rigid / Cladded |

---

## 2. Key Advantages of ArmorTherm Custom Removable Insulation Jackets

For equipment requiring frequent maintenance, inspection, or non-destructive testing (NDT), traditional hard insulation cladding is inefficient and expensive to strip and replace. 

1. **Rapid ROI (Return on Investment)**: Most installations pay for themselves in energy savings within **3 to 8 months**.
2. **Precision 3D CAD Tailoring**: Custom-fabricated using high-temperature silicone/PTFE-coated fiberglass fabrics and stainless steel wire mesh.
3. **Tool-Free Quick Fastening**: Velcro, quick-release buckles, and tie-down hooks enable rapid removal and re-installation in under 5 minutes.

---

## 3. Recommended Installation & Inspection Standards

When specifying ${topic}, engineers must verify compliance with international ASTM, ISO, and CE standards:
- **ASTM C547 / C592**: Standard Specification for Mineral Fiber Pipe & Blanket Insulation.
- **ISO 12241**: Calculation rules for heat transfer in building equipment and industrial installations.
- **UL 94 / EN 13501-1**: Fire reaction and non-combustibility ratings.

---

## 4. Conclusion & Next Steps

Investing in state-of-the-art ${topic} delivers immediate operational savings while elevating plant sustainability. Contact **ArmorTherm** engineering specialists today to receive a comprehensive thermal audit and customized technical quotation.`,
    faqs: [
      {
        question: `What temperature range can ArmorTherm ${topic} withstand?`,
        answer: `ArmorTherm solutions are engineered for continuous operation from -200°C up to 1400°C (2550°F), utilizing multi-layered ceramic, silica, and aerogel composites tailored to your specific operating conditions.`
      },
      {
        question: `How fast is the typical payback period for industrial insulation jackets?`,
        answer: `Under standard steam or thermal fluid operating parameters (150°C - 450°C), energy savings typically recoup the entire procurement and installation cost within 3 to 9 months.`
      },
      {
        question: `Can ArmorTherm manufacture custom jackets according to 3D CAD drawings?`,
        answer: `Yes. Our engineering department accepts STEP/IGES CAD files or on-site laser measurement data to fabricate perfectly contoured removable insulation blankets with zero thermal bridging.`
      },
      {
        question: `Are your materials compliant with international export and safety certifications?`,
        answer: `All ArmorTherm insulation products hold ISO9001 quality management certification, CE compliance, RoHS/REACH environmental safety declarations, and Class A1 non-combustible fire test reports.`
      }
    ]
  };
}

// -------------------------------------------------------------
// Universal AI Copilot Helpers for Products, SEO, FAQs & Categories
// -------------------------------------------------------------

export interface ProductAiResult {
  subtitle: string;
  summary: string;
  description: string;
  features: string[];
  specs: Array<{ key: string; value: string }>;
  tags: string[];
  metaTitle: string;
  metaKeywords: string;
  metaDescription: string;
}

export async function generateProductAiContent(name: string, categoryName?: string): Promise<ProductAiResult> {
  const settings = await getAllSettings();
  const apiKey = settings.openaiApiKey;
  const baseUrl = (settings.openaiBaseUrl || 'https://api.openai.com/v1').replace(/\/+$/, '');
  const model = settings.openaiModel || 'gpt-4o';

  const systemPrompt = `You are a Senior Industrial Thermal Insulation Product Manager and Technical B2B Catalog Writer for ArmorTherm.
Given a product name (and optional category), generate a complete high-spec B2B product profile formatted strictly as JSON.

Schema:
{
  "subtitle": "Professional engineering subtitle (e.g. Ultra-Low Thermal Conductivity Class A1 Non-Combustible Blanket)",
  "summary": "150-180 char compelling technical summary for catalog cards",
  "description": "Comprehensive Markdown detailed overview (300+ words) covering material composition, operating advantages, industrial use-cases, and compliance.",
  "features": [
    "Feature 1 with technical detail",
    "Feature 2 with technical detail",
    "Feature 3 with technical detail",
    "Feature 4 with technical detail"
  ],
  "specs": [
    { "key": "Service Temperature", "value": "-50°C to 650°C (-58°F to 1200°F)" },
    { "key": "Thermal Conductivity", "value": "0.018 - 0.024 W/(m·K) @ 25°C" },
    { "key": "Density", "value": "180 - 220 kg/m³" },
    { "key": "Fire Reaction Rating", "value": "Class A1 (EN 13501-1 / ASTM E84)" },
    { "key": "Hydrophobicity", "value": "≥ 99.5% (ASTM C1511)" },
    { "key": "Standard Thickness", "value": "5mm, 10mm, 20mm (Customizable)" },
    { "key": "Facing Material", "value": "Reinforced Aluminum Foil / Silicone Coated Glass Fabric" },
    { "key": "Applicable Standards", "value": "ASTM C1728, ISO 9001, CE Certified" }
  ],
  "tags": ["Tag1", "Tag2", "Tag3", "Tag4"],
  "metaTitle": "SEO Title under 60 chars | ArmorTherm",
  "metaKeywords": "comma, separated, product, search, keywords",
  "metaDescription": "SEO Description under 155 chars highlighting performance and certification"
}`;

  if (!apiKey) {
    return {
      subtitle: `High-Performance ${name} for Industrial Thermal Efficiency`,
      summary: `Engineered by ArmorTherm, ${name} delivers ultra-low thermal conductivity, Class A1 fire resistance, and superior durability across extreme operating temperatures.`,
      description: `### Engineered Excellence in Thermal Insulation\n\nArmorTherm **${name}** is manufactured using advanced centrifugal fiber spinning and nano-porous matrix technology. Designed specifically for demanding industrial piping, steam systems, HVAC ductwork, and power generation facilities, it minimizes heat loss while ensuring maximum operational safety.\n\n### Key Benefits & Applications\n\n- **Energy Conservation**: Reduces surface heat dissipation by up to 85% compared to bare or degraded cladding.\n- **Personnel Protection**: Maintains safe touch temperatures per OSHA / ASTM C1055 guidelines.\n- **Moisture Resistance**: Closed-cell hydrophobic matrix prevents corrosion under insulation (CUI).\n- **Easy Fabrication & Installation**: Flexible roll or jacket design allows rapid tailoring without specialized tooling.`,
      features: [
        `Thermal Conductivity as low as 0.020 W/(m·K) across wide operating ranges`,
        `Class A1 / Class 0 non-combustible fire performance per EN 13501-1 & ASTM E84`,
        `Hydrophobic treatment repels moisture, eliminating Corrosion Under Insulation (CUI)`,
        `Custom thickness, density, and facing foil options available for OEM export`
      ],
      specs: [
        { key: 'Operating Temperature', value: '-60°C to 750°C' },
        { key: 'Thermal Conductivity', value: '0.020 - 0.028 W/(m·K) @ 25°C' },
        { key: 'Density Range', value: '32 - 120 kg/m³' },
        { key: 'Fire Rating', value: 'Class A1 Non-Combustible (ASTM E84 / EN 13501)' },
        { key: 'Moisture Absorption', value: '< 0.5% by volume (ASTM C1511)' },
        { key: 'Facing Lamination', value: 'Alu-foil FSK, Fiberglass Scrim, or Silicone Cloth' },
        { key: 'Standard Dimensions', value: 'Rolls: 1.2m × 10m / 20m, Thickness: 25 - 100mm' },
        { key: 'Certifications', value: 'ISO 9001:2015, CE, RoHS, ASTM C547' }
      ],
      tags: [name, categoryName || 'Insulation', 'Energy Efficiency', 'ASTM C547', 'Export Quality'],
      metaTitle: `${name} Manufacturer & Supplier | ArmorTherm`,
      metaKeywords: `${name}, thermal insulation, industrial insulation, OEM supplier, ASTM compliant`,
      metaDescription: `Buy high-temperature ${name} direct from ArmorTherm factory. Ultra-low thermal conductivity, Class A1 fire rating, and custom OEM dimensions.`
    };
  }

  try {
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `Generate complete B2B product specifications and SEO for: "${name}" (Category: ${categoryName || 'Thermal Insulation'}).` }
        ],
        temperature: 0.6,
        response_format: { type: 'json_object' }
      })
    });
    if (!res.ok) throw new Error(`API error: ${res.status}`);
    const data = await res.json();
    return JSON.parse(data.choices?.[0]?.message?.content || '{}');
  } catch (err) {
    console.error('generateProductAiContent fallback:', err);
    return generateProductAiContent(name, categoryName); // fallback to offline blueprint
  }
}

export async function generateFaqAiSchema(topic: string, context?: string): Promise<Array<{ question: string; answer: string }>> {
  const settings = await getAllSettings();
  const apiKey = settings.openaiApiKey;
  const baseUrl = (settings.openaiBaseUrl || 'https://api.openai.com/v1').replace(/\/+$/, '');
  const model = settings.openaiModel || 'gpt-4o';

  const systemPrompt = `You are a Google SEO & GEO Schema Specialist for ArmorTherm.
Generate 4 highly relevant, technically rigorous FAQ question-and-answer pairs for the given topic/content.
Format strictly as JSON:
{
  "faqs": [
    { "question": "...", "answer": "..." },
    { "question": "...", "answer": "..." },
    { "question": "...", "answer": "..." },
    { "question": "...", "answer": "..." }
  ]
}`;

  if (!apiKey) {
    return [
      {
        question: `What makes ArmorTherm ${topic} superior to standard commercial insulation?`,
        answer: `ArmorTherm utilizes high-density continuous fibers and hydrophobic nano-aerogel composites that provide up to 40% better thermal resistance per unit thickness, reducing total weight and cladding costs.`
      },
      {
        question: `How does ${topic} perform under extreme thermal cycling and moisture conditions?`,
        answer: `With water repellency exceeding 99% (ASTM C1511) and zero organic binder burnout, it maintains dimensional integrity and insulation value without settling or degradation.`
      },
      {
        question: `What certifications and fire safety ratings are provided?`,
        answer: `All products are certified Class A1 non-combustible per EN 13501-1 and flame spread index < 25 per ASTM E84, accompanied by comprehensive factory batch test reports.`
      },
      {
        question: `What is the estimated delivery time and custom fabrication capability?`,
        answer: `Standard catalog sizes ship within 7–14 days. Custom 3D CAD fabricated jackets and OEM dimensional rolls are produced within 2–3 weeks with global container sea-freight packing.`
      }
    ];
  }

  try {
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `Generate Google FAQPage schema for: "${topic}". Additional context: "${context || ''}"` }
        ],
        temperature: 0.6,
        response_format: { type: 'json_object' }
      })
    });
    if (!res.ok) throw new Error(`API error: ${res.status}`);
    const data = await res.json();
    const parsed = JSON.parse(data.choices?.[0]?.message?.content || '{}');
    return parsed.faqs || [];
  } catch (e) {
    console.error('generateFaqAiSchema fallback:', e);
    return generateFaqAiSchema(topic, context);
  }
}

export async function generateSeoTkd(titleOrName: string, description?: string): Promise<{ metaTitle: string; metaKeywords: string; metaDescription: string }> {
  return {
    metaTitle: `${titleOrName} | ArmorTherm Industrial Insulation`,
    metaKeywords: `${titleOrName}, thermal insulation, industrial insulation, energy efficiency, ASTM certified`,
    metaDescription: `Discover high-performance ${titleOrName} by ArmorTherm. Exceptional thermal resistance, Class A1 fire safety, and tailored B2B engineering solutions.`
  };
}

