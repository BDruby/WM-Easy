'use client';

import React, { useState, useMemo, useRef, useEffect } from 'react';
import { MapPin, Globe2, Sparkles, ChevronDown, Check, X } from 'lucide-react';

export interface MarketHub {
  id: string;
  value: string; // Sent to scraper API (English city/region name)
  labelZh: string;
  countryZh: string;
  regionGroup: 'middle_east' | 'europe' | 'north_america' | 'sea_oceania' | 'latam' | 'asia_cis';
  // Coordinates on 0..1000 x 0..460 SVG equirectangular projection
  x: number;
  y: number;
  demandTags: Array<'rubber_foam' | 'glass_wool' | 'acoustic' | 'valve_jacket'>;
  insightZh: string;
  suggestedIndustry: string;
}

const REGION_GROUPS: Array<{
  id: MarketHub['regionGroup'] | 'all';
  label: string;
  desc: string;
}> = [
  { id: 'all', label: '全球热门', desc: '全品类高需外贸枢纽' },
  { id: 'middle_east', label: '中东海湾', desc: '极端高温 · 空调橡塑/幕墙刚需' },
  { id: 'europe', label: '欧洲核心', desc: '严苛 A1 防火与节能改造' },
  { id: 'north_america', label: '北美工业', desc: '石化阀门套与大型商业暖通' },
  { id: 'sea_oceania', label: '东南亚/澳新', desc: '高湿防结露与数据中心冷链' },
  { id: 'latam', label: '拉美基建', desc: '工业厂房与新建商业体' },
  { id: 'asia_cis', label: '中亚/东亚', desc: '极寒管道保温与能源工程' },
];

const PRODUCT_FILTERS: Array<{
  id: 'all' | 'rubber_foam' | 'glass_wool' | 'acoustic' | 'valve_jacket';
  label: string;
}> = [
  { id: 'all', label: '全部品类推荐' },
  { id: 'rubber_foam', label: '橡塑防结露热门' },
  { id: 'glass_wool', label: 'A1 玻璃棉刚需' },
  { id: 'valve_jacket', label: '工业阀门保温套' },
  { id: 'acoustic', label: '声学吸音板热门' },
];

