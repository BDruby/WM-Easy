'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  Search,
  MapPin,
  Building2,
  Mail,
  Phone,
  Globe,
  Star,
  Send,
  Sparkles,
  RefreshCw,
  Trash2,
  CheckSquare,
  Square,
  ExternalLink,
  Download,
  Filter,
  CheckCircle2,
  AlertCircle,
  Clock,
  Key,
  Layers,
  ChevronRight,
  Info,
  MessageCircle,
  Chrome,
  Radar,
  MessageSquareText,
  UserPlus,
  Inbox,
  Zap,
  ArrowRight,
  CalendarClock,
  Play,
  Pause,
  Plus,
  ShieldCheck
} from 'lucide-react';
import LeadIcebreakerModal from '@/components/admin/LeadIcebreakerModal';
import FbCopilotConfigCard from '@/components/admin/FbCopilotConfigCard';
import SmartRegionPicker from '@/components/admin/SmartRegionPicker';
import SmartIndustryPicker from '@/components/admin/SmartIndustryPicker';
import CompetitorCommentPanel from '@/components/admin/CompetitorCommentPanel';

interface Lead {
  id: string;
  companyName: string;
  industry: string | null;
  region: string | null;
  address: string | null;
  phone: string | null;
  website: string | null;
  domain?: string | null;
  email: string | null;
  rating: number | null;
  reviewCount: number | null;
  source: string;
  status: string;
  lastEmailedAt: string | null;
  socialLinks?: string | null;
  icpScore?: number | null;
  icpTier?: string | null;
  matchedProducts?: string | null;
  aiSummary?: string | null;
  notes?: string | null;
  createdAt: string;
}

interface LeadDiscoveryTaskItem {
  id: string;
  name: string;
  region: string;
  industry: string;
  intervalHours: number;
  maxLeadsPerRun: number;
  autoEnrich: boolean;
  autoQualify: boolean;
  isEnabled: boolean;
  lastRunAt: string | null;
  nextRunAt: string | null;
  lastRunStatus: string | null;
  lastRunMessage: string | null;
  leadsGenerated: number;
}

function parseMatchedProducts(raw?: string | null, fallback?: string[]): string[] {
  if (raw) {
    try {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) return arr.map(String);
    } catch {
      // ignore
    }
  }
  return Array.isArray(fallback) ? fallback : [];
}

function parseLeadSocial(raw?: string | null): {
  facebook?: string;
  messenger?: string;
  whatsapp?: string;
  icpScore?: number;
  icpTier?: 'HIGH' | 'MEDIUM' | 'LOW';
  matchedProducts?: string[];
} {
  if (!raw) return {};
  try {
    return JSON.parse(raw) || {};
  } catch {
    return {};
  }
}

