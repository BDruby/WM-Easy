'use client';

import React, { useState, useEffect } from 'react';
import {
  X,
  Sparkles,
  Copy,
  Check,
  MessageCircle,
  RefreshCw,
  ExternalLink,
  Mail,
  Zap,
  BookmarkPlus,
  UserPlus,
} from 'lucide-react';
import {
  DEFAULT_ICEBREAKER_TEMPLATES,
  IcebreakerTemplate,
  detectRecommendedTemplateId,
  renderIcebreakerTemplate,
} from '@/lib/icebreaker-templates';

interface LeadSocialMeta {
  facebook?: string;
  messenger?: string;
  whatsapp?: string;
  icpScore?: number;
  icpTier?: 'HIGH' | 'MEDIUM' | 'LOW';
  matchedProducts?: string[];
  qualificationReason?: string;
  recentContext?: string;
}

interface LeadItem {
  id: string;
  companyName: string;
  industry: string | null;
  region: string | null;
  phone: string | null;
  website: string | null;
  email: string | null;
  source?: string;
  socialLinks?: string | null;
  notes?: string | null;
}

interface LeadIcebreakerModalProps {
  lead: LeadItem | null;
  onClose: () => void;
  onSent?: () => void;
}

function parseMeta(raw?: string | null): LeadSocialMeta {
  if (!raw) return {};
  try {
    return JSON.parse(raw) || {};
  } catch {
    return {};
  }
}

