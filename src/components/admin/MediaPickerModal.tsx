'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Image as ImageIcon,
  Upload,
  X,
  Search,
  Check,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Maximize2,
  RefreshCw,
  FileText,
  SlidersHorizontal,
  Sparkles
} from 'lucide-react';
import { useAdminI18n } from '@/lib/admin-i18n';

interface MediaPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectImage?: (url: string) => void;
  onInsertMarkdown?: (markdownSnippet: string) => void;
  title?: string;
}

export default function MediaPickerModal({
  isOpen,
  onClose,
  onSelectImage,
  onInsertMarkdown,
  title,
}: MediaPickerModalProps) {
  const { lang } = useAdminI18n();
  const [activeTab, setActiveTab] = useState<'library' | 'upload'>('library');
  const [mediaList, setMediaList] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedItem, setSelectedItem] = useState<any | null>(null);

  // Markdown Formatting Options
  const [altText, setAltText] = useState('');
  const [caption, setCaption] = useState('');
  const [alignment, setAlignment] = useState<'center' | 'left' | 'right' | 'raw'>('center');
  const [widthPreset, setWidthPreset] = useState<'100%' | '75%' | '50%' | 'custom'>('100%');
  const [customWidth, setCustomWidth] = useState('800');

  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchMedia = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/media');
      const data = await res.json();
      const list = data?.media || data?.assets || [];
      const normalized = list.map((item: any) => {
        let displayUrl = item.url || '';
        if (displayUrl.includes('.r2.cloudflarestorage.com') && item.key) {
          displayUrl = `/api/media/view?key=${encodeURIComponent(item.key)}`;
        }
        return {
          ...item,
          url: displayUrl,
        };
      });
      setMediaList(normalized);
    } catch (e) {
      console.error('[MediaPickerModal Error]', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchMedia();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const filteredMedia = mediaList.filter((m) => {
    if (!search) return true;
    return (
      m.name?.toLowerCase().includes(search.toLowerCase()) ||
      m.originalName?.toLowerCase().includes(search.toLowerCase()) ||
      m.url?.toLowerCase().includes(search.toLowerCase())
    );
  });

  const handleFileUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/media/upload', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (data?.media) {
        let displayUrl = data.media.url || data.url || '';
        if (displayUrl.includes('.r2.cloudflarestorage.com') && data.media.key) {
          displayUrl = `/api/media/view?key=${encodeURIComponent(data.media.key)}`;
        }
        const normMedia = {
          ...data.media,
          url: displayUrl,
        };
        setMediaList((prev) => [normMedia, ...prev]);
        setSelectedItem(normMedia);
        setAltText(normMedia.name.replace(/\.[^/.]+$/, ''));
        setActiveTab('library');
      }
    } catch (err) {
      console.error('Upload failed:', err);
    } finally {
      setUploading(false);
    }
  };

  const generateMarkdownSnippet = () => {
    if (!selectedItem) return '';
    let imgUrl = selectedItem.url;
    if (imgUrl.includes('.r2.cloudflarestorage.com') && selectedItem.key) {
      imgUrl = `/api/media/view?key=${encodeURIComponent(selectedItem.key)}`;
    }
    const alt = altText.trim() || selectedItem.name || 'ArmorTherm Industrial Insulation';
    const cap = caption.trim();

    if (alignment === 'raw') {
      return `![${alt}](${imgUrl})`;
    }

    const widthStyle = widthPreset === 'custom' ? `max-width: ${customWidth}px; width: 100%;` : `max-width: ${widthPreset}; width: 100%;`;

    if (alignment === 'center') {
      return `<div align="center" style="margin: 24px 0;">\n  <img src="${imgUrl}" alt="${alt}" style="${widthStyle} border-radius: 12px; box-shadow: 0 10px 25px rgba(0,0,0,0.15);" />\n  ${cap ? `<p style="font-size: 12px; color: #94a3b8; margin-top: 8px; font-style: italic;">${cap}</p>` : ''}\n</div>\n`;
    }

    if (alignment === 'left') {
      return `<div style="float: left; margin: 0 24px 16px 0; max-width: ${widthPreset === '100%' ? '48%' : widthPreset};">\n  <img src="${imgUrl}" alt="${alt}" style="width: 100%; border-radius: 10px;" />\n  ${cap ? `<p style="font-size: 11px; color: #94a3b8; margin-top: 4px;">${cap}</p>` : ''}\n</div>\n`;
    }

    if (alignment === 'right') {
      return `<div style="float: right; margin: 0 0 16px 24px; max-width: ${widthPreset === '100%' ? '48%' : widthPreset};">\n  <img src="${imgUrl}" alt="${alt}" style="width: 100%; border-radius: 10px;" />\n  ${cap ? `<p style="font-size: 11px; color: #94a3b8; margin-top: 4px;">${cap}</p>` : ''}\n</div>\n`;
    }

    return `![${alt}](${imgUrl})`;
  };

  const handleConfirm = () => {
    if (!selectedItem) return;

    if (onInsertMarkdown) {
      const snippet = generateMarkdownSnippet();
      onInsertMarkdown(snippet);
    } else if (onSelectImage) {
      onSelectImage(selectedItem.url);
    }

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-[#0f172a] border border-slate-700 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] my-6 text-xs">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-brand-500/20 text-brand-teal">
              <ImageIcon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">
                {title || (lang === 'zh' ? '媒体资源选择与插入器' : 'Media Asset Selector')}
              </h3>
              <p className="text-[11px] text-slate-400">
                {lang === 'zh'
                  ? '从 Cloudflare R2 / 本地媒体库中选择图片，或一键排版插入 Markdown 内容。'
                  : 'Select and format high-res assets from Cloudflare R2 into your content.'}
              </p>
            </div>
          </div>

          <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab & Search Bar */}
        <div className="px-6 py-3 border-b border-slate-800 bg-slate-900/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setActiveTab('library')}
              className={`px-4 py-2 rounded-xl font-bold transition flex items-center gap-2 ${
                activeTab === 'library'
                  ? 'bg-brand-accent text-white shadow-md shadow-orange-500/20 glow-accent'
                  : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>{lang === 'zh' ? '媒体图库 (R2)' : 'Media Library'}</span>
            </button>

            <button
              onClick={() => setActiveTab('upload')}
              className={`px-4 py-2 rounded-xl font-bold transition flex items-center gap-2 ${
                activeTab === 'upload'
                  ? 'bg-brand-accent text-white shadow-md shadow-orange-500/20 glow-accent'
                  : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{lang === 'zh' ? '上传新图 (自动转WebP)' : 'Upload New'}</span>
            </button>
          </div>

          {activeTab === 'library' && (
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={lang === 'zh' ? '搜索媒体文件...' : 'Search media by name...'}
                className="bg-slate-950 border border-slate-700 rounded-xl pl-8 pr-3 py-1.5 text-white placeholder-slate-500 focus:outline-none focus:border-brand-accent w-48 sm:w-60"
              />
            </div>
          )}
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Main List / Upload Area (7 cols or 12 cols) */}
          <div className={`${onInsertMarkdown ? 'lg:col-span-7' : 'lg:col-span-8'} space-y-4`}>
            {activeTab === 'library' ? (
              <div>
                {loading ? (
                  <div className="py-20 flex flex-col items-center justify-center text-slate-500 gap-2">
                    <RefreshCw className="w-6 h-6 animate-spin text-brand-teal" />
                    <span>{lang === 'zh' ? '加载媒体库...' : 'Loading media...'}</span>
                  </div>
                ) : filteredMedia.length === 0 ? (
                  <div className="py-20 text-center text-slate-500 space-y-3">
                    <ImageIcon className="w-10 h-10 mx-auto opacity-40" />
                    <p>{lang === 'zh' ? '暂无匹配的媒体资源，请点击上方“上传新图”。' : 'No media assets found. Click upload to add new images.'}</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {filteredMedia.map((item) => {
                      const isSelected = selectedItem?.id === item.id;
                      return (
                        <div
                          key={item.id}
                          onClick={() => {
                            setSelectedItem(item);
                            if (!altText) setAltText(item.name.replace(/\.[^/.]+$/, ''));
                          }}
                          className={`group relative rounded-xl overflow-hidden border cursor-pointer transition-all ${
                            isSelected
                              ? 'border-brand-accent ring-2 ring-brand-accent shadow-lg shadow-orange-500/20'
                              : 'border-slate-800 hover:border-slate-600 bg-slate-950/60'
                          }`}
                        >
                          <div className="relative h-28 w-full bg-slate-950 flex items-center justify-center overflow-hidden">
                            <img
                              src={item.url}
                              alt={item.name}
                              className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                              loading="lazy"
                            />
                            {isSelected && (
                              <div className="absolute inset-0 bg-brand-accent/20 flex items-center justify-center">
                                <div className="p-1 rounded-full bg-brand-accent text-white shadow">
                                  <Check className="w-4 h-4" />
                                </div>
                              </div>
                            )}
                          </div>
                          <div className="p-2 bg-slate-900/90 text-[10px] text-slate-300 truncate font-mono">
                            {item.name}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              /* Direct Upload Drag Area */
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-slate-700 hover:border-brand-accent rounded-3xl p-12 text-center bg-slate-950/50 cursor-pointer transition duration-300 flex flex-col items-center justify-center space-y-4"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileUpload(e.target.files)}
                  className="hidden"
                />
                <div className="p-4 rounded-2xl bg-brand-500/10 text-brand-teal border border-brand-500/20">
                  {uploading ? <RefreshCw className="w-8 h-8 animate-spin" /> : <Upload className="w-8 h-8" />}
                </div>
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-white">
                    {uploading ? (lang === 'zh' ? '正在智能压缩并上传至 R2...' : 'Processing & uploading...') : (lang === 'zh' ? '点击或拖拽图片至此处上传' : 'Click or drag image to upload')}
                  </h4>
                  <p className="text-[11px] text-slate-400">
                    {lang === 'zh' ? '系统将自动转化为超轻量高清 WebP (Quality 82)，并同步到 R2 存储桶' : 'Automatic WebP conversion for maximum compression & clarity'}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Right Preview & Formatting Panel */}
          <div className={`${onInsertMarkdown ? 'lg:col-span-5' : 'lg:col-span-4'} bg-slate-950/70 border border-slate-800 rounded-2xl p-4 space-y-4`}>
            <h4 className="font-bold text-white text-xs border-b border-slate-800 pb-2 flex items-center justify-between">
              <span>{lang === 'zh' ? '图片预览与排版设置' : 'Preview & Formatting'}</span>
              {selectedItem && (
                <span className="text-[10px] text-brand-teal font-mono">
                  {(selectedItem.size / 1024).toFixed(1)} KB
                </span>
              )}
            </h4>

            {selectedItem ? (
              <div className="space-y-4">
                <div className="relative h-36 w-full rounded-xl overflow-hidden bg-slate-900 border border-slate-700 flex items-center justify-center">
                  <img src={selectedItem.url} alt={selectedItem.name} className="w-full h-full object-contain" />
                </div>

                {onInsertMarkdown && (
                  <div className="space-y-3 pt-2 border-t border-slate-800/80">
                    {/* Alignment Options */}
                    <div>
                      <label className="block text-slate-400 text-[11px] font-semibold mb-1.5">
                        {lang === 'zh' ? '图文对齐与排版方式' : 'Layout Alignment'}
                      </label>
                      <div className="grid grid-cols-4 gap-1.5">
                        <button
                          type="button"
                          onClick={() => setAlignment('center')}
                          className={`py-1.5 px-2 rounded-lg font-semibold flex flex-col items-center gap-1 transition ${
                            alignment === 'center'
                              ? 'bg-brand-accent text-white shadow'
                              : 'bg-slate-900 text-slate-400 hover:text-white'
                          }`}
                        >
                          <AlignCenter className="w-3.5 h-3.5" />
                          <span className="text-[9px]">{lang === 'zh' ? '居中' : 'Center'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setAlignment('left')}
                          className={`py-1.5 px-2 rounded-lg font-semibold flex flex-col items-center gap-1 transition ${
                            alignment === 'left'
                              ? 'bg-brand-accent text-white shadow'
                              : 'bg-slate-900 text-slate-400 hover:text-white'
                          }`}
                        >
                          <AlignLeft className="w-3.5 h-3.5" />
                          <span className="text-[9px]">{lang === 'zh' ? '居左环绕' : 'Left'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setAlignment('right')}
                          className={`py-1.5 px-2 rounded-lg font-semibold flex flex-col items-center gap-1 transition ${
                            alignment === 'right'
                              ? 'bg-brand-accent text-white shadow'
                              : 'bg-slate-900 text-slate-400 hover:text-white'
                          }`}
                        >
                          <AlignRight className="w-3.5 h-3.5" />
                          <span className="text-[9px]">{lang === 'zh' ? '居右环绕' : 'Right'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setAlignment('raw')}
                          className={`py-1.5 px-2 rounded-lg font-semibold flex flex-col items-center gap-1 transition ${
                            alignment === 'raw'
                              ? 'bg-brand-accent text-white shadow'
                              : 'bg-slate-900 text-slate-400 hover:text-white'
                          }`}
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span className="text-[9px]">{lang === 'zh' ? '纯MD' : 'Raw MD'}</span>
                        </button>
                      </div>
                    </div>

                    {/* Width Preset */}
                    {alignment !== 'raw' && (
                      <div>
                        <label className="block text-slate-400 text-[11px] font-semibold mb-1">
                          {lang === 'zh' ? '图片显示尺寸 (Width)' : 'Display Width'}
                        </label>
                        <div className="flex items-center gap-1.5">
                          {(['100%', '75%', '50%'] as const).map((p) => (
                            <button
                              key={p}
                              type="button"
                              onClick={() => setWidthPreset(p)}
                              className={`flex-1 py-1 rounded-lg font-mono text-[10px] ${
                                widthPreset === p
                                  ? 'bg-brand-teal text-slate-950 font-bold'
                                  : 'bg-slate-900 text-slate-400 hover:text-white'
                              }`}
                            >
                              {p}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Alt & Caption */}
                    <div>
                      <label className="block text-slate-400 text-[11px] mb-1">
                        {lang === 'zh' ? 'SEO Alt 描述' : 'Alt Text'}
                      </label>
                      <input
                        type="text"
                        value={altText}
                        onChange={(e) => setAltText(e.target.value)}
                        placeholder="e.g. Glass wool insulation roll"
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white text-xs"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-400 text-[11px] mb-1">
                        {lang === 'zh' ? '下方文字说明 (Caption, 可选)' : 'Caption (Optional)'}
                      </label>
                      <input
                        type="text"
                        value={caption}
                        onChange={(e) => setCaption(e.target.value)}
                        placeholder="e.g. Figure 1: ASTM C518 Thermal Testing"
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white text-xs"
                      />
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="py-12 text-center text-slate-500 space-y-2">
                <SlidersHorizontal className="w-6 h-6 mx-auto opacity-30" />
                <p className="text-[11px]">{lang === 'zh' ? '请点击左侧列表选择一张图片' : 'Select an image from the list'}</p>
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-slate-800 bg-slate-950/60 flex items-center justify-between">
          <div className="text-[11px] text-slate-400 font-mono truncate max-w-xs sm:max-w-md">
            {selectedItem ? selectedItem.url : (lang === 'zh' ? '未选择图片' : 'No image selected')}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-semibold transition"
            >
              {lang === 'zh' ? '取消' : 'Cancel'}
            </button>

            <button
              type="button"
              disabled={!selectedItem}
              onClick={handleConfirm}
              className="px-6 py-2 bg-gradient-to-r from-brand-accent to-orange-600 hover:from-orange-500 hover:to-orange-700 text-white font-bold rounded-xl shadow-lg shadow-orange-500/20 transition glow-accent disabled:opacity-50 flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              <span>
                {onInsertMarkdown
                  ? (lang === 'zh' ? '插入至 Markdown 详情' : 'Insert into Markdown')
                  : (lang === 'zh' ? '使用此图片' : 'Select Image')}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
