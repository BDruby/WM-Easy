'use client';

import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Plus,
  Play,
  Trash2,
  Edit,
  CheckCircle2,
  Clock,
  Settings2,
  Globe,
  FileText,
  AlertCircle,
  ChevronDown,
  Layers,
  Send,
  ExternalLink
} from 'lucide-react';
import Link from 'next/link';

const SEO_TOPIC_BLUEPRINTS = [
  {
    label: '中东/热带 HVAC 橡塑防结露',
    topic: 'Preventing Chilled-Water HVAC Pipe Condensation in High-Humidity Climates with Class 0 Elastomeric Rubber Foam',
    keywords: 'BS 476 Class 0 rubber foam, HVAC duct insulation, vapor resistance mu 10000, Dubai chilled water piping',
    category: 'Technical Guide',
  },
  {
    label: '欧美 A1 玻璃棉防火幕墙规范',
    topic: 'Euroclass A1 Non-Combustible Glass Wool vs Rock Wool for Commercial Curtain Walls and Steel Roofs',
    keywords: 'EN 13501-1 Class A1 glass wool, curtain wall thermal insulation, ASTM C518 conductivity, fireproof building blanket',
    category: 'Standards & Testing',
  },
  {
    label: '40HQ 真空压缩海运省 50% 运费',
    topic: 'How Vacuum-Compressed Glass Wool Roll Packing Cuts 40HQ Ocean Freight Costs by Up to 50% for Importers',
    keywords: 'vacuum compressed glass wool 40HQ loading, insulation export container optimization, wholesale glass wool factory',
    category: 'Industry Insights',
  },
  {
    label: '工业阀门保温套 ASTM 节能测算',
    topic: 'ASTM C1129 Heat-Loss Audit: Calculating 6-Month ROI of Removable Steam Valve Insulation Jackets',
    keywords: 'removable valve insulation jacket, steam flange thermal blanket, industrial heat loss ROI, 1000C high temp jacket',
    category: 'Case Studies',
  },
  {
    label: '商业空间 NRC 0.95 声学吸音板',
    topic: 'Specifying NRC 0.95 Fabric-Wrapped Glass Wool Acoustic Panels for Auditoriums, Cinemas, and Studios',
    keywords: 'NRC 0.95 acoustic wall panel, ASTM E84 Class A soundproofing, architectural glass wool absorber',
    category: 'Technical Guide',
  },
  {
    label: '数据中心暖通隔热降噪方案',
    topic: 'Hyperscale Data Center Thermal & Acoustic Insulation: Class 0 Rubber Foam and A1 Duct Liner Engineering',
    keywords: 'data center HVAC insulation, closed cell rubber foam sheet, anti-condensation chilled water pipe, MEP specification',
    category: 'Case Studies',
  },
];

async function parseApiJson(res: Response): Promise<any> {
  const raw = await res.text();
  const trimmed = raw.trim();
  if (trimmed.startsWith('<!DOCTYPE') || trimmed.startsWith('<html')) {
    throw new Error(
      `服务器返回了 HTML 页面 (HTTP ${res.status})，通常是反向代理超时或登录态过期。请刷新登录或检查「系统设置 → AI Engine」中的模型响应速度与 Base URL。`
    );
  }
  try {
    return JSON.parse(trimmed);
  } catch {
    throw new Error(`接口返回了非 JSON 数据 (HTTP ${res.status})：${trimmed.slice(0, 120)}`);
  }
}

interface AiTask {
  id: string;
  name: string;
  targetTopic: string;
  keywords: string;
  category: string;
  targetLanguage: string;
  model: string;
  intervalHours: number;
  lastRunAt: string | null;
  nextRunAt: string | null;
  isEnabled: boolean;
  articlesGenerated: number;
}

