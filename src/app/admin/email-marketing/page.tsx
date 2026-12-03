'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Mail,
  Send,
  Users,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Inbox,
  Radar,
  FileText,
  ArrowRight,
  Layers,
} from 'lucide-react';

interface AudienceStats {
  subscribers: number;
  inquiryClients: number;
  leadsAll: number;
  leadsFacebook: number;
  allUnique: number;
}

const AUDIENCE_GROUPS = [
  {
    id: 'ALL',
    label: '全库去重融合池',
    desc: '订阅 + CRM 询盘 + 潜客雷达全库',
    statKey: 'allUnique' as keyof AudienceStats,
  },
  {
    id: 'INQUIRY_CLIENTS',
    label: 'CRM 历史询盘客户',
    desc: '报价中/未成交/老客户复购唤醒',
    statKey: 'inquiryClients' as keyof AudienceStats,
  },
  {
    id: 'LEADS_ALL',
    label: '主动获客潜客全库',
    desc: '公网雷达 + 地图 + 插件全部有效邮箱',
    statKey: 'leadsAll' as keyof AudienceStats,
  },
  {
    id: 'LEADS_FACEBOOK',
    label: 'Facebook 采集潜客',
    desc: 'FB 主页雷达 + 评论截流 + 投流表单',
    statKey: 'leadsFacebook' as keyof AudienceStats,
  },
  {
    id: 'SUBSCRIBERS',
    label: '官网主动订阅买家',
    desc: '官网留资订阅技术更新的买家',
    statKey: 'subscribers' as keyof AudienceStats,
  },
];

const QUICK_EDM_TEMPLATES = [
  {
    id: 'freight-40hq',
    name: '40HQ 真空压缩省运费钩子',
    subject: 'Save 35% Sea Freight on 40HQ Glass Wool & Class 0 Rubber Foam — Factory Direct',
    html: `<h2>Cut Your Landed Insulation Cost by 30–35% on Your Next 40HQ Container</h2>
<p>Dear Project &amp; Procurement Team,</p>
<p>Rising ocean freight eats into insulation margins. At <strong>ArmorTherm</strong>, our vacuum-compressed high-recovery <strong>Euroclass A1 Glass Wool</strong> and <strong>FM/UL Class 0 Closed-Cell Rubber Foam</strong> load 2x–3x more m&sup2; per 40HQ container with rapid thickness recovery on site.</p>
<ul>
  <li><strong>Interactive 40HQ Loading Tool:</strong> Estimate rolls/sheets &amp; landed savings in 10 seconds &rarr; <a href="/tools/container-calculator">Open 40HQ Container Calculator</a></li>
  <li><strong>Certifications:</strong> ASTM C553, EN 13501-1 Class A1, BS 476 Class 0, SGS &amp; ISO 9001</li>
  <li><strong>Free Physical Sample Box:</strong> Dispatched via DHL/FedEx within 48 hours for project approval</li>
</ul>
<p>Simply reply with your target thickness (25mm / 50mm / 75mm) and destination port for a factory-direct FOB/CIF quote today.</p>
<p>Best regards,<br><strong>ArmorTherm Export Engineering Desk</strong></p>`,
  },
  {
    id: 'crm-wakeup',
    name: 'CRM 未成交 / 沉睡老客唤醒',
    subject: 'Quick Follow-up: Updated Q2 Factory Pricing & Free Sample Kit — ArmorTherm',
    html: `<h2>Updated Factory Direct Pricing &amp; Ready Stock for Upcoming Projects</h2>
<p>Hi there,</p>
<p>We hope your ongoing HVAC and building projects are moving smoothly. Reaching out with a quick update from our production line:</p>
<ul>
  <li><strong>New Production Capacity:</strong> 7–12 day fast lead time for Glass Wool Rolls (FSK / WMP facing) and Nitrile Rubber Foam Sheets/Tubes</li>
  <li><strong>Flexible Mixed 40HQ Containers:</strong> Combine Glass Wool, Elastomeric Rubber Foam, Acoustic Panels &amp; Aluminum Foil Tape in one shipment</li>
  <li><strong>Custom OEM Packaging:</strong> Your brand logo printed on bags/cartons at no extra tooling cost for container orders</li>
</ul>
<p>Are you bidding on any upcoming HVAC, cold storage, or steel-structure tenders? Reply with your BOQ or specs and we will turn around a competitive factory quote within 12 hours.</p>
<p>Warm regards,<br><strong>ArmorTherm Technical Sales Team</strong></p>`,
  },
  {
    id: 'industrial-jackets',
    name: '高温可拆卸阀门保温套专推',
    subject: 'Custom CNC Removable Thermal Insulation Jackets (Up to 1000°C) — Factory Quote',
    html: `<h2>Reusable High-Temperature Valve &amp; Flange Insulation Jackets</h2>
<p>Dear Plant &amp; EPC Maintenance Team,</p>
<p>Uninsulated steam valves, turbines, and heat exchangers waste thousands of dollars in thermal energy every month. <strong>ArmorTherm</strong> manufactures CNC-cut removable thermal jackets rated up to <strong>1000&deg;C</strong>:</p>
<ul>
  <li>Silicone-coated fiberglass outer shell (oil, water &amp; weather resistant)</li>
  <li>Fast 5-minute Velcro / D-ring installation &amp; reuse during maintenance</li>
  <li>Verified ROI payback typically under 4–6 months</li>
</ul>
<p>Reply with valve sizes (DN50–DN600) or photos for a complimentary thermal savings &amp; FOB quotation.</p>
<p>Best regards,<br><strong>ArmorTherm Industrial Insulation Division</strong></p>`,
  },
];

