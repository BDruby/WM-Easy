export interface IcebreakerTemplate {
  id: string;
  segment: string;
  label: string;
  productTag: string;
  subject: string;
  message: string;
  isDefault?: boolean;
}

export const DEFAULT_ICEBREAKER_TEMPLATES: IcebreakerTemplate[] = [
  {
    id: 'tpl-hvac-rubber',
    segment: 'hvac',
    label: 'HVAC 暖通与冷链工程商',
    productTag: 'Class 0 闭孔橡塑板管',
    subject: 'Class 0 Closed-Cell Rubber Foam TDS & Factory Pricing for {{company}}',
    message:
      'Hi {{name}}, we are ArmorTherm, an ISO 9001 & CE certified direct factory manufacturing BS 476 Class 0 closed-cell elastomeric rubber foam sheets & pre-slit HVAC pipe tubes (µ ≥ 10,000 anti-condensation). We supply contractors across {{region}} with factory-direct pricing and free physical sample boxes. Would you like our 2026 TDS datasheet & price list for your current bids?',
    isDefault: true,
  },
  {
    id: 'tpl-building-glasswool',
    segment: 'building',
    label: '建筑幕墙与钢结构总包',
    productTag: 'EN 13501-1 A1 玻璃棉',
    subject: 'Euroclass A1 Glass Wool (40HQ Vacuum-Compressed) for {{company}}',
    message:
      'Hello {{name}}, noticed your construction projects in {{region}}. ArmorTherm manufactures Euroclass A1 non-combustible glass wool boards & FSK foil blankets (λ 0.032 W/m·K, ASTM C518 verified). Our vacuum-compressed roll packing saves up to 50% ocean freight in a 40HQ container. Open to reviewing our technical datasheet or receiving a free sample swatch box?',
    isDefault: true,
  },
  {
    id: 'tpl-distributor-oem',
    segment: 'distributor',
    label: '建材批发商与区域代理',
    productTag: '40HQ 混装整柜 OEM 直供',
    subject: 'Factory-Direct Insulation Wholesale & OEM Supply for {{company}}',
    message:
      'Hi {{name}}, reaching out from ArmorTherm — direct automated manufacturer of Class A1 Glass Wool, Class 0 Rubber Foam, and Acoustic Panels. We support regional distributors in {{region}} with OEM private-label packaging, mixed 40HQ container loading, and 30–40% cost advantage over legacy brands. Shall I share our 2026 distributor FOB/CIF price sheet?',
    isDefault: true,
  },
  {
    id: 'tpl-acoustic-panels',
    segment: 'acoustic',
    label: '声学降噪与商业装修',
    productTag: 'NRC 0.95 声学吸音板',
    subject: 'NRC 0.95 Class A Acoustic Wall Panels — Free Swatch Kit for {{company}}',
    message:
      'Hi {{name}}, we produce ASTM E84 Class A fabric-wrapped glass wool acoustic panels (NRC 0.90–1.00) with custom architectural fabrics and edge profiles for studios, cinemas, and commercial spaces in {{region}}. Happy to send our color swatch book and acoustic test report — where should I send it?',
    isDefault: true,
  },
  {
    id: 'tpl-industrial-valve',
    segment: 'industrial',
    label: '工业阀门与石化电厂',
    productTag: '1000°C 可拆卸阀门保温套',
    subject: 'Custom Removable Steam Valve Insulation Jackets (6-Month ROI) for {{company}}',
    message:
      'Hello {{name}}, ArmorTherm engineers 3D CAD-tailored removable thermal insulation jackets (up to 1000°C) for steam valves, flanges, and pumps—cutting bare surface heat loss by 90% with typical 3–6 month payback. Would you like a quick ASTM C1129 energy-savings estimate or spec sheet for your facilities in {{region}}?',
    isDefault: true,
  },
  {
    id: 'tpl-comment-fast',
    segment: 'comment',
    label: '同行评论区通用极速破冰',
    productTag: '全品类源头工厂 · 免费样盒',
    subject: 'Factory-Direct Thermal & Acoustic Insulation Catalog + Free Sample Box',
    message:
      'Hi {{name}}, we are ArmorTherm, a direct ISO 9001 & CE certified manufacturer of Class A1 Glass Wool, Class 0 Elastomeric Rubber Foam, and Acoustic Insulation Panels with 40HQ vacuum-compressed shipping worldwide. If you are comparing suppliers or need technical specs, I can send over our 2026 catalog or arrange a free physical sample box — what thickness or material are you looking for?',
    isDefault: true,
  },
];

export function renderIcebreakerTemplate(
  template: { subject?: string; message: string },
  ctx: { name?: string; company?: string; region?: string }
): { subject: string; message: string } {
  const company = (ctx.company || 'your team').trim();
  const name = (ctx.name || company.split(/\s+/)[0] || 'there').trim();
  const region = (ctx.region && ctx.region !== 'Global' ? ctx.region : 'your market').trim();

  const replaceVars = (str: string) =>
    str
      .replace(/\{\{name\}\}/gi, name)
      .replace(/\{\{company\}\}/gi, company)
      .replace(/\{\{companyName\}\}/gi, company)
      .replace(/\{\{region\}\}/gi, region);

  return {
    subject: replaceVars(template.subject || `ArmorTherm Insulation Supply for ${company}`),
    message: replaceVars(template.message || ''),
  };
}

export function detectRecommendedTemplateId(input: {
  source?: string;
  industry?: string | null;
  companyName?: string;
}): string {
  if (input.source === 'FACEBOOK_COMMENT') return 'tpl-comment-fast';
  const hay = `${input.industry || ''} ${input.companyName || ''}`.toLowerCase();
  if (/hvac|air condition|chiller|duct|cold|mep|rubber|foam/.test(hay)) return 'tpl-hvac-rubber';
  if (/distribut|wholesale|trading|supply|supplier|dealer/.test(hay)) return 'tpl-distributor-oem';
  if (/acoustic|sound|studio|cinema|interior/.test(hay)) return 'tpl-acoustic-panels';
  if (/valve|steam|oil|gas|epc|industrial|plant|refinery/.test(hay)) return 'tpl-industrial-valve';
  if (/glass wool|curtain wall|steel|roof|construction|building|contractor/.test(hay)) return 'tpl-building-glasswool';
  return 'tpl-hvac-rubber';
}
