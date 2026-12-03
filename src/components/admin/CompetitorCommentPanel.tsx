'use client';

import React, { useState, useEffect } from 'react';
import {
  Search,
  ExternalLink,
  Sparkles,
  CheckSquare,
  Square,
  RefreshCw,
  CheckCircle2,
  Users,
  MessageSquareText,
  Download,
} from 'lucide-react';
import SmartRegionPicker from '@/components/admin/SmartRegionPicker';

interface CompetitorTarget {
  id: string;
  pageName: string;
  facebookUrl: string;
  tier: 'GLOBAL_BENCHMARK' | 'REGIONAL_PEER';
  productFocusLabel: string;
  regions: string;
  whyTarget: string;
  watchKeywords: string[];
}

interface QualifiedCommentLead {
  id: string;
  authorName: string;
  profileUrl: string;
  commentText: string;
  email: string;
  phone: string;
  whatsapp: string;
  isBuyer: boolean;
  intentType: string;
  intentScore: number;
  extractedNeed: string;
  matchedProduct: string;
  suggestedIcebreaker: string;
}

const INTENT_LABELS: Record<string, { label: string; style: string }> = {
  DISTRIBUTOR: { label: '找代理/大宗批发', style: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  PROJECT_RFQ: { label: '工程招标询盘', style: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  PRICE_INQUIRY: { label: '直接询价', style: 'bg-terracotta-wash text-terracotta border-terracotta-border' },
  CATALOG_SAMPLE: { label: '要目录/样盒', style: 'bg-amber-50 text-amber-800 border-amber-200' },
  TECHNICAL_ASK: { label: '技术参数咨询', style: 'bg-blue-50 text-blue-700 border-blue-200' },
  IGNORE: { label: '无关/水军(已过滤)', style: 'bg-wash text-graphite border-rule' },
};

const PRODUCT_OPTIONS = [
  { id: 'all', label: '全保温品类' },
  { id: 'rubber_foam', label: '橡塑保温 (Class 0)' },
  { id: 'glass_wool', label: '玻璃棉 (Class A1)' },
  { id: 'acoustic', label: '声学吸音板 (NRC 0.95)' },
  { id: 'valve_jacket', label: '工业阀门保温套' },
] as const;

interface CompetitorCommentPanelProps {
  onImported: () => void;
}

export default function CompetitorCommentPanel({ onImported }: CompetitorCommentPanelProps) {
  const [productLine, setProductLine] = useState<'all' | 'rubber_foam' | 'glass_wool' | 'acoustic' | 'valve_jacket'>('all');
  const [region, setRegion] = useState('Dubai, UAE');
  const [competitors, setCompetitors] = useState<CompetitorTarget[]>([]);
  const [searchingPeers, setSearchingPeers] = useState(false);

  // Selected competitor + raw paste analyzer
  const [selectedPeer, setSelectedPeer] = useState<CompetitorTarget | null>(null);
  const [rawComments, setRawComments] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzedLeads, setAnalyzedLeads] = useState<QualifiedCommentLead[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [importing, setImporting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const runPeerDiscovery = async (targetLine = productLine, targetRegion = region) => {
    setSearchingPeers(true);
    try {
      const res = await fetch('/api/leads/competitors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productLine: targetLine,
          region: targetRegion,
        }),
      });
      const data = await res.json();
      if (data?.competitors) {
        setCompetitors(data.competitors);
        if (!selectedPeer && data.competitors[0]) {
          setSelectedPeer(data.competitors[0]);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSearchingPeers(false);
    }
  };

  useEffect(() => {
    runPeerDiscovery('all', '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAnalyzeRaw = async () => {
    if (!rawComments.trim()) return;
    setAnalyzing(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/leads/comment-analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          competitorName: selectedPeer?.pageName || 'Competitor Post',
          productLine,
          rawText: rawComments,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'AI 分析失败');
      const list: QualifiedCommentLead[] = data.analyzed || [];
      setAnalyzedLeads(list);
      // Auto-select genuine buyers
      setSelectedIds(list.filter((item) => item.isBuyer).map((item) => item.id));
      setFeedback(
        `AI 分析完成：共解析 ${list.length} 条评论，精准筛出 ${data.buyerCount} 位高意向采购买家（已自动勾选，剔除无关/水军评论）。`
      );
    } catch (e: any) {
      setFeedback(`分析失败：${e.message}`);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleBatchImport = async () => {
    const picked = analyzedLeads.filter((l) => selectedIds.includes(l.id));
    if (picked.length === 0) return;
    setImporting(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/leads/import-batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          competitorName: selectedPeer?.pageName || 'Competitor Post',
          competitorUrl: selectedPeer?.facebookUrl || '',
          region: region || 'Global',
          leads: picked,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || '批量入库失败');
      setFeedback(data.message);
      onImported();
    } catch (e: any) {
      setFeedback(`入库失败：${e.message}`);
    } finally {
      setImporting(false);
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <div className="space-y-5 text-xs">
      {/* Step 1: Smart Competitor Finder */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
        <div className="md:col-span-5">
          <SmartRegionPicker value={region} onChange={(val) => setRegion(val)} />
        </div>

        <div className="md:col-span-4">
          <label className="block text-ink font-semibold mb-1">目标保温品类（匹配精准同行）</label>
          <select
            value={productLine}
            onChange={(e) => setProductLine(e.target.value as any)}
            className="w-full px-3 py-2"
          >
            {PRODUCT_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3">
          <button
            type="button"
            disabled={searchingPeers}
            onClick={() => runPeerDiscovery(productLine, region)}
            className="w-full py-2.5 bg-terracotta hover:bg-terracotta-hover text-white font-semibold rounded text-xs transition flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            {searchingPeers ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Search className="w-3.5 h-3.5" />
            )}
            AI 精准发现同行主页
          </button>
        </div>
      </div>

      {/* Discovered Competitors Cards */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-graphite">
            已发现 {competitors.length} 个高价值同行主页（点击打开主页后，用 Chrome 侧边栏第 3 标签一键扫描评论区）
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-64 overflow-y-auto pr-1">
          {competitors.map((peer) => {
            const isActive = selectedPeer?.id === peer.id;
            return (
              <div
                key={peer.id}
                onClick={() => setSelectedPeer(peer)}
                className={`p-3.5 rounded border cursor-pointer transition flex flex-col justify-between gap-2 ${
                  isActive
                    ? 'bg-terracotta-wash border-terracotta'
                    : 'bg-stonebg border-rule hover:border-ink/50'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-ink truncate">{peer.pageName}</span>
                    <span
                      className={`font-mono text-[10px] px-1.5 py-0.5 rounded border flex-shrink-0 font-semibold ${
                        peer.tier === 'REGIONAL_PEER'
                          ? 'bg-blue-50 text-blue-700 border-blue-200'
                          : 'bg-surface text-terracotta border-terracotta-border'
                      }`}
                    >
                      {peer.tier === 'REGIONAL_PEER' ? '区域活跃同行' : '全球标杆'}
                    </span>
                  </div>
                  <div className="text-[11px] font-semibold text-terracotta">{peer.productFocusLabel}</div>
                  <p className="text-[11px] text-graphite line-clamp-2 leading-relaxed">{peer.whyTarget}</p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-rule/80">
                  <span className="font-mono text-[10px] text-graphite truncate">
                    热词: {peer.watchKeywords.slice(0, 3).join(', ')}
                  </span>
                  <a
                    href={peer.facebookUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded bg-surface border border-rule hover:border-terracotta text-[11px] font-semibold text-ink hover:text-terracotta transition whitespace-nowrap"
                  >
                    打开 FB 主页
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Step 2: AI Comment Qualification & Batch Import Workbench */}
      <div className="p-4 bg-stonebg border border-rule rounded space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MessageSquareText className="w-4 h-4 text-terracotta" />
            <span className="font-bold text-ink">
              评论区 AI 洗客与一键批量入库（当前关联同行：{selectedPeer?.pageName || '任意同行帖子'}）
            </span>
          </div>
          <span className="text-[11px] text-graphite">
            推荐用 <strong>Chrome 侧边栏第 3 标签</strong> 自动抓取评论，也可直接将评论粘贴下方体验 AI 批量洗客
          </span>
        </div>

        <textarea
          rows={3}
          value={rawComments}
          onChange={(e) => setRawComments(e.target.value)}
          placeholder={`粘贴同行帖子评论区内容（每行一条，支持 "买家姓名: 评论内容" 格式），例如：\nAhmed Al-Harbi: Please send price list for 25mm rubber foam sheets to Dubai, WhatsApp +971501234567\nJohn Smith: Nice video!\nMarco Rossi: Looking for EN 13501-1 A1 glass wool distributor pricing in Milan, email marco@milanmep.it`}
          className="w-full p-3 text-xs leading-relaxed"
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            disabled={analyzing || !rawComments.trim()}
            onClick={handleAnalyzeRaw}
            className="px-4 py-2 bg-ink hover:bg-stone-800 text-white font-semibold rounded text-xs inline-flex items-center gap-1.5 disabled:opacity-50 transition"
          >
            {analyzing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            AI 分析过滤水军 & 识别高意向买家
          </button>

          {analyzedLeads.length > 0 && (
            <button
              type="button"
              disabled={importing || selectedIds.length === 0}
              onClick={handleBatchImport}
              className="px-4 py-2 bg-terracotta hover:bg-terracotta-hover text-white font-semibold rounded text-xs inline-flex items-center gap-1.5 disabled:opacity-50 transition"
            >
              {importing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
              一键批量采集入库（已选 {selectedIds.length} 位买家）
            </button>
          )}
        </div>

        {feedback && (
          <div className="p-2.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            <span>{feedback}</span>
          </div>
        )}

        {/* Analyzed Buyer Preview Table */}
        {analyzedLeads.length > 0 && (
          <div className="bg-surface border border-rule rounded overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-wash border-b border-rule text-ink">
                    <th className="py-2.5 px-3 w-8">选</th>
                    <th className="py-2.5 px-3 font-bold">评论人</th>
                    <th className="py-2.5 px-3 font-bold">AI 意向识别</th>
                    <th className="py-2.5 px-3 font-bold">原评论 & 需求摘要</th>
                    <th className="py-2.5 px-3 font-bold">提取联系方式</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-rule">
                  {analyzedLeads.map((item) => {
                    const checked = selectedIds.includes(item.id);
                    const badge = INTENT_LABELS[item.intentType] || INTENT_LABELS.IGNORE;
                    return (
                      <tr
                        key={item.id}
                        className={item.isBuyer ? 'bg-surface hover:bg-stonebg/70' : 'bg-stonebg/40 opacity-60'}
                      >
                        <td className="py-2.5 px-3">
                          <button type="button" onClick={() => toggleSelect(item.id)}>
                            {checked ? (
                              <CheckSquare className="w-4 h-4 text-terracotta" />
                            ) : (
                              <Square className="w-4 h-4 text-graphite" />
                            )}
                          </button>
                        </td>
                        <td className="py-2.5 px-3 font-bold text-ink whitespace-nowrap">
                          {item.authorName}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <span className={`px-2 py-0.5 rounded border text-[10px] font-bold ${badge.style}`}>
                              {badge.label}
                            </span>
                            <span className="font-mono font-bold text-ink">{item.intentScore}分</span>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 max-w-md">
                          <div className="text-ink font-medium">{item.extractedNeed}</div>
                          <div className="text-[11px] text-graphite line-clamp-1 mt-0.5">
                            “{item.commentText}”
                          </div>
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[11px] text-ink whitespace-nowrap">
                          {item.email && <div className="text-emerald-800">{item.email}</div>}
                          {item.phone && <div>{item.phone}</div>}
                          {!item.email && !item.phone && <span className="text-graphite">FB 主页/私信触达</span>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
