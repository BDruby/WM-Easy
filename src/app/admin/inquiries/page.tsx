'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Inbox,
  Trash2,
  Mail,
  Phone,
  Building,
  Globe,
  Clock,
  X,
  MessageSquare,
  CheckCircle2,
  RefreshCw,
  Send,
  Radar,
  MessageCircle,
  ExternalLink,
  UserPlus,
} from 'lucide-react';

interface Inquiry {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  country: string | null;
  company: string | null;
  message: string;
  productName: string | null;
  product?: { name: string } | null;
  status: string;
  isRead: boolean;
  notes: string | null;
  createdAt: string;
}

const STATUS_OPTIONS = [
  { value: '', label: '全部询盘' },
  { value: 'NEW', label: '新询盘' },
  { value: 'CONTACTED', label: '跟进中' },
  { value: 'QUOTED', label: '已报价' },
  { value: 'CLOSED', label: '已归档' },
];

const STATUS_BADGE: Record<string, { label: string; cls: string }> = {
  NEW: { label: '新询盘', cls: 'bg-terracotta-wash text-terracotta border-terracotta-border' },
  CONTACTED: { label: '跟进中', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  QUOTED: { label: '已报价', cls: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  CLOSED: { label: '已归档', cls: 'bg-wash text-graphite border-rule' },
};

function extractFbUrlFromText(text?: string | null): string | null {
  if (!text) return null;
  const m = text.match(/https?:\/\/(?:www\.|m\.)?(?:facebook\.com|fb\.com|m\.me)\/[^\s|]+/i);
  return m ? m[0] : null;
}

function isRealEmail(email?: string | null): boolean {
  if (!email) return false;
  const clean = email.trim().toLowerCase();
  return (
    clean.includes('@') &&
    !clean.endsWith('@fb-prospect.local') &&
    !clean.endsWith('@placeholder.local')
  );
}

export default function AdminInquiriesPage() {
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [selectedInquiry, setSelectedInquiry] = useState<Inquiry | null>(null);
  const [notes, setNotes] = useState('');
  const [updating, setUpdating] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [syncingLead, setSyncingLead] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  const fetchInquiries = useCallback(async () => {
    setLoading(true);
    try {
      const url = filterStatus ? `/api/inquiries?status=${filterStatus}` : '/api/inquiries';
      const res = await fetch(url);
      const data = await res.json();
      if (data?.inquiries) {
        setInquiries(data.inquiries);
      }
    } catch (error) {
      console.error('加载询盘失败:', error);
    } finally {
      setLoading(false);
    }
  }, [filterStatus]);

  useEffect(() => {
    fetchInquiries();
  }, [fetchInquiries]);

  const handleSelectInquiry = async (inq: Inquiry) => {
    setSelectedInquiry(inq);
    setNotes(inq.notes || '');
    setSavedNotice(false);
    setSyncNotice(null);

    if (!inq.isRead) {
      try {
        await fetch(`/api/inquiries/${inq.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ isRead: true }),
        });
        setInquiries((prev) =>
          prev.map((item) => (item.id === inq.id ? { ...item, isRead: true } : item))
        );
      } catch {
        // Ignore read mark failure
      }
    }
  };

  const handleStatusChange = async (id: string, newStatus: string) => {
    try {
      await fetch(`/api/inquiries/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus, isRead: true }),
      });
      fetchInquiries();
      if (selectedInquiry && selectedInquiry.id === id) {
        setSelectedInquiry({ ...selectedInquiry, status: newStatus, isRead: true });
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleSaveNotes = async () => {
    if (!selectedInquiry) return;
    setUpdating(true);
    setSavedNotice(false);
    try {
      await fetch(`/api/inquiries/${selectedInquiry.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes }),
      });
      setSelectedInquiry({ ...selectedInquiry, notes });
      setSavedNotice(true);
      fetchInquiries();
    } catch (e) {
      console.error(e);
    } finally {
      setUpdating(false);
    }
  };

  const handleSyncToLeadsPool = async () => {
    if (!selectedInquiry) return;
    setSyncingLead(true);
    setSyncNotice(null);
    try {
      const fbUrl =
        extractFbUrlFromText(selectedInquiry.notes) ||
        extractFbUrlFromText(selectedInquiry.message);
      const res = await fetch('/api/leads/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyName: selectedInquiry.company || selectedInquiry.name,
          industry: selectedInquiry.productName || selectedInquiry.product?.name || 'CRM Inquiry Client',
          region: selectedInquiry.country || 'Global',
          email: isRealEmail(selectedInquiry.email) ? selectedInquiry.email : undefined,
          phone: selectedInquiry.phone || undefined,
          facebookUrl: fbUrl || undefined,
          bio: `由询盘 CRM 同步 | 客户: ${selectedInquiry.name} | 需求: ${selectedInquiry.message.slice(0, 180)}`,
          source: 'CRM_SYNC',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || '同步失败');
      setSyncNotice('已同步至「潜客雷达与 EDM 培育库」，后续可在潜客中心直接复用破冰模板或参与 EDM 唤醒。');
    } catch (err: any) {
      setSyncNotice(`同步失败：${err.message}`);
    } finally {
      setSyncingLead(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('确认永久删除该条海外询盘记录吗？')) return;
    try {
      await fetch(`/api/inquiries/${id}`, { method: 'DELETE' });
      fetchInquiries();
      if (selectedInquiry?.id === id) setSelectedInquiry(null);
    } catch (e) {
      console.error(e);
    }
  };

  const selectedFbUrl = selectedInquiry
    ? extractFbUrlFromText(selectedInquiry.notes) ||
      extractFbUrlFromText(selectedInquiry.message)
    : null;
  const selectedPhoneDigits = (selectedInquiry?.phone || '').replace(/\D/g, '');
  const selectedProductLabel =
    selectedInquiry?.productName || selectedInquiry?.product?.name || 'Thermal Insulation';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink tracking-tight">
            海外询盘与寄样管理 (CRM)
          </h1>
          <p className="text-xs text-graphite mt-1">
            承接官网 RFQ、FB 投流表单及潜客雷达转入的高意向客户，维护报价寄样阶段并无缝衔接 EDM 复购培育。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <Link
            href="/admin/leads"
            className="px-3 py-2 bg-surface hover:bg-wash border border-rule rounded text-xs font-semibold text-ink inline-flex items-center gap-1.5 transition"
          >
            <Radar className="w-3.5 h-3.5 text-terracotta" />
            潜客雷达
          </Link>
          <Link
            href="/admin/email-marketing?group=INQUIRY_CLIENTS"
            className="px-3.5 py-2 bg-terracotta-wash hover:bg-terracotta hover:text-white border border-terracotta-border rounded text-xs font-semibold text-ink inline-flex items-center gap-1.5 transition"
          >
            <Send className="w-3.5 h-3.5" />
            向 CRM 客户群发 EDM 唤醒
          </Link>
          <button
            type="button"
            onClick={fetchInquiries}
            className="px-3 py-2 bg-surface hover:bg-wash border border-rule rounded text-xs font-semibold text-ink inline-flex items-center gap-1.5 transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-terracotta ${loading ? 'animate-spin' : ''}`} />
            <span>刷新</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2">
        {STATUS_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            type="button"
            onClick={() => setFilterStatus(opt.value)}
            className={`px-3.5 py-1.5 rounded text-xs font-semibold border transition ${
              filterStatus === opt.value
                ? 'bg-terracotta text-white border-terracotta'
                : 'bg-surface text-ink border-rule hover:border-ink'
            }`}
          >
            {opt.label}
          </button>
        ))}
        <span className="ml-auto font-mono text-xs text-graphite">
          共 {inquiries.length} 条记录
        </span>
      </div>

      {/* Main Split View: List Table + Detail Drawer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div
          className={`${
            selectedInquiry ? 'lg:col-span-7' : 'lg:col-span-12'
          } bg-surface border border-rule rounded overflow-hidden`}
        >
          {loading ? (
            <div className="py-16 text-center text-xs text-graphite">正在加载海外询盘数据...</div>
          ) : inquiries.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <Inbox className="w-8 h-8 text-graphite/50 mx-auto" />
              <p className="text-sm font-semibold text-ink">当前分类下暂无询盘</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[580px]">
                <thead>
                  <tr className="bg-wash border-b border-rule text-[11px] font-bold text-ink">
                    <th className="py-3 px-4">买家信息</th>
                    <th className="py-3 px-4">意向产品与摘要</th>
                    <th className="py-3 px-4">阶段</th>
                    <th className="py-3 px-4">时间</th>
                    <th className="py-3 px-4 text-right">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-rule text-xs">
                  {inquiries.map((inq) => {
                    const badge = STATUS_BADGE[inq.status] || {
                      label: inq.status,
                      cls: 'bg-wash text-graphite border-rule',
                    };
                    const isSelected = selectedInquiry?.id === inq.id;
                    const fromRadar = Boolean(inq.notes?.includes('LeadID:'));
                    return (
                      <tr
                        key={inq.id}
                        onClick={() => handleSelectInquiry(inq)}
                        className={`cursor-pointer transition ${
                          isSelected ? 'bg-terracotta-wash/70' : 'hover:bg-stonebg/70'
                        }`}
                      >
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {!inq.isRead && (
                              <span className="w-2 h-2 rounded-full bg-terracotta flex-shrink-0" />
                            )}
                            <span className="font-bold text-ink">{inq.name}</span>
                            {fromRadar && (
                              <span className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 font-mono text-[9px] font-bold">
                                雷达转入
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-graphite mt-0.5 truncate max-w-[190px]">
                            {inq.company || inq.email}
                            {inq.country ? ` · ${inq.country}` : ''}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 max-w-xs">
                          <div className="font-semibold text-ink truncate">
                            {inq.productName || inq.product?.name || '通用咨询'}
                          </div>
                          <div className="text-[11px] text-graphite truncate mt-0.5">
                            {inq.message}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span
                            className={`inline-block text-[11px] font-semibold px-2 py-0.5 rounded border ${badge.cls}`}
                          >
                            {badge.label}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-mono text-[11px] text-graphite whitespace-nowrap">
                          {new Date(inq.createdAt).toLocaleDateString('zh-CN')}
                        </td>
                        <td
                          className="py-3.5 px-4 text-right whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => handleDelete(inq.id)}
                            className="p-1.5 text-graphite hover:text-red-700 hover:bg-red-50 rounded transition"
                            title="删除询盘"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right Detail Panel */}
        {selectedInquiry && (
          <div className="lg:col-span-5 bg-surface border border-rule rounded overflow-hidden sticky top-20">
            <div className="px-5 py-4 bg-wash border-b border-rule flex items-center justify-between">
              <div>
                <h2 className="font-display text-sm font-bold text-ink">
                  {selectedInquiry.name}
                </h2>
                <div className="font-mono text-[11px] text-graphite mt-0.5 flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {new Date(selectedInquiry.createdAt).toLocaleString('zh-CN')}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedInquiry(null)}
                className="p-1.5 text-graphite hover:text-ink border border-rule rounded bg-surface"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-5 text-xs">
              {/* Contact Meta Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 bg-stonebg border border-rule rounded">
                <div className="flex items-center gap-2 text-ink truncate">
                  <Mail className="w-3.5 h-3.5 text-terracotta flex-shrink-0" />
                  {isRealEmail(selectedInquiry.email) ? (
                    <a
                      href={`mailto:${selectedInquiry.email}`}
                      className="hover:text-terracotta hover:underline truncate font-mono"
                    >
                      {selectedInquiry.email}
                    </a>
                  ) : (
                    <span className="text-graphite font-mono truncate">暂未获取真实邮箱</span>
                  )}
                </div>
                <div className="flex items-center gap-2 text-ink">
                  <Phone className="w-3.5 h-3.5 text-terracotta flex-shrink-0" />
                  <span className="font-mono">{selectedInquiry.phone || '未填写电话'}</span>
                </div>
                <div className="flex items-center gap-2 text-ink">
                  <Building className="w-3.5 h-3.5 text-terracotta flex-shrink-0" />
                  <span className="truncate">{selectedInquiry.company || '未填写公司'}</span>
                </div>
                <div className="flex items-center gap-2 text-ink">
                  <Globe className="w-3.5 h-3.5 text-terracotta flex-shrink-0" />
                  <span>{selectedInquiry.country || '未指定国家'}</span>
                </div>
              </div>

              {/* Multi-Channel Follow-Up Quick Actions */}
              <div className="space-y-2">
                <div className="font-semibold text-graphite">多渠道一键跟进与协同</div>
                <div className="flex flex-wrap gap-2">
                  {selectedPhoneDigits && (
                    <a
                      href={`https://wa.me/${selectedPhoneDigits}?text=${encodeURIComponent(
                        `Hi ${selectedInquiry.name}, this is ArmorTherm Insulation Factory following up on your inquiry regarding ${selectedProductLabel}. Would you like our latest FOB/CIF quote or free sample box?`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-700 text-white font-semibold inline-flex items-center gap-1.5 transition"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      WhatsApp 跟进
                      <ExternalLink className="w-3 h-3 opacity-80" />
                    </a>
                  )}
                  {selectedFbUrl && (
                    <a
                      href={selectedFbUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded bg-blue-600 hover:bg-blue-700 text-white font-semibold inline-flex items-center gap-1.5 transition"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      直达 FB / 私信
                      <ExternalLink className="w-3 h-3 opacity-80" />
                    </a>
                  )}
                  {isRealEmail(selectedInquiry.email) && (
                    <a
                      href={`mailto:${selectedInquiry.email}?subject=${encodeURIComponent(
                        `Re: Your Inquiry for ${selectedProductLabel} — ArmorTherm Factory Quote`
                      )}`}
                      className="px-3 py-1.5 rounded bg-surface hover:bg-wash border border-rule text-ink font-semibold inline-flex items-center gap-1.5 transition"
                    >
                      <Mail className="w-3.5 h-3.5 text-terracotta" />
                      发邮件回复
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={handleSyncToLeadsPool}
                    disabled={syncingLead}
                    className="px-3 py-1.5 rounded bg-stonebg hover:bg-wash border border-rule text-ink font-semibold inline-flex items-center gap-1.5 transition disabled:opacity-50"
                  >
                    <UserPlus className="w-3.5 h-3.5 text-terracotta" />
                    {syncingLead ? '同步中...' : '同步至潜客雷达'}
                  </button>
                </div>
                {syncNotice && (
                  <div className="p-2.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-900 text-[11px] font-medium">
                    {syncNotice}
                  </div>
                )}
              </div>

              {/* Requested Product & Message */}
              <div className="space-y-2">
                <div className="font-semibold text-graphite">意向产品与需求原文</div>
                <div className="p-4 bg-stonebg border border-rule rounded space-y-2">
                  <div className="font-bold text-ink">
                    {selectedInquiry.productName || selectedInquiry.product?.name || '通用外贸询盘'}
                  </div>
                  <p className="text-ink whitespace-pre-wrap leading-relaxed">
                    {selectedInquiry.message}
                  </p>
                </div>
              </div>

              {/* Stage Selector */}
              <div className="space-y-2">
                <label className="block font-semibold text-graphite">商机跟进阶段</label>
                <div className="grid grid-cols-4 gap-1.5">
                  {(['NEW', 'CONTACTED', 'QUOTED', 'CLOSED'] as const).map((st) => {
                    const info = STATUS_BADGE[st];
                    const active = selectedInquiry.status === st;
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => handleStatusChange(selectedInquiry.id, st)}
                        className={`py-2 px-2 rounded text-[11px] font-semibold border transition ${
                          active
                            ? 'bg-terracotta text-white border-terracotta'
                            : 'bg-surface text-ink border-rule hover:border-ink'
                        }`}
                      >
                        {info.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Internal Follow-Up Notes */}
              <div className="space-y-2">
                <label className="flex items-center gap-1.5 font-semibold text-graphite">
                  <MessageSquare className="w-3.5 h-3.5 text-terracotta" />
                  <span>内部跟进备注（报价单号 / 寄样快递单号 / 验厂记录）</span>
                </label>
                <textarea
                  rows={4}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="记录沟通进展、FOB/CIF 报价详情、DHL 寄样单号等..."
                  className="w-full bg-surface border border-rule rounded p-3 text-xs text-ink focus:outline-none focus:border-terracotta resize-none"
                />
                <div className="flex items-center justify-between pt-1">
                  {savedNotice ? (
                    <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      备注已保存
                    </span>
                  ) : (
                    <span className="text-[11px] text-graphite">仅内部管理员可见</span>
                  )}
                  <button
                    type="button"
                    onClick={handleSaveNotes}
                    disabled={updating}
                    className="px-4 py-2 bg-terracotta hover:bg-terracotta-hover text-white font-semibold rounded text-xs transition disabled:opacity-50"
                  >
                    {updating ? '保存中...' : '保存跟进备注'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