export const GLOBAL_INSULATION_HUBS: MarketHub[] = [
  // Middle East
  {
    id: 'dubai',
    value: 'Dubai, UAE',
    labelZh: '迪拜',
    countryZh: '阿联酋',
    regionGroup: 'middle_east',
    x: 642,
    y: 210,
    demandTags: ['rubber_foam', 'glass_wool', 'acoustic'],
    insightZh: '中东第一大暖通与幕墙采购枢纽，Class 0 橡塑与 Class A1 玻璃棉高频招标。',
    suggestedIndustry: 'HVAC Contractor',
  },
  {
    id: 'riyadh',
    value: 'Riyadh, Saudi Arabia',
    labelZh: '利雅得',
    countryZh: '沙特',
    regionGroup: 'middle_east',
    x: 618,
    y: 215,
    demandTags: ['glass_wool', 'rubber_foam', 'valve_jacket'],
    insightZh: '沙特 2030 愿景超级基建核心，MEP 总包与石化保温套体量极大。',
    suggestedIndustry: 'MEP Contracting',
  },
  {
    id: 'doha',
    value: 'Doha, Qatar',
    labelZh: '多哈',
    countryZh: '卡塔尔',
    regionGroup: 'middle_east',
    x: 632,
    y: 210,
    demandTags: ['rubber_foam', 'valve_jacket'],
    insightZh: '区域制冷（District Cooling）与 LNG 石化管道保温高客单市场。',
    suggestedIndustry: 'Insulation Distributor',
  },
  // Europe
  {
    id: 'munich',
    value: 'Munich, Germany',
    labelZh: '慕尼黑',
    countryZh: '德国',
    regionGroup: 'europe',
    x: 526,
    y: 128,
    demandTags: ['glass_wool', 'acoustic', 'valve_jacket'],
    insightZh: '德国高端建筑节能与 EN 13501-1 A1 防火保温规范核心区。',
    suggestedIndustry: 'Thermal Insulation Supplier',
  },
  {
    id: 'london',
    value: 'London, UK',
    labelZh: '伦敦',
    countryZh: '英国',
    regionGroup: 'europe',
    x: 492,
    y: 118,
    demandTags: ['glass_wool', 'rubber_foam', 'acoustic'],
    insightZh: 'BS 476 Class 0 与商业楼宇声学降噪改造项目密集。',
    suggestedIndustry: 'HVAC Insulation Contractor',
  },
  {
    id: 'rotterdam',
    value: 'Rotterdam, Netherlands',
    labelZh: '鹿特丹',
    countryZh: '荷兰',
    regionGroup: 'europe',
    x: 506,
    y: 116,
    demandTags: ['valve_jacket', 'glass_wool'],
    insightZh: '欧洲最大港口石化与工业保温分销集散地。',
    suggestedIndustry: 'Industrial Insulation Contractor',
  },
  {
    id: 'milan',
    value: 'Milan, Italy',
    labelZh: '米兰',
    countryZh: '意大利',
    regionGroup: 'europe',
    x: 520,
    y: 140,
    demandTags: ['acoustic', 'rubber_foam'],
    insightZh: '商业空间声学吸音板与意大利暖通工程设备商集聚区。',
    suggestedIndustry: 'Acoustic & HVAC Engineering',
  },
  // North America
  {
    id: 'houston',
    value: 'Houston, TX',
    labelZh: '休斯顿',
    countryZh: '美国',
    regionGroup: 'north_america',
    x: 232,
    y: 196,
    demandTags: ['valve_jacket', 'rubber_foam', 'glass_wool'],
    insightZh: '北美石化能源中心，可拆卸高温阀门保温套与蒸汽管道隔热刚需。',
    suggestedIndustry: 'Industrial Insulation Contractor',
  },
  {
    id: 'chicago',
    value: 'Chicago, IL',
    labelZh: '芝加哥',
    countryZh: '美国',
    regionGroup: 'north_america',
    x: 256,
    y: 152,
    demandTags: ['glass_wool', 'acoustic'],
    insightZh: '北美中西部寒冷气候商业建筑保温与冷链工程重镇。',
    suggestedIndustry: 'Mechanical Insulation Contractor',
  },
  {
    id: 'irvine',
    value: 'Irvine, CA',
    labelZh: '尔湾/洛杉矶',
    countryZh: '美国',
    regionGroup: 'north_america',
    x: 168,
    y: 182,
    demandTags: ['acoustic', 'glass_wool', 'rubber_foam'],
    insightZh: '美西商业建筑、录音棚声学工程与暖通批发商集中地。',
    suggestedIndustry: 'Construction & HVAC Contractor',
  },
  {
    id: 'toronto',
    value: 'Toronto, Canada',
    labelZh: '多伦多',
    countryZh: '加拿大',
    regionGroup: 'north_america',
    x: 276,
    y: 144,
    demandTags: ['glass_wool', 'rubber_foam'],
    insightZh: '高寒地区建筑节能标准高，玻璃棉卷毡与风管保温进口量大。',
    suggestedIndustry: 'Insulation Distributor',
  },
  // SEA & Oceania
  {
    id: 'singapore',
    value: 'Singapore',
    labelZh: '新加坡',
    countryZh: '新加坡',
    regionGroup: 'sea_oceania',
    x: 778,
    y: 280,
    demandTags: ['rubber_foam', 'acoustic'],
    insightZh: '数据中心与高湿热带空调防结露橡塑（µ≥10,000）标杆市场。',
    suggestedIndustry: 'HVAC & MEP Contractor',
  },
  {
    id: 'kl',
    value: 'Kuala Lumpur, Malaysia',
    labelZh: '吉隆坡',
    countryZh: '马来西亚',
    regionGroup: 'sea_oceania',
    x: 772,
    y: 272,
    demandTags: ['rubber_foam', 'glass_wool'],
    insightZh: '东南亚数据中心与工业厂房新建热潮，40HQ 整柜需求旺盛。',
    suggestedIndustry: 'Insulation Supplier',
  },
  {
    id: 'bangkok',
    value: 'Bangkok, Thailand',
    labelZh: '曼谷',
    countryZh: '泰国',
    regionGroup: 'sea_oceania',
    x: 766,
    y: 244,
    demandTags: ['rubber_foam', 'glass_wool', 'acoustic'],
    insightZh: '商业综合体与电子厂房暖通隔热、冷链仓储高增长市场。',
    suggestedIndustry: 'HVAC Contractor',
  },
  {
    id: 'sydney',
    value: 'Sydney, Australia',
    labelZh: '悉尼',
    countryZh: '澳大利亚',
    regionGroup: 'sea_oceania',
    x: 896,
    y: 368,
    demandTags: ['glass_wool', 'acoustic', 'rubber_foam'],
    insightZh: '澳洲 NCC 建筑节能标准严格，偏爱高密度吸音棉与防火板材。',
    suggestedIndustry: 'Building Insulation Supplier',
  },
  // LATAM
  {
    id: 'monterrey',
    value: 'Monterrey, Mexico',
    labelZh: '蒙特雷',
    countryZh: '墨西哥',
    regionGroup: 'latam',
    x: 218,
    y: 214,
    demandTags: ['glass_wool', 'valve_jacket', 'rubber_foam'],
    insightZh: '北美近岸制造工业园区中心，钢结构屋面玻璃棉与工厂管道保温大户。',
    suggestedIndustry: 'Industrial Insulation Supplier',
  },
  {
    id: 'saopaulo',
    value: 'Sao Paulo, Brazil',
    labelZh: '圣保罗',
    countryZh: '巴西',
    regionGroup: 'latam',
    x: 366,
    y: 342,
    demandTags: ['rubber_foam', 'acoustic', 'valve_jacket'],
    insightZh: '南美最大商业暖通与工业制造采购枢纽。',
    suggestedIndustry: 'HVAC & Industrial Insulation',
  },
  // Central Asia & East Asia
  {
    id: 'almaty',
    value: 'Almaty, Kazakhstan',
    labelZh: '阿拉木图',
    countryZh: '哈萨克斯坦',
    regionGroup: 'asia_cis',
    x: 702,
    y: 146,
    demandTags: ['glass_wool', 'valve_jacket'],
    insightZh: '中亚极寒地区集中供热管道、油气阀门套与外墙保温陆运直达优势区。',
    suggestedIndustry: 'Building Materials Distributor',
  },
];