export default function AdminLeadsPage() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 50, totalPages: 1 });
  const [stats, setStats] = useState({
    totalLeads: 0,
    leadsWithEmail: 0,
    byStatus: {} as Record<string, number>,
    bySource: {} as Record<string, number>,
    byTier: {} as Record<string, number>,
  });

  // Filters
  const [filterRegion, setFilterRegion] = useState('');
  const [filterIndustry, setFilterIndustry] = useState('');
  const [filterHasEmail, setFilterHasEmail] = useState<'all' | 'true' | 'false'>('all');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterSource, setFilterSource] = useState('');
  const [filterIcpTier, setFilterIcpTier] = useState('');
  const [sortBy, setSortBy] = useState<'createdAt' | 'icpScore'>('createdAt');
  const [searchQuery, setSearchQuery] = useState('');

  // Engine Tab & Scraping State (Compliant Multi-Source Discovery is default)
  const [radarTab, setRadarTab] = useState<'places' | 'facebook_public' | 'competitor' | 'extension'>('places');
  const [scrapeRegion, setScrapeRegion] = useState('Dubai, UAE');
  const [scrapeIndustry, setScrapeIndustry] = useState('HVAC Contractor');
  const [fbExtraKeywords, setFbExtraKeywords] = useState('insulation OR duct OR MEP');
  const [apiKey, setApiKey] = useState('');
  const [enrichEmails, setEnrichEmails] = useState(true);
  const [isScraping, setIsScraping] = useState(false);
  const [scrapeMessage, setScrapeMessage] = useState<{
    type: 'success' | 'error' | 'info';
    text: string;
    needsKeyOrExtension?: boolean;
  } | null>(null);

  // Batch AI Clean & Qualify state
  const [isQualifying, setIsQualifying] = useState(false);

  // Automated Discovery Tasks state
  const [tasksOpen, setTasksOpen] = useState(false);
  const [discoveryTasks, setDiscoveryTasks] = useState<LeadDiscoveryTaskItem[]>([]);
  const [tasksLoading, setTasksLoading] = useState(false);
  const [creatingTask, setCreatingTask] = useState(false);
  const [runningTaskId, setRunningTaskId] = useState<string | null>(null);
  const [taskFeedback, setTaskFeedback] = useState<string | null>(null);
  const [newTaskName, setNewTaskName] = useState('中东 HVAC 工程商定时采集');
  const [newTaskRegion, setNewTaskRegion] = useState('Dubai, UAE');
  const [newTaskIndustry, setNewTaskIndustry] = useState('HVAC Contractor');
  const [newTaskInterval, setNewTaskInterval] = useState(24);
  const [newTaskMaxLeads, setNewTaskMaxLeads] = useState(20);

  // AI Icebreaker Modal Lead
  const [icebreakerLead, setIcebreakerLead] = useState<Lead | null>(null);

  // Selection
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Outreach Modal State
  const [outreachModalOpen, setOutreachModalOpen] = useState(false);
  const [outreachSubject, setOutreachSubject] = useState('Partnership Inquiry & Direct Factory Quote for {{companyName}}');
  const [outreachContent, setOutreachContent] = useState(`<h2>High-Performance Thermal Insulation Systems for {{companyName}}</h2>
<p>Dear Purchasing & Project Engineering Desk at {{companyName}},</p>
<p>We noticed your notable construction and architectural projects across {{region}}.</p>
<p><strong>ArmorTherm</strong> specializes in continuous high-temperature thermal insulation systems (Aerogel Blankets, Removable Thermal Insulation Jackets, and Acoustic Barriers), directly supplying Tier-1 contractors with up to <strong>40% cost reduction</strong> compared to local distribution markup.</p>
<p><strong>Key Specifications:</strong></p>
<ul>
  <li>Thermal conductivity as low as 0.018 W/m·K (ASTM C1129 verified)</li>
  <li>Non-combustible Class A rating for commercial and industrial codes</li>
  <li>Custom CNC tailored jackets with 48-hour turnarounds</li>
</ul>
<p>Would you like us to mail free physical sample swatches or provide a competitive quote for your current bidding phase?</p>
<p>Best regards,<br>
<strong>ArmorTherm Commercial Project Engineering Desk</strong><br>
Web: <a href="https://www.688299.xyz">www.688299.xyz</a></p>`);
  const [isSendingOutreach, setIsSendingOutreach] = useState(false);
  const [outreachResult, setOutreachResult] = useState<string | null>(null);

  // Enriching Single Lead
  const [enrichingId, setEnrichingId] = useState<string | null>(null);
  const [promotingToCrm, setPromotingToCrm] = useState(false);
  const [crmBanner, setCrmBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Fetch leads
  const fetchLeads = async (page = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '50',
      });
      if (filterRegion) params.append('region', filterRegion);
      if (filterIndustry) params.append('industry', filterIndustry);
      if (filterStatus) params.append('status', filterStatus);
      if (filterSource) params.append('source', filterSource);
      if (filterIcpTier) params.append('icpTier', filterIcpTier);
      if (sortBy) params.append('sortBy', sortBy);
      if (filterHasEmail !== 'all') params.append('hasEmail', filterHasEmail);
      if (searchQuery) params.append('q', searchQuery);

      const res = await fetch(`/api/leads?${params.toString()}`);
      const data = await res.json();
      if (data.leads) {
        setLeads(data.leads);
        setPagination(data.pagination);
        setStats(data.stats);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchDiscoveryTasks = async () => {
    setTasksLoading(true);
    try {
      const res = await fetch('/api/leads/tasks');
      const data = await res.json();
      if (Array.isArray(data?.tasks)) {
        setDiscoveryTasks(data.tasks);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setTasksLoading(false);
    }
  };

  useEffect(() => {
    fetchLeads(1);
  }, [filterRegion, filterIndustry, filterHasEmail, filterStatus, filterSource, filterIcpTier, sortBy]);

  useEffect(() => {
    fetchDiscoveryTasks();
  }, []);

  const handleBatchQualify = async () => {
    setIsQualifying(true);
    setCrmBanner(null);
    try {
      const res = await fetch('/api/leads/qualify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          leadIds: selectedIds.length > 0 ? selectedIds : undefined,
          enrichMissing: true,
          limit: 20,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'AI 清洗评分失败');
      setCrmBanner({
        type: 'success',
        text: data.message || `已完成 ${data.processed} 条线索的 AI 清洗与 ICP 评分。`,
      });
      fetchLeads(pagination.page);
    } catch (err: any) {
      setCrmBanner({
        type: 'error',
        text: err.message || 'AI 批量清洗评分失败',
      });
    } finally {
      setIsQualifying(false);
    }
  };

  const handleCreateDiscoveryTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskName.trim() || !newTaskRegion.trim() || !newTaskIndustry.trim()) return;
    setCreatingTask(true);
    setTaskFeedback(null);
    try {
      const res = await fetch('/api/leads/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newTaskName.trim(),
          region: newTaskRegion.trim(),
          industry: newTaskIndustry.trim(),
          intervalHours: Math.max(6, Number(newTaskInterval) || 24),
          maxLeadsPerRun: Math.max(1, Math.min(25, Number(newTaskMaxLeads) || 20)),
          autoEnrich: true,
          autoQualify: true,
          isEnabled: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || '创建任务失败');
      setTaskFeedback(`已创建定时合规获客任务「${data.task.name}」`);
      fetchDiscoveryTasks();
    } catch (err: any) {
      setTaskFeedback(`创建失败：${err.message}`);
    } finally {
      setCreatingTask(false);
    }
  };

  const handleToggleDiscoveryTask = async (task: LeadDiscoveryTaskItem) => {
    try {
      await fetch(`/api/leads/tasks/${task.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isEnabled: !task.isEnabled }),
      });
      fetchDiscoveryTasks();
    } catch (err) {
      console.error(err);
    }
  };

  const handleRunDiscoveryTaskNow = async (task: LeadDiscoveryTaskItem) => {
    setRunningTaskId(task.id);
    setTaskFeedback(null);
    try {
      const res = await fetch(`/api/leads/tasks/${task.id}`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || '执行失败');
      setTaskFeedback(
        `任务「${task.name}」执行完成：发现 ${data.result?.totalFound || 0} 条，新增 ${data.result?.newAdded || 0} 条，富化邮箱 ${data.result?.enrichedCount || 0} 条。`
      );
      fetchDiscoveryTasks();
      fetchLeads(1);
    } catch (err: any) {
      setTaskFeedback(`执行失败：${err.message}`);
    } finally {
      setRunningTaskId(null);
    }
  };

  const handleDeleteDiscoveryTask = async (id: string) => {
    if (!confirm('确认删除该定时获客任务？')) return;
    await fetch(`/api/leads/tasks/${id}`, { method: 'DELETE' });
    fetchDiscoveryTasks();
  };

  // Handle Search Enter
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchLeads(1);
  };

  // Trigger Scrape (Supports both Engine D Facebook Public Radar & Google Places/OSM)
  const handleStartScrape = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scrapeRegion || !scrapeIndustry) return;

    setIsScraping(true);
    setScrapeMessage(null);

    try {
      const payload =
        radarTab === 'facebook_public'
          ? {
              mode: 'facebook_public',
              region: scrapeRegion,
              industry: scrapeIndustry,
              extraKeywords: fbExtraKeywords,
              serpApiKey: apiKey || undefined,
              enrichEmails,
            }
          : {
              mode: 'places',
              region: scrapeRegion,
              industry: scrapeIndustry,
              apiKey: apiKey || undefined,
              enrichEmails,
            };

      const res = await fetch('/api/leads/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Crawling failed');

      setScrapeMessage({
        type: data.totalFound > 0 ? 'success' : 'info',
        text: data.message,
        needsKeyOrExtension: Boolean(data.needsKeyOrExtension),
      });
      fetchLeads(1);
    } catch (err: any) {
      setScrapeMessage({
        type: 'error',
        text: err.message || 'Scraping task encountered an error',
      });
    } finally {
      setIsScraping(false);
    }
  };

  // Re-enrich single lead
  const handleEnrichLead = async (leadId: string) => {
    setEnrichingId(leadId);
    try {
      const res = await fetch('/api/leads/enrich', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ leadId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Enrichment failed');

      if (data.foundEmail) {
        alert(`Found corporate email: ${data.foundEmail}`);
      } else {
        alert('Crawl finished. No public mailto link detected on target website.');
      }
      fetchLeads(pagination.page);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setEnrichingId(null);
    }
  };

  // Selection toggle
  const toggleSelectAll = () => {
    if (selectedIds.length === leads.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(leads.map((l) => l.id));
    }
  };

  const selectAllWithEmail = () => {
    const idsWithEmail = leads.filter((l) => Boolean(l.email)).map((l) => l.id);
    setSelectedIds(idsWithEmail);
  };

  const toggleSelectLead = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Batch delete
  const handleDeleteSelected = async () => {
    if (!confirm(`Are you sure you want to delete ${selectedIds.length} selected leads?`)) return;

    try {
      const res = await fetch('/api/leads', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedIds }),
      });
      if (res.ok) {
        setSelectedIds([]);
        fetchLeads(pagination.page);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Promote leads to Inquiry CRM
  const handlePromoteToCrm = async (leadIds: string[]) => {
    if (leadIds.length === 0) return;
    setPromotingToCrm(true);
    setCrmBanner(null);
    try {
      const res = await fetch('/api/leads/promote-to-crm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ leadIds }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || '转入 CRM 失败');
      setCrmBanner({
        type: 'success',
        text: data.message || `已将 ${leadIds.length} 条线索转入询盘 CRM`,
      });
      setSelectedIds([]);
      fetchLeads(pagination.page);
    } catch (err: any) {
      setCrmBanner({
        type: 'error',
        text: err.message || '转入 CRM 失败',
      });
    } finally {
      setPromotingToCrm(false);
    }
  };

  // One-click Outreach submit
  const handleSendOutreach = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSendingOutreach(true);
    setOutreachResult(null);

    try {
      const res = await fetch('/api/leads/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          leadIds: selectedIds,
          subject: outreachSubject,
          templateHtml: outreachContent,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Outreach dispatch failed');

      setOutreachResult(data.message);
      fetchLeads(pagination.page);
    } catch (err: any) {
      setOutreachResult(`Error: ${err.message}`);
    } finally {
      setIsSendingOutreach(false);
    }
  };

  // Export to CSV
  const handleExportCsv = () => {
    const headers = ['Company Name', 'Industry', 'Region', 'Phone', 'Website', 'Email', 'Status', 'Rating'];
    const rows = leads.map((l) => [
      `"${(l.companyName || '').replace(/"/g, '""')}"`,
      `"${(l.industry || '').replace(/"/g, '""')}"`,
      `"${(l.region || '').replace(/"/g, '""')}"`,
      `"${(l.phone || '').replace(/"/g, '""')}"`,
      `"${(l.website || '').replace(/"/g, '""')}"`,
      `"${(l.email || '').replace(/"/g, '""')}"`,
      `"${l.status}"`,
      `"${l.rating || ''}"`,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `leads_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const selectedCountWithEmail = useMemo(() => {
    return leads.filter((l) => selectedIds.includes(l.id) && Boolean(l.email)).length;
  }, [leads, selectedIds]);

  return (
    <div className="space-y-8">
      {/* Top Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink tracking-tight">
            主动获客雷达与潜客中心
          </h1>
          <p className="text-xs text-graphite mt-1">
            按目标国家/城市与保温建材行业检索海外工程公司，自动抓取企业官网联系邮箱并一键发送外贸开发信。
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {selectedIds.length > 0 && (
            <>
              <button
                onClick={() => handlePromoteToCrm(selectedIds)}
                disabled={promotingToCrm}
                className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded text-xs flex items-center gap-1.5 transition disabled:opacity-50"
              >
                <UserPlus className="w-3.5 h-3.5" />
                {promotingToCrm ? '正在转入 CRM...' : `批量转入询盘 CRM（${selectedIds.length}）`}
              </button>

              <button
                onClick={() => setOutreachModalOpen(true)}
                className="px-4 py-2 bg-terracotta hover:bg-terracotta-hover text-white font-semibold rounded text-xs flex items-center gap-2 transition"
              >
                <Send className="w-3.5 h-3.5" />
                一键群发开发信（{selectedCountWithEmail} 个可发邮箱）
              </button>

              <button
                onClick={handleDeleteSelected}
                className="px-3.5 py-2 bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 rounded text-xs font-semibold flex items-center gap-1.5 transition"
              >
                <Trash2 className="w-3.5 h-3.5" />
                批量删除（{selectedIds.length}）
              </button>
            </>
          )}

          <button
            type="button"
            onClick={handleBatchQualify}
            disabled={isQualifying}
            className="px-3.5 py-2 bg-ink hover:bg-stone-800 text-white rounded text-xs font-semibold inline-flex items-center gap-1.5 transition disabled:opacity-50"
          >
            <Sparkles className={`w-3.5 h-3.5 text-terracotta ${isQualifying ? 'animate-spin' : ''}`} />
            {isQualifying
              ? 'AI 清洗评分中...'
              : selectedIds.length > 0
                ? `AI 清洗与 ICP 评分（${selectedIds.length}）`
                : 'AI Batch Clean & Qualify'}
          </button>

          <button
            type="button"
            onClick={() => setTasksOpen((v) => !v)}
            className="px-3 py-2 bg-surface hover:bg-wash border border-rule text-ink rounded text-xs font-semibold inline-flex items-center gap-1.5 transition"
          >
            <CalendarClock className="w-3.5 h-3.5 text-terracotta" />
            定时自动获客 ({discoveryTasks.filter((t) => t.isEnabled).length})
          </button>

          <Link
            href="/admin/inquiries"
            className="px-3 py-2 bg-surface hover:bg-wash border border-rule text-ink rounded text-xs font-semibold inline-flex items-center gap-1.5 transition"
          >
            <Inbox className="w-3.5 h-3.5 text-terracotta" />
            询盘 CRM
          </Link>

          <Link
            href="/admin/email-marketing?group=LEADS_ALL"
            className="px-3 py-2 bg-surface hover:bg-wash border border-rule text-ink rounded text-xs font-semibold inline-flex items-center gap-1.5 transition"
          >
            <Mail className="w-3.5 h-3.5 text-terracotta" />
            EDM 培育中心
          </Link>

          <button
            onClick={handleExportCsv}
            disabled={leads.length === 0}
            className="px-3.5 py-2 bg-surface hover:bg-wash border border-rule text-ink rounded text-xs font-semibold flex items-center gap-1.5 transition disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5 text-terracotta" />
            导出 CSV
          </button>
        </div>
      </div>

      {/* 4-Stage Acquisition -> Outreach -> CRM -> EDM Synergy Bar */}
      <div className="bg-surface border border-rule rounded px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-2 py-0.5 rounded bg-terracotta text-white font-bold">
            1. 主动获客与评论截流
          </span>
          <ArrowRight className="w-3.5 h-3.5 text-graphite" />
          <span className="px-2 py-0.5 rounded bg-terracotta-wash text-ink border border-terracotta-border font-semibold">
            2. 同类模板 0 秒直达 FB 私信
          </span>
          <ArrowRight className="w-3.5 h-3.5 text-graphite" />
          <Link
            href="/admin/inquiries"
            className="px-2 py-0.5 rounded bg-stonebg hover:bg-wash text-ink border border-rule font-semibold transition"
          >
            3. 一键转入询盘 CRM 报价寄样 →
          </Link>
          <ArrowRight className="w-3.5 h-3.5 text-graphite" />
          <Link
            href="/admin/email-marketing?group=LEADS_ALL"
            className="px-2 py-0.5 rounded bg-stonebg hover:bg-wash text-ink border border-rule font-semibold transition"
          >
            4. EDM 邮件长效复购培育 →
          </Link>
        </div>
        <span className="text-graphite">
          点击每行右侧「极速破冰」或「转 CRM」，全流程数据自动同步
        </span>
      </div>

      {crmBanner && (
        <div
          className={`p-3.5 rounded text-xs flex items-center justify-between gap-3 border ${
            crmBanner.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          <div className="flex items-center gap-2 font-medium">
            {crmBanner.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-700 flex-shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
            )}
            <span>{crmBanner.text}</span>
          </div>
          {crmBanner.type === 'success' && (
            <Link
              href="/admin/inquiries"
              className="px-3 py-1 rounded bg-emerald-700 hover:bg-emerald-800 text-white font-semibold whitespace-nowrap transition"
            >
              前往询盘 CRM 跟进 →
            </Link>
          )}
        </div>
      )}

      {/* KPI Stats Ribbon */}
      <div className="grid grid-cols-2 sm:grid-cols-4 border border-rule rounded overflow-hidden bg-rule gap-px">
        <div className="bg-surface p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium text-graphite">潜客总库</p>
            <p className="font-mono text-2xl font-bold text-ink mt-1 tabular-nums">{stats.totalLeads}</p>
          </div>
          <Building2 className="w-5 h-5 text-graphite/60" />
        </div>

        <div className="bg-surface p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium text-emerald-700">有效可触达邮箱</p>
            <p className="font-mono text-2xl font-bold text-emerald-800 mt-1 tabular-nums">{stats.leadsWithEmail}</p>
          </div>
          <Mail className="w-5 h-5 text-emerald-700/60" />
        </div>

        <div className="bg-surface p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium text-ink">已发送开发信</p>
            <p className="font-mono text-2xl font-bold text-ink mt-1 tabular-nums">
              {stats.byStatus?.EMAILED || 0}
            </p>
          </div>
          <Send className="w-5 h-5 text-terracotta/70" />
        </div>

        <div className="bg-surface p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium text-terracotta">待触达潜客</p>
            <p className="font-mono text-2xl font-bold text-terracotta mt-1 tabular-nums">
              {stats.byStatus?.PENDING || 0}
            </p>
          </div>
          <Clock className="w-5 h-5 text-terracotta/70" />
        </div>
      </div>

      {/* Automated Discovery Tasks Panel */}
      {tasksOpen && (
        <div className="glass-panel p-6 space-y-4 border border-terracotta-border">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rule pb-3">
            <div>
              <h2 className="text-sm font-bold text-ink flex items-center gap-1.5">
                <CalendarClock className="w-4 h-4 text-terracotta" />
                Automated Discovery Tasks（PM2 集群锁保护 · 定时合规获客任务）
              </h2>
              <p className="text-[11px] text-graphite mt-0.5">
                基于 OSM Overpass / Photon / GLEIF / Wikidata / 官方 Search API 自动按周期发现、官网富化并完成 AI ICP 分层评分（最小周期 ≥ 6 小时，单次上限 ≤ 25 条）。
              </p>
            </div>
            <button
              type="button"
              onClick={() => setTasksOpen(false)}
              className="text-xs text-graphite hover:text-ink font-semibold"
            >
              收起面板
            </button>
          </div>

          <form onSubmit={handleCreateDiscoveryTask} className="grid grid-cols-1 md:grid-cols-12 gap-3 text-xs items-end">
            <div className="md:col-span-3">
              <label className="block text-ink font-semibold mb-1">任务名称 *</label>
              <input
                type="text"
                required
                value={newTaskName}
                onChange={(e) => setNewTaskName(e.target.value)}
                className="w-full px-3 py-2"
              />
            </div>
            <div className="md:col-span-3">
              <SmartRegionPicker
                value={newTaskRegion}
                onChange={(val, sug) => {
                  setNewTaskRegion(val);
                  if (sug) setNewTaskIndustry(sug);
                }}
              />
            </div>
            <div className="md:col-span-3">
              <SmartIndustryPicker
                value={newTaskIndustry}
                onChange={(val) => setNewTaskIndustry(val)}
              />
            </div>
            <div className="md:col-span-1">
              <label className="block text-ink font-semibold mb-1">周期(h≥6)</label>
              <input
                type="number"
                min={6}
                max={168}
                value={newTaskInterval}
                onChange={(e) => setNewTaskInterval(Math.max(6, Number(e.target.value) || 24))}
                className="w-full px-2.5 py-2"
              />
            </div>
            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={creatingTask}
                className="w-full py-2.5 bg-terracotta hover:bg-terracotta-hover text-white font-semibold rounded inline-flex items-center justify-center gap-1 disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5" />
                {creatingTask ? '创建中...' : '新建定时任务'}
              </button>
            </div>
          </form>

          {taskFeedback && (
            <div className="p-2.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs">
              {taskFeedback}
            </div>
          )}

          <div className="overflow-x-auto border border-rule rounded bg-surface">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-wash border-b border-rule text-ink">
                  <th className="py-2.5 px-3 font-bold">任务名称 / 地区与行业</th>
                  <th className="py-2.5 px-3 font-bold">调度频率</th>
                  <th className="py-2.5 px-3 font-bold">最近执行结果</th>
                  <th className="py-2.5 px-3 font-bold">累计入库</th>
                  <th className="py-2.5 px-3 font-bold text-right">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rule">
                {tasksLoading ? (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-graphite">
                      加载定时任务中...
                    </td>
                  </tr>
                ) : discoveryTasks.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-graphite">
                      暂无定时获客任务，可在上方新建合规自动获客计划。
                    </td>
                  </tr>
                ) : (
                  discoveryTasks.map((t) => (
                    <tr key={t.id} className="hover:bg-stonebg/60">
                      <td className="py-2.5 px-3">
                        <div className="font-bold text-ink">{t.name}</div>
                        <div className="text-[11px] text-graphite">
                          {t.region} · {t.industry} (每次 ≤ {t.maxLeadsPerRun} 条)
                        </div>
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[11px]">
                        <div>每 {t.intervalHours}h</div>
                        <span
                          className={`inline-block mt-0.5 px-1.5 py-0.5 rounded text-[10px] font-bold ${
                            t.isEnabled
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : 'bg-stonebg text-graphite border border-rule'
                          }`}
                        >
                          {t.isEnabled ? '已启用' : '已暂停'}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-[11px] text-graphite max-w-xs">
                        <div>{t.lastRunStatus || '尚未运行'}</div>
                        <div className="truncate" title={t.lastRunMessage || ''}>
                          {t.lastRunMessage || (t.nextRunAt ? `下次：${new Date(t.nextRunAt).toLocaleString()}` : '')}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 font-mono font-bold text-ink">{t.leadsGenerated}</td>
                      <td className="py-2.5 px-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={runningTaskId === t.id}
                            onClick={() => handleRunDiscoveryTaskNow(t)}
                            className="px-2.5 py-1 rounded bg-terracotta hover:bg-terracotta-hover text-white font-semibold inline-flex items-center gap-1 disabled:opacity-50"
                          >
                            <Play className="w-3 h-3" />
                            {runningTaskId === t.id ? '执行中...' : '立即运行'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleDiscoveryTask(t)}
                            className="px-2 py-1 rounded bg-surface border border-rule hover:border-ink text-ink inline-flex items-center gap-1"
                          >
                            {t.isEnabled ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                            {t.isEnabled ? '暂停' : '启用'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteDiscoveryTask(t.id)}
                            className="p-1 rounded hover:bg-red-50 text-graphite hover:text-red-700"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Live Compliant Multi-Source Radar & Extension Hub */}
      <div className="glass-panel p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rule pb-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setRadarTab('places');
                setScrapeMessage(null);
              }}
              className={`px-3.5 py-2 rounded text-xs font-semibold flex items-center gap-1.5 border transition ${
                radarTab === 'places'
                  ? 'bg-terracotta text-white border-terracotta'
                  : 'bg-surface text-ink border-rule hover:border-ink'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              合规多源目录雷达（推荐默认）
            </button>
            <button
              type="button"
              onClick={() => {
                setRadarTab('facebook_public');
                setScrapeMessage(null);
              }}
              className={`px-3.5 py-2 rounded text-xs font-semibold flex items-center gap-1.5 border transition ${
                radarTab === 'facebook_public'
                  ? 'bg-terracotta text-white border-terracotta'
                  : 'bg-surface text-ink border-rule hover:border-ink'
              }`}
            >
              <Radar className="w-3.5 h-3.5" />
              Facebook 官方接口/社交反查雷达
            </button>
            <button
              type="button"
              onClick={() => {
                setRadarTab('competitor');
                setScrapeMessage(null);
              }}
              className={`px-3.5 py-2 rounded text-xs font-semibold flex items-center gap-1.5 border transition ${
                radarTab === 'competitor'
                  ? 'bg-terracotta text-white border-terracotta'
                  : 'bg-surface text-ink border-rule hover:border-ink'
              }`}
            >
              <MessageSquareText className="w-3.5 h-3.5" />
              同行评论区 AI 意向分层截流
            </button>
            <button
              type="button"
              onClick={() => {
                setRadarTab('extension');
                setScrapeMessage(null);
              }}
              className={`px-3.5 py-2 rounded text-xs font-semibold flex items-center gap-1.5 border transition ${
                radarTab === 'extension'
                  ? 'bg-terracotta text-white border-terracotta'
                  : 'bg-surface text-ink border-rule hover:border-ink'
              }`}
            >
              <Chrome className="w-3.5 h-3.5" />
              Chrome 侧边栏插件（人机协同）
            </button>
          </div>
          <span className="text-[11px] text-graphite flex items-center gap-1">
            <Info className="w-3.5 h-3.5 text-terracotta" />
            {radarTab === 'places'
              ? '零 Key 自动联查 OSM Overpass / Photon / GLEIF / Wikidata，严格遵守 robots.txt 与 SSRF 安全策略'
              : radarTab === 'facebook_public'
                ? '配置 Serper/Brave/SerpApi 可直搜 FB 主页；未配置时自动走合规开源目录 + 官网 Schema sameAs 反查'
                : radarTab === 'competitor'
                  ? 'AI 自动评估评论采购意向并按 HIGH/MEDIUM/LOW 分层勾选，不触碰反爬或账号风控'
                  : '配合 Chrome 右侧边栏，仅在人工浏览页点击时提取公开商机'}
          </span>
        </div>

        {radarTab === 'extension' ? (
          <FbCopilotConfigCard />
        ) : radarTab === 'competitor' ? (
          <CompetitorCommentPanel onImported={() => fetchLeads(1)} />
        ) : (
          <>
            <form onSubmit={handleStartScrape} className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
              <div>
                <SmartRegionPicker
                  value={scrapeRegion}
                  onChange={(newRegion, suggestedIndustry) => {
                    setScrapeRegion(newRegion);
                    if (suggestedIndustry) {
                      setScrapeIndustry(suggestedIndustry);
                    }
                  }}
                />
              </div>

              <div>
                <SmartIndustryPicker
                  value={scrapeIndustry}
                  onChange={(newIndustry, extraFb) => {
                    setScrapeIndustry(newIndustry);
                    if (extraFb) {
                      setFbExtraKeywords(extraFb);
                    }
                  }}
                />
              </div>

              {radarTab === 'facebook_public' ? (
                <div>
                  <label className="block text-ink font-semibold mb-1 flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-terracotta" /> 附加精准词（可选）
                  </label>
                  <input
                    type="text"
                    value={fbExtraKeywords}
                    onChange={(e) => setFbExtraKeywords(e.target.value)}
                    placeholder="例如：insulation OR duct OR chiller"
                    className="w-full px-3 py-2"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-ink font-semibold mb-1 flex items-center gap-1">
                    <Key className="w-3 h-3 text-graphite" /> Google Places API Key（可选）
                  </label>
                  <input
                    type="password"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder="留空则自动启用免费开放采集模式"
                    className="w-full px-3 py-2"
                  />
                </div>
              )}

              <div className="flex flex-col justify-end">
                <button
                  type="submit"
                  disabled={isScraping}
                  className="w-full py-2.5 bg-terracotta hover:bg-terracotta-hover text-white font-semibold rounded text-xs transition disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isScraping ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      {radarTab === 'facebook_public' ? '正在扫描 FB 商业主页...' : '正在采集并提取邮箱...'}
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      {radarTab === 'facebook_public' ? '启动 FB 公网雷达扫描' : '开始定向采集买家'}
                    </>
                  )}
                </button>
              </div>
            </form>

            <div className="flex flex-wrap items-center justify-between gap-4 text-[11px] text-graphite pt-1">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={enrichEmails}
                  onChange={(e) => setEnrichEmails(e.target.checked)}
                  className="rounded border-rule text-terracotta focus:ring-0"
                />
                <span className="text-ink font-medium">
                  同步官网深度富化：发现企业官网时自动提取公开企业邮箱与 Facebook 主页（推荐开启）
                </span>
              </label>

              {radarTab === 'facebook_public' && (
                <div className="flex items-center gap-2">
                  <span className="text-graphite font-medium">
                    可选 Serper (2500次免费) / SerpApi Key：
                  </span>
                  <input
                    type="password"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder="填入后自动保存；留空自动走开源目录反查"
                    className="px-2.5 py-1 text-[11px] w-56"
                  />
                </div>
              )}
            </div>

            {radarTab === 'facebook_public' && (
              <div className="p-3 bg-stonebg border border-rule rounded flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[11px]">
                <div className="text-ink">
                  <strong className="text-terracotta">零成本 100% 穿透推荐：</strong>
                  若服务器公网搜素被 Google/DDG 反爬拦截，可直接用<strong>本机 Chrome 打开搜索页</strong>，然后在右侧边栏插件点<strong>「批量提取当前搜索页全部主页」</strong>一次入库 10–30 家！
                </div>
                <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                  <a
                    href={`https://www.google.com/search?q=${encodeURIComponent(
                      `site:facebook.com "${scrapeIndustry}" "${scrapeRegion.split(',')[0].trim()}"`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 bg-surface hover:bg-wash border border-rule text-ink font-semibold rounded inline-flex items-center gap-1 transition"
                  >
                    <ExternalLink className="w-3 h-3 text-terracotta" />
                    打开 Google 搜索 FB 主页
                  </a>
                  <a
                    href={`https://www.facebook.com/search/pages/?q=${encodeURIComponent(
                      `${scrapeIndustry.split(' ')[0]} ${scrapeRegion.split(',')[0].trim()}`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded inline-flex items-center gap-1 transition"
                  >
                    <ExternalLink className="w-3 h-3" />
                    打开 Facebook 专页搜索
                  </a>
                </div>
              </div>
            )}
          </>
        )}

        {scrapeMessage && (
          <div
            className={`p-3.5 rounded text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 border ${
              scrapeMessage.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : scrapeMessage.type === 'info'
                  ? 'bg-amber-50 border-amber-200 text-amber-900'
                  : 'bg-red-50 border-red-200 text-red-800'
            }`}
          >
            <div className="flex items-start sm:items-center gap-2 font-medium">
              {scrapeMessage.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-700 flex-shrink-0 mt-0.5 sm:mt-0" />
              ) : (
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 sm:mt-0" />
              )}
              <span>{scrapeMessage.text}</span>
            </div>
            {scrapeMessage.needsKeyOrExtension && (
              <button
                type="button"
                onClick={() => setRadarTab('extension')}
                className="px-3 py-1 bg-terracotta hover:bg-terracotta-hover text-white font-semibold rounded text-[11px] whitespace-nowrap self-start sm:self-auto transition"
              >
                查看 Chrome 插件配置 →
              </button>
            )}
          </div>
        )}
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-surface p-4 rounded border border-rule flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2.5">
          <form onSubmit={handleSearchSubmit} className="relative w-52 sm:w-64">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-graphite" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜公司、电话、邮箱..."
              className="w-full pl-8 pr-3 py-1.5 text-xs"
            />
          </form>

          {/* Filter Region */}
          <input
            type="text"
            value={filterRegion}
            onChange={(e) => setFilterRegion(e.target.value)}
            placeholder="筛选地区（如 Dubai）"
            className="px-3 py-1.5 text-xs w-36"
          />

          {/* Filter Industry */}
          <input
            type="text"
            value={filterIndustry}
            onChange={(e) => setFilterIndustry(e.target.value)}
            placeholder="筛选行业"
            className="px-3 py-1.5 text-xs w-36"
          />

          {/* Has Email Filter */}
          <select
            value={filterHasEmail}
            onChange={(e) => setFilterHasEmail(e.target.value as any)}
            className="px-3 py-1.5 text-xs"
          >
            <option value="all">全部邮箱状态</option>
            <option value="true">仅有邮箱 (Has Email)</option>
            <option value="false">无邮箱 (Missing Email)</option>
          </select>

          {/* Source Filter */}
          <select
            value={filterSource}
            onChange={(e) => setFilterSource(e.target.value)}
            className="px-3 py-1.5 text-xs"
          >
            <option value="">全部来源 (All Sources)</option>
            <option value="OPENSTREETMAP">开放地图目录 (OSM/Photon)</option>
            <option value="GLEIF_REGISTRY">GLEIF 国际企业注册库</option>
            <option value="WIKIDATA_KG">Wikidata 开放企业图谱</option>
            <option value="GOOGLE_PLACES">Google Places / Serper</option>
            <option value="FACEBOOK_ALL">Facebook 全部线索</option>
            <option value="FACEBOOK_LEAD_ADS">FB 投流表单 (Webhook 自动入库)</option>
            <option value="FACEBOOK_COMMENT">FB 同行评论区截流</option>
            <option value="FACEBOOK_EXTENSION">FB 侧边栏插件</option>
            <option value="FACEBOOK_PUBLIC">FB 官方检索/官网反查</option>
          </select>

          {/* ICP Tier Filter */}
          <select
            value={filterIcpTier}
            onChange={(e) => setFilterIcpTier(e.target.value)}
            className="px-3 py-1.5 text-xs"
          >
            <option value="">全部 ICP 分层</option>
            <option value="HIGH">HIGH (≥75 强匹配)</option>
            <option value="MEDIUM">MEDIUM (55–74 中意向)</option>
            <option value="LOW">LOW (&lt;55 待验证)</option>
          </select>

          {/* Sort By */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'createdAt' | 'icpScore')}
            className="px-3 py-1.5 text-xs"
          >
            <option value="createdAt">按创建时间排序</option>
            <option value="icpScore">按 ICP 评分降序</option>
          </select>

          {/* Status Filter */}
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-1.5 text-xs"
          >
            <option value="">全部状态</option>
            <option value="PENDING">PENDING (待破冰)</option>
            <option value="EMAILED">EMAILED (已发信)</option>
            <option value="REPLIED">REPLIED (已跟进/转CRM)</option>
          </select>
        </div>

        {/* Select Shortcuts */}
        <div className="flex items-center gap-2">
          <button
            onClick={selectAllWithEmail}
            className="text-[11px] font-medium text-emerald-400 hover:text-emerald-300 underline"
          >
            Select All With Email
          </button>
          <span className="text-slate-600">|</span>
          <button
            onClick={() => setSelectedIds([])}
            className="text-[11px] font-medium text-slate-400 hover:text-slate-300"
          >
            Clear Selection
          </button>
        </div>
      </div>

      {/* Leads Table */}
      <div className="bg-surface rounded border border-rule overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-rule bg-wash text-ink">
                <th className="py-3 px-4 w-10">
                  <button onClick={toggleSelectAll} className="flex items-center text-ink hover:text-terracotta">
                    {leads.length > 0 && selectedIds.length === leads.length ? (
                      <CheckSquare className="w-4 h-4 text-terracotta" />
                    ) : (
                      <Square className="w-4 h-4" />
                    )}
                  </button>
                </th>
                <th className="py-3 px-4 font-bold text-ink">公司 / 买家名称与标签</th>
                <th className="py-3 px-4 font-bold text-ink">地区与需求摘要</th>
                <th className="py-3 px-4 font-bold text-ink">电话 / WhatsApp</th>
                <th className="py-3 px-4 font-bold text-ink">官网 / FB 主页</th>
                <th className="py-3 px-4 font-bold text-ink">企业邮箱</th>
                <th className="py-3 px-4 font-bold text-ink">跟进状态</th>
                <th className="py-3 px-4 font-bold text-ink text-right">快捷操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule text-ink">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-brand-accent" />
                    Loading leads...
                  </td>
                </tr>
              ) : leads.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500">
                    No leads found matching your criteria. Try running the Crawler above!
                  </td>
                </tr>
              ) : (
                leads.map((lead) => {
                  const isSelected = selectedIds.includes(lead.id);
                  const social = parseLeadSocial(lead.socialLinks);
                  const resolvedScore =
                    typeof lead.icpScore === 'number' ? lead.icpScore : social.icpScore;
                  const resolvedTier = lead.icpTier || social.icpTier;
                  const resolvedProducts = parseMatchedProducts(
                    lead.matchedProducts,
                    social.matchedProducts
                  );
                  const isFacebookLead =
                    lead.source === 'FACEBOOK_EXTENSION' ||
                    lead.source === 'FACEBOOK_PUBLIC' ||
                    lead.source === 'FACEBOOK_COMMENT' ||
                    Boolean(social.facebook);
                  return (
                    <tr
                      key={lead.id}
                      className={`hover:bg-stonebg/80 transition ${
                        isSelected ? 'bg-terracotta-wash/40' : ''
                      }`}
                    >
                      <td className="py-3.5 px-4">
                        <button
                          onClick={() => toggleSelectLead(lead.id)}
                          className="flex items-center text-graphite hover:text-ink"
                        >
                          {isSelected ? (
                            <CheckSquare className="w-4 h-4 text-terracotta" />
                          ) : (
                            <Square className="w-4 h-4" />
                          )}
                        </button>
                      </td>

                      {/* Company Name, Source & ICP Score */}
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-ink flex flex-wrap items-center gap-1.5">
                          <span>{lead.companyName}</span>
                          {lead.source === 'FACEBOOK_LEAD_ADS' && (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-mono text-[10px] font-bold">
                              FB 投流表单
                            </span>
                          )}
                          {lead.source === 'FACEBOOK_COMMENT' && (
                            <span className="px-1.5 py-0.5 rounded bg-terracotta-wash text-terracotta border border-terracotta-border font-mono text-[10px] font-bold">
                              同行评论截流
                            </span>
                          )}
                          {lead.source === 'FACEBOOK_EXTENSION' && (
                            <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 font-mono text-[10px] font-bold">
                              FB 插件
                            </span>
                          )}
                          {lead.source === 'FACEBOOK_PUBLIC' && (
                            <span className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 font-mono text-[10px] font-bold">
                              FB 雷达
                            </span>
                          )}
                          {(lead.source === 'OPENSTREETMAP' || lead.source === 'GLEIF_REGISTRY' || lead.source === 'WIKIDATA_KG') && (
                            <span className="px-1.5 py-0.5 rounded bg-stonebg text-graphite border border-rule font-mono text-[10px] font-bold">
                              {lead.source === 'GLEIF_REGISTRY'
                                ? 'GLEIF 企业库'
                                : lead.source === 'WIKIDATA_KG'
                                  ? 'Wikidata 图谱'
                                  : '开放地图'}
                            </span>
                          )}
                          {typeof resolvedScore === 'number' && (
                            <span
                              className={`px-1.5 py-0.5 rounded font-mono text-[10px] font-bold border ${
                                resolvedTier === 'HIGH' || resolvedScore >= 75
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                  : resolvedTier === 'MEDIUM' || resolvedScore >= 55
                                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                                    : 'bg-stonebg text-graphite border-rule'
                              }`}
                            >
                              {resolvedTier ? `${resolvedTier} · ` : ''}ICP {resolvedScore}
                            </span>
                          )}
                          {lead.rating && (
                            <span className="flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-semibold">
                              <Star className="w-2.5 h-2.5 fill-amber-500 text-amber-500" />
                              {lead.rating}
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-terracotta font-medium block">
                          {lead.industry || 'Business'}
                        </span>
                        {resolvedProducts.length > 0 && (
                          <span className="text-[10px] text-graphite block mt-0.5 truncate max-w-xs" title={lead.aiSummary || resolvedProducts.join(', ')}>
                            匹配：{resolvedProducts.slice(0, 2).join(' / ')}
                          </span>
                        )}
                      </td>

                      {/* Region & Address */}
                      <td className="py-3.5 px-4">
                        <span className="font-semibold text-ink block">{lead.region}</span>
                        <span className="text-[10px] text-graphite truncate max-w-xs block" title={lead.address || lead.notes || ''}>
                          {lead.address || (isFacebookLead && lead.notes ? lead.notes.slice(0, 60) : '未标注具体街道地址')}
                        </span>
                      </td>

                      {/* Phone */}
                      <td className="py-3.5 px-4 font-mono text-ink">
                        {lead.phone ? (
                          <a href={`tel:${lead.phone}`} className="hover:text-terracotta flex items-center gap-1">
                            <Phone className="w-3 h-3 text-graphite" />
                            {lead.phone}
                          </a>
                        ) : (
                          <span className="text-graphite/50">—</span>
                        )}
                      </td>

                      {/* Website & Facebook Page */}
                      <td className="py-3.5 px-4 space-y-1">
                        {lead.website ? (
                          <a
                            href={lead.website.startsWith('http') ? lead.website : `https://${lead.website}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-700 hover:underline flex items-center gap-1 truncate max-w-[150px]"
                          >
                            <Globe className="w-3 h-3 flex-shrink-0" />
                            <span className="truncate">{lead.website.replace(/^https?:\/\//, '')}</span>
                            <ExternalLink className="w-2.5 h-2.5 flex-shrink-0 opacity-70" />
                          </a>
                        ) : !social.facebook ? (
                          <span className="text-graphite/50">—</span>
                        ) : null}
                        {social.facebook && (
                          <a
                            href={social.facebook}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-terracotta hover:underline flex items-center gap-1 truncate max-w-[150px] text-[11px] font-medium"
                          >
                            <MessageCircle className="w-3 h-3 flex-shrink-0" />
                            <span className="truncate">Facebook 主页</span>
                            <ExternalLink className="w-2.5 h-2.5 flex-shrink-0 opacity-70" />
                          </a>
                        )}
                      </td>

                      {/* Discovered Email */}
                      <td className="py-3.5 px-4">
                        {lead.email ? (
                          <div className="flex items-center gap-1.5">
                            <span className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 font-mono text-[11px] font-semibold">
                              {lead.email}
                            </span>
                          </div>
                        ) : lead.website ? (
                          <button
                            onClick={() => handleEnrichLead(lead.id)}
                            disabled={enrichingId === lead.id}
                            className="text-[10px] px-2 py-0.5 rounded bg-stonebg hover:bg-wash text-ink border border-rule transition flex items-center gap-1 disabled:opacity-50"
                          >
                            <RefreshCw className={`w-2.5 h-2.5 ${enrichingId === lead.id ? 'animate-spin' : ''}`} />
                            {enrichingId === lead.id ? '挖掘中...' : '抓取官网邮箱'}
                          </button>
                        ) : (
                          <span className="text-graphite/60 text-[11px]">无官网</span>
                        )}
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            lead.status === 'EMAILED'
                              ? 'bg-blue-50 text-blue-800 border-blue-200'
                              : lead.status === 'REPLIED'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-wash text-graphite border-rule'
                          }`}
                        >
                          {lead.status}
                        </span>
                        {lead.lastEmailedAt && (
                          <span className="text-[10px] text-graphite block mt-0.5 font-mono">
                            {new Date(lead.lastEmailedAt).toLocaleDateString()}
                          </span>
                        )}
                      </td>

                      {/* Action */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setIcebreakerLead(lead)}
                            title="同类模板 0 秒极速破冰（Messenger / WhatsApp / Email）"
                            className="px-2.5 py-1.5 bg-terracotta hover:bg-terracotta-hover text-white rounded text-[11px] font-semibold inline-flex items-center gap-1 transition whitespace-nowrap"
                          >
                            <Zap className="w-3 h-3" />
                            极速破冰
                          </button>
                          {(social.messenger || social.facebook) && (
                            <a
                              href={social.messenger || social.facebook}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="直达 Facebook / Messenger 私信窗口"
                              className="p-1.5 bg-blue-50 hover:bg-blue-600 text-blue-700 hover:text-white border border-blue-200 rounded transition"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                            </a>
                          )}
                          {(social.whatsapp || lead.phone) && (
                            <a
                              href={`https://wa.me/${(social.whatsapp || lead.phone || '').replace(/\D/g, '')}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="直达 WhatsApp 对话"
                              className="p-1.5 bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white border border-emerald-200 rounded transition"
                            >
                              <Phone className="w-3.5 h-3.5" />
                            </a>
                          )}
                          <button
                            onClick={() => handlePromoteToCrm([lead.id])}
                            disabled={promotingToCrm}
                            title="一键转入询盘 CRM 跟进报价与寄样"
                            className="px-2 py-1.5 bg-emerald-50 hover:bg-emerald-600 text-emerald-800 hover:text-white border border-emerald-200 rounded text-[11px] font-semibold inline-flex items-center gap-1 transition whitespace-nowrap disabled:opacity-50"
                          >
                            <UserPlus className="w-3 h-3" />
                            转 CRM
                          </button>
                          {lead.email && (
                            <button
                              onClick={() => {
                                setSelectedIds([lead.id]);
                                setOutreachModalOpen(true);
                              }}
                              title="发送外贸开发信"
                              className="p-1.5 bg-stonebg hover:bg-terracotta hover:text-white border border-rule rounded text-ink transition"
                            >
                              <Send className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            onClick={async () => {
                              if (confirm(`确认删除潜客 "${lead.companyName}"？`)) {
                                await fetch(`/api/leads/${lead.id}`, { method: 'DELETE' });
                                fetchLeads(pagination.page);
                              }
                            }}
                            title="删除"
                            className="p-1.5 hover:bg-red-50 rounded text-graphite hover:text-red-700 transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        {pagination.totalPages > 1 && (
          <div className="p-4 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
            <span>
              Showing page {pagination.page} of {pagination.totalPages} ({pagination.total} total leads)
            </span>
            <div className="flex items-center gap-2">
              <button
                disabled={pagination.page <= 1}
                onClick={() => fetchLeads(pagination.page - 1)}
                className="px-3 py-1 bg-slate-800 hover:bg-slate-700 rounded-lg text-white disabled:opacity-40"
              >
                Previous
              </button>
              <button
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => fetchLeads(pagination.page + 1)}
                className="px-3 py-1 bg-slate-800 hover:bg-slate-700 rounded-lg text-white disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* One-Click Outreach Modal */}
      {outreachModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-panel w-full max-w-3xl rounded-3xl border border-slate-700 p-6 sm:p-8 space-y-6 shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Send className="w-5 h-5 text-brand-accent" />
                  Dispatch Active EDM Outreach (一键发送营销邮件)
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Ready to email <span className="text-emerald-400 font-bold">{selectedCountWithEmail}</span> selected target company contacts.
                </p>
              </div>
              <button
                onClick={() => setOutreachModalOpen(false)}
                className="text-slate-400 hover:text-white text-lg font-bold"
              >
                ✕
              </button>
            </div>

            {outreachResult && (
              <div className="p-3.5 bg-brand-500/20 border border-brand-500/40 rounded-xl text-xs text-brand-teal font-medium">
                {outreachResult}
              </div>
            )}

            <form onSubmit={handleSendOutreach} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Email Subject Line (支持变量插值) *
                </label>
                <input
                  type="text"
                  required
                  value={outreachSubject}
                  onChange={(e) => setOutreachSubject(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white"
                />
              </div>

              {/* Dynamic Variables Pill Bar */}
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
                <span className="font-semibold text-slate-300">Available Variables:</span>
                {['{{companyName}}', '{{region}}', '{{industry}}', '{{website}}', '{{address}}'].map((tag) => (
                  <button
                    type="button"
                    key={tag}
                    onClick={() => setOutreachSubject((prev) => `${prev} ${tag}`)}
                    className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-brand-teal font-mono border border-slate-700 cursor-pointer"
                  >
                    {tag}
                  </button>
                ))}
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Email Content (HTML Template with Variable Support) *
                </label>
                <textarea
                  rows={10}
                  required
                  value={outreachContent}
                  onChange={(e) => setOutreachContent(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-white font-mono text-xs focus:border-brand-accent focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-800">
                <span className="text-[11px] text-slate-400">
                  ⚡ 500ms safety interval enforced between each send to prevent SMTP spam blacklist.
                </span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setOutreachModalOpen(false)}
                    className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold rounded-xl"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSendingOutreach || selectedCountWithEmail === 0}
                    className="px-6 py-2.5 bg-gradient-to-r from-brand-accent to-orange-600 hover:from-orange-500 hover:to-orange-700 text-white font-bold rounded-xl shadow-lg shadow-orange-500/25 active:scale-95 disabled:opacity-50 flex items-center gap-2"
                  >
                    <Send className="w-4 h-4" />
                    {isSendingOutreach ? 'Broadcasting Emails...' : `Send to ${selectedCountWithEmail} Leads Now`}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* AI Icebreaker & Multi-Channel Outreach Modal */}
      <LeadIcebreakerModal
        lead={icebreakerLead}
        onClose={() => setIcebreakerLead(null)}
        onSent={() => fetchLeads(pagination.page)}
      />
    </div>
  );
}
