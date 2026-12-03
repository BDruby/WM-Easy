'use client';

import React, { useState, useEffect } from 'react';
import {
  Activity,
  Copy,
  Check,
  Send,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Zap,
  Webhook,
  ExternalLink,
} from 'lucide-react';

interface MetaGrowthSettingsTabProps {
  settings: any;
  onChange: (key: string, value: string) => void;
}

export default function MetaGrowthSettingsTab({
  settings,
  onChange,
}: MetaGrowthSettingsTabProps) {
  const [origin, setOrigin] = useState('https://www.armortherm.com');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [testingCapi, setTestingCapi] = useState(false);
  const [capiResult, setCapiResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [testingWebhook, setTestingWebhook] = useState(false);
  const [webhookResult, setWebhookResult] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setOrigin(window.location.origin);
    }
  }, []);

  const webhookUrl = `${origin}/api/meta/webhook`;
  const calculatorUrl = `${origin}/tools/container-calculator`;

  const handleCopy = async (val: string, key: string) => {
    await navigator.clipboard.writeText(val);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleTestCapi = async () => {
    setTestingCapi(true);
    setCapiResult(null);
    try {
      const res = await fetch('/api/meta/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventName: 'Lead',
          eventSourceUrl: calculatorUrl,
          email: 'test-buyer@example-hvac.com',
          customData: {
            content_name: 'ArmorTherm CAPI Test Event',
            value: 100,
            currency: 'USD',
          },
        }),
      });
      const data = await res.json();
      if (data.sent) {
        setCapiResult({
          ok: true,
          text: `CAPI 服务端事件发送成功！Event ID: ${data.eventId}（请到 Meta Events Manager → Test Events 查看实时回传）。`,
        });
      } else if (data.skipped) {
        setCapiResult({
          ok: false,
          text: '尚未保存 Pixel ID 或 CAPI Access Token，请先填写并点击顶部 Save Settings 后再测试。',
        });
      } else {
        setCapiResult({
          ok: false,
          text: `Meta CAPI 返回错误：${data.reason || data.error || 'Unknown error'}`,
        });
      }
    } catch (e: any) {
      setCapiResult({ ok: false, text: e.message || '网络请求失败' });
    } finally {
      setTestingCapi(false);
    }
  };

  const handleTestWebhook = async () => {
    setTestingWebhook(true);
    setWebhookResult(null);
    try {
      const res = await fetch('/api/meta/webhook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Test Buyer — Gulf HVAC',
          company: 'Gulf Thermal Contracting (Test)',
          country: 'Dubai, UAE',
          phone: '+971500001234',
          productInterest: 'Class 0 Elastomeric Rubber Foam Roll 25mm',
          volumeTier: '1×40HQ Container',
          formName: 'Admin 1-Click Webhook Simulation',
          notes: 'Simulated Facebook Lead Ads form submission from Admin Settings.',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Webhook 测试失败');
      setWebhookResult({
        ok: true,
        text: `模拟入库成功！已自动创建询盘 #${String(data.inquiryId).slice(0, 8)} 与潜客记录；自动秒回状态：${data.autoReplyNote}。`,
      });
    } catch (e: any) {
      setWebhookResult({ ok: false, text: e.message || '测试失败' });
    } finally {
      setTestingWebhook(false);
    }
  };

  return (
    <div className="space-y-6 text-xs">
      {/* Section 1: Meta Pixel + CAPI */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-rule">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-terracotta" />
            <h3 className="font-display text-sm font-bold text-ink">
              1. Meta Pixel + 服务端 Conversions API (CAPI) 精准归因闭环
            </h3>
          </div>
          <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-terracotta-wash text-terracotta border border-terracotta-border font-semibold">
            双端去重 event_id · 抗广告拦截
          </span>
        </div>

        <p className="text-graphite leading-relaxed">
          填写 Pixel ID 与 CAPI Token 后，访客在官网浏览产品（<code>ViewContent</code>）、使用节能/40HQ 装柜计算器（<code>CustomizeProduct</code>）、点击 WhatsApp/下载资料（<code>Contact</code>）或提交询盘/免费样盒（<code>Lead</code>）时，系统会同步通过浏览器端和服务端回传给 Meta 广告算法，让小预算投流和 \$3–\$5/天 再营销越跑越精准。
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block font-semibold text-ink mb-1">Meta Pixel ID (Dataset ID)</label>
            <input
              type="text"
              value={settings.metaPixelId || ''}
              onChange={(e) => onChange('metaPixelId', e.target.value)}
              placeholder="例如：123456789012345"
              className="w-full px-3.5 py-2 font-mono"
            />
          </div>

          <div>
            <label className="block font-semibold text-ink mb-1">
              Test Event Code（可选，联调期使用，正式投放请清空）
            </label>
            <input
              type="text"
              value={settings.metaTestEventCode || ''}
              onChange={(e) => onChange('metaTestEventCode', e.target.value)}
              placeholder="例如：TEST12345"
              className="w-full px-3.5 py-2 font-mono"
            />
          </div>
        </div>

        <div>
          <label className="block font-semibold text-ink mb-1">
            Meta Conversions API Access Token（服务端安全存储，不暴露前端）
          </label>
          <input
            type="password"
            value={settings.metaCapiToken || ''}
            onChange={(e) => onChange('metaCapiToken', e.target.value)}
            placeholder="EAAG..."
            className="w-full px-3.5 py-2 font-mono"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={testingCapi}
            onClick={handleTestCapi}
            className="px-4 py-2 rounded bg-ink hover:bg-stone-800 text-white font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 transition"
          >
            {testingCapi ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Zap className="w-3.5 h-3.5" />}
            测试服务端 CAPI 事件回传
          </button>
          <a
            href={calculatorUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3.5 py-2 rounded bg-surface border border-rule hover:border-ink text-ink font-semibold inline-flex items-center gap-1.5 transition"
          >
            打开 40HQ 装柜计算器高转化着陆页
            <ExternalLink className="w-3.5 h-3.5 text-terracotta" />
          </a>
        </div>

        {capiResult && (
          <div
            className={`p-3 rounded border flex items-center gap-2 ${
              capiResult.ok
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-red-50 border-red-200 text-red-700'
            }`}
          >
            {capiResult.ok ? <CheckCircle2 className="w-4 h-4 flex-shrink-0" /> : <AlertCircle className="w-4 h-4 flex-shrink-0" />}
            <span>{capiResult.text}</span>
          </div>
        )}
      </div>

      {/* Section 2: Lead Ads Webhook & 5-Minute AI Auto-Reply */}
      <div className="space-y-4 pt-4 border-t border-rule">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-rule">
          <div className="flex items-center gap-2">
            <Webhook className="w-4 h-4 text-terracotta" />
            <h3 className="font-display text-sm font-bold text-ink">
              2. Facebook Lead Ads / ManyChat Webhook 自动入库 + 5 分钟 AI 秒回
            </h3>
          </div>
          <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold">
            同时写入询盘 CRM 与潜客库
          </span>
        </div>

        <div className="p-4 bg-stonebg border border-rule rounded space-y-3">
          <div>
            <label className="block text-[11px] font-semibold text-graphite mb-1">
              Webhook 回调地址（填入 Meta 开发者后台 Page Webhooks → leadgen，或 ManyChat / Zapier）
            </label>
            <div className="flex items-center gap-2">
              <input type="text" readOnly value={webhookUrl} className="flex-1 px-3 py-1.5 font-mono text-[11px]" />
              <button
                type="button"
                onClick={() => handleCopy(webhookUrl, 'webhook')}
                className="px-3 py-1.5 rounded bg-surface border border-rule hover:border-ink text-ink font-semibold inline-flex items-center gap-1"
              >
                {copiedKey === 'webhook' ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                复制地址
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-ink mb-1">Webhook Verify Token（握手校验密钥）</label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={settings.metaWebhookVerifyToken || ''}
                  onChange={(e) => onChange('metaWebhookVerifyToken', e.target.value)}
                  className="flex-1 px-3 py-2 font-mono"
                />
                <button
                  type="button"
                  onClick={() => handleCopy(settings.metaWebhookVerifyToken || '', 'vtoken')}
                  className="px-2.5 py-2 rounded bg-surface border border-rule hover:border-ink text-ink font-semibold"
                >
                  {copiedKey === 'vtoken' ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block font-semibold text-ink mb-1">
                Meta Page Access Token（原生 Lead Ads 自动拉取表单字段所需）
              </label>
              <input
                type="password"
                value={settings.metaPageAccessToken || ''}
                onChange={(e) => onChange('metaPageAccessToken', e.target.value)}
                placeholder="EAAG...（需具备 leads_retrieval 权限）"
                className="w-full px-3 py-2 font-mono"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 pt-1 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.metaAutoReplyEnabled === 'true'}
              onChange={(e) => onChange('metaAutoReplyEnabled', e.target.checked ? 'true' : 'false')}
              className="w-4 h-4 rounded"
            />
            <span className="font-semibold text-ink">
              开启「黄金 5 分钟 AI 自动秒回」：收到 Facebook 表单线索后，立即通过 SMTP 发送定制英文工程欢迎信（附产品 TDS 与 40HQ 装柜计算器链接）
            </span>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={testingWebhook}
            onClick={handleTestWebhook}
            className="px-4 py-2 rounded bg-terracotta hover:bg-terracotta-hover text-white font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 transition"
          >
            {testingWebhook ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
            一键模拟 FB 表单入库测试
          </button>
          <span className="text-[11px] text-graphite">
            点击后将在「询盘 CRM」与「主动获客雷达」中写入一条测试线索，验证完整闭环。
          </span>
        </div>

        {webhookResult && (
          <div
            className={`p-3 rounded border flex items-center gap-2 ${
              webhookResult.ok
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-red-50 border-red-200 text-red-700'
            }`}
          >
            {webhookResult.ok ? <CheckCircle2 className="w-4 h-4 flex-shrink-0" /> : <AlertCircle className="w-4 h-4 flex-shrink-0" />}
            <span>{webhookResult.text}</span>
          </div>
        )}
      </div>
    </div>
  );
}
