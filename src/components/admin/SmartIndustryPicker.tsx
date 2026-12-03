'use client';

import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Building2, Sparkles, ChevronDown, Check, X } from 'lucide-react';

export interface IndustryPreset {
  id: string;
  value: string; // English keyword sent to radar/maps
  labelZh: string;
  group: 'hvac' | 'building' | 'industrial' | 'acoustic' | 'distributor';
  productFit: string;
  extraFbKeywords: string;
}

const GROUPS = [
  { id: 'all', label: '全行业推荐' },
  { id: 'hvac', label: '暖通与冷链' },
  { id: 'building', label: '建筑与幕墙' },
  { id: 'distributor', label: '批发与代理' },
  { id: 'industrial', label: '石化与工业' },
  { id: 'acoustic', label: '声学与装修' },
] as const;

export const INDUSTRY_PRESETS: IndustryPreset[] = [
  {
    id: 'hvac-contractor',
    value: 'HVAC Contractor',
    labelZh: '暖通空调工程商',
    group: 'hvac',
    productFit: 'Class 0 橡塑板管 + 风管玻璃棉',
    extraFbKeywords: 'duct OR chiller OR insulation',
  },
  {
    id: 'mep-contracting',
    value: 'MEP Contracting',
    labelZh: '机电总包工程公司 (MEP)',
    group: 'hvac',
    productFit: '全系列暖通绝热与防火保温',
    extraFbKeywords: 'HVAC OR mechanical OR piping',
  },
  {
    id: 'cold-chain',
    value: 'Cold Storage Contractor',
    labelZh: '冷库与冷链制冷工程商',
    group: 'hvac',
    productFit: '高湿阻 µ≥10,000 闭孔橡塑',
    extraFbKeywords: 'refrigeration OR chiller OR foam',
  },
  {
    id: 'ductwork',
    value: 'Air Conditioning Ductwork',
    labelZh: '通风风管制造与安装商',
    group: 'hvac',
    productFit: '带铝箔玻璃棉卷毡 / 橡塑贴面',
    extraFbKeywords: 'duct insulation OR HVAC OR sheet',
  },
  {
    id: 'insulation-distributor',
    value: 'Insulation Distributor',
    labelZh: '保温隔热材料批发/代理商',
    group: 'distributor',
    productFit: '40HQ 整柜 OEM 贴牌直供',
    extraFbKeywords: 'wholesale OR supplier OR building materials',
  },
  {
    id: 'building-materials',
    value: 'Building Materials Supplier',
    labelZh: '建材贸易商与五金批发',
    group: 'distributor',
    productFit: '玻璃棉卷毡 + 橡塑管壳混装柜',
    extraFbKeywords: 'insulation OR glass wool OR construction',
  },
  {
    id: 'hvac-supply',
    value: 'HVAC Supply Wholesale',
    labelZh: '暖通配件批发商',
    group: 'distributor',
    productFit: '预开口橡塑保温管 + 铝箔胶带',
    extraFbKeywords: 'pipe insulation OR rubber foam OR dealer',
  },
  {
    id: 'steel-structure',
    value: 'Steel Structure Contractor',
    labelZh: '钢结构厂房与屋面工程商',
    group: 'building',
    productFit: 'FSK/WMP 贴面 A1 玻璃棉卷毡',
    extraFbKeywords: 'roof insulation OR metal building OR warehouse',
  },
  {
    id: 'curtain-wall',
    value: 'Curtain Wall Facade Engineering',
    labelZh: '幕墙与建筑外墙保温公司',
    group: 'building',
    productFit: '高密度 Euroclass A1 防火保温板',
    extraFbKeywords: 'facade OR fireproof OR mineral wool',
  },
  {
    id: 'drywall-ceiling',
    value: 'Drywall Ceiling Contractor',
    labelZh: '隔墙吊顶与商业装潢总包',
    group: 'building',
    productFit: '内墙吸音玻璃棉板与隔热毯',
    extraFbKeywords: 'partition OR acoustic OR insulation',
  },
  {
    id: 'industrial-insulation',
    value: 'Industrial Insulation Contractor',
    labelZh: '工业管道与热力保温施工队',
    group: 'industrial',
    productFit: '1000°C 可拆卸阀门/法兰保温套',
    extraFbKeywords: 'thermal jacket OR steam OR mechanical',
  },
  {
    id: 'oil-gas-epc',
    value: 'Oil Gas EPC Contractor',
    labelZh: '油气石化与电厂 EPC 工程商',
    group: 'industrial',
    productFit: '高温可拆卸隔热套 + 硅胶防火布',
    extraFbKeywords: 'refinery OR valve OR boiler OR energy',
  },
  {
    id: 'acoustic-engineering',
    value: 'Acoustic Engineering',
    labelZh: '声学降噪与隔音工程公司',
    group: 'acoustic',
    productFit: 'NRC 0.95 布艺玻璃棉吸音板',
    extraFbKeywords: 'soundproofing OR studio OR auditorium',
  },
  {
    id: 'commercial-fitout',
    value: 'Commercial Interior Fit-out',
    labelZh: '影院/酒店/办公商业空间装饰',
    group: 'acoustic',
    productFit: '定制颜色 A 级防火声学吸音墙板',
    extraFbKeywords: 'acoustic panel OR ceiling OR noise',
  },
];

