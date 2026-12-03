'use client';

import React, { useState, useEffect } from 'react';
import {
  X,
  Sparkles,
  Copy,
  Check,
  MessageCircle,
  Send,
  RefreshCw,
  ExternalLink,
  Mail,
  Target,
} from 'lucide-react';

interface IcebreakerVariant {
  angle: 'technical' | 'cost' | 'sample';
  label: string;
  subject?: string;
  message: string;
}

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
  const [channel, setChannel] = useState<'messenger' | 'whatsapp' | 'email'>('messenger');
  const [language, setLanguage] = useState('English');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [icpScore, setIcpScore] = useState<number | null>(null);
  const [icpTier, setIcpTier] = useState<'HIGH' | 'MEDIUM' | 'LOW' | null>(null);
  const [reason, setReason] = useState('');
  const [matchedProducts, setMatchedProducts] = useState<string[]>([]);
  const [variants, setVariants] = useState<IcebreakerVariant[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [editedMessage, setEditedMessage] = useState('');
  const [editedSubject, setEditedSubject] = useState('');
  const [copied, setCopied] = useState(false);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [sendFeedback, setSendFeedback] = useState<string | null>(null);

  const meta = parseMeta(lead?.socialLinks);

  const generate = async (
    targetLead: LeadItem,
    targetChannel: 'messenger' | 'whatsapp' | 'email',
    targetLang: string
  ) => {
    setLoading(true);
    setError(null);
    setSendFeedback(null);
    try {
      const res = await fetch('/api/leads/icebreaker', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          leadId: targetLead.id,
          companyName: targetLead.companyName,
          industry: targetLead.industry,
          region: targetLead.region,
          bio: targetLead.notes || meta.recentContext,
          website: targetLead.website,
          email: targetLead.email,
          phone: targetLead.phone,
          channel: targetChannel,
          language: targetLang,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate icebreaker');

      setIcpScore(data.icpScore);
      setIcpTier(data.icpTier);
      setReason(data.qualificationReason || '');
      setMatchedProducts(data.matchedProducts || []);
      setVariants(data.variants || []);
      setActiveIdx(0);
      if (data.variants?.[0]) {
        setEditedMessage(data.variants[0].message || '');
        setEditedSubject(data.variants[0].subject || `Factory Direct Thermal Insulation Inquiry for ${targetLead.companyName}`);
      }
      if (onSent) onSent();
    } catch (e: any) {
      setError(e.message || 'AI 生成失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!lead) return;
    const m = parseMeta(lead.socialLinks);
    const defaultChannel: 'messenger' | 'whatsapp' | 'email' = m.facebook
      ? 'messenger'
      : lead.email
        ? 'email'
        : 'whatsapp';
    setChannel(defaultChannel);
    generate(lead, defaultChannel, language);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lead?.id]);

  if (!lead) return null;

  const handleSelectVariant = (idx: number) => {
    setActiveIdx(idx);
    const v = variants[idx];
    if (v) {
      setEditedMessage(v.message || '');
      if (v.subject) setEditedSubject(v.subject);
    }
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(editedMessage);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleOpenMessenger = async () => {
    await navigator.clipboard.writeText(editedMessage);
    setCopied(true);
    const targetUrl = meta.messenger || meta.facebook || 'https://www.facebook.com/messages';
    window.open(targetUrl, '_blank', 'noopener,noreferrer');
    setSendFeedback('话术已复制到剪贴板并打开 Messenger / Facebook 主页，直接粘贴回车发送即可。');
  };

  const rawPhoneDigits = (meta.whatsapp || lead.phone || '').replace(/\D/g, '');
  const handleOpenWhatsApp = () => {
    const encoded = encodeURIComponent(editedMessage);
    const url = rawPhoneDigits
      ? `https://wa.me/${rawPhoneDigits}?text=${encoded}`
      : `https://api.whatsapp.com/send?text=${encoded}`;
    window.open(url, '_blank', 'noopener,noreferrer');
    setSendFeedback('已拉起 WhatsApp 预填破冰对话窗口。');
  };

  const handleSendDirectEmail = async () => {
    if (!lead.email) return;
    setSendingEmail(true);
    setSendFeedback(null);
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
          subject: editedSubject || `ArmorTherm Thermal Insulation Supply for ${lead.companyName}`,
          templateHtml: htmlBody,
          campaignTitle: `AI Icebreaker - ${lead.companyName}`,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || '发送失败');
      setSendFeedback(`邮件已成功发送至 ${lead.email}！`);
      if (onSent) onSent();
    } catch (e: any) {
      setSendFeedback(`发送失败：${e.message}`);
    } finally {
      setSendingEmail(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-surface border border-rule rounded w-full max-w-3xl shadow-2xl overflow-hidden my-6 text-xs">
        {/* Header */}
        <div className="px-6 py-4 bg-stonebg border-b border-rule flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-terracotta flex-shrink-0" />
              <h3 className="font-display text-base font-bold text-ink truncate">
                AI 破冰话术与意向评估 — {lead.companyName}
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

        <div className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          {/* Controls: Channel + Language + Regenerate */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-rule">
            <div className="flex items-center gap-1.5">
              {(['messenger', 'whatsapp', 'email'] as const).map((ch) => (
                <button
                  key={ch}
                  type="button"
                  onClick={() => {
                    setChannel(ch);
                    generate(lead, ch, language);
                  }}
                  className={`px-3 py-1.5 rounded text-xs font-semibold border transition ${
                    channel === ch
                      ? 'bg-terracotta text-white border-terracotta'
                      : 'bg-surface text-ink border-rule hover:border-ink'
                  }`}
                >
                  {ch === 'messenger' ? 'Messenger / FB' : ch === 'whatsapp' ? 'WhatsApp' : 'Email 开发信'}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <select
                value={language}
                onChange={(e) => {
                  const nextLang = e.target.value;
                  setLanguage(nextLang);
                  generate(lead, channel, nextLang);
                }}
                className="px-2.5 py-1.5 text-xs rounded border border-rule bg-surface text-ink"
              >
                <option value="English">English</option>
                <option value="Spanish">Español (西语)</option>
                <option value="Arabic">العربية (阿语)</option>
                <option value="German">Deutsch (德语)</option>
                <option value="French">Français (法语)</option>
                <option value="Chinese">中文</option>
              </select>

              <button
                type="button"
                disabled={loading}
                onClick={() => generate(lead, channel, language)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-ink text-white text-xs font-semibold hover:bg-stone-800 disabled:opacity-50 transition"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                重新生成
              </button>
            </div>
          </div>

          {/* ICP Qualification Banner */}
          {icpScore !== null && (
            <div className="p-4 bg-stonebg border border-rule rounded flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Target className="w-4 h-4 text-terracotta" />
                  <span className="font-mono text-xs font-bold text-ink">
                    ICP 意向分：{icpScore} / 100
                  </span>
                  <span
                    className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded border ${
                      icpTier === 'HIGH'
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : icpTier === 'MEDIUM'
                          ? 'bg-amber-50 text-amber-800 border-amber-200'
                          : 'bg-wash text-graphite border-rule'
                    }`}
                  >
                    {icpTier === 'HIGH' ? '高意向重点跟进' : icpTier === 'MEDIUM' ? '中意向潜客' : '待验证'}
                  </span>
                </div>
                <p className="text-xs text-graphite">{reason}</p>
              </div>
              {matchedProducts.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {matchedProducts.map((prod) => (
                    <span
                      key={prod}
                      className="font-mono text-[10px] px-2 py-0.5 rounded bg-surface border border-rule text-ink"
                    >
                      {prod}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {error && (
            <div className="p-3 rounded bg-red-50 border border-red-200 text-red-700 text-xs">
              {error}
            </div>
          )}

          {loading ? (
            <div className="py-10 text-center text-graphite space-y-2">
              <RefreshCw className="w-5 h-5 animate-spin mx-auto text-terracotta" />
              <div>AI 正在分析客户主页行业背景并生成 3 套破冰话术...</div>
            </div>
          ) : (
            <>
              {/* 3 Angle Tabs */}
              {variants.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {variants.map((v, idx) => (
                    <button
                      key={`${v.angle}-${idx}`}
                      type="button"
                      onClick={() => handleSelectVariant(idx)}
                      className={`p-3 rounded border text-left transition ${
                        activeIdx === idx
                          ? 'bg-terracotta-wash border-terracotta text-ink'
                          : 'bg-surface border-rule text-graphite hover:border-ink/50'
                      }`}
                    >
                      <div className="font-mono text-[10px] uppercase font-bold text-terracotta">
                        方案 {idx + 1} · {v.angle}
                      </div>
                      <div className="font-semibold text-xs text-ink mt-0.5 line-clamp-1">
                        {v.label}
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {channel === 'email' && (
                <div>
                  <label className="block font-semibold text-ink mb-1">邮件主题（可直接微调）</label>
                  <input
                    type="text"
                    value={editedSubject}
                    onChange={(e) => setEditedSubject(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded border border-rule bg-surface text-ink"
                  />
                </div>
              )}

              <div>
                <label className="block font-semibold text-ink mb-1">
                  破冰正文（支持直接编辑后发送）
                </label>
                <textarea
                  rows={6}
                  value={editedMessage}
                  onChange={(e) => setEditedMessage(e.target.value)}
                  className="w-full p-3 text-xs leading-relaxed rounded border border-rule bg-surface text-ink"
                />
              </div>

              {sendFeedback && (
                <div className="p-3 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs">
                  {sendFeedback}
                </div>
              )}

              {/* Multi-channel Action Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-rule">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-surface border border-rule hover:border-ink text-ink font-semibold transition"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? '已复制话术' : '复制话术'}
                </button>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleOpenMessenger}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-surface border border-rule hover:border-ink text-ink font-semibold transition"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-terracotta" />
                    复制并打开 Messenger
                  </button>

                  <button
                    type="button"
                    onClick={handleOpenWhatsApp}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-emerald-700 hover:bg-emerald-800 text-white keep-white font-semibold transition"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    打开 WhatsApp 破冰
                  </button>

                  {lead.email && (
                    <button
                      type="button"
                      disabled={sendingEmail}
                      onClick={handleSendDirectEmail}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-terracotta hover:bg-terracotta-hover text-white font-semibold disabled:opacity-50 transition"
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
            </>
          )}
        </div>
      </div>
    </div>
  );
}
