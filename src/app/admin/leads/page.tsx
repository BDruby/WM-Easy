'use client';

import React, { useState, useEffect, useMemo } from 'react';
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
  Info
} from 'lucide-react';

interface Lead {
  id: string;
  companyName: string;
  industry: string | null;
  region: string | null;
  address: string | null;
  phone: string | null;
  website: string | null;
  email: string | null;
  rating: number | null;
  reviewCount: number | null;
  source: string;
  status: string;
  lastEmailedAt: string | null;
  createdAt: string;
}

export default function AdminLeadsPage() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 50, totalPages: 1 });
  const [stats, setStats] = useState({ totalLeads: 0, leadsWithEmail: 0, byStatus: {} as Record<string, number> });

  // Filters
  const [filterRegion, setFilterRegion] = useState('');
  const [filterIndustry, setFilterIndustry] = useState('');
  const [filterHasEmail, setFilterHasEmail] = useState<'all' | 'true' | 'false'>('all');
  const [filterStatus, setFilterStatus] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Scraping Drawer / Panel State
  const [scrapeRegion, setScrapeRegion] = useState('Irvine, CA');
  const [scrapeIndustry, setScrapeIndustry] = useState('Construction Company');
  const [apiKey, setApiKey] = useState('');
  const [enrichEmails, setEnrichEmails] = useState(true);
  const [isScraping, setIsScraping] = useState(false);
  const [scrapeMessage, setScrapeMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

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
Web: <a href="https://armortherm.com">www.armortherm.com</a></p>`);
  const [isSendingOutreach, setIsSendingOutreach] = useState(false);
  const [outreachResult, setOutreachResult] = useState<string | null>(null);

  // Enriching Single Lead
  const [enrichingId, setEnrichingId] = useState<string | null>(null);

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

  useEffect(() => {
    fetchLeads(1);
  }, [filterRegion, filterIndustry, filterHasEmail, filterStatus]);

  // Handle Search Enter
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchLeads(1);
  };

  // Trigger Scrape
  const handleStartScrape = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scrapeRegion || !scrapeIndustry) return;

    setIsScraping(true);
    setScrapeMessage(null);

    try {
      const res = await fetch('/api/leads/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          region: scrapeRegion,
          industry: scrapeIndustry,
          apiKey: apiKey || undefined,
          enrichEmails,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Crawling failed');

      setScrapeMessage({
        type: 'success',
        text: `🎯 ${data.message}`,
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
          <div className="flex items-center gap-2.5">
            <span className="p-2 bg-gradient-to-br from-brand-accent to-orange-600 rounded-xl text-white shadow-lg shadow-orange-500/20">
              <Sparkles className="w-5 h-5" />
            </span>
            <h1 className="text-2xl font-black text-white tracking-tight">
              Active Marketing & Lead Hunter (主动营销与潜客中心)
            </h1>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Crawl Google Maps / Places by region & industry, extract official business emails from websites, and dispatch one-click personalized EDM campaigns.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {selectedIds.length > 0 && (
            <>
              <button
                onClick={() => setOutreachModalOpen(true)}
                className="px-4 py-2 bg-gradient-to-r from-brand-accent to-orange-600 hover:from-orange-500 hover:to-orange-700 text-white font-bold rounded-xl text-xs flex items-center gap-2 shadow-lg shadow-orange-500/30 transition animate-pulse"
              >
                <Send className="w-4 h-4" />
                One-Click Outreach ({selectedCountWithEmail} Ready)
              </button>

              <button
                onClick={handleDeleteSelected}
                className="px-3.5 py-2 bg-red-950/60 hover:bg-red-900 border border-red-800 text-red-300 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Selected ({selectedIds.length})
              </button>
            </>
          )}

          <button
            onClick={handleExportCsv}
            disabled={leads.length === 0}
            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5 text-brand-teal" />
            Export CSV
          </button>
        </div>
      </div>

      {/* KPI Stats Ribbon */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="glass-panel p-4 rounded-2xl border border-slate-800 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium text-slate-400">Total Leads (商机库)</p>
            <p className="text-xl font-black text-white mt-0.5">{stats.totalLeads}</p>
          </div>
          <Building2 className="w-7 h-7 text-slate-600" />
        </div>

        <div className="glass-panel p-4 rounded-2xl border border-slate-800 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium text-emerald-400">Verified Emails (有邮箱可触达)</p>
            <p className="text-xl font-black text-emerald-400 mt-0.5">{stats.leadsWithEmail}</p>
          </div>
          <Mail className="w-7 h-7 text-emerald-500/50" />
        </div>

        <div className="glass-panel p-4 rounded-2xl border border-slate-800 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium text-brand-teal">Emailed Leads (已发信)</p>
            <p className="text-xl font-black text-brand-teal mt-0.5">
              {stats.byStatus?.EMAILED || 0}
            </p>
          </div>
          <Send className="w-7 h-7 text-brand-teal/50" />
        </div>

        <div className="glass-panel p-4 rounded-2xl border border-slate-800 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium text-orange-400">Pending Leads (待触达)</p>
            <p className="text-xl font-black text-orange-400 mt-0.5">
              {stats.byStatus?.PENDING || 0}
            </p>
          </div>
          <Clock className="w-7 h-7 text-orange-500/50" />
        </div>
      </div>

      {/* Live Scraper / Crawler Box */}
      <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
          <div className="flex items-center gap-2">
            <Search className="w-4 h-4 text-brand-accent" />
            <h2 className="text-sm font-bold text-white">
              Launch Google Maps / Places Hunter (主动采集与深度邮箱提纯)
            </h2>
          </div>
          <span className="text-[11px] text-slate-400 flex items-center gap-1">
            <Info className="w-3.5 h-3.5 text-brand-teal" />
            Supports Irvine (尔湾), California, Houston, London, etc.
          </span>
        </div>

        <form onSubmit={handleStartScrape} className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
          <div>
            <label className="block text-slate-300 font-semibold mb-1 flex items-center gap-1">
              <MapPin className="w-3 h-3 text-red-400" /> Target Region / Area (目标城市/区域) *
            </label>
            <input
              type="text"
              required
              value={scrapeRegion}
              onChange={(e) => setScrapeRegion(e.target.value)}
              placeholder="e.g. Irvine, CA or 尔湾"
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white placeholder-slate-500 focus:border-brand-accent focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1 flex items-center gap-1">
              <Building2 className="w-3 h-3 text-brand-teal" /> Industry / Keywords (公司类型/行业) *
            </label>
            <input
              type="text"
              required
              value={scrapeIndustry}
              onChange={(e) => setScrapeIndustry(e.target.value)}
              placeholder="e.g. Construction, Insulation, HVAC"
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white placeholder-slate-500 focus:border-brand-accent focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1 flex items-center gap-1">
              <Key className="w-3 h-3 text-amber-400" /> Google Places API Key (可选, 免Key模式自适应)
            </label>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="Leave empty for free open web mode"
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white placeholder-slate-500 focus:border-brand-accent focus:outline-none"
            />
          </div>

          <div className="flex flex-col justify-end">
            <button
              type="submit"
              disabled={isScraping}
              className="w-full py-2.5 bg-gradient-to-r from-brand-accent to-orange-600 hover:from-orange-500 hover:to-orange-700 text-white font-bold rounded-xl text-xs transition shadow-lg shadow-orange-500/20 active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2 glow-accent"
            >
              {isScraping ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Crawling & Digging Emails...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Start Crawling (开始采集)
                </>
              )}
            </button>
          </div>
        </form>

        <div className="flex items-center gap-4 text-[11px] text-slate-400 pt-1">
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={enrichEmails}
              onChange={(e) => setEnrichEmails(e.target.checked)}
              className="rounded bg-slate-950 border-slate-700 text-brand-accent focus:ring-0"
            />
            <span className="text-slate-300 font-medium">
              Deep Web Scraping: Automatically visit company official websites to discover business emails (推荐开启)
            </span>
          </label>
        </div>

        {scrapeMessage && (
          <div
            className={`p-3.5 rounded-xl text-xs flex items-center gap-2 border ${
              scrapeMessage.type === 'success'
                ? 'bg-emerald-950/40 border-emerald-800 text-emerald-300'
                : 'bg-red-950/40 border-red-800 text-red-300'
            }`}
          >
            {scrapeMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
            )}
            <span>{scrapeMessage.text}</span>
          </div>
        )}
      </div>

      {/* Filter & Search Bar */}
      <div className="glass-panel p-4 rounded-2xl border border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2.5">
          <form onSubmit={handleSearchSubmit} className="relative w-52 sm:w-64">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search company, phone, email..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-8 pr-3 py-1.5 text-white text-xs placeholder-slate-500 focus:border-brand-teal focus:outline-none"
            />
          </form>

          {/* Filter Region */}
          <input
            type="text"
            value={filterRegion}
            onChange={(e) => setFilterRegion(e.target.value)}
            placeholder="Filter Region (e.g. Irvine)"
            className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-white text-xs placeholder-slate-500 focus:border-brand-teal focus:outline-none w-36"
          />

          {/* Filter Industry */}
          <input
            type="text"
            value={filterIndustry}
            onChange={(e) => setFilterIndustry(e.target.value)}
            placeholder="Filter Industry"
            className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-white text-xs placeholder-slate-500 focus:border-brand-teal focus:outline-none w-36"
          />

          {/* Has Email Filter */}
          <select
            value={filterHasEmail}
            onChange={(e) => setFilterHasEmail(e.target.value as any)}
            className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-white text-xs focus:border-brand-teal focus:outline-none"
          >
            <option value="all">All Email States</option>
            <option value="true">Has Email Only (有邮箱)</option>
            <option value="false">Missing Email (无邮箱)</option>
          </select>

          {/* Status Filter */}
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-white text-xs focus:border-brand-teal focus:outline-none"
          >
            <option value="">All Statuses</option>
            <option value="PENDING">PENDING (待发信)</option>
            <option value="EMAILED">EMAILED (已发信)</option>
            <option value="REPLIED">REPLIED (已回复)</option>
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
      <div className="glass-panel rounded-2xl border border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/70 text-slate-400">
                <th className="py-3 px-4 w-10">
                  <button onClick={toggleSelectAll} className="flex items-center text-slate-400 hover:text-white">
                    {leads.length > 0 && selectedIds.length === leads.length ? (
                      <CheckSquare className="w-4 h-4 text-brand-accent" />
                    ) : (
                      <Square className="w-4 h-4" />
                    )}
                  </button>
                </th>
                <th className="py-3 px-4 font-semibold">Company & Category</th>
                <th className="py-3 px-4 font-semibold">Location & Address</th>
                <th className="py-3 px-4 font-semibold">Phone / WhatsApp</th>
                <th className="py-3 px-4 font-semibold">Official Website</th>
                <th className="py-3 px-4 font-semibold">Discovered Email</th>
                <th className="py-3 px-4 font-semibold">Outreach Status</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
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
                  return (
                    <tr
                      key={lead.id}
                      className={`hover:bg-slate-900/60 transition ${
                        isSelected ? 'bg-orange-500/5' : ''
                      }`}
                    >
                      <td className="py-3.5 px-4">
                        <button
                          onClick={() => toggleSelectLead(lead.id)}
                          className="flex items-center text-slate-400 hover:text-white"
                        >
                          {isSelected ? (
                            <CheckSquare className="w-4 h-4 text-brand-accent" />
                          ) : (
                            <Square className="w-4 h-4" />
                          )}
                        </button>
                      </td>

                      {/* Company Name & Rating */}
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-white flex items-center gap-1.5">
                          {lead.companyName}
                          {lead.rating && (
                            <span className="flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-semibold">
                              <Star className="w-2.5 h-2.5 fill-amber-300" />
                              {lead.rating}
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-brand-teal font-medium">
                          {lead.industry || 'Business'}
                        </span>
                      </td>

                      {/* Region & Address */}
                      <td className="py-3.5 px-4">
                        <span className="font-semibold text-slate-200 block">{lead.region}</span>
                        <span className="text-[10px] text-slate-400 truncate max-w-xs block" title={lead.address || ''}>
                          {lead.address || 'Address not listed'}
                        </span>
                      </td>

                      {/* Phone */}
                      <td className="py-3.5 px-4 font-mono text-slate-300">
                        {lead.phone ? (
                          <a href={`tel:${lead.phone}`} className="hover:text-brand-accent flex items-center gap-1">
                            <Phone className="w-3 h-3 text-slate-500" />
                            {lead.phone}
                          </a>
                        ) : (
                          <span className="text-slate-600">—</span>
                        )}
                      </td>

                      {/* Website */}
                      <td className="py-3.5 px-4">
                        {lead.website ? (
                          <a
                            href={lead.website.startsWith('http') ? lead.website : `https://${lead.website}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-cyan-400 hover:underline flex items-center gap-1 truncate max-w-[140px]"
                          >
                            <Globe className="w-3 h-3 flex-shrink-0" />
                            <span className="truncate">{lead.website.replace(/^https?:\/\//, '')}</span>
                            <ExternalLink className="w-2.5 h-2.5 flex-shrink-0 opacity-70" />
                          </a>
                        ) : (
                          <span className="text-slate-600">—</span>
                        )}
                      </td>

                      {/* Discovered Email */}
                      <td className="py-3.5 px-4">
                        {lead.email ? (
                          <div className="flex items-center gap-1.5">
                            <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 font-mono text-[11px] font-semibold">
                              {lead.email}
                            </span>
                          </div>
                        ) : lead.website ? (
                          <button
                            onClick={() => handleEnrichLead(lead.id)}
                            disabled={enrichingId === lead.id}
                            className="text-[10px] px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-brand-teal border border-slate-700 transition flex items-center gap-1 disabled:opacity-50"
                          >
                            <RefreshCw className={`w-2.5 h-2.5 ${enrichingId === lead.id ? 'animate-spin' : ''}`} />
                            {enrichingId === lead.id ? 'Digging...' : 'Dig Email'}
                          </button>
                        ) : (
                          <span className="text-slate-600 text-[11px]">No website</span>
                        )}
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            lead.status === 'EMAILED'
                              ? 'bg-brand-teal/20 text-brand-teal border border-brand-teal/30'
                              : lead.status === 'REPLIED'
                              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                              : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {lead.status}
                        </span>
                        {lead.lastEmailedAt && (
                          <span className="text-[10px] text-slate-500 block mt-0.5 font-mono">
                            {new Date(lead.lastEmailedAt).toLocaleDateString()}
                          </span>
                        )}
                      </td>

                      {/* Action */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {lead.email && (
                            <button
                              onClick={() => {
                                setSelectedIds([lead.id]);
                                setOutreachModalOpen(true);
                              }}
                              title="Send EDM Email"
                              className="p-1.5 bg-slate-800 hover:bg-brand-accent hover:text-white rounded-lg text-slate-400 transition"
                            >
                              <Send className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            onClick={async () => {
                              if (confirm(`Delete lead "${lead.companyName}"?`)) {
                                await fetch(`/api/leads/${lead.id}`, { method: 'DELETE' });
                                fetchLeads(pagination.page);
                              }
                            }}
                            title="Delete"
                            className="p-1.5 hover:bg-red-950/60 rounded-lg text-slate-500 hover:text-red-400 transition"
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
    </div>
  );
}
