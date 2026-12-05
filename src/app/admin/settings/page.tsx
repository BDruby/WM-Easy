'use client';

import React, { useState, useEffect } from 'react';
import {
  Settings,
  Save,
  CheckCircle2,
  AlertCircle,
  Globe2,
  Building,
  HardDrive,
  Sparkles,
  Mail,
  Share2,
  ShieldCheck,
  Lock,
  KeyRound,
  FileCheck,
  UploadCloud,
  Trash2,
  ExternalLink,
  Code2,
  Copy,
  Check,
  FileCode2,
  Activity
} from 'lucide-react';
import MetaGrowthSettingsTab from '@/components/admin/MetaGrowthSettingsTab';

export default function AdminSettingsPage() {
  const [activeTab, setActiveTab] = useState<'seo' | 'company' | 'r2' | 'ai' | 'smtp' | 'social' | 'turnstile' | 'security' | 'verification' | 'meta'>('seo');
  const [settings, setSettings] = useState<any>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [error, setError] = useState('');

  // Password Change State
  const [passwordForm, setPasswordForm] = useState({
    oldPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [pwdSaving, setPwdSaving] = useState(false);
  const [pwdSuccess, setPwdSuccess] = useState(false);
  const [pwdError, setPwdError] = useState('');

  // Verification Files State
  const [verificationFiles, setVerificationFiles] = useState<any[]>([]);
  const [loadingVFiles, setLoadingVFiles] = useState(false);
  const [uploadingVFile, setUploadingVFile] = useState(false);
  const [vFileSuccess, setVFileSuccess] = useState('');
  const [vFileError, setVFileError] = useState('');

  // IndexNow push state
  const [pushingIndexNow, setPushingIndexNow] = useState(false);
  const [indexNowResult, setIndexNowResult] = useState<{ ok: boolean; message: string } | null>(null);

  const handlePushIndexNow = async () => {
    setPushingIndexNow(true);
    setIndexNowResult(null);
    try {
      const res = await fetch('/api/seo/indexnow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (data.success) {
        setIndexNowResult({
          ok: true,
          message: `Successfully pushed ${data.submitted || 0} URLs to IndexNow (HTTP ${data.status || 200}).`,
        });
      } else {
        setIndexNowResult({
          ok: false,
          message: data.error || `IndexNow push returned status ${data.status || res.status}.`,
        });
      }
    } catch (err: any) {
      setIndexNowResult({ ok: false, message: err?.message || 'Network error calling IndexNow.' });
    } finally {
      setPushingIndexNow(false);
    }
  };

  useEffect(() => {
    fetch('/api/settings')
      .then((r) => r.json())
      .then((data) => {
        if (data?.settings) setSettings(data.settings);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const handleChange = (key: string, value: string) => {
    setSettings((prev: any) => ({ ...prev, [key]: value }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedSuccess(false);
    setError('');

    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });

      if (!res.ok) throw new Error('Failed to update settings');
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err: any) {
      setError(err.message || 'Error saving settings');
    } finally {
      setSaving(false);
    }
  };

  const [testingR2, setTestingR2] = useState(false);
  const [r2TestResult, setR2TestResult] = useState<{ success: boolean; message: string; details?: any } | null>(null);

  const handleTestR2 = async () => {
    setTestingR2(true);
    setR2TestResult(null);
    try {
      const res = await fetch('/api/media/test-r2', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          r2AccountId: settings.r2AccountId,
          r2BucketName: settings.r2BucketName,
          r2AccessKeyId: settings.r2AccessKeyId,
          r2SecretAccessKey: settings.r2SecretAccessKey,
          r2PublicUrl: settings.r2PublicUrl,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setR2TestResult({ success: true, message: data.message, details: data.details });
      } else {
        setR2TestResult({ success: false, message: data.error || 'Connection failed' });
      }
    } catch (err: any) {
      setR2TestResult({ success: false, message: err.message || 'Network error occurred while testing R2 connection' });
    } finally {
      setTestingR2(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdSaving(true);
    setPwdSuccess(false);
    setPwdError('');

    if (!passwordForm.oldPassword) {
      setPwdError('Please enter your current password.');
      setPwdSaving(false);
      return;
    }

    if (!passwordForm.newPassword || passwordForm.newPassword.length < 6) {
      setPwdError('New password must be at least 6 characters.');
      setPwdSaving(false);
      return;
    }

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPwdError('New password and confirmation do not match.');
      setPwdSaving(false);
      return;
    }

    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(passwordForm),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setPwdSuccess(true);
        setPasswordForm({ oldPassword: '', newPassword: '', confirmPassword: '' });
      } else {
        setPwdError(data.error || 'Failed to update password');
      }
    } catch (err: any) {
      setPwdError(err.message || 'Network error occurred');
    } finally {
      setPwdSaving(false);
    }
  };

  const fetchVerificationFiles = async () => {
    setLoadingVFiles(true);
    try {
      const res = await fetch('/api/verification-files');
      const data = await res.json();
      if (data?.files) setVerificationFiles(data.files);
    } catch (e: any) {
      console.error(e);
    } finally {
      setLoadingVFiles(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'verification') {
      fetchVerificationFiles();
    }
  }, [activeTab]);

  const handleUploadVerificationFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingVFile(true);
    setVFileSuccess('');
    setVFileError('');

    try {
      const fd = new FormData();
      fd.append('file', file);

      const res = await fetch('/api/verification-files', {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setVFileSuccess(`File "${file.name}" uploaded successfully to root domain!`);
        fetchVerificationFiles();
      } else {
        setVFileError(data.error || 'Failed to upload verification file');
      }
    } catch (err: any) {
      setVFileError(err.message || 'Network error during upload');
    } finally {
      setUploadingVFile(false);
      e.target.value = '';
    }
  };

  const handleDeleteVerificationFile = async (filename: string) => {
    if (!confirm(`Are you sure you want to delete "${filename}" from root directory?`)) return;

    try {
      const res = await fetch(`/api/verification-files?filename=${encodeURIComponent(filename)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setVFileSuccess(`File "${filename}" deleted.`);
        fetchVerificationFiles();
      } else {
        setVFileError(data.error || 'Failed to delete file');
      }
    } catch (err: any) {
      setVFileError(err.message || 'Delete error');
    }
  };

  const tabs = [
    { id: 'seo', name: 'Google SEO & GEO', icon: Globe2 },
    { id: 'verification', name: 'Verification & Tags', icon: FileCheck },
    { id: 'company', name: 'Company & Contact', icon: Building },
    { id: 'r2', name: 'Cloudflare R2 Storage', icon: HardDrive },
    { id: 'ai', name: 'AI Engine Integration', icon: Sparkles },
    { id: 'meta', name: 'Meta Pixel / CAPI & Webhook', icon: Activity },
    { id: 'smtp', name: 'SMTP Mailer Config', icon: Mail },
    { id: 'turnstile', name: 'Cloudflare Turnstile', icon: ShieldCheck },
    { id: 'social', name: 'Social Matrix', icon: Share2 },
    { id: 'security', name: 'Admin Password', icon: Lock },
  ];

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">
            System Settings & Integration Matrix
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Configure Google TKD, GEO parameters, Cloudflare R2 credentials, OpenAI-compatible models, and SMTP mailer.
          </p>
        </div>

        <button
          onClick={handleSave}
          disabled={saving || loading}
          className="px-6 py-2.5 bg-gradient-to-r from-brand-accent to-orange-600 hover:from-orange-500 hover:to-orange-700 text-white text-xs font-bold rounded-xl shadow-lg shadow-orange-500/25 transition flex items-center gap-2 disabled:opacity-50 glow-accent"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save All Settings'}
        </button>
      </div>

      {savedSuccess && (
        <div className="p-4 bg-emerald-950/40 border border-emerald-800/50 rounded-xl text-emerald-300 text-xs flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          <span>Settings saved successfully and cache refreshed!</span>
        </div>
      )}

      {error && (
        <div className="p-4 bg-red-950/40 border border-red-800/50 rounded-xl text-red-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Tabs bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none border-b border-slate-800">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-t-xl text-xs font-semibold whitespace-nowrap transition border-b-2 ${
                isActive
                  ? 'bg-slate-900 text-brand-teal border-brand-teal'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900/40 border-transparent'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.name}</span>
            </button>
          );
        })}
      </div>

      {/* Form Content */}
      <form onSubmit={handleSave} className="glass-panel p-6 sm:p-8 rounded-2xl border border-slate-800 space-y-6 text-xs">
        {/* Tab 1: SEO & GEO */}
        {activeTab === 'seo' && (
          <div className="space-y-4">
            <h2 className="text-sm font-bold text-white border-b border-slate-800 pb-2">
              Google SEO & GEO Parameters
            </h2>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Global Site Title (TKD Title)</label>
              <input
                type="text"
                value={settings.siteTitle || ''}
                onChange={(e) => handleChange('siteTitle', e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Global Meta Keywords (TKD Keywords)</label>
              <input
                type="text"
                value={settings.siteKeywords || ''}
                onChange={(e) => handleChange('siteKeywords', e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Global Meta Description (TKD Description)</label>
              <textarea
                rows={3}
                value={settings.siteDescription || ''}
                onChange={(e) => handleChange('siteDescription', e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-white resize-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Canonical Base URL</label>
                <input
                  type="text"
                  value={settings.canonicalBaseUrl || ''}
                  onChange={(e) => handleChange('canonicalBaseUrl', e.target.value)}
                  placeholder="https://www.688299.xyz"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Google Search Console Verification Code</label>
                <input
                  type="text"
                  value={settings.googleSearchConsoleVerification || ''}
                  onChange={(e) => handleChange('googleSearchConsoleVerification', e.target.value)}
                  placeholder="e.g. google-site-verification token"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Google Analytics 4 (GA4) Measurement ID</label>
                <input
                  type="text"
                  value={settings.googleAnalyticsId || ''}
                  onChange={(e) => handleChange('googleAnalyticsId', e.target.value)}
                  placeholder="G-XXXXXXXXXX"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">IndexNow API Key (Bing / Yandex / Seznam)</label>
                <input
                  type="text"
                  value={settings.indexNowKey || ''}
                  onChange={(e) => handleChange('indexNowKey', e.target.value)}
                  placeholder="armortherm-indexnow-688299"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">
                GEO (Generative Engine Optimization) Brand Context Summary (for /llms.txt)
              </label>
              <textarea
                rows={3}
                value={settings.llmsSummary || ''}
                onChange={(e) => handleChange('llmsSummary', e.target.value)}
                placeholder="High-density entity definition parsed by ChatGPT Search and PerplexityBot..."
                className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-white"
              />
            </div>

            {/* IndexNow Push & GSC / Bing / GA4 Operations Checklist */}
            <div className="p-5 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Globe2 className="w-4 h-4 text-brand-teal" />
                    IndexNow Instant Push &amp; Search Console Launch Checklist
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Key file active at <code className="text-brand-teal">/{settings.indexNowKey || 'armortherm-indexnow-688299'}.txt</code> · Auto-pings on product/article publish.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handlePushIndexNow}
                  disabled={pushingIndexNow}
                  className="px-4 py-2 bg-brand-teal/20 hover:bg-brand-teal/30 border border-brand-teal/40 text-brand-teal font-bold rounded-xl text-xs transition whitespace-nowrap disabled:opacity-50"
                >
                  {pushingIndexNow ? 'Pushing URLs...' : 'Push All URLs to IndexNow'}
                </button>
              </div>

              {indexNowResult && (
                <div
                  className={`p-3 rounded-xl text-xs flex items-center gap-2 border ${
                    indexNowResult.ok
                      ? 'bg-emerald-950/40 border-emerald-800/50 text-emerald-300'
                      : 'bg-amber-950/40 border-amber-800/50 text-amber-300'
                  }`}
                >
                  {indexNowResult.ok ? (
                    <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  )}
                  <span>{indexNowResult.message}</span>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px] text-slate-300">
                <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1">
                  <div className="font-bold text-white">1. Google Search Console (GSC)</div>
                  <p className="text-slate-400">Verify <code className="text-slate-200">https://www.688299.xyz</code> via DNS TXT or meta token above, then submit <code className="text-brand-teal">https://www.688299.xyz/sitemap.xml</code>.</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1">
                  <div className="font-bold text-white">2. URL Inspection &amp; Priority Indexing</div>
                  <p className="text-slate-400">Request indexing in GSC for <code className="text-slate-200">/products</code>, all 6 <code className="text-slate-200">/categories/*</code> hubs, and Tier 1 flagship SKUs.</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1">
                  <div className="font-bold text-white">3. Bing Webmaster Tools &amp; IndexNow</div>
                  <p className="text-slate-400">Import site from GSC into Bing Webmaster Tools, verify <code className="text-slate-200">msvalidate.01</code> in Verification tab, and click &ldquo;Push All URLs to IndexNow&rdquo;.</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1">
                  <div className="font-bold text-white">4. Cloudflare Canonical Redirect &amp; GA4</div>
                  <p className="text-slate-400">Add a 301 redirect rule <code className="text-slate-200">688299.xyz/* -&gt; https://www.688299.xyz/$1</code> in Cloudflare and paste your GA4 ID above.</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Site Verification & Custom Tags */}
        {activeTab === 'verification' && (
          <div className="space-y-8">
            {/* 1. Root Verification Files Manager */}
            <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
                <div>
                  <h2 className="text-sm font-bold text-white flex items-center gap-2">
                    <UploadCloud className="w-4 h-4 text-brand-teal" />
                    Root Domain Verification Files (根目录验证文件上传)
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Upload verification files (e.g. <code className="text-brand-teal">google*.html</code>, <code className="text-brand-teal">BingSiteAuth.xml</code>, <code className="text-brand-teal">ads.txt</code>, <code className="text-brand-teal">security.txt</code>) directly accessible at your website root.
                  </p>
                </div>

                <label className="cursor-pointer px-4 py-2 bg-gradient-to-r from-brand-teal to-emerald-600 hover:from-teal-400 hover:to-emerald-500 text-white text-xs font-bold rounded-xl shadow-lg transition flex items-center gap-2 whitespace-nowrap">
                  <UploadCloud className="w-4 h-4" />
                  {uploadingVFile ? 'Uploading...' : 'Upload Verification File'}
                  <input
                    type="file"
                    onChange={handleUploadVerificationFile}
                    disabled={uploadingVFile}
                    className="hidden"
                    accept=".html,.htm,.xml,.txt,.json,.ico"
                  />
                </label>
              </div>

              {vFileSuccess && (
                <div className="p-3 bg-emerald-950/40 border border-emerald-800/50 rounded-xl text-emerald-300 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                  <span>{vFileSuccess}</span>
                </div>
              )}

              {vFileError && (
                <div className="p-3 bg-red-950/40 border border-red-800/50 rounded-xl text-red-300 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{vFileError}</span>
                </div>
              )}

              {/* Files Table */}
              <div className="overflow-x-auto rounded-xl border border-slate-800/80 bg-slate-950/60">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 bg-slate-900/60 text-slate-400">
                      <th className="py-3 px-4 font-semibold">File Name</th>
                      <th className="py-3 px-4 font-semibold">Size</th>
                      <th className="py-3 px-4 font-semibold">Uploaded</th>
                      <th className="py-3 px-4 font-semibold">Live URL</th>
                      <th className="py-3 px-4 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 text-slate-300">
                    {loadingVFiles ? (
                      <tr>
                        <td colSpan={5} className="py-6 text-center text-slate-500">
                          Scanning root directory files...
                        </td>
                      </tr>
                    ) : verificationFiles.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-6 text-center text-slate-500">
                          No root verification files uploaded yet. Click "Upload Verification File" above to add one.
                        </td>
                      </tr>
                    ) : (
                      verificationFiles.map((vf) => (
                        <tr key={vf.name} className="hover:bg-slate-900/50 transition">
                          <td className="py-3 px-4 font-bold text-white flex items-center gap-2">
                            <FileCode2 className="w-4 h-4 text-brand-teal" />
                            {vf.name}
                          </td>
                          <td className="py-3 px-4 font-mono text-slate-400">
                            {(vf.size / 1024).toFixed(1)} KB
                          </td>
                          <td className="py-3 px-4 text-slate-500">
                            {new Date(vf.lastModified).toLocaleString()}
                          </td>
                          <td className="py-3 px-4">
                            <a
                              href={vf.url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-brand-teal hover:underline font-mono text-[11px] flex items-center gap-1"
                            >
                              {vf.url}
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          </td>
                          <td className="py-3 px-4 text-right space-x-2">
                            <a
                              href={vf.url}
                              target="_blank"
                              rel="noreferrer"
                              className="p-1.5 text-brand-teal hover:bg-slate-800 rounded-lg inline-block transition"
                              title="Test Access"
                            >
                              <ExternalLink className="w-4 h-4" />
                            </a>
                            <button
                              type="button"
                              onClick={() => handleDeleteVerificationFile(vf.name)}
                              className="p-1.5 text-slate-500 hover:text-red-400 hover:bg-slate-800 rounded-lg inline-block transition"
                              title="Delete File"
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

            {/* 2. Search Engine Verification Meta Tags */}
            <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-4">
              <h2 className="text-sm font-bold text-white border-b border-slate-800 pb-2 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-brand-accent" />
                Search Engine Ownership Meta Verification Tokens (搜索引擎 Meta 验证代码)
              </h2>
              <p className="text-xs text-slate-400">
                Paste verification tokens or content strings provided by search consoles (Meta tags are automatically injected into HTML <code className="text-brand-teal">&lt;head&gt;</code>).
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    Google Search Console Token
                  </label>
                  <input
                    type="text"
                    value={settings.googleSearchConsoleVerification || ''}
                    onChange={(e) => handleChange('googleSearchConsoleVerification', e.target.value)}
                    placeholder="e.g. aBcD1234EfGh5678"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white placeholder-slate-600 font-mono text-xs"
                  />
                  <span className="text-[10px] text-slate-500 mt-1 block">
                    Generates: &lt;meta name="google-site-verification" content="..." /&gt;
                  </span>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    Bing Webmaster Tools (msvalidate.01)
                  </label>
                  <input
                    type="text"
                    value={settings.bingVerification || ''}
                    onChange={(e) => handleChange('bingVerification', e.target.value)}
                    placeholder="e.g. 1234567890ABCDEF1234567890ABCDEF"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white placeholder-slate-600 font-mono text-xs"
                  />
                  <span className="text-[10px] text-slate-500 mt-1 block">
                    Generates: &lt;meta name="msvalidate.01" content="..." /&gt;
                  </span>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    Baidu Webmaster Verification Token
                  </label>
                  <input
                    type="text"
                    value={settings.baiduVerification || ''}
                    onChange={(e) => handleChange('baiduVerification', e.target.value)}
                    placeholder="e.g. codeva-xxxxxx or token"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white placeholder-slate-600 font-mono text-xs"
                  />
                  <span className="text-[10px] text-slate-500 mt-1 block">
                    Generates: &lt;meta name="baidu-site-verification" content="..." /&gt;
                  </span>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    Yandex Webmaster Verification Token
                  </label>
                  <input
                    type="text"
                    value={settings.yandexVerification || ''}
                    onChange={(e) => handleChange('yandexVerification', e.target.value)}
                    placeholder="e.g. yandex-verification-token"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white placeholder-slate-600 font-mono text-xs"
                  />
                  <span className="text-[10px] text-slate-500 mt-1 block">
                    Generates: &lt;meta name="yandex-verification" content="..." /&gt;
                  </span>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    Facebook Business Domain Verification
                  </label>
                  <input
                    type="text"
                    value={settings.facebookDomainVerification || ''}
                    onChange={(e) => handleChange('facebookDomainVerification', e.target.value)}
                    placeholder="e.g. fb-domain-verification-token"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white placeholder-slate-600 font-mono text-xs"
                  />
                  <span className="text-[10px] text-slate-500 mt-1 block">
                    Generates: &lt;meta name="facebook-domain-verification" content="..." /&gt;
                  </span>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    Pinterest Domain Verification
                  </label>
                  <input
                    type="text"
                    value={settings.pinterestVerification || ''}
                    onChange={(e) => handleChange('pinterestVerification', e.target.value)}
                    placeholder="e.g. pinterest-verification-token"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white placeholder-slate-600 font-mono text-xs"
                  />
                  <span className="text-[10px] text-slate-500 mt-1 block">
                    Generates: &lt;meta name="p:domain_verify" content="..." /&gt;
                  </span>
                </div>
              </div>
            </div>

            {/* 3. Custom Code & Tracking Snippets Injection */}
            <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-4">
              <h2 className="text-sm font-bold text-white border-b border-slate-800 pb-2 flex items-center gap-2">
                <Code2 className="w-4 h-4 text-purple-400" />
                Custom Code & Tracking Snippets Injection (自定义代码与跟踪脚本注入)
              </h2>
              <p className="text-xs text-slate-400">
                Directly inject custom HTML, Google Tag Manager (GTM), Google Analytics 4 (GA4), Facebook Pixel, or live chat scripts.
              </p>

              <div className="space-y-4 pt-2">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    Header Code (注入到 &lt;head&gt; 区域的代码)
                  </label>
                  <textarea
                    rows={4}
                    value={settings.customHeadHtml || ''}
                    onChange={(e) => handleChange('customHeadHtml', e.target.value)}
                    placeholder="<!-- Paste Google Tag Manager, GA4, Meta Tags, or Pixel script here -->"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3.5 text-white placeholder-slate-600 font-mono text-xs"
                  />
                  <span className="text-[10px] text-slate-500 mt-1 block">
                    Suitable for: Google Tag Manager &lt;head&gt; code, Facebook Pixel, Google Analytics gtag.js, custom meta tags.
                  </span>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    Body Bottom Code (注入到 &lt;/body&gt; 前的代码)
                  </label>
                  <textarea
                    rows={4}
                    value={settings.customBodyHtml || ''}
                    onChange={(e) => handleChange('customBodyHtml', e.target.value)}
                    placeholder="<!-- Paste live chat widget, Crisp, Tidio, or footer analytics code here -->"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3.5 text-white placeholder-slate-600 font-mono text-xs"
                  />
                  <span className="text-[10px] text-slate-500 mt-1 block">
                    Suitable for: Live chat widgets (Crisp, Tidio, Intercom, WhatsApp widget), heatmap tracking, footer scripts.
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Company & Contact */}
        {activeTab === 'company' && (
          <div className="space-y-4">
            <h2 className="text-sm font-bold text-white border-b border-slate-800 pb-2">
              Corporate & Export Contact Information
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Company Legal Name</label>
                <input
                  type="text"
                  value={settings.companyName || ''}
                  onChange={(e) => handleChange('companyName', e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Company Tagline</label>
                <input
                  type="text"
                  value={settings.companyTagline || ''}
                  onChange={(e) => handleChange('companyTagline', e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Factory & Office Address</label>
              <input
                type="text"
                value={settings.companyAddress || ''}
                onChange={(e) => handleChange('companyAddress', e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Company Email</label>
                <input
                  type="email"
                  value={settings.companyEmail || ''}
                  onChange={(e) => handleChange('companyEmail', e.target.value)}
                  placeholder="info@armortherm.com"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Company Phone</label>
                <input
                  type="text"
                  value={settings.companyPhone || ''}
                  onChange={(e) => handleChange('companyPhone', e.target.value)}
                  placeholder="+86 138 0000 8888"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">WhatsApp Hotline</label>
                <input
                  type="text"
                  value={settings.whatsapp || ''}
                  onChange={(e) => handleChange('whatsapp', e.target.value)}
                  placeholder="+86 138 0000 8888"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">WeChat / Skype</label>
                <input
                  type="text"
                  value={settings.wechat || ''}
                  onChange={(e) => handleChange('wechat', e.target.value)}
                  placeholder="armortherm_export"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white"
                />
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Cloudflare R2 */}
        {activeTab === 'r2' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-3">
              <div>
                <h2 className="text-sm font-bold text-white">
                  Cloudflare R2 Object Storage Credentials
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Configure S3-compatible credentials to store product images, CAD files, and technical datasheets in Cloudflare R2.
                </p>
              </div>

              <button
                type="button"
                onClick={handleTestR2}
                disabled={testingR2}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-brand-teal text-xs font-bold border border-brand-500/30 shadow-md hover:border-brand-500 transition active:scale-95 disabled:opacity-50"
              >
                {testingR2 ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-brand-teal border-t-transparent rounded-full animate-spin" />
                    <span>Testing R2 Connection...</span>
                  </>
                ) : (
                  <>
                    <HardDrive className="w-3.5 h-3.5" />
                    <span>Test R2 Connection (测试连通性)</span>
                  </>
                )}
              </button>
            </div>

            {/* Test Diagnostics Banner */}
            {r2TestResult && (
              <div
                className={`p-4 rounded-xl border text-xs space-y-2 animate-in fade-in duration-300 ${
                  r2TestResult.success
                    ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300'
                    : 'bg-red-950/40 border-red-500/40 text-red-300'
                }`}
              >
                <div className="flex items-center gap-2 font-bold text-sm">
                  {r2TestResult.success ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-red-400" />
                  )}
                  <span>{r2TestResult.success ? 'R2 Connection Verified Successfully!' : 'R2 Connection Failed'}</span>
                </div>
                <p className="leading-relaxed">{r2TestResult.message}</p>
                {r2TestResult.details && (
                  <div className="pt-2 border-t border-emerald-500/20 text-[11px] font-mono grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>Bucket: {r2TestResult.details.bucketName}</div>
                    <div>Sample Objects in Bucket: {r2TestResult.details.existingObjectsInSample}</div>
                    <div className="sm:col-span-2">Public Domain Status: {r2TestResult.details.publicDomainStatus}</div>
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Cloudflare Account ID <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  value={settings.r2AccountId || ''}
                  onChange={(e) => handleChange('r2AccountId', e.target.value)}
                  placeholder="e.g. 9af7449d28aadddcb0ff6529dbd6e66b"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  R2 Bucket Name <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  value={settings.r2BucketName || ''}
                  onChange={(e) => handleChange('r2BucketName', e.target.value)}
                  placeholder="e.g. baowenwebsite"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  R2 Access Key ID <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  value={settings.r2AccessKeyId || ''}
                  onChange={(e) => handleChange('r2AccessKeyId', e.target.value)}
                  placeholder="e.g. 9af70e470b36a21f66e1d1fe3f302254"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  R2 Secret Access Key <span className="text-red-400">*</span>
                </label>
                <input
                  type="password"
                  value={settings.r2SecretAccessKey || ''}
                  onChange={(e) => handleChange('r2SecretAccessKey', e.target.value)}
                  placeholder="e.g. 66b5074b3ebf449e3bd50221bd39de0b..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">
                Public Custom Domain / CDN Base URL (CDN 公开访问域名)
              </label>
              <input
                type="text"
                value={settings.r2PublicUrl || ''}
                onChange={(e) => handleChange('r2PublicUrl', e.target.value)}
                placeholder="e.g. https://pub-xxx.r2.dev 或 https://cdn.armortherm.com (留空则默认通过系统直连代理)"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white font-mono"
              />
            </div>

            {/* Explanatory Guide Box */}
            <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 text-xs text-slate-300 space-y-2">
              <div className="font-bold text-white flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-brand-accent" />
                <span>Cloudflare R2 配置要点与避坑说明：</span>
              </div>
              <ul className="list-disc list-inside space-y-1.5 text-slate-400 leading-relaxed text-[11px]">
                <li>
                  <strong className="text-slate-200">S3 Endpoint vs 公开图片域名</strong>：<code>r2.cloudflarestorage.com</code> 是 S3 API 通信接口（用于后台安全上传与管理），<strong>切勿</strong>填入下方的【公开访问域名】中。
                </li>
                <li>
                  <strong className="text-slate-200">公开访问域名配置</strong>：在 Cloudflare R2 存储桶的 <em>Settings &gt; Public Access</em> 中，启用 <code>R2.dev subdomain</code>（如 <code>https://pub-xxxx.r2.dev</code>）或绑定您的自定义二级域名（如 <code>https://cdn.armortherm.com</code>）。
                </li>
                <li>
                  <strong className="text-slate-200">无公网域名保护</strong>：如果未配置公开域名，系统会自动通过内置的 <code>/api/media/view</code> 安全反代直接加载并展示图片，确保图片在后台与前台 100% 正常显示。
                </li>
              </ul>
            </div>
          </div>
        )}

        {/* Tab 4: AI Engine */}
        {activeTab === 'ai' && (
          <div className="space-y-4">
            <h2 className="text-sm font-bold text-white border-b border-slate-800 pb-2">
              OpenAI-Compatible AI Engine Settings
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">API Base URL</label>
                <input
                  type="text"
                  value={settings.openaiBaseUrl || ''}
                  onChange={(e) => handleChange('openaiBaseUrl', e.target.value)}
                  placeholder="https://api.openai.com/v1"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">API Key</label>
                <input
                  type="password"
                  value={settings.openaiApiKey || ''}
                  onChange={(e) => handleChange('openaiApiKey', e.target.value)}
                  placeholder="sk-..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Model Name</label>
                <input
                  type="text"
                  value={settings.openaiModel || ''}
                  onChange={(e) => handleChange('openaiModel', e.target.value)}
                  placeholder="gpt-4o, deepseek-chat, claude-3-5-sonnet"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Default AI SEO Prompt Directive</label>
              <textarea
                rows={4}
                value={settings.aiDefaultPromptTemplate || ''}
                onChange={(e) => handleChange('aiDefaultPromptTemplate', e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-white font-mono text-[11px]"
              />
            </div>
          </div>
        )}

        {/* Tab 5: SMTP */}
        {activeTab === 'smtp' && (
          <div className="space-y-4">
            <h2 className="text-sm font-bold text-white border-b border-slate-800 pb-2">
              SMTP Mailer & RFQ Notification Relay
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">SMTP Host</label>
                <input
                  type="text"
                  value={settings.smtpHost || ''}
                  onChange={(e) => handleChange('smtpHost', e.target.value)}
                  placeholder="smtp.office365.com or smtp.exmail.qq.com"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">SMTP Port</label>
                <input
                  type="text"
                  value={settings.smtpPort || '465'}
                  onChange={(e) => handleChange('smtpPort', e.target.value)}
                  placeholder="465 or 587"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Inquiry Alert Recipient Email</label>
                <input
                  type="email"
                  value={settings.inquiryReceiverEmail || ''}
                  onChange={(e) => handleChange('inquiryReceiverEmail', e.target.value)}
                  placeholder="sales@armortherm.com"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">SMTP Username</label>
                <input
                  type="text"
                  value={settings.smtpUser || ''}
                  onChange={(e) => handleChange('smtpUser', e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">SMTP Password</label>
                <input
                  type="password"
                  value={settings.smtpPass || ''}
                  onChange={(e) => handleChange('smtpPass', e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Sender 'From' Address</label>
                <input
                  type="text"
                  value={settings.smtpFrom || ''}
                  onChange={(e) => handleChange('smtpFrom', e.target.value)}
                  placeholder="info@armortherm.com"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white font-mono"
                />
              </div>
            </div>
          </div>
        )}

        {/* Tab: Turnstile */}
        {activeTab === 'turnstile' && (
          <div className="space-y-4">
            <h2 className="text-sm font-bold text-white border-b border-slate-800 pb-2">
              Cloudflare Turnstile Captcha & Anti-Spam Security
            </h2>
            <p className="text-slate-400 text-xs leading-relaxed">
              Cloudflare Turnstile is an invisible, privacy-first alternative to CAPTCHA. It protects login and RFQ inquiry forms against bot spam.
            </p>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Turnstile Status</label>
              <select
                value={settings.turnstileEnabled || 'false'}
                onChange={(e) => handleChange('turnstileEnabled', e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-accent"
              >
                <option value="false">Disabled (No Verification Required)</option>
                <option value="true">Enabled (Enforce Turnstile Human Verification)</option>
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Turnstile Site Key</label>
                <input
                  type="text"
                  value={settings.turnstileSiteKey || ''}
                  onChange={(e) => handleChange('turnstileSiteKey', e.target.value)}
                  placeholder="0x4AAAAAA..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Turnstile Secret Key</label>
                <input
                  type="password"
                  value={settings.turnstileSecretKey || ''}
                  onChange={(e) => handleChange('turnstileSecretKey', e.target.value)}
                  placeholder="0x4AAAAAA..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white font-mono"
                />
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 text-[11px] text-slate-400 space-y-1">
              <div className="font-semibold text-white">How to obtain Cloudflare Turnstile Keys:</div>
              <div>1. Log into your Cloudflare Dashboard &gt; Turnstile.</div>
              <div>2. Click "Add Site", set Domain (e.g. your domain or localhost), choose Widget Mode (Managed / Non-interactive).</div>
              <div>3. Copy Site Key and Secret Key into the fields above.</div>
            </div>
          </div>
        )}

        {/* Tab 6: Social */}
        {activeTab === 'social' && (
          <div className="space-y-4">
            <h2 className="text-sm font-bold text-white border-b border-slate-800 pb-2">
              Social Media Matrix Profiles
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">LinkedIn Profile</label>
                <input
                  type="text"
                  value={settings.linkedinUrl || ''}
                  onChange={(e) => handleChange('linkedinUrl', e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Facebook Page</label>
                <input
                  type="text"
                  value={settings.facebookUrl || ''}
                  onChange={(e) => handleChange('facebookUrl', e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Twitter / X Profile</label>
                <input
                  type="text"
                  value={settings.twitterUrl || ''}
                  onChange={(e) => handleChange('twitterUrl', e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">YouTube Channel</label>
                <input
                  type="text"
                  value={settings.youtubeUrl || ''}
                  onChange={(e) => handleChange('youtubeUrl', e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white"
                />
              </div>
            </div>
          </div>
        )}

        {/* Tab 8: Security & Admin Password */}
        {activeTab === 'security' && (
          <div className="space-y-6">
            <div className="border-b border-slate-800 pb-3">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <Lock className="w-4 h-4 text-brand-accent" />
                Change Administrator Password
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Update the master login password for the ArmorTherm backend administration console.
              </p>
            </div>

            {pwdSuccess && (
              <div className="p-4 bg-emerald-950/40 border border-emerald-800/50 rounded-xl text-emerald-300 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                <span>Administrator password has been successfully updated!</span>
              </div>
            )}

            {pwdError && (
              <div className="p-4 bg-red-950/40 border border-red-800/50 rounded-xl text-red-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{pwdError}</span>
              </div>
            )}

            <div className="space-y-4 max-w-md">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Current Password (当前密码)</label>
                <div className="relative">
                  <input
                    type="password"
                    value={passwordForm.oldPassword}
                    onChange={(e) => setPasswordForm((p) => ({ ...p, oldPassword: e.target.value }))}
                    placeholder="Enter current password"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white pr-10"
                  />
                  <KeyRound className="w-4 h-4 text-slate-500 absolute right-3 top-3 pointer-events-none" />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">New Password (新密码 - 至少6位)</label>
                <div className="relative">
                  <input
                    type="password"
                    value={passwordForm.newPassword}
                    onChange={(e) => setPasswordForm((p) => ({ ...p, newPassword: e.target.value }))}
                    placeholder="Enter new strong password"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white pr-10"
                  />
                  <Lock className="w-4 h-4 text-slate-500 absolute right-3 top-3 pointer-events-none" />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Confirm New Password (确认新密码)</label>
                <div className="relative">
                  <input
                    type="password"
                    value={passwordForm.confirmPassword}
                    onChange={(e) => setPasswordForm((p) => ({ ...p, confirmPassword: e.target.value }))}
                    placeholder="Confirm new password"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white pr-10"
                  />
                  <Lock className="w-4 h-4 text-slate-500 absolute right-3 top-3 pointer-events-none" />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={handlePasswordChange}
                  disabled={pwdSaving}
                  className="px-6 py-2.5 bg-gradient-to-r from-brand-accent to-orange-600 hover:from-orange-500 hover:to-orange-700 text-white font-bold rounded-xl shadow-lg shadow-orange-500/25 transition glow-accent flex items-center gap-2 disabled:opacity-50"
                >
                  <Lock className="w-4 h-4" />
                  {pwdSaving ? 'Updating Password...' : 'Update Admin Password'}
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'meta' && (
          <div className="p-6 bg-surface border border-rule rounded">
            <MetaGrowthSettingsTab settings={settings} onChange={handleChange} />
          </div>
        )}

        {activeTab !== 'security' && (
          <div className="pt-4 border-t border-slate-800 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 bg-gradient-to-r from-brand-accent to-orange-600 hover:from-orange-500 hover:to-orange-700 text-white font-bold rounded-xl shadow-lg shadow-orange-500/25 transition glow-accent"
            >
              {saving ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        )}
      </form>
    </div>
  );
}