interface SmartRegionPickerProps {
  value: string;
  onChange: (region: string, suggestedIndustry?: string) => void;
}

export default function SmartRegionPicker({ value, onChange }: SmartRegionPickerProps) {
  const [open, setOpen] = useState(false);
  const [activeGroup, setActiveGroup] = useState<MarketHub['regionGroup'] | 'all'>('all');
  const [productFilter, setProductFilter] = useState<'all' | 'rubber_foam' | 'glass_wool' | 'acoustic' | 'valve_jacket'>('all');
  const [hoveredHub, setHoveredHub] = useState<MarketHub | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredHubs = useMemo(() => {
    const q = value.trim().toLowerCase();
    return GLOBAL_INSULATION_HUBS.filter((hub) => {
      if (activeGroup !== 'all' && hub.regionGroup !== activeGroup) return false;
      if (productFilter !== 'all' && !hub.demandTags.includes(productFilter)) return false;
      if (open && q && !GLOBAL_INSULATION_HUBS.some((h) => h.value.toLowerCase() === q)) {
        return (
          hub.value.toLowerCase().includes(q) ||
          hub.labelZh.includes(q) ||
          hub.countryZh.includes(q) ||
          hub.insightZh.includes(q)
        );
      }
      return true;
    });
  }, [activeGroup, productFilter, value, open]);

  const activeHub = useMemo(() => {
    const lower = value.trim().toLowerCase();
    return GLOBAL_INSULATION_HUBS.find((h) => h.value.toLowerCase() === lower) || null;
  }, [value]);

  const previewHub = hoveredHub || activeHub || filteredHubs[0] || GLOBAL_INSULATION_HUBS[0];

  const handleSelectHub = (hub: MarketHub, applyIndustry = false) => {
    onChange(hub.value, applyIndustry ? hub.suggestedIndustry : undefined);
    setOpen(false);
  };

  return (
    <div ref={containerRef} className="relative">
      <div className="flex items-center justify-between mb-1">
        <label className="text-ink font-semibold flex items-center gap-1">
          <MapPin className="w-3 h-3 text-terracotta" /> 目标城市 / 区域 *
        </label>
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          className="text-[11px] font-semibold text-terracotta hover:underline inline-flex items-center gap-1"
        >
          <Globe2 className="w-3 h-3" />
          <span>{open ? '收起地图' : '地图点选 / 智能推荐'}</span>
        </button>
      </div>

      <div className="relative flex items-center">
        <input
          type="text"
          required
          value={value}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
          }}
          placeholder="输入中文/英文城市（如 迪拜 / Dubai / 慕尼黑）或点右侧地图"
          className="w-full px-3 py-2 pr-14"
        />
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            title="清空"
            className="absolute right-7 p-1 text-graphite hover:text-ink"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          title="展开全球热点地图"
          className="absolute right-1.5 p-1 text-graphite hover:text-terracotta"
        >
          <ChevronDown className={`w-4 h-4 transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {/* Interactive World Map + Smart Market Recommendation Popover */}
      {open && (
        <div className="absolute left-0 top-full mt-2 z-40 w-[min(92vw,680px)] bg-surface border border-rule rounded shadow-2xl p-4 space-y-3.5">
          {/* Header: Product-Based Smart Recommendation Chips */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-rule">
            <div className="flex items-center gap-1.5 text-xs font-bold text-ink">
              <Sparkles className="w-3.5 h-3.5 text-terracotta" />
              <span>全球保温建材高需市场交互地图</span>
            </div>
            <div className="flex flex-wrap gap-1">
              {PRODUCT_FILTERS.map((pf) => (
                <button
                  key={pf.id}
                  type="button"
                  onClick={() => setProductFilter(pf.id)}
                  className={`px-2 py-0.5 rounded text-[10px] font-semibold border transition ${
                    productFilter === pf.id
                      ? 'bg-terracotta text-white border-terracotta'
                      : 'bg-stonebg text-graphite border-rule hover:border-ink hover:text-ink'
                  }`}
                >
                  {pf.label}
                </button>
              ))}
            </div>
          </div>

          {/* Interactive SVG World Map with Clickable Export Hotspots */}
          <div className="relative bg-stonebg border border-rule rounded overflow-hidden">
            <svg
              viewBox="0 0 1000 440"
              className="w-full h-[210px] block select-none"
              role="img"
              aria-label="Global Insulation Target Market Map"
            >
              {/* Subtle latitude/longitude architectural grid */}
              <g stroke="#E3DFD6" strokeWidth="0.7" strokeDasharray="3 4">
                <line x1="0" y1="110" x2="1000" y2="110" />
                <line x1="0" y1="220" x2="1000" y2="220" />
                <line x1="0" y1="330" x2="1000" y2="330" />
                <line x1="250" y1="0" x2="250" y2="440" />
                <line x1="500" y1="0" x2="500" y2="440" />
                <line x1="750" y1="0" x2="750" y2="440" />
              </g>

              {/* Stylized Minimalist Continent Silhouettes */}
              <g fill="#E5E1D8" stroke="#D1CCC1" strokeWidth="1.2">
                {/* North America */}
                <path
                  d="M 85 75 L 185 55 L 300 72 L 325 115 L 285 162 L 248 195 L 236 232 L 200 226 L 160 185 L 118 140 Z"
                  className="cursor-pointer hover:fill-[#DDD8CC] transition"
                  onClick={() => setActiveGroup('north_america')}
                />
                {/* South America */}
                <path
                  d="M 278 248 L 348 256 L 392 315 L 368 386 L 328 422 L 300 374 L 274 300 Z"
                  className="cursor-pointer hover:fill-[#DDD8CC] transition"
                  onClick={() => setActiveGroup('latam')}
                />
                {/* Europe */}
                <path
                  d="M 465 76 L 548 64 L 594 98 L 574 152 L 502 158 L 468 134 Z"
                  className="cursor-pointer hover:fill-[#DDD8CC] transition"
                  onClick={() => setActiveGroup('europe')}
                />
                {/* Africa */}
                <path
                  d="M 468 175 L 555 170 L 605 224 L 586 322 L 538 388 L 496 346 L 462 246 Z"
                />
                {/* Middle East */}
                <path
                  d="M 578 168 L 664 176 L 668 232 L 602 244 L 575 206 Z"
                  className="cursor-pointer hover:fill-[#DDD8CC] transition"
                  onClick={() => setActiveGroup('middle_east')}
                />
                {/* Asia / Central Asia */}
                <path
                  d="M 596 74 L 845 78 L 892 146 L 828 224 L 748 242 L 670 218 L 650 156 L 594 134 Z"
                  className="cursor-pointer hover:fill-[#DDD8CC] transition"
                  onClick={() => setActiveGroup('asia_cis')}
                />
                {/* Southeast Asia */}
                <path
                  d="M 744 242 L 818 248 L 840 296 L 764 294 Z"
                  className="cursor-pointer hover:fill-[#DDD8CC] transition"
                  onClick={() => setActiveGroup('sea_oceania')}
                />
                {/* Australia / Oceania */}
                <path
                  d="M 816 326 L 916 320 L 936 378 L 876 402 L 818 374 Z"
                  className="cursor-pointer hover:fill-[#DDD8CC] transition"
                  onClick={() => setActiveGroup('sea_oceania')}
                />
              </g>

              {/* Clickable City Hotspots */}
              {GLOBAL_INSULATION_HUBS.map((hub) => {
                const isMatched = filteredHubs.some((h) => h.id === hub.id);
                const isSelected = activeHub?.id === hub.id;
                const isHovered = hoveredHub?.id === hub.id;
                return (
                  <g
                    key={hub.id}
                    transform={`translate(${hub.x}, ${hub.y})`}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredHub(hub)}
                    onMouseLeave={() => setHoveredHub(null)}
                    onClick={() => handleSelectHub(hub, false)}
                  >
                    {(isSelected || isHovered) && (
                      <circle r="13" fill="#C83E1B" opacity="0.22" />
                    )}
                    <circle
                      r={isSelected ? 6.5 : isMatched ? 5 : 3.5}
                      fill={isSelected ? '#C83E1B' : isMatched ? '#16181A' : '#A9A49A'}
                      stroke="#FFFFFF"
                      strokeWidth="1.8"
                    />
                    {(isSelected || isHovered || isMatched) && (
                      <text
                        y="-10"
                        textAnchor="middle"
                        fontSize={isSelected || isHovered ? '11' : '9.5'}
                        fontWeight={isSelected || isHovered ? '700' : '600'}
                        fill={isSelected ? '#C83E1B' : '#16181A'}
                      >
                        {hub.labelZh}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>

            {/* Live Market Intelligence Caption */}
            {previewHub && (
              <div className="px-3 py-2 bg-surface border-t border-rule flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <div className="min-w-0">
                  <span className="font-bold text-ink">
                    {previewHub.labelZh}（{previewHub.countryZh} · {previewHub.value}）
                  </span>
                  <span className="text-graphite ml-2">{previewHub.insightZh}</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleSelectHub(previewHub, true)}
                  className="px-2.5 py-1 rounded bg-terracotta hover:bg-terracotta-hover text-white font-semibold text-[10px] whitespace-nowrap"
                >
                  选用该市 + 推荐行业词
                </button>
              </div>
            )}
          </div>

          {/* Region Group Tabs */}
          <div className="flex flex-wrap gap-1.5">
            {REGION_GROUPS.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setActiveGroup(g.id)}
                className={`px-2.5 py-1 rounded text-[11px] font-semibold border transition ${
                  activeGroup === g.id
                    ? 'bg-ink text-white border-ink'
                    : 'bg-surface text-graphite border-rule hover:border-ink hover:text-ink'
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>

          {/* Recommended City Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-40 overflow-y-auto pr-1">
            {filteredHubs.map((hub) => {
              const isSelected = activeHub?.id === hub.id;
              return (
                <button
                  key={hub.id}
                  type="button"
                  onMouseEnter={() => setHoveredHub(hub)}
                  onClick={() => handleSelectHub(hub, false)}
                  className={`px-2.5 py-2 rounded border text-left transition flex items-center justify-between gap-1 ${
                    isSelected
                      ? 'bg-terracotta-wash border-terracotta text-ink'
                      : 'bg-surface border-rule hover:border-ink text-ink'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-bold text-[11px] truncate">
                      {hub.labelZh} · {hub.countryZh}
                    </div>
                    <div className="font-mono text-[10px] text-graphite truncate">{hub.value}</div>
                  </div>
                  {isSelected && <Check className="w-3.5 h-3.5 text-terracotta flex-shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
