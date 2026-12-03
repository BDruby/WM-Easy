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

function parseAllRawComments(rawText: string): ParsedCommentLead[] {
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

    return {
      id: `raw-${idx}-${Date.now()}`,
      authorName,
      profileUrl: '',
      commentText,
      email: emailMatch ? emailMatch[0].toLowerCase() : '',
      phone,
      whatsapp: phone,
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

  const handleParseAll = () => {
    if (!rawComments.trim()) return;
    const list = parseAllRawComments(rawComments);
    setParsedLeads(list);
    // Keep 100% of commenters checked — zero AI filtering so no casual-comment buyer is ever missed
    setSelectedIds(list.map((x) => x.id));
    setFeedback(`已全量解析 ${list.length} 位评论人（不做过滤，已全部默认勾选，可直接一键批量入库）。`);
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
            intentType: 'COMMENT_PROSPECT',
            intentScore: p.email || p.phone ? 85 : 75,
            extractedNeed: `同行「${selectedPeer?.pageName || '竞品'}」帖子评论区全量截流`,
            matchedProduct:
              PRODUCT_OPTIONS.find((o) => o.id === productLine)?.label || 'Thermal Insulation Systems',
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

      {/* Step 2: Zero-Filter All-Comment Batch Capture */}
      <div className="p-4 bg-stonebg border border-rule rounded space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MessageSquareText className="w-4 h-4 text-terracotta" />
            <span className="font-bold text-ink">
              全量评论人批量入库（不过滤“水评论”，不漏掉任何潜在买家 · 当前同行：{selectedPeer?.pageName || '任意同行'}）
            </span>
          </div>
          <span className="text-[11px] text-graphite">
            优先使用 <strong>Chrome 侧边栏第 2 标签</strong> 一键直采，也可直接粘贴评论文本快速入库
          </span>
        </div>

        <textarea
          rows={3}
          value={rawComments}
          onChange={(e) => setRawComments(e.target.value)}
          placeholder={`每行粘贴一条评论（支持 "姓名: 评论内容"），所有评论人均保留并自动提取邮箱/电话：\nAhmed Al-Harbi: Interested +971501234567\nJohn Smith: Nice\nMarco Rossi: Send catalog marco@milanmep.it`}
          className="w-full p-3 text-xs leading-relaxed"
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            disabled={!rawComments.trim()}
            onClick={handleParseAll}
            className="px-4 py-2 bg-ink hover:bg-stone-800 text-white font-semibold rounded text-xs inline-flex items-center gap-1.5 disabled:opacity-50 transition"
          >
            <Users className="w-3.5 h-3.5" />
            全量解析评论人（零过滤）
          </button>

          {parsedLeads.length > 0 && (
            <button
              type="button"
              disabled={importing || selectedIds.length === 0}
              onClick={handleBatchImport}
              className="px-4 py-2 bg-terracotta hover:bg-terracotta-hover text-white font-semibold rounded text-xs inline-flex items-center gap-1.5 disabled:opacity-50 transition"
            >
              {importing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
              一键批量采集入库（已选 {selectedIds.length} / {parsedLeads.length} 人）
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
                    <th className="py-2.5 px-3 font-bold">评论人</th>
                    <th className="py-2.5 px-3 font-bold">原始评论内容</th>
                    <th className="py-2.5 px-3 font-bold">自动提取联系方式</th>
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
                        <td className="py-2.5 px-3 font-bold text-ink whitespace-nowrap">
                          {item.authorName}
                        </td>
                        <td className="py-2.5 px-3 text-graphite max-w-md">
                          {item.commentText}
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