export default function LeadIcebreakerModal({
  lead,
  onClose,
  onSent,
}: LeadIcebreakerModalProps) {
  const [mode, setMode] = useState<'template' | 'ai'>('template');
  const [templates, setTemplates] = useState<IcebreakerTemplate[]>(DEFAULT_ICEBREAKER_TEMPLATES);
  const [activeTemplateId, setActiveTemplateId] = useState<string>('tpl-hvac-rubber');

  // Optional AI generation state (only invoked on explicit user click)
  const [channel, setChannel] = useState<'messenger' | 'whatsapp' | 'email'>('messenger');
  const [language, setLanguage] = useState('English');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiVariants, setAiVariants] = useState<Array<{ angle: string; label: string; subject?: string; message: string }>>([]);
  const [activeAiIdx, setActiveAiIdx] = useState(0);

  // Active message editor
  const [editedSubject, setEditedSubject] = useState('');
  const [editedMessage, setEditedMessage] = useState('');
  const [copied, setCopied] = useState(false);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [savingTpl, setSavingTpl] = useState(false);
  const [promoting, setPromoting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const meta = parseMeta(lead?.socialLinks);

  // Load saved reusable templates once
  useEffect(() => {
    if (!lead) return;
    fetch('/api/leads/templates')
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d?.templates) && d.templates.length > 0) {
          setTemplates(d.templates);
        }
      })
      .catch(() => {});
  }, [lead]);

  // Instant 0ms template match whenever lead changes — ZERO AI wait for same-type customers!
  useEffect(() => {
    if (!lead) return;
    setMode('template');
    setFeedback(null);
    setAiVariants([]);

    const recommendedId = detectRecommendedTemplateId({
      source: lead.source,
      industry: lead.industry,
      companyName: lead.companyName,
    });
    const tpl =
      templates.find((t) => t.id === recommendedId) ||
      templates[0] ||
      DEFAULT_ICEBREAKER_TEMPLATES[0];

    setActiveTemplateId(tpl.id);
    const rendered = renderIcebreakerTemplate(tpl, {
      name: lead.companyName.split(/\s+/)[0],
      company: lead.companyName,
      region: lead.region || 'your market',
    });
    setEditedSubject(rendered.subject);
    setEditedMessage(rendered.message);
  }, [lead, templates]);

  if (!lead) return null;

  const handlePickTemplate = (tpl: IcebreakerTemplate) => {
    setMode('template');
    setActiveTemplateId(tpl.id);
    const rendered = renderIcebreakerTemplate(tpl, {
      name: lead.companyName.split(/\s+/)[0],
      company: lead.companyName,
      region: lead.region || 'your market',
    });
    setEditedSubject(rendered.subject);
    setEditedMessage(rendered.message);
    setFeedback(null);
  };

  const handleGenerateAi = async () => {
    setMode('ai');
    setAiLoading(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/leads/icebreaker', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          leadId: lead.id,
          companyName: lead.companyName,
          industry: lead.industry,
          region: lead.region,
          bio: lead.notes || meta.recentContext,
          website: lead.website,
          email: lead.email,
          phone: lead.phone,
          channel,
          language,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'AI 生成失败');
      const list = data.variants || [];
      setAiVariants(list);
      setActiveAiIdx(0);
      if (list[0]) {
        setEditedMessage(list[0].message || '');
        if (list[0].subject) setEditedSubject(list[0].subject);
      }
      setFeedback('AI 定制话术已生成。如果满意，可点击「存为同类复用模板」，后续同类型客户 0 秒直接套用！');
    } catch (e: any) {
      setFeedback(`AI 生成失败：${e.message}`);
    } finally {
      setAiLoading(false);
    }
  };

  const handleSaveAsTemplate = async () => {
    const label = prompt('请为该复用模板命名（例如：中东空调工程商私信模板）：', `${lead.industry || '通用'} 破冰模板`);
    if (!label || !label.trim()) return;
    setSavingTpl(true);
    try {
      // Turn current company/region back into reusable variables if present
      const normalizedMsg = editedMessage
        .replaceAll(lead.companyName, '{{company}}')
        .replaceAll(lead.region || '__NONE__', '{{region}}');

      const res = await fetch('/api/leads/templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save',
          template: {
            label: label.trim(),
            productTag: '自定义复用模板',
            subject: editedSubject,
            message: normalizedMsg,
          },
        }),
      });
      const data = await res.json();
      if (data?.templates) {
        setTemplates(data.templates);
        setActiveTemplateId(data.template.id);
        setFeedback(`已保存为复用模板「${label.trim()}」，同类型客户下次 0 等待秒选！`);
      }
    } finally {
      setSavingTpl(false);
    }
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(editedMessage);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDirectMessenger = async () => {
    await navigator.clipboard.writeText(editedMessage);
    setCopied(true);
    const targetUrl = meta.messenger || meta.facebook || 'https://www.messenger.com/';
    window.open(targetUrl, '_blank', 'noopener,noreferrer');
    setFeedback('已自动复制破冰话术并直达对方 Facebook Messenger 窗口（按 Ctrl+V / Cmd+V 回车即发）！');
  };

  const rawPhoneDigits = (meta.whatsapp || lead.phone || '').replace(/\D/g, '');
  const handleDirectWhatsApp = () => {
    const encoded = encodeURIComponent(editedMessage);
    const url = rawPhoneDigits
      ? `https://wa.me/${rawPhoneDigits}?text=${encoded}`
      : `https://api.whatsapp.com/send?text=${encoded}`;
    window.open(url, '_blank', 'noopener,noreferrer');
    setFeedback('已预填破冰话术并拉起 WhatsApp 对话窗口。');
  };

  const handleSendDirectEmail = async () => {
    if (!lead.email) return;
    setSendingEmail(true);
    setFeedback(null);
    try {
      const htmlBody = editedMessage
        .split('\n')
        .map((line) => (line.trim() ? `<p>${line}</p>` : ''))
        .join('');
      const res = await fetch('/api/leads/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          leadIds: [lead.id],
          subject: editedSubject || `ArmorTherm Supply Inquiry for ${lead.companyName}`,
          templateHtml: htmlBody,
          campaignTitle: `Direct Outreach - ${lead.companyName}`,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || '发送失败');
      setFeedback(`开发信已通过 SMTP 直发至 ${lead.email}！`);
      if (onSent) onSent();
    } catch (e: any) {
      setFeedback(`发送失败：${e.message}`);
    } finally {
      setSendingEmail(false);
    }
  };

  const handlePromoteToCrm = async () => {
    setPromoting(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/leads/promote-to-crm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ leadIds: [lead.id] }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || '转入失败');
      setFeedback('已成功转入「询盘与寄样 CRM」，可在 CRM 中跟踪报价与寄样阶段！');
      if (onSent) onSent();
    } catch (e: any) {
      setFeedback(`转入 CRM 失败：${e.message}`);
    } finally {
      setPromoting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-surface border border-rule rounded w-full max-w-3xl shadow-2xl overflow-hidden my-6 text-xs">
        {/* Header */}
        <div className="px-6 py-4 bg-stonebg border-b border-rule flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-terracotta flex-shrink-0" />
              <h3 className="font-display text-base font-bold text-ink truncate">
                极速破冰发送台 — {lead.companyName}
              </h3>
            </div>
            <p className="text-[11px] text-graphite mt-0.5 truncate">
              {lead.industry || 'B2B Prospect'} · {lead.region || 'Global'}
              {lead.email ? ` · ${lead.email}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded hover:bg-wash text-graphite hover:text-ink transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          {/* Mode Switcher: 0ms Reusable Templates vs Optional AI */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-rule">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setMode('template')}
                className={`px-3.5 py-1.5 rounded text-xs font-semibold border transition inline-flex items-center gap-1.5 ${
                  mode === 'template'
                    ? 'bg-terracotta text-white border-terracotta'
                    : 'bg-surface text-ink border-rule hover:border-ink'
                }`}
              >
                <Zap className="w-3.5 h-3.5" />
                同类复用模板（0等待秒发）
              </button>
              <button
                type="button"
                onClick={() => setMode('ai')}
                className={`px-3.5 py-1.5 rounded text-xs font-semibold border transition inline-flex items-center gap-1.5 ${
                  mode === 'ai'
                    ? 'bg-ink text-white border-ink'
                    : 'bg-surface text-ink border-rule hover:border-ink'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                AI 深度定制（按需调用）
              </button>
            </div>

            <button
              type="button"
              disabled={promoting}
              onClick={handlePromoteToCrm}
              className="px-3 py-1.5 rounded bg-stonebg hover:bg-wash border border-rule text-ink font-semibold inline-flex items-center gap-1.5 transition"
            >
              <UserPlus className="w-3.5 h-3.5 text-terracotta" />
              {promoting ? '转入中...' : '转入询盘 CRM 跟进'}
            </button>
          </div>

          {/* Mode A: Reusable Segment Template Picker (Zero Wait) */}
          {mode === 'template' && (
            <div className="space-y-2">
              <div className="font-mono text-[10px] uppercase tracking-wider font-bold text-graphite">
                按客户类型一键套用（已自动替换公司名与地区，无需重复消耗 AI）：
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {templates.map((tpl) => {
                  const isActive = activeTemplateId === tpl.id;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => handlePickTemplate(tpl)}
                      className={`p-2.5 rounded border text-left transition ${
                        isActive
                          ? 'bg-terracotta-wash border-terracotta'
                          : 'bg-stonebg border-rule hover:border-ink'
                      }`}
                    >
                      <div className="font-bold text-xs text-ink truncate">{tpl.label}</div>
                      <div className="font-mono text-[10px] text-terracotta truncate mt-0.5">
                        {tpl.productTag}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Mode B: On-Demand AI Generation */}
          {mode === 'ai' && (
            <div className="p-3.5 bg-stonebg border border-rule rounded space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <select
                    value={channel}
                    onChange={(e) => setChannel(e.target.value as any)}
                    className="px-2.5 py-1.5 text-xs"
                  >
                    <option value="messenger">Facebook 私信 (Messenger)</option>
                    <option value="whatsapp">WhatsApp 对话</option>
                    <option value="email">Email 外贸开发信</option>
                  </select>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="px-2.5 py-1.5 text-xs"
                  >
                    <option value="English">English</option>
                    <option value="Spanish">Español (西语)</option>
                    <option value="Arabic">العربية (阿语)</option>
                    <option value="German">Deutsch (德语)</option>
                    <option value="French">Français (法语)</option>
                    <option value="Chinese">中文</option>
                  </select>
                </div>

                <button
                  type="button"
                  disabled={aiLoading}
                  onClick={handleGenerateAi}
                  className="px-4 py-1.5 rounded bg-terracotta hover:bg-terracotta-hover text-white font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  {aiLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  {aiLoading ? 'AI 定制生成中...' : '生成 3 套专属话术'}
                </button>
              </div>

              {aiVariants.length > 0 && (
                <div className="grid grid-cols-3 gap-2">
                  {aiVariants.map((v, idx) => (
                    <button
                      key={`${v.angle}-${idx}`}
                      type="button"
                      onClick={() => {
                        setActiveAiIdx(idx);
                        setEditedMessage(v.message);
                        if (v.subject) setEditedSubject(v.subject);
                      }}
                      className={`p-2 rounded border text-left ${
                        activeAiIdx === idx
                          ? 'bg-terracotta-wash border-terracotta'
                          : 'bg-surface border-rule'
                      }`}
                    >
                      <div className="font-mono text-[10px] font-bold text-terracotta uppercase">
                        方案 {idx + 1}
                      </div>
                      <div className="font-semibold text-xs text-ink truncate">{v.label}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Message Editor */}
          <div className="space-y-3">
            {lead.email && (
              <div>
                <label className="block font-semibold text-ink mb-1">邮件主题（仅 SMTP 发信使用）</label>
                <input
                  type="text"
                  value={editedSubject}
                  onChange={(e) => setEditedSubject(e.target.value)}
                  className="w-full px-3 py-2 text-xs"
                />
              </div>
            )}

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="font-semibold text-ink">破冰正文（已自动个性替换，可直接编辑）</label>
                <button
                  type="button"
                  disabled={savingTpl || !editedMessage.trim()}
                  onClick={handleSaveAsTemplate}
                  className="text-[11px] font-semibold text-terracotta hover:underline inline-flex items-center gap-1"
                >
                  <BookmarkPlus className="w-3.5 h-3.5" />
                  存为同类复用模板
                </button>
              </div>
              <textarea
                rows={5}
                value={editedMessage}
                onChange={(e) => setEditedMessage(e.target.value)}
                className="w-full p-3 text-xs leading-relaxed"
              />
            </div>
          </div>

          {feedback && (
            <div className="p-3 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs">
              {feedback}
            </div>
          )}

          {/* Fastest Direct Send Action Bar (Facebook Messenger First!) */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-rule">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded bg-surface border border-rule hover:border-ink text-ink font-semibold transition"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? '已复制' : '仅复制'}
            </button>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleDirectMessenger}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-terracotta hover:bg-terracotta-hover text-white font-semibold transition"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                直达 Facebook 私信 (m.me)
              </button>

              <button
                type="button"
                onClick={handleDirectWhatsApp}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-emerald-700 hover:bg-emerald-800 text-white keep-white font-semibold transition"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                直达 WhatsApp
              </button>

              {lead.email && (
                <button
                  type="button"
                  disabled={sendingEmail}
                  onClick={handleSendDirectEmail}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-ink hover:bg-stone-800 text-white font-semibold disabled:opacity-50 transition"
                >
                  {sendingEmail ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Mail className="w-3.5 h-3.5" />
                  )}
                  一键发 SMTP 邮件
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
