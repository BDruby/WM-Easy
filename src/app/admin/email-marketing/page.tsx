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
          <h1 className="text-2xl font-extrabold text-white tracking-tight">
            Email Marketing & EDM Dispatcher
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Broadcast technical newsletters, product updates, and promotional campaigns to subscribers and inquiry leads.
          </p>
        </div>

        <button
          onClick={handleTestSmtp}
          disabled={testingSmtp}
          className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold border border-slate-700 transition flex items-center gap-1.5 disabled:opacity-50"
        >
          <Mail className="w-4 h-4 text-brand-teal" />
          {testingSmtp ? 'Testing SMTP Connection...' : 'Test SMTP Connection'}
        </button>
      </div>

      {smtpResult && (
        <div className={`p-4 rounded-xl text-xs flex items-center gap-2 border ${
          smtpResult.success
            ? 'bg-emerald-950/40 border-emerald-800/50 text-emerald-300'
            : 'bg-red-950/40 border-red-800/50 text-red-300'
        }`}>
          {smtpResult.success ? <CheckCircle2 className="w-4 h-4 flex-shrink-0" /> : <AlertCircle className="w-4 h-4 flex-shrink-0" />}
          <span>{smtpResult.message}</span>
        </div>
      )}

      {/* Campaign Broadcaster */}
      <div className="glass-panel p-6 sm:p-8 rounded-2xl border border-slate-800 space-y-6">
        <h2 className="text-lg font-bold text-white flex items-center gap-2 border-b border-slate-800 pb-3">
          <Send className="w-5 h-5 text-brand-accent" />
          Compose & Broadcast New EDM Campaign
        </h2>

        {campaignMsg && (
          <div className="p-3 bg-brand-500/20 border border-brand-500/40 rounded-xl text-xs text-brand-teal font-medium">
            {campaignMsg}
          </div>
        )}

        <form onSubmit={handleSendCampaign} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Campaign Internal Title *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Aug 2026 Aerogel Product Launch"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Email Subject Line *</label>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g. New Aerogel Blankets: Reduce Heat Loss by 90% in Steam Lines"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Target Recipient Group</label>
              <select
                value={recipientGroup}
                onChange={(e) => setRecipientGroup(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white"
              >
                <option value="ALL">All Contacts (Subscribers + Inquiry Leads)</option>
                <option value="SUBSCRIBERS">Newsletter Subscribers Only ({subscribers.length})</option>
                <option value="INQUIRY_CLIENTS">Prospective RFQ Buyers Only</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Email Body (HTML format)</label>
            <textarea
              rows={8}
              required
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-white font-mono"
            />
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={sendingCampaign}
              className="px-6 py-3 bg-gradient-to-r from-brand-accent to-orange-600 hover:from-orange-500 hover:to-orange-700 text-white font-bold rounded-xl text-xs transition shadow-lg shadow-orange-500/25 active:scale-95 disabled:opacity-50 flex items-center gap-2 glow-accent"
            >
              <Send className="w-4 h-4" />
              {sendingCampaign ? 'Dispatching Emails...' : 'Send Campaign Now'}
            </button>
          </div>
        </form>
      </div>

      {/* Past Campaigns List */}
      <div className="glass-panel rounded-2xl border border-slate-800 overflow-hidden">
        <div className="p-6 border-b border-slate-800">
          <h2 className="text-lg font-bold text-white">Campaign History</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/60 text-slate-400">
                <th className="py-3 px-4 font-semibold">Title & Subject</th>
                <th className="py-3 px-4 font-semibold">Target Group</th>
                <th className="py-3 px-4 font-semibold">Sent Count</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold">Date Sent</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {campaigns.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500">
                    No campaigns broadcast yet.
                  </td>
                </tr>
              ) : (
                campaigns.map((camp) => (
                  <tr key={camp.id} className="hover:bg-slate-900/50 transition">
                    <td className="py-3.5 px-4">
                      <span className="font-bold text-white block">{camp.title}</span>
                      <span className="text-[11px] text-slate-400">{camp.subject}</span>
                    </td>
                    <td className="py-3.5 px-4 font-medium text-brand-teal">
                      {camp.recipientGroup}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-emerald-400">
                      {camp.sentCount} emails sent
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        camp.status === 'SENT' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-800 text-slate-300'
                      }`}>
                        {camp.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-400 font-mono">
                      {camp.sentAt ? new Date(camp.sentAt).toLocaleString() : 'N/A'}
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