export default function AdminAiSeoPage() {
  const [tasks, setTasks] = useState<AiTask[]>([]);
  const [loading, setLoading] = useState(true);

  // Instant generator state
  const [genTopic, setGenTopic] = useState('');
  const [genKeywords, setGenKeywords] = useState('');
  const [genCategory, setGenCategory] = useState('Technical Guide');
  const [genLanguage, setGenLanguage] = useState('English');
  const [generating, setGenerating] = useState(false);
  const [genResult, setGenResult] = useState<any | null>(null);
  const [genError, setGenError] = useState('');
  const [autoPublish, setAutoPublish] = useState(true);

  // Scheduled task modal state
  const [showNewTaskModal, setShowNewTaskModal] = useState(false);
  const [showEditTaskModal, setShowEditTaskModal] = useState(false);
  const [editingTask, setEditingTask] = useState<AiTask | null>(null);
  const [newTask, setNewTask] = useState({
    name: '',
    targetTopic: '',
    keywords: '',
    category: 'Technical Guide',
    targetLanguage: 'English',
    model: 'gpt-4o',
    intervalHours: 24,
    isEnabled: true,
  });

  const [executingTaskId, setExecutingTaskId] = useState<string | null>(null);

  const fetchTasks = async () => {
    try {
      const res = await fetch('/api/ai/tasks');
      const data = await res.json();
      if (data?.tasks) setTasks(data.tasks);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  const handleInstantGenerate = async (autoPublish: boolean) => {
    if (!genTopic) return;
    setGenerating(true);
    setGenError('');
    setGenResult(null);

    try {
      const res = await fetch('/api/ai/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: genTopic,
          keywords: genKeywords,
          category: genCategory,
          language: genLanguage,
          autoPublish,
        }),
      });

      const data = await parseApiJson(res);
      if (!res.ok) throw new Error(data.error || 'Generation failed');

      setGenResult({ ...data.article, isPublished: Boolean(data.savedArticle) });
    } catch (err: any) {
      setGenError(err.message || 'AI Generation failed');
    } finally {
      setGenerating(false);
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/ai/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newTask),
      });
      if (res.ok) {
        setShowNewTaskModal(false);
        setNewTask({
          name: '',
          targetTopic: '',
          keywords: '',
          category: 'Technical Guide',
          targetLanguage: 'English',
          model: 'gpt-4o',
          intervalHours: 24,
          isEnabled: true,
        });
        fetchTasks();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleOpenEditModal = (task: AiTask) => {
    setEditingTask({ ...task });
    setShowEditTaskModal(true);
  };

  const handleUpdateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTask) return;

    try {
      const res = await fetch(`/api/ai/tasks/${editingTask.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingTask),
      });
      if (res.ok) {
        setShowEditTaskModal(false);
        setEditingTask(null);
        fetchTasks();
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to update task');
      }
    } catch (e: any) {
      alert(e.message || 'Network error');
    }
  };

  const handleExecuteTaskNow = async (taskId: string) => {
    setExecutingTaskId(taskId);
    try {
      const res = await fetch(`/api/ai/tasks/${taskId}`, { method: 'POST' });
      const data = await parseApiJson(res);
      if (!res.ok) throw new Error(data.error || '任务执行失败');
      if (data.success) {
        alert('AI SEO 定时任务已立即执行并成功发布新文章！');
        fetchTasks();
      }
    } catch (e: any) {
      alert(e.message || '执行失败，请检查 AI 模型配置');
    } finally {
      setExecutingTaskId(null);
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!confirm('Delete this AI SEO schedule task?')) return;
    try {
      await fetch(`/api/ai/tasks/${taskId}`, { method: 'DELETE' });
      fetchTasks();
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-10">
      {/* Top Banner */}
      <div className="glass-panel p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <div className="font-mono text-[11px] uppercase tracking-widest text-terracotta font-semibold">
            GOOGLE SEO & GEO AUTONOMOUS CONTENT ENGINE
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink tracking-tight">
            AI SEO / GEO 自动化发文矩阵
          </h1>
          <p className="text-xs sm:text-sm text-graphite max-w-2xl leading-relaxed">
            自动生成包含结构化参数表与 FAQPage Schema 的专业工程白皮书，同步适配 Google 搜索排名及 ChatGPT / Perplexity / Gemini AI 引用。
          </p>
        </div>

        <button
          onClick={() => setShowNewTaskModal(true)}
          className="inline-flex items-center justify-center px-5 py-3 bg-terracotta hover:bg-terracotta-hover text-white text-xs font-semibold rounded transition whitespace-nowrap"
        >
          <Plus className="w-4 h-4 mr-1.5" />
          新建定时自动发文任务
        </button>
      </div>

      {/* SEO & GEO Live Health Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-rule rounded overflow-hidden bg-rule gap-px text-xs">
        <div className="bg-surface p-4">
          <div className="text-[11px] text-graphite">活跃定时发文任务</div>
          <div className="font-mono text-2xl font-bold text-ink mt-1 tabular-nums">
            {tasks.filter((t) => t.isEnabled).length} / {tasks.length}
          </div>
        </div>
        <div className="bg-surface p-4">
          <div className="text-[11px] text-graphite">任务累计自动产出文章</div>
          <div className="font-mono text-2xl font-bold text-terracotta mt-1 tabular-nums">
            {tasks.reduce((sum, t) => sum + (t.articlesGenerated || 0), 0)} 篇
          </div>
        </div>
        <a
          href="/sitemap.xml"
          target="_blank"
          rel="noopener noreferrer"
          className="bg-surface hover:bg-stonebg p-4 flex items-center justify-between transition"
        >
          <div>
            <div className="text-[11px] text-graphite">Google 实时索引地图</div>
            <div className="font-mono text-xs font-bold text-ink mt-1">/sitemap.xml</div>
          </div>
          <ExternalLink className="w-4 h-4 text-terracotta" />
        </a>
        <a
          href="/llms.txt"
          target="_blank"
          rel="noopener noreferrer"
          className="bg-surface hover:bg-stonebg p-4 flex items-center justify-between transition"
        >
          <div>
            <div className="text-[11px] text-graphite">AI 搜索 GEO 喂料文件</div>
            <div className="font-mono text-xs font-bold text-ink mt-1">/llms.txt</div>
          </div>
          <ExternalLink className="w-4 h-4 text-terracotta" />
        </a>
      </div>

      {/* Section 1: Instant AI Article Generator */}
      <div className="glass-panel p-6 sm:p-8 space-y-6">
        <div className="flex items-center justify-between border-b border-rule pb-4">
          <div>
            <h2 className="font-display text-base font-bold text-ink flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-terracotta" />
              即时 AI 白皮书生成器与一键发布
            </h2>
            <p className="text-xs text-graphite mt-0.5">
              自动植入产品目录与 40HQ 装柜计算器转化内链，生成含参数表 + FAQPage Schema 的专业外贸文章（已内置 45s 防超时与 JSON 容错保护）。
            </p>
          </div>
        </div>

        {/* High-Intent B2B Topic Presets */}
        <div className="space-y-2">
          <div className="font-mono text-[10px] uppercase tracking-wider font-bold text-graphite">
            一键选用高转化外贸保温选题（自动填充英文主题与长尾词）：
          </div>
          <div className="flex flex-wrap gap-1.5">
            {SEO_TOPIC_BLUEPRINTS.map((bp) => (
              <button
                key={bp.label}
                type="button"
                onClick={() => {
                  setGenTopic(bp.topic);
                  setGenKeywords(bp.keywords);
                  setGenCategory(bp.category);
                }}
                className="px-2.5 py-1.5 rounded bg-stonebg hover:bg-terracotta-wash border border-rule hover:border-terracotta text-[11px] font-semibold text-ink transition"
              >
                + {bp.label}
              </button>
            ))}
          </div>
        </div>

        {genError && (
          <div className="p-3 bg-red-50 border border-red-200 rounded text-red-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{genError}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">
              目标文章主题 (英文外贸主题) <span className="text-terracotta">*</span>
            </label>
            <input
              type="text"
              value={genTopic}
              onChange={(e) => setGenTopic(e.target.value)}
              placeholder="例如：Energy Conservation on Steam Valves Using Removable Jackets"
              className="w-full px-3.5 py-2.5 text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">
              核心长尾关键词（英文逗号分隔）
            </label>
            <input
              type="text"
              value={genKeywords}
              onChange={(e) => setGenKeywords(e.target.value)}
              placeholder="例如：Class A1 glass wool, ASTM C518, BS 476 Class 0 rubber foam"
              className="w-full px-3.5 py-2.5 text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">
              文章所属专栏
            </label>
            <select
              value={genCategory}
              onChange={(e) => setGenCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 text-xs"
            >
              <option value="Technical Guide">技术指南 (Technical Guide)</option>
              <option value="Case Studies">工程案例 (Case Studies)</option>
              <option value="Industry Insights">行业洞察 (Industry Insights)</option>
              <option value="Standards & Testing">标准与检测 (Standards & Testing)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">
              生成语言（前台外贸展示语言）
            </label>
            <select
              value={genLanguage}
              onChange={(e) => setGenLanguage(e.target.value)}
              className="w-full px-3.5 py-2.5 text-xs"
            >
              <option value="English">英语 (English)</option>
              <option value="Spanish">西班牙语 (Español)</option>
              <option value="German">德语 (Deutsch)</option>
              <option value="French">法语 (Français)</option>
              <option value="Russian">俄语 (Русский)</option>
              <option value="Arabic">阿拉伯语 (العربية)</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            onClick={() => handleInstantGenerate(true)}
            disabled={generating || !genTopic}
            className="px-5 py-2.5 bg-terracotta hover:bg-terracotta-hover text-white rounded text-xs font-semibold transition disabled:opacity-50 flex items-center gap-2"
          >
            <Sparkles className="w-4 h-4" />
            {generating ? '正在生成 1200+ 词工程白皮书...' : '立即生成并发布至官网'}
          </button>

          <button
            onClick={() => handleInstantGenerate(false)}
            disabled={generating || !genTopic}
            className="px-5 py-2.5 bg-surface hover:bg-wash text-ink rounded text-xs font-semibold transition border border-rule disabled:opacity-50"
          >
            仅生成预览（不发布）
          </button>
        </div>

        {/* Generated Preview Card */}
        {genResult && (
          <div className="p-6 rounded bg-stonebg border border-emerald-200 space-y-4">
            <div className="flex items-center gap-2 text-emerald-700 text-xs font-bold">
              <CheckCircle2 className="w-4 h-4" />
              <span>AI 技术白皮书生成成功！</span>
            </div>

            <div>
              <h3 className="font-display text-lg font-bold text-ink">{genResult.title}</h3>
              <p className="text-xs text-graphite mt-1 font-mono">路径: /news/{genResult.slug}</p>
            </div>

            <div className="p-3 bg-surface rounded text-xs text-graphite border border-rule">
              {genResult.summary}
            </div>

            <div className="text-xs text-graphite space-y-1">
              <div><strong className="text-ink">Meta Title：</strong> {genResult.metaTitle}</div>
              <div><strong className="text-ink">Meta Keywords：</strong> {genResult.metaKeywords}</div>
              <div><strong className="text-ink">Meta Description：</strong> {genResult.metaDescription}</div>
              <div><strong className="text-ink">已生成 FAQ 问答对：</strong> {genResult.faqs?.length || 0} 条</div>
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-2.5">
              {genResult.isPublished && (
                <a
                  href={`/news/${genResult.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-terracotta-wash text-terracotta text-xs font-semibold border border-terracotta-border"
                >
                  <span>打开查看前台文章页面</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
              <Link
                href={`/admin/email-marketing?group=ALL&title=${encodeURIComponent(
                  `白皮书推送: ${genResult.title.slice(0, 40)}`
                )}&subject=${encodeURIComponent(genResult.title)}&articleSlug=${encodeURIComponent(
                  genResult.slug || ''
                )}&summary=${encodeURIComponent(genResult.summary || '')}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-ink hover:bg-stone-800 text-white text-xs font-semibold transition"
              >
                <Send className="w-3.5 h-3.5" />
                <span>一键转成 EDM 邮件群发给潜客/客户</span>
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* Section 2: Scheduled AI SEO Tasks List */}
      <div className="glass-panel overflow-hidden">
        <div className="px-6 py-4 bg-wash border-b border-rule flex items-center justify-between">
          <div>
            <h2 className="font-display text-sm font-bold text-ink tracking-tight">
              定时循环 AI SEO 任务列表
            </h2>
            <p className="text-xs text-graphite mt-0.5">
              按设定周期自动生成并发布全新外贸技术白皮书，持续积累 Google 与 AI 搜索长尾词。
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-rule bg-stonebg text-graphite">
                <th className="py-3 px-4 font-semibold">任务名称</th>
                <th className="py-3 px-4 font-semibold">主题与关键词</th>
                <th className="py-3 px-4 font-semibold">专栏 / 语言</th>
                <th className="py-3 px-4 font-semibold">执行周期</th>
                <th className="py-3 px-4 font-semibold">累计产出</th>
                <th className="py-3 px-4 font-semibold">状态</th>
                <th className="py-3 px-4 font-semibold text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule text-ink">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-graphite">
                    正在加载定时任务列表...
                  </td>
                </tr>
              ) : tasks.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-graphite">
                    暂无定时 AI SEO 任务，点击右上角「新建定时自动发文任务」即可创建。
                  </td>
                </tr>
              ) : (
                tasks.map((task) => (
                  <tr key={task.id} className="hover:bg-stonebg/60 transition">
                    <td className="py-3.5 px-4 font-bold text-ink">
                      {task.name}
                    </td>
                    <td className="py-3.5 px-4 max-w-xs">
                      <span className="block truncate text-ink">{task.targetTopic}</span>
                      <span className="text-[11px] text-graphite truncate block">{task.keywords}</span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="text-terracotta font-medium block">{task.category}</span>
                      <span className="text-[10px] text-graphite font-mono">{task.targetLanguage} ({task.model})</span>
                    </td>
                    <td className="py-3.5 px-4 font-mono">
                      每 {task.intervalHours} 小时
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-terracotta">
                      {task.articlesGenerated} 篇
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        task.isEnabled
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                          : 'bg-slate-800 text-slate-500'
                      }`}>
                        {task.isEnabled ? 'ACTIVE' : 'PAUSED'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        onClick={() => handleExecuteTaskNow(task.id)}
                        disabled={executingTaskId === task.id}
                        title="Execute Now"
                        className="p-1.5 text-brand-teal hover:bg-slate-800 rounded-lg transition disabled:opacity-50 inline-block"
                      >
                        <Play className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleOpenEditModal(task)}
                        title="Edit Task"
                        className="p-1.5 text-amber-400 hover:bg-slate-800 rounded-lg transition inline-block"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteTask(task.id)}
                        title="Delete Task"
                        className="p-1.5 text-slate-500 hover:text-red-400 hover:bg-slate-800 rounded-lg transition inline-block"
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

      {/* Modal: Create Scheduled Task */}
      {showNewTaskModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-xl bg-[#0f172a] border border-slate-700 rounded-2xl shadow-2xl p-6 space-y-6">
            <h3 className="text-lg font-bold text-white">Create Recurring AI SEO Automation Task</h3>

            <form onSubmit={handleCreateTask} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Task Name *</label>
                <input
                  type="text"
                  required
                  value={newTask.name}
                  onChange={(e) => setNewTask({ ...newTask, name: e.target.value })}
                  placeholder="e.g. Daily Petrochemical Thermal Insulation Post"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Target Topic Theme *</label>
                <input
                  type="text"
                  required
                  value={newTask.targetTopic}
                  onChange={(e) => setNewTask({ ...newTask, targetTopic: e.target.value })}
                  placeholder="e.g. Energy Audit and Removable Blankets on Industrial Furnaces"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Target Keywords</label>
                <input
                  type="text"
                  value={newTask.keywords}
                  onChange={(e) => setNewTask({ ...newTask, keywords: e.target.value })}
                  placeholder="e.g. removable insulation, furnace jackets, energy savings"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Interval (Hours)</label>
                  <input
                    type="number"
                    min={1}
                    value={newTask.intervalHours}
                    onChange={(e) => setNewTask({ ...newTask, intervalHours: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Language</label>
                  <select
                    value={newTask.targetLanguage}
                    onChange={(e) => setNewTask({ ...newTask, targetLanguage: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white"
                  >
                    <option value="English">English</option>
                    <option value="Spanish">Spanish</option>
                    <option value="German">German</option>
                    <option value="French">French</option>
                    <option value="Russian">Russian</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowNewTaskModal(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg hover:bg-slate-700 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-brand-accent text-white font-bold rounded-lg shadow-lg hover:bg-orange-600 transition"
                >
                  Save & Enable Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Edit Scheduled Task */}
      {showEditTaskModal && editingTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-xl bg-[#0f172a] border border-slate-700 rounded-2xl shadow-2xl p-6 space-y-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Edit className="w-5 h-5 text-amber-400" />
                Edit AI SEO Automation Dispatcher
              </h3>
              <button
                onClick={() => {
                  setShowEditTaskModal(false);
                  setEditingTask(null);
                }}
                className="text-slate-400 hover:text-white transition"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleUpdateTask} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Task Name *</label>
                <input
                  type="text"
                  required
                  value={editingTask.name}
                  onChange={(e) => setEditingTask({ ...editingTask, name: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Target Topic Theme *</label>
                <input
                  type="text"
                  required
                  value={editingTask.targetTopic}
                  onChange={(e) => setEditingTask({ ...editingTask, targetTopic: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Target Keywords</label>
                <input
                  type="text"
                  value={editingTask.keywords || ''}
                  onChange={(e) => setEditingTask({ ...editingTask, keywords: e.target.value })}
                  placeholder="e.g. rubber foam insulation, class 0 acoustic damping"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Category</label>
                  <input
                    type="text"
                    value={editingTask.category || 'Technical Guide'}
                    onChange={(e) => setEditingTask({ ...editingTask, category: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Language</label>
                  <select
                    value={editingTask.targetLanguage || 'English'}
                    onChange={(e) => setEditingTask({ ...editingTask, targetLanguage: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white"
                  >
                    <option value="English">English</option>
                    <option value="Spanish">Spanish</option>
                    <option value="German">German</option>
                    <option value="French">French</option>
                    <option value="Russian">Russian</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Interval (Hours)</label>
                  <input
                    type="number"
                    min={1}
                    value={editingTask.intervalHours}
                    onChange={(e) => setEditingTask({ ...editingTask, intervalHours: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Task Status</label>
                  <select
                    value={editingTask.isEnabled ? 'active' : 'paused'}
                    onChange={(e) => setEditingTask({ ...editingTask, isEnabled: e.target.value === 'active' })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white"
                  >
                    <option value="active">Active (启用中)</option>
                    <option value="paused">Paused (已暂停)</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setShowEditTaskModal(false);
                    setEditingTask(null);
                  }}
                  className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg hover:bg-slate-700 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-white font-bold rounded-lg shadow-lg transition"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
