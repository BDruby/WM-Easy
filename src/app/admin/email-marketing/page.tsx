'use client';

import React, { useState, useEffect } from 'react';
import {
  Mail,
  Send,
  Users,
  CheckCircle2,
  AlertCircle,
  Clock,
  Sparkles,
  Inbox
} from 'lucide-react';

export default function AdminEmailMarketingPage() {
  const [subscribers, setSubscribers] = useState<any[]>([]);
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Test SMTP state
  const [testingSmtp, setTestingSmtp] = useState(false);
  const [smtpResult, setSmtpResult] = useState<{ success: boolean; message: string } | null>(null);

  // New campaign state
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [content, setContent] = useState(`<h2>ArmorTherm Technical Update & New Product Release</h2>
<p>Dear Valued Partner,</p>
<p>We are pleased to introduce our latest high-performance <strong>Silica Aerogel Thermal Insulation Blankets</strong> and custom-tailored removable valve jackets.</p>
<p>Key Benefits:</p>
<ul>
  <li>Continuous service up to 1000°C (1832°F)</li>
  <li>Thermal conductivity as low as 0.018 W/m·K</li>
  <li>Up to 90% energy loss reduction with ASTM C1129 verification</li>
</ul>
<p>Contact our engineering desk today to request sample testing kits or customized CAD quotations.</p>
<p>Best regards,<br>ArmorTherm Technical Sales Team</p>`);
  const [recipientGroup, setRecipientGroup] = useState('ALL');
  const [sendingCampaign, setSendingCampaign] = useState(false);
  const [campaignMsg, setCampaignMsg] = useState('');

  const loadData = async () => {
    try {
      const [subRes, campRes] = await Promise.all([
        fetch('/api/subscribers'),
        fetch('/api/mail/campaigns'),
      ]);
      const subData = await subRes.json();
      const campData = await campRes.json();
      if (subData?.subscribers) setSubscribers(subData.subscribers);
      if (campData?.campaigns) setCampaigns(campData.campaigns);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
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

      setCampaignMsg(data.message || 'Campaign broadcast initiated!');
      setTitle('');
      setSubject('');
      loadData();
    } catch (err: any) {
      setCampaignMsg(`Error: ${err.message}`);
    } finally {
      setSendingCampaign(false);
    }
  };

  return (
    <div className="space-y-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink tracking-tight">
            邮件营销与 EDM 群发中心
          </h1>
          <p className="text-xs text-graphite mt-1">
            向官网订阅买家及历史询盘客户定向发送产品目录更新、技术白皮书及外贸促销邮件。
          </p>
        </div>

        <button
          onClick={handleTestSmtp}
          disabled={testingSmtp}
          className="px-4 py-2 bg-surface hover:bg-wash text-ink rounded text-xs font-semibold border border-rule transition flex items-center gap-1.5 disabled:opacity-50"
        >
          <Mail className="w-4 h-4 text-terracotta" />
          {testingSmtp ? '正在检测 SMTP 通道...' : '测试 SMTP 发信连接'}
        </button>
      </div>

      {smtpResult && (
        <div className={`p-4 rounded text-xs flex items-center gap-2 border ${
          smtpResult.success
            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
            : 'bg-red-50 border-red-200 text-red-700'
        }`}>
          {smtpResult.success ? <CheckCircle2 className="w-4 h-4 flex-shrink-0" /> : <AlertCircle className="w-4 h-4 flex-shrink-0" />}
          <span>{smtpResult.message}</span>
        </div>
      )}

      {/* Campaign Broadcaster */}
      <div className="glass-panel p-6 sm:p-8 space-y-6">
        <h2 className="font-display text-base font-bold text-ink flex items-center gap-2 border-b border-rule pb-3">
          <Send className="w-4 h-4 text-terracotta" />
          新建并群发 EDM 营销邮件
        </h2>

        {campaignMsg && (
          <div className="p-3 bg-terracotta-wash border border-terracotta-border rounded text-xs text-terracotta font-medium">
            {campaignMsg}
          </div>
        )}

        <form onSubmit={handleSendCampaign} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-ink font-semibold mb-1">任务内部名称 *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="例如：2026 年 Q4 玻璃棉与橡塑新品推广"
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

            <div>
              <label className="block text-ink font-semibold mb-1">目标收件人分组</label>
              <select
                value={recipientGroup}
                onChange={(e) => setRecipientGroup(e.target.value)}
                className="w-full px-3.5 py-2.5"
              >
                <option value="ALL">全部联系人（订阅买家 + 询盘客户）</option>
                <option value="SUBSCRIBERS">仅邮件订阅买家（{subscribers.length} 人）</option>
                <option value="INQUIRY_CLIENTS">仅历史 RFQ 询盘买家</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-ink font-semibold mb-1">邮件正文（支持 HTML 格式）</label>
            <textarea
              rows={8}
              required
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="w-full p-3 font-mono"
            />
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={sendingCampaign}
              className="px-6 py-3 bg-terracotta hover:bg-terracotta-hover text-white font-semibold rounded text-xs transition disabled:opacity-50 flex items-center gap-2"
            >
              <Send className="w-4 h-4" />
              {sendingCampaign ? '正在批量发送邮件...' : '立即发送群发任务'}
            </button>
          </div>
        </form>
      </div>

      {/* Past Campaigns List */}
      <div className="glass-panel overflow-hidden">
        <div className="px-6 py-4 bg-wash border-b border-rule">
          <h2 className="font-display text-sm font-bold text-ink">历史群发记录</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-rule bg-stonebg text-graphite">
                <th className="py-3 px-4 font-semibold">任务名称与邮件主题</th>
                <th className="py-3 px-4 font-semibold">收件人分组</th>
                <th className="py-3 px-4 font-semibold">已发送数量</th>
                <th className="py-3 px-4 font-semibold">状态</th>
                <th className="py-3 px-4 font-semibold">发送时间</th>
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
                      {camp.recipientGroup}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-emerald-700">
                      {camp.sentCount} 封
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`px-2 py-0.5 rounded text-[11px] font-semibold border ${
                        camp.status === 'SENT' ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-wash text-graphite border-rule'
                      }`}>
                        {camp.status === 'SENT' ? '已发送' : camp.status}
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
