'use client';

import React, { useState, useEffect } from 'react';
import { Copy, Check, RefreshCw, Key, ShieldCheck, Chrome } from 'lucide-react';

export default function FbCopilotConfigCard() {
  const [token, setToken] = useState('');
  const [loading, setLoading] = useState(true);
  const [rotating, setRotating] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [serverOrigin, setServerOrigin] = useState('https://www.armortherm.com');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setServerOrigin(window.location.origin);
    }
    fetch('/api/leads/extension-token')
      .then((res) => res.json())
      .then((data) => {
        if (data?.token) setToken(data.token);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleCopy = async (value: string, field: string) => {
    await navigator.clipboard.writeText(value);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 1800);
  };

  const handleRotate = async () => {
    if (!confirm('确认重置插件连接密钥？重置后需在 Chrome 侧边栏插件中重新粘贴新密钥。')) return;
    setRotating(true);
    try {
      const res = await fetch('/api/leads/extension-token', { method: 'POST' });
      const data = await res.json();
      if (data?.token) setToken(data.token);
    } finally {
      setRotating(false);
    }
  };

  return (
    <div className="space-y-4 text-xs">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="p-4 bg-stonebg border border-rule rounded space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-bold text-ink flex items-center gap-1.5">
              <Key className="w-4 h-4 text-terracotta" />
              插件安全对接凭证（无需暴露管理员密码）
            </span>
            <button
              type="button"
              onClick={handleRotate}
              disabled={rotating}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-graphite hover:text-terracotta transition"
            >
              <RefreshCw className={`w-3 h-3 ${rotating ? 'animate-spin' : ''}`} />
              重置密钥
            </button>
          </div>

          <div className="space-y-2">
            <div>
              <label className="block text-[11px] text-graphite mb-1">1. ArmorTherm 站点地址</label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={serverOrigin}
                  className="flex-1 px-3 py-1.5 font-mono text-[11px]"
                />
                <button
                  type="button"
                  onClick={() => handleCopy(serverOrigin, 'origin')}
                  className="px-3 py-1.5 rounded bg-surface border border-rule hover:border-ink text-ink font-semibold inline-flex items-center gap-1"
                >
                  {copiedField === 'origin' ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                  复制
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[11px] text-graphite mb-1">2. Extension Sync Token</label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={loading ? '正在加载安全密钥...' : token}
                  className="flex-1 px-3 py-1.5 font-mono text-[11px]"
                />
                <button
                  type="button"
                  disabled={!token}
                  onClick={() => handleCopy(token, 'token')}
                  className="px-3 py-1.5 rounded bg-terracotta hover:bg-terracotta-hover text-white font-semibold inline-flex items-center gap-1 disabled:opacity-50"
                >
                  {copiedField === 'token' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  复制密钥
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="p-4 bg-stonebg border border-rule rounded space-y-2.5">
          <div className="font-bold text-ink flex items-center gap-1.5">
            <Chrome className="w-4 h-4 text-terracotta" />
            3 步安装 Chrome 侧边栏插件（C 引擎）
          </div>
          <ol className="list-decimal pl-4 space-y-1.5 text-graphite leading-relaxed">
            <li>
              在 Chrome 地址栏打开 <code className="font-mono text-ink bg-wash px-1 rounded">chrome://extensions</code>，开启右上角 <strong>开发者模式</strong>。
            </li>
            <li>
              点击 <strong>加载已解压的扩展程序</strong>，选择本仓库根目录下的 <code className="font-mono text-ink bg-wash px-1 rounded">chrome-extension</code> 文件夹。
            </li>
            <li>
              点击浏览器工具栏的 <strong>ArmorTherm FB Copilot</strong> 图标呼出右侧边栏，填入左侧站点地址与 Token，即可在浏览 Facebook 商业主页 / 行业群组时一键采集入库并生成破冰话术填入输入框。
            </li>
          </ol>
          <div className="flex items-center gap-1.5 pt-1 text-[11px] text-emerald-800 font-medium">
            <ShieldCheck className="w-3.5 h-3.5 flex-shrink-0" />
            <span>人机协同设计：仅提取当前页可见公开信息，破冰语填入输入框后由你确认发送，最大程度保障账号安全。</span>
          </div>
        </div>
      </div>
    </div>
  );
}
