'use client';

import React, { useState, useEffect } from 'react';
import {
  HardDrive,
  Upload,
  Copy,
  Trash2,
  CheckCircle2,
  ExternalLink,
  File,
  Sparkles,
  Eye,
  X,
  Download,
  RefreshCw,
  Image as ImageIcon
} from 'lucide-react';
import { useAdminI18n } from '@/lib/admin-i18n';

interface MediaItem {
  id: string;
  name: string;
  originalName: string;
  url: string;
  key: string;
  mimeType: string;
  size: number;
  provider: string;
  createdAt: string;
}

export default function AdminMediaPage() {
  const { t } = useAdminI18n();
  const [mediaList, setMediaList] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [previewItem, setPreviewItem] = useState<MediaItem | null>(null);
  const [imageErrorMap, setImageErrorMap] = useState<Record<string, boolean>>({});

  const fetchMedia = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/media');
      const data = await res.json();
      if (data?.media) {
        setMediaList(data.media);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMedia();
  }, []);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/media/upload', {
        method: 'POST',
        body: formData,
      });

      if (res.ok) {
        fetchMedia();
      } else {
        const err = await res.json();
        alert(`Upload error: ${err.error || 'Failed to upload'}`);
      }
    } catch (err: any) {
      console.error('Upload error:', err);
      alert(`Upload error: ${err.message}`);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleCopyUrl = (id: string, url: string) => {
    // If relative URL, prefix with window.location.origin
    const fullUrl = url.startsWith('http://') || url.startsWith('https://') 
      ? url 
      : `${window.location.origin}${url}`;
    navigator.clipboard.writeText(fullUrl);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this media asset from Cloudflare R2 / Local Storage?')) return;
    try {
      await fetch(`/api/media?id=${id}`, { method: 'DELETE' });
      fetchMedia();
    } catch (e) {
      console.error(e);
    }
  };

  const getFallbackProxyUrl = (key: string) => {
    return `/api/media/view?key=${encodeURIComponent(key)}`;
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">
            Cloudflare R2 Object Storage Media Center (R2 媒体资源库)
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Manage high-resolution product photos, technical diagrams, and PDF datasheets stored on Cloudflare R2 with global CDN delivery.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchMedia}
            disabled={loading}
            className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700 transition"
            title="Refresh list"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>

          {/* Upload Button */}
          <label className="px-5 py-2.5 bg-gradient-to-r from-brand-accent to-orange-600 hover:from-orange-500 hover:to-orange-700 text-white text-xs font-bold rounded-xl shadow-lg shadow-orange-500/25 transition cursor-pointer inline-flex items-center gap-2 glow-accent">
            <Upload className="w-4 h-4" />
            <span>{uploading ? 'Uploading to R2...' : 'Upload File to R2 (上传新文件)'}</span>
            <input
              type="file"
              onChange={handleFileUpload}
              disabled={uploading}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {/* Media Grid */}
      <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-6">
        {loading ? (
          <div className="py-16 text-center text-xs text-slate-500 flex flex-col items-center gap-2">
            <div className="w-6 h-6 border-2 border-brand-teal border-t-transparent rounded-full animate-spin" />
            <span>Loading media assets from Cloudflare R2...</span>
          </div>
        ) : mediaList.length === 0 ? (
          <div className="py-16 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-slate-900 flex items-center justify-center mx-auto text-slate-600">
              <HardDrive className="w-6 h-6" />
            </div>
            <p className="text-sm font-semibold text-slate-400">No media assets in storage yet.</p>
            <p className="text-xs text-slate-500">Upload your product images or PDF datasheets above.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {mediaList.map((item) => {
              const isImage = item.mimeType?.startsWith('image/') || item.name.match(/\.(jpg|jpeg|png|webp|gif|svg)$/i);
              const isErrored = imageErrorMap[item.id];
              const effectiveUrl = isErrored ? getFallbackProxyUrl(item.key) : item.url;

              return (
                <div
                  key={item.id}
                  className="glass-panel rounded-xl overflow-hidden border border-slate-800 flex flex-col justify-between group hover:border-brand-teal/60 transition shadow-sm"
                >
                  {/* Thumbnail area */}
                  <div
                    onClick={() => setPreviewItem(item)}
                    className="relative h-36 w-full bg-slate-950/90 flex items-center justify-center cursor-pointer overflow-hidden group/thumb"
                  >
                    {isImage ? (
                      <img
                        src={effectiveUrl}
                        alt={item.name}
                        onError={() => {
                          if (!imageErrorMap[item.id]) {
                            setImageErrorMap((prev) => ({ ...prev, [item.id]: true }));
                          }
                        }}
                        className="w-full h-full object-cover group-hover/thumb:scale-105 transition duration-300"
                        loading="lazy"
                        decoding="async"
                      />
                    ) : (
                      <div className="flex flex-col items-center gap-1.5 text-slate-500">
                        <File className="w-8 h-8 text-brand-teal/60" />
                        <span className="text-[9px] uppercase font-mono">{item.name.split('.').pop()}</span>
                      </div>
                    )}

                    {/* Overlay Hover Button */}
                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover/thumb:opacity-100 transition flex items-center justify-center gap-2">
                      <div className="p-2 rounded-full bg-slate-900/90 text-white hover:text-brand-teal">
                        <Eye className="w-4 h-4" />
                      </div>
                    </div>

                    <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded text-[9px] font-mono bg-black/75 text-brand-teal border border-slate-700/50">
                      {item.provider || 'R2'}
                    </span>
                  </div>

                  {/* Info & Action area */}
                  <div className="p-3 space-y-2 text-xs">
                    <div className="font-semibold text-white truncate text-[11px]" title={item.name}>
                      {item.name}
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-slate-500">
                      <span>{Math.round((item.size || 0) / 1024)} KB</span>
                      <span>{new Date(item.createdAt).toLocaleDateString()}</span>
                    </div>

                    <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between gap-1">
                      <button
                        onClick={() => handleCopyUrl(item.id, effectiveUrl)}
                        title="Copy CDN Link"
                        className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded transition flex items-center gap-1 text-[10px] font-medium"
                      >
                        {copiedId === item.id ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{copiedId === item.id ? 'Copied' : 'Copy'}</span>
                      </button>

                      <button
                        onClick={() => handleDelete(item.id)}
                        title="Delete File"
                        className="p-1.5 text-slate-500 hover:text-red-400 hover:bg-slate-800 rounded transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Preview Modal */}
      {previewItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative max-w-3xl w-full glass-panel rounded-2xl border border-slate-700 overflow-hidden shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="truncate pr-4">
                <h3 className="text-sm font-bold text-white truncate">{previewItem.name}</h3>
                <div className="text-xs text-slate-400 font-mono mt-0.5">{previewItem.key}</div>
              </div>
              <button
                onClick={() => setPreviewItem(null)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Media Image / Content */}
            <div className="relative max-h-[60vh] min-h-[220px] rounded-xl bg-slate-950 flex items-center justify-center overflow-hidden border border-slate-800">
              {previewItem.mimeType?.startsWith('image/') || previewItem.name.match(/\.(jpg|jpeg|png|webp|gif|svg)$/i) ? (
                <img
                  src={imageErrorMap[previewItem.id] ? getFallbackProxyUrl(previewItem.key) : previewItem.url}
                  alt={previewItem.name}
                  className="max-h-[60vh] max-w-full object-contain"
                />
              ) : (
                <div className="py-12 text-center space-y-2 text-slate-400">
                  <File className="w-12 h-12 mx-auto text-brand-teal" />
                  <p className="text-xs">Non-image file ({previewItem.mimeType})</p>
                </div>
              )}
            </div>

            {/* Modal Footer Controls */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
              <div className="text-xs text-slate-400">
                Size: <span className="text-white font-mono">{Math.round((previewItem.size || 0) / 1024)} KB</span> | Provider:{' '}
                <span className="text-brand-teal font-mono">{previewItem.provider}</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleCopyUrl(previewItem.id, previewItem.url)}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white transition flex items-center gap-1.5"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{copiedId === previewItem.id ? 'Copied Link' : 'Copy Direct CDN Link'}</span>
                </button>

                <a
                  href={getFallbackProxyUrl(previewItem.key)}
                  download={previewItem.name}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-brand-accent to-orange-600 hover:from-orange-500 hover:to-orange-700 text-xs font-bold text-white transition flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download File</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
