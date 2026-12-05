'use client';

import React, { useState, useEffect } from 'react';
import {
  Search,
  ExternalLink,
  CheckSquare,
  Square,
  RefreshCw,
  CheckCircle2,
  MessageSquareText,
  Download,
  Users,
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

interface ParsedCommentLead {
  id: string;
  authorName: string;
  profileUrl: string;
  commentText: string;
  email: string;
  phone: string;
  whatsapp: string;
  isBuyer: boolean;
  intentType: 'PRICE_INQUIRY' | 'CATALOG_SAMPLE' | 'DISTRIBUTOR' | 'PROJECT_RFQ' | 'TECHNICAL_ASK' | 'IGNORE';
  intentScore: number;
  icpTier: 'HIGH' | 'MEDIUM' | 'LOW';
  extractedNeed: string;
  matchedProduct: string;
  suggestedIcebreaker: string;
}

const PRODUCT_OPTIONS = [
  { id: 'all', label: '全保温品类' },
  { id: 'rubber_foam', label: '橡塑保温 (Class 0)' },
  { id: 'glass_wool', label: '玻璃棉 (Class A1)' },
  { id: 'acoustic', label: '声学吸音板 (NRC 0.95)' },
  { id: 'valve_jacket', label: '工业阀门保温套' },
] as const;

const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;
const PHONE_RE = /(?:\+\d{1,3}[\s.-]?)?(?:\(?\d{2,4}\)?[\s.-]?)?\d{3,4}[\s.-]?\d{3,4}/;

function parseAllRawCommentsFallback(rawText: string, productLabel: string): ParsedCommentLead[] {
  const lines = rawText
    .split(/\n+/)
    .map((l) => l.trim())
    .filter((l) => l.length >= 2);

  return lines.slice(0, 100).map((line, idx) => {
    const sepMatch = line.match(/^([^:：|]{2,45})[:：|]\s*(.+)$/);
    const authorName = sepMatch ? sepMatch[1].trim() : `FB 评论潜客 #${idx + 1}`;
    const commentText = sepMatch ? sepMatch[2].trim() : line;
    const emailMatch = commentText.match(EMAIL_RE);
    const phoneMatch = commentText.match(PHONE_RE);
    const phoneDigits = phoneMatch ? phoneMatch[0].replace(/\D/g, '') : '';
    const phone = phoneDigits.length >= 8 && phoneDigits.length <= 15 ? phoneMatch![0].trim() : '';
    const hasContact = Boolean(emailMatch || phone);
    const score = hasContact ? 80 : 50;

    return {
      id: `raw-${idx}-${Date.now()}`,
      authorName,
      profileUrl: '',
      commentText,
      email: emailMatch ? emailMatch[0].toLowerCase() : '',
      phone,
      whatsapp: phone,
      isBuyer: hasContact,
      intentType: hasContact ? 'CATALOG_SAMPLE' : 'IGNORE',
      intentScore: score,
      icpTier: score >= 75 ? 'HIGH' : score >= 55 ? 'MEDIUM' : 'LOW',
      extractedNeed: hasContact ? '留有直接联系方式待跟进' : '普通评论（未识别明确采购词）',
      matchedProduct: productLabel,
      suggestedIcebreaker: '',
    };
  });
}

interface CompetitorCommentPanelProps {
  onImported: () => void;
}

export default function CompetitorCommentPanel({ onImported }: CompetitorCommentPanelProps) {
  const [productLine, setProductLine] = useState<'all' | 'rubber_foam' | 'glass_wool' | 'acoustic' | 'valve_jacket'>('all');
  const [region, setRegion] = useState('Dubai, UAE');
  const [competitors, setCompetitors] = useState<CompetitorTarget[]>([]);
  const [searchingPeers, setSearchingPeers] = useState(false);

  const [selectedPeer, setSelectedPeer] = useState<CompetitorTarget | null>(null);
  const [rawComments, setRawComments] = useState('');
  const [parsedLeads, setParsedLeads] = useState<ParsedCommentLead[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [analyzing, setAnalyzing] = useState(false);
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

  const handleAnalyzeComments = async () => {
    if (!rawComments.trim()) return;
    setAnalyzing(true);
    setFeedback(null);
    const productLabel =
      PRODUCT_OPTIONS.find((o) => o.id === productLine)?.label || 'Thermal Insulation Systems';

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
      if (!res.ok || !Array.isArray(data?.analyzed)) {
        throw new Error(data?.error || 'AI 意向解析接口异常');
      }

      const list: ParsedCommentLead[] = data.analyzed.map((item: any, idx: number) => {
        const score = Number(item.intentScore) || 0;
        const intentType = item.intentType || 'IGNORE';
        const icpTier: 'HIGH' | 'MEDIUM' | 'LOW' =
          intentType !== 'IGNORE' && score >= 75
            ? 'HIGH'
            : intentType !== 'IGNORE' && score >= 55
              ? 'MEDIUM'
              : 'LOW';

        return {
          id: item.id || `cmt-${idx}-${Date.now()}`,
          authorName: item.authorName || `FB 评论潜客 #${idx + 1}`,
          profileUrl: item.profileUrl || '',
          commentText: item.commentText || '',
          email: item.email || '',
          phone: item.phone || '',
          whatsapp: item.whatsapp || item.phone || '',
          isBuyer: Boolean(item.isBuyer),
          intentType,
          intentScore: score,
          icpTier,
          extractedNeed: item.extractedNeed || '',
          matchedProduct: item.matchedProduct || productLabel,
          suggestedIcebreaker: item.suggestedIcebreaker || '',
        };
      });

      setParsedLeads(list);
      const autoSelected = list
        .filter((x) => x.icpTier === 'HIGH' || x.icpTier === 'MEDIUM')
        .map((x) => x.id);
      setSelectedIds(autoSelected);

      const highCount = list.filter((x) => x.icpTier === 'HIGH').length;
      const medCount = list.filter((x) => x.icpTier === 'MEDIUM').length;
      const lowCount = list.filter((x) => x.icpTier === 'LOW').length;
      setFeedback(
        `${data.usedAi ? 'AI 语义' : '规则引擎'}已完成分层识别：高意向 HIGH ${highCount} 人、中意向 MEDIUM ${medCount} 人（均已默认勾选），低意向/泛评论 ${lowCount} 人（默认不选，您仍可手动勾选入库）。`
      );
    } catch {
      const list = parseAllRawCommentsFallback(rawComments, productLabel);
      setParsedLeads(list);
      setSelectedIds(
        list.filter((x) => x.icpTier === 'HIGH' || x.icpTier === 'MEDIUM').map((x) => x.id)
      );
      setFeedback(`已使用本地规则分层解析 ${list.length} 条评论，高/中意向已默认勾选。`);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleBatchImport = async () => {
    const picked = parsedLeads.filter((l) => selectedIds.includes(l.id));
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
          leads: picked.map((p) => ({
            ...p,
            intentType: p.intentType,
            intentScore: p.intentScore,
            extractedNeed:
              p.extractedNeed || `同行「${selectedPeer?.pageName || '竞品'}」帖子评论区采购意向买家`,
            matchedProduct:
              p.matchedProduct ||
              PRODUCT_OPTIONS.find((o) => o.id === productLine)?.label ||
              'Thermal Insulation Systems',
            suggestedIcebreaker: p.suggestedIcebreaker,
          })),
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

  const toggleAll = () => {
    if (selectedIds.length === parsedLeads.length) setSelectedIds([]);
    else setSelectedIds(parsedLeads.map((l) => l.id));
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
            精准发现同行主页
          </button>
        </div>
      </div>

      {/* Discovered Competitors Cards */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-graphite">
            已锁定 {competitors.length} 个同行主页（打开主页帖子后，使用 Chrome 侧边栏第 2 标签「全量扫描评论区」零漏杀批量入库）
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
                  <span className="font-mono text-[10px] text-graphite truncate">{peer.regions}</span>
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

      {/* Step 2: AI/Heuristic Buyer-Intent Comment Capture */}
      <div className="p-4 bg-stonebg border border-rule rounded space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MessageSquareText className="w-4 h-4 text-terracotta" />
            <span className="font-bold text-ink">
              AI 评论意向分层筛选（高/中意向自动勾选，低意向保留可选 · 当前同行：{selectedPeer?.pageName || '任意同行'}）
            </span>
          </div>
          <span className="text-[11px] text-graphite">
            支持 <strong>Chrome 侧边栏第 2 标签</strong> 一键直采，或粘贴公开评论进行 AI 采购意向评分
          </span>
        </div>

        <textarea
          rows={3}
          value={rawComments}
          onChange={(e) => setRawComments(e.target.value)}
          placeholder={`每行粘贴一条评论（支持 "姓名: 评论内容"），AI 将自动评分与分层并提取邮箱/电话：\nAhmed Al-Harbi: Please send price for 25mm Class 0 rubber foam +971501234567\nJohn Smith: Nice photo\nMarco Rossi: Need distributor catalog marco@milanmep.it`}
          className="w-full p-3 text-xs leading-relaxed"
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            disabled={!rawComments.trim() || analyzing}
            onClick={handleAnalyzeComments}
            className="px-4 py-2 bg-ink hover:bg-stone-800 text-white font-semibold rounded text-xs inline-flex items-center gap-1.5 disabled:opacity-50 transition"
          >
            {analyzing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Users className="w-3.5 h-3.5" />}
            {analyzing ? 'AI 意向评分中...' : 'AI 智能意向分层解析'}
          </button>

          {parsedLeads.length > 0 && (
            <button
              type="button"
              disabled={importing || selectedIds.length === 0}
              onClick={handleBatchImport}
              className="px-4 py-2 bg-terracotta hover:bg-terracotta-hover text-white font-semibold rounded text-xs inline-flex items-center gap-1.5 disabled:opacity-50 transition"
            >
              {importing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
              一键批量入库已选买家（{selectedIds.length} / {parsedLeads.length} 人）
            </button>
          )}
        </div>

        {feedback && (
          <div className="p-2.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            <span>{feedback}</span>
          </div>
        )}

        {parsedLeads.length > 0 && (
          <div className="bg-surface border border-rule rounded overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-wash border-b border-rule text-ink">
                    <th className="py-2.5 px-3 w-8">
                      <button type="button" onClick={toggleAll}>
                        {selectedIds.length === parsedLeads.length ? (
                          <CheckSquare className="w-4 h-4 text-terracotta" />
                        ) : (
                          <Square className="w-4 h-4 text-graphite" />
                        )}
                      </button>
                    </th>
                    <th className="py-2.5 px-3 font-bold">评论人 / 意向分层</th>
                    <th className="py-2.5 px-3 font-bold">原始评论 & AI 需求识别</th>
                    <th className="py-2.5 px-3 font-bold">联系方式</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-rule">
                  {parsedLeads.map((item) => {
                    const checked = selectedIds.includes(item.id);
                    return (
                      <tr key={item.id} className="bg-surface hover:bg-stonebg/70">
                        <td className="py-2.5 px-3">
                          <button type="button" onClick={() => toggleSelect(item.id)}>
                            {checked ? (
                              <CheckSquare className="w-4 h-4 text-terracotta" />
                            ) : (
                              <Square className="w-4 h-4 text-graphite" />
                            )}
                          </button>
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <div className="font-bold text-ink">{item.authorName}</div>
                          <div className="flex items-center gap-1 mt-1">
                            <span
                              className={`px-1.5 py-0.5 rounded font-mono text-[10px] font-bold border ${
                                item.icpTier === 'HIGH'
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                  : item.icpTier === 'MEDIUM'
                                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                                    : 'bg-stonebg text-graphite border-rule'
                              }`}
                            >
                              {item.icpTier} · {item.intentScore}
                            </span>
                            <span className="text-[10px] text-graphite">{item.intentType}</span>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-graphite max-w-md">
                          <div className="text-ink">{item.commentText}</div>
                          {item.extractedNeed && (
                            <div className="text-[11px] text-terracotta mt-0.5">
                              {item.extractedNeed} · 匹配：{item.matchedProduct}
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[11px] text-ink whitespace-nowrap">
                          {item.email && <div className="text-emerald-800">{item.email}</div>}
                          {item.phone && <div>{item.phone}</div>}
                          {!item.email && !item.phone && <span className="text-graphite">FB 私信触达</span>}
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