const GROUP_LABEL_MAP: Record<string, string> = {
  ALL: '全库融合去重 (ALL)',
  INQUIRY_CLIENTS: 'CRM 询盘客户',
  LEADS_ALL: '潜客雷达全库',
  LEADS_FACEBOOK: 'Facebook 采集潜客',
  SUBSCRIBERS: '官网订阅买家',
};

export default function AdminEmailMarketingPage() {
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [audienceStats, setAudienceStats] = useState<AudienceStats>({
    subscribers: 0,
    inquiryClients: 0,
    leadsAll: 0,
    leadsFacebook: 0,
    allUnique: 0,
  });
  const [loading, setLoading] = useState(true);

  // Test SMTP state
  const [testingSmtp, setTestingSmtp] = useState(false);
  const [smtpResult, setSmtpResult] = useState<{ success: boolean; message: string } | null>(null);

  // New campaign state
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [content, setContent] = useState(QUICK_EDM_TEMPLATES[0].html);
  const [recipientGroup, setRecipientGroup] = useState('ALL');
  const [prefillNotice, setPrefillNotice] = useState<string | null>(null);
  const [sendingCampaign, setSendingCampaign] = useState(false);
  const [campaignMsg, setCampaignMsg] = useState('');

  const loadData = async () => {
    try {
      const campRes = await fetch('/api/mail/campaigns');
      const campData = await campRes.json();
      if (campData?.campaigns) setCampaigns(campData.campaigns);
      if (campData?.audienceStats) setAudienceStats(campData.audienceStats);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();

    // Auto-fill from URL query parameters (e.g. from AI SEO Matrix, Leads Radar, or CRM)
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const qGroup = params.get('group');
      const qTitle = params.get('title');
      const qSubject = params.get('subject');
      const qSlug = params.get('articleSlug');
      const qSummary = params.get('summary');

      if (qGroup && AUDIENCE_GROUPS.some((g) => g.id === qGroup.toUpperCase())) {
        setRecipientGroup(qGroup.toUpperCase());
      }
      if (qTitle) setTitle(qTitle);
      if (qSubject) setSubject(qSubject);

      if (qSlug) {
        const cleanSummary =
          qSummary ||
          'Read our latest engineering whitepaper on thermal conductivity, fire-rating compliance, and 40HQ landed cost optimization.';
        const origin = window.location.origin;
        setContent(`<h2>${qSubject || 'New Technical Whitepaper from ArmorTherm'}</h2>
<p>Dear Valued Partner,</p>
<p>${cleanSummary}</p>
<p>Our engineering team just published a comprehensive technical guide covering real-world specification benchmarks, ASTM/EN fire standards, and factory-direct container loading strategies:</p>
<p style="margin: 18px 0;">
  <a href="${origin}/news/${qSlug}" style="display:inline-block;padding:10px 18px;background:#C83E1B;color:#ffffff;text-decoration:none;font-weight:bold;border-radius:4px;">Read Full Technical Whitepaper &rarr;</a>
</p>
<p>Need to calculate how many rolls or sheets fit into a 40HQ vacuum-compressed container for your next project? Try our free online tool: <a href="${origin}/tools/container-calculator">40HQ Container Loading Calculator</a>.</p>
<p>Simply reply to this email to request complimentary physical sample kits or a project-specific FOB/CIF quote.</p>
<p>Best regards,<br><strong>ArmorTherm Technical Engineering &amp; Export Desk</strong></p>`);
        setPrefillNotice(
          '已自动从「AI SEO / GEO 发文矩阵」导入最新白皮书内容与直达链接，选择受众池后即可一键群发培育全库客户！'
        );
      } else if (qGroup === 'INQUIRY_CLIENTS') {
        setPrefillNotice('已从「海外询盘 CRM」进入，默认锁定 CRM 历史询盘客户池，适合做二次报价跟进或新品唤醒。');
      } else if (qGroup === 'LEADS_ALL' || qGroup === 'LEADS_FACEBOOK') {
        setPrefillNotice('已从「主动获客雷达」进入，群发后系统会自动将已发送状态与时间同步回写到潜客库！');
      }
    }
  }, []);

  const handleTestSmtp = async () => {
    setTestingSmtp(true);
    setSmtpResult(null);
    try {
      const res = await fetch('/api/mail/test', { method: 'POST' });
      const data = await res.json();
      setSmtpResult(data);
    } catch (err: any) {
      setSmtpResult({ success: false, message: err.message || 'SMTP Test failed' });
    } finally {
      setTestingSmtp(false);
    }
  };

  const handleSendCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    setSendingCampaign(true);
    setCampaignMsg('');
    try {
      const res = await fetch('/api/mail/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          subject,
          content,
          recipientGroup,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to dispatch campaign');

      setCampaignMsg(data.message || '群发任务已启动！');
      setTitle('');
      setSubject('');
      loadData();
    } catch (err: any) {
      setCampaignMsg(`发送失败：${err.message}`);
    } finally {
      setSendingCampaign(false);
    }
  };

  const activeGroupObj =
    AUDIENCE_GROUPS.find((g) => g.id === recipientGroup) || AUDIENCE_GROUPS[0];
  const activeCount = audienceStats[activeGroupObj.statKey] ?? 0;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink tracking-tight">
            邮件营销与 EDM 客户培育中心
          </h1>
          <p className="text-xs text-graphite mt-1">
            全面打通「潜客雷达 + 询盘 CRM + 官网订阅 + AI 白皮书」，实现自动去重群发与触达状态双向同步。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/leads"
            className="px-3 py-2 bg-surface hover:bg-wash text-ink rounded text-xs font-semibold border border-rule transition inline-flex items-center gap-1.5"
          >
            <Radar className="w-3.5 h-3.5 text-terracotta" />
            潜客雷达
          </Link>
          <Link
            href="/admin/inquiries"
            className="px-3 py-2 bg-surface hover:bg-wash text-ink rounded text-xs font-semibold border border-rule transition inline-flex items-center gap-1.5"
          >
            <Inbox className="w-3.5 h-3.5 text-terracotta" />
            询盘 CRM
          </Link>
          <Link
            href="/admin/ai-seo"
            className="px-3 py-2 bg-surface hover:bg-wash text-ink rounded text-xs font-semibold border border-rule transition inline-flex items-center gap-1.5"
          >
            <FileText className="w-3.5 h-3.5 text-terracotta" />
            AI 白皮书
          </Link>
          <button
            onClick={handleTestSmtp}
            disabled={testingSmtp}
            className="px-3.5 py-2 bg-surface hover:bg-wash text-ink rounded text-xs font-semibold border border-rule transition inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <Mail className="w-3.5 h-3.5 text-terracotta" />
            {testingSmtp ? '检测 SMTP 中...' : '测试 SMTP 通道'}
          </button>
        </div>
      </div>

      {prefillNotice && (
        <div className="p-3.5 rounded text-xs flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-900 font-medium">
          <Sparkles className="w-4 h-4 text-emerald-700 flex-shrink-0" />
          <span>{prefillNotice}</span>
        </div>
      )}

      {smtpResult && (
        <div
          className={`p-4 rounded text-xs flex items-center gap-2 border ${
            smtpResult.success
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          {smtpResult.success ? (
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
          )}
          <span>{smtpResult.message}</span>
        </div>
      )}

      {/* 5-Segment Live Unified Audience Picker */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-ink flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-terracotta" />
            第一步：选择实时打通的受众池（已自动去重并排除无邮箱占位符）
          </span>
          <span className="text-[11px] font-mono text-graphite">
            当前选中：{activeGroupObj.label}（{activeCount} 个有效邮箱）
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {AUDIENCE_GROUPS.map((g) => {
            const count = audienceStats[g.statKey] ?? 0;
            const active = recipientGroup === g.id;
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => setRecipientGroup(g.id)}
                className={`p-3.5 rounded border text-left transition ${
                  active
                    ? 'bg-terracotta-wash border-terracotta ring-1 ring-terracotta/40'
                    : 'bg-surface border-rule hover:border-ink'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-bold text-ink truncate">{g.label}</span>
                  <Users
                    className={`w-3.5 h-3.5 flex-shrink-0 ${
                      active ? 'text-terracotta' : 'text-graphite/60'
                    }`}
                  />
                </div>
                <div className="font-mono text-xl font-bold text-ink mt-1 tabular-nums">
                  {loading ? '...' : count}
                </div>
                <p className="text-[10px] text-graphite mt-0.5 leading-snug">{g.desc}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Campaign Broadcaster */}
      <div className="glass-panel p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-rule pb-3">
          <h2 className="font-display text-base font-bold text-ink flex items-center gap-2">
            <Send className="w-4 h-4 text-terracotta" />
            第二步：撰写或一键套用外贸 EDM 模板并群发
          </h2>

          {/* Quick Templates */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-graphite font-semibold">快捷模板：</span>
            {QUICK_EDM_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => {
                  setTitle(`EDM - ${tpl.name}`);
                  setSubject(tpl.subject);
                  setContent(tpl.html);
                }}
                className="px-2.5 py-1 rounded bg-stonebg hover:bg-wash border border-rule text-[11px] font-semibold text-ink transition"
              >
                {tpl.name}
              </button>
            ))}
          </div>
        </div>

        {campaignMsg && (
          <div
            className={`p-3 rounded text-xs font-medium border ${
              campaignMsg.startsWith('发送失败')
                ? 'bg-red-50 border-red-200 text-red-700'
                : 'bg-emerald-50 border-emerald-200 text-emerald-900'
            }`}
          >
            {campaignMsg}
          </div>
        )}

        <form onSubmit={handleSendCampaign} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-ink font-semibold mb-1">任务内部名称 *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="例如：2026 Q2 玻璃棉与橡塑新品唤醒 / 白皮书推送"
                className="w-full px-3.5 py-2.5"
              />
            </div>

            <div>
              <label className="block text-ink font-semibold mb-1">外贸邮件主题 (Subject) *</label>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="例如：Factory-Direct Class A1 Glass Wool & Class 0 Rubber Foam"
                className="w-full px-3.5 py-2.5"
              />
            </div>
          </div>

          <div>
            <label className="block text-ink font-semibold mb-1">邮件正文（支持 HTML 格式）</label>
            <textarea
              rows={9}
              required
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="w-full p-3 font-mono"
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-rule">
            <span className="text-[11px] text-graphite flex items-center gap-1.5">
              <ArrowRight className="w-3.5 h-3.5 text-terracotta" />
              发送后将自动按 400ms 安全节奏投递，并自动把潜客雷达中的对应邮箱更新为「EMAILED」与最新触达日期。
            </span>
            <button
              type="submit"
              disabled={sendingCampaign || activeCount === 0}
              className="px-6 py-3 bg-terracotta hover:bg-terracotta-hover text-white font-semibold rounded text-xs transition disabled:opacity-50 inline-flex items-center gap-2 self-end sm:self-auto whitespace-nowrap"
            >
              <Send className="w-4 h-4" />
              {sendingCampaign
                ? '正在启动群发任务...'
                : `立即群发至 ${activeGroupObj.label}（${activeCount} 人）`}
            </button>
          </div>
        </form>
      </div>

      {/* Past Campaigns List */}
      <div className="glass-panel overflow-hidden">
        <div className="px-6 py-4 bg-wash border-b border-rule flex items-center justify-between">
          <h2 className="font-display text-sm font-bold text-ink">历史群发记录</h2>
          <span className="text-[11px] font-mono text-graphite">共 {campaigns.length} 次群发</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-rule bg-stonebg text-ink">
                <th className="py-3 px-4 font-bold">任务名称与邮件主题</th>
                <th className="py-3 px-4 font-bold">受众池</th>
                <th className="py-3 px-4 font-bold">已发送数量</th>
                <th className="py-3 px-4 font-bold">状态</th>
                <th className="py-3 px-4 font-bold">发送时间</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule text-ink">
              {campaigns.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-graphite">
                    暂无邮件群发记录。
                  </td>
                </tr>
              ) : (
                campaigns.map((camp) => (
                  <tr key={camp.id} className="hover:bg-stonebg/60 transition">
                    <td className="py-3.5 px-4">
                      <span className="font-bold text-ink block">{camp.title}</span>
                      <span className="text-[11px] text-graphite">{camp.subject}</span>
                    </td>
                    <td className="py-3.5 px-4 font-mono font-medium text-terracotta">
                      {GROUP_LABEL_MAP[camp.recipientGroup] || camp.recipientGroup}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-emerald-700">
                      {camp.sentCount} 封
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-semibold border ${
                          camp.status === 'SENT'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : camp.status === 'FAILED'
                              ? 'bg-red-50 text-red-700 border-red-200'
                              : 'bg-wash text-graphite border-rule'
                        }`}
                      >
                        {camp.status === 'SENT'
                          ? '已发送'
                          : camp.status === 'FAILED'
                            ? '发送失败'
                            : camp.status === 'SENDING'
                              ? '发送中'
                              : camp.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-graphite font-mono">
                      {camp.sentAt ? new Date(camp.sentAt).toLocaleString('zh-CN') : '-'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