interface SmartIndustryPickerProps {
  value: string;
  onChange: (industry: string, extraFbKeywords?: string) => void;
}

export default function SmartIndustryPicker({ value, onChange }: SmartIndustryPickerProps) {
  const [open, setOpen] = useState(false);
  const [group, setGroup] = useState<'all' | IndustryPreset['group']>('all');
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const filtered = useMemo(() => {
    const q = value.trim().toLowerCase();
    return INDUSTRY_PRESETS.filter((item) => {
      if (group !== 'all' && item.group !== group) return false;
      if (open && q && !INDUSTRY_PRESETS.some((p) => p.value.toLowerCase() === q)) {
        return (
          item.value.toLowerCase().includes(q) ||
          item.labelZh.includes(q) ||
          item.productFit.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [group, value, open]);

  return (
    <div ref={containerRef} className="relative">
      <div className="flex items-center justify-between mb-1">
        <label className="text-ink font-semibold flex items-center gap-1">
          <Building2 className="w-3 h-3 text-terracotta" /> 行业 / 关键词 *
        </label>
        <button
          type="button"
          onClick={() => setOpen((p) => !p)}
          className="text-[11px] font-semibold text-terracotta hover:underline inline-flex items-center gap-1"
        >
          <Sparkles className="w-3 h-3" />
          <span>{open ? '收起推荐' : '智能行业词库'}</span>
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
          placeholder="搜中文/英文（如 暖通 / 代理 / 冷链 / HVAC）"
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
          onClick={() => setOpen((p) => !p)}
          className="absolute right-1.5 p-1 text-graphite hover:text-terracotta"
        >
          <ChevronDown className={`w-4 h-4 transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {open && (
        <div className="absolute left-0 top-full mt-2 z-40 w-[min(92vw,520px)] bg-surface border border-rule rounded shadow-2xl p-3.5 space-y-3">
          <div className="flex flex-wrap gap-1 border-b border-rule pb-2">
            {GROUPS.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setGroup(g.id)}
                className={`px-2 py-1 rounded text-[10px] font-semibold border transition ${
                  group === g.id
                    ? 'bg-ink text-white border-ink'
                    : 'bg-stonebg text-graphite border-rule hover:border-ink hover:text-ink'
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-64 overflow-y-auto pr-1">
            {filtered.map((item) => {
              const isSelected = value.trim().toLowerCase() === item.value.toLowerCase();
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onChange(item.value, item.extraFbKeywords);
                    setOpen(false);
                  }}
                  className={`p-2.5 rounded border text-left transition flex items-start justify-between gap-2 ${
                    isSelected
                      ? 'bg-terracotta-wash border-terracotta'
                      : 'bg-surface border-rule hover:border-ink'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-bold text-[11px] text-ink truncate">{item.labelZh}</div>
                    <div className="font-mono text-[10px] text-terracotta truncate">{item.value}</div>
                    <div className="text-[10px] text-graphite truncate mt-0.5">{item.productFit}</div>
                  </div>
                  {isSelected && <Check className="w-3.5 h-3.5 text-terracotta flex-shrink-0 mt-0.5" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
