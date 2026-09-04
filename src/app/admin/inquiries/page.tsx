'use client';

import React, { useState, useEffect } from 'react';
import {
  Inbox,
  Search,
  Filter,
  Trash2,
  Edit,
  Mail,
  Phone,
  Building,
  Globe,
  CheckCircle2,
  Clock,
  X,
  MessageSquare,
  Send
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

export default function AdminInquiriesPage() {
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [selectedInquiry, setSelectedInquiry] = useState<Inquiry | null>(null);
  const [notes, setNotes] = useState('');
  const [updating, setUpdating] = useState(false);

  const fetchInquiries = async () => {
    setLoading(true);
    try {
      const url = filterStatus ? `/api/inquiries?status=${filterStatus}` : '/api/inquiries';
      const res = await fetch(url);
      const data = await res.json();
      if (data?.inquiries) {
        setInquiries(data.inquiries);
      }
    } catch (error) {
      console.error('Failed to load inquiries:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInquiries();
  }, [filterStatus]);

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
    try {
      await fetch(`/api/inquiries/${selectedInquiry.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes }),
      });
      setSelectedInquiry({ ...selectedInquiry, notes });
      fetchInquiries();
    } catch (e) {
      console.error(e);
    } finally {
      setUpdating(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this inquiry?')) return;
    try {
      await fetch(`/api/inquiries/${id}`, { method: 'DELETE' });
      fetchInquiries();
      if (selectedInquiry?.id === id) setSelectedInquiry(null);
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">
            Inquiries & RFQ Management
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Track foreign buyer quote requests, change sales stages, and record internal follow-up notes.
          </p>
        </div>

        {/* Status Filter */}
        <div className="flex items-center gap-2">
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="bg-slate-900 border border-slate-700 text-slate-200 text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-brand-accent"
          >
            <option value="">All Statuses</option>
            <option value="NEW">NEW (Unprocessed)</option>
            <option value="CONTACTED">CONTACTED</option>
            <option value="QUOTED">QUOTED (Quotation Sent)</option>
            <option value="CLOSED">CLOSED (Deal Signed)</option>
          </select>
        </div>
      </div>

      {/* Inquiries Table */}
      <div className="glass-panel rounded-2xl border border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/60 text-slate-400">
                <th className="py-3 px-4 font-semibold">Client Name</th>
                <th className="py-3 px-4 font-semibold">Contact Email</th>
                <th className="py-3 px-4 font-semibold">Company / Country</th>
                <th className="py-3 px-4 font-semibold">Product Requested</th>
                <th className="py-3 px-4 font-semibold">Status Stage</th>
                <th className="py-3 px-4 font-semibold">Date</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    Loading inquiries...
                  </td>
                </tr>
              ) : inquiries.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    No inquiries match the current filter.
                  </td>
                </tr>
              ) : (
                inquiries.map((inq) => (
                  <tr
                    key={inq.id}
                    onClick={() => {
                      setSelectedInquiry(inq);
                      setNotes(inq.notes || '');
                    }}
                    className={`hover:bg-slate-900/60 transition cursor-pointer ${
                      !inq.isRead ? 'bg-brand-500/5 font-semibold' : ''
                    }`}
                  >
                    <td className="py-3.5 px-4 font-bold text-white flex items-center gap-2">
                      {!inq.isRead && <span className="w-2 h-2 rounded-full bg-brand-accent animate-pulse" />}
                      {inq.name}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-brand-teal">
                      {inq.email}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="block font-medium text-white">{inq.company || 'N/A'}</span>
                      <span className="text-[11px] text-slate-400">{inq.country || 'Global'}</span>
                    </td>
                    <td className="py-3.5 px-4 font-medium text-brand-accent">
                      {inq.product?.name || inq.productName || 'General Inquiry'}
                    </td>
                    <td className="py-3.5 px-4" onClick={(e) => e.stopPropagation()}>
                      <select
                        value={inq.status}
                        onChange={(e) => handleStatusChange(inq.id, e.target.value)}
                        className={`text-[11px] font-bold px-2 py-1 rounded border ${
                          inq.status === 'NEW'
                            ? 'bg-amber-950/40 text-amber-400 border-amber-800/60'
                            : inq.status === 'QUOTED'
                            ? 'bg-emerald-950/40 text-emerald-400 border-emerald-800/60'
                            : inq.status === 'CONTACTED'
                            ? 'bg-blue-950/40 text-blue-400 border-blue-800/60'
                            : 'bg-slate-900 text-slate-300 border-slate-700'
                        }`}
                      >
                        <option value="NEW">NEW</option>
                        <option value="CONTACTED">CONTACTED</option>
                        <option value="QUOTED">QUOTED</option>
                        <option value="CLOSED">CLOSED</option>
                      </select>
                    </td>
                    <td className="py-3.5 px-4 text-slate-400 font-mono">
                      {new Date(inq.createdAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </td>
                    <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => handleDelete(inq.id)}
                        title="Delete Inquiry"
                        className="p-1.5 text-slate-500 hover:text-red-400 hover:bg-slate-800 rounded-lg transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Inquiry Detail Drawer Modal */}
      {selectedInquiry && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-2xl bg-[#0f172a] border border-slate-700 rounded-2xl shadow-2xl overflow-hidden space-y-6 p-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div>
                <h3 className="text-lg font-bold text-white">
                  RFQ Detail: {selectedInquiry.name}
                </h3>
                <span className="text-xs text-slate-400 font-mono">
                  Submitted at: {new Date(selectedInquiry.createdAt).toLocaleString()}
                </span>
              </div>
              <button
                onClick={() => setSelectedInquiry(null)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs">
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                <span className="text-slate-500 block">Email Address</span>
                <a href={`mailto:${selectedInquiry.email}`} className="text-brand-teal font-mono font-semibold hover:underline">
                  {selectedInquiry.email}
                </a>
              </div>
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                <span className="text-slate-500 block">Phone / WhatsApp</span>
                <span className="text-white font-semibold">{selectedInquiry.phone || 'N/A'}</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                <span className="text-slate-500 block">Company Name</span>
                <span className="text-white font-semibold">{selectedInquiry.company || 'N/A'}</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                <span className="text-slate-500 block">Country / Region</span>
                <span className="text-white font-semibold">{selectedInquiry.country || 'Global'}</span>
              </div>
            </div>

            {/* Message */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-400">Buyer Requirements & Message:</label>
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200 whitespace-pre-wrap leading-relaxed">
                {selectedInquiry.message}
              </div>
            </div>

            {/* Internal Notes */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-400">Internal Sales Notes & Quotation Log:</label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Sent formal quotation $12,500 FOB on Aug 16. Waiting for client engineering approval..."
                className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-brand-accent transition resize-none"
              />
              <div className="flex justify-end">
                <button
                  onClick={handleSaveNotes}
                  disabled={updating}
                  className="px-4 py-2 bg-brand-accent hover:bg-orange-600 text-white rounded-lg text-xs font-bold transition disabled:opacity-50"
                >
                  {updating ? 'Saving Notes...' : 'Save Internal Notes'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
