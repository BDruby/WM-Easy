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
  Layers
} from 'lucide-react';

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

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Generation failed');

      setGenResult(data.article);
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
      const data = await res.json();
      if (data.success) {
        alert('AI SEO Task executed successfully! New article published.');
        fetchTasks();
      }
    } catch (e) {
      console.error(e);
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
      <div className="glass-panel rounded-3xl p-8 border border-slate-700/80 bg-gradient-to-r from-slate-900 via-[#1c2541] to-slate-900 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-500/20 text-brand-teal text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5 text-brand-accent" />
            Autonomous Google SEO & GEO Generative Engine
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            AI SEO & GEO Content Automation Matrix
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
            Generate high-authority technical whitepapers, case analyses, and FAQ rich-snippets formatted to rank on Google Search and be quoted by Perplexity, ChatGPT Search, and Gemini.
          </p>
        </div>

        <button
          onClick={() => setShowNewTaskModal(true)}
          className="inline-flex items-center justify-center px-5 py-3 bg-gradient-to-r from-brand-accent to-orange-600 hover:from-orange-500 hover:to-orange-700 text-white text-xs font-bold rounded-xl shadow-lg shadow-orange-500/25 transition active:scale-95 whitespace-nowrap glow-accent"
        >
          <Plus className="w-4 h-4 mr-2" />
          Create Scheduled AI Task
        </button>
      </div>

      {/* Section 1: Instant AI Article Generator */}
      <div className="glass-panel rounded-2xl p-6 sm:p-8 border border-slate-800 space-y-6">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-brand-accent" />
              Instant AI Article Generator & Direct Publisher
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Enter target thermal topics to generate complete SEO/GEO articles with FAQPage schema.
            </p>
          </div>
        </div>

        {genError && (
          <div className="p-3 bg-red-950/40 border border-red-800/50 rounded-xl text-red-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{genError}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Target Topic / Subject <span className="text-brand-accent">*</span>
            </label>
            <input
              type="text"
              value={genTopic}
              onChange={(e) => setGenTopic(e.target.value)}
              placeholder="e.g. Energy Conservation on Steam Valves Using Aerogel Blankets"
              className="w-full bg-slate-950/80 border border-slate-700 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-brand-accent transition"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Keywords to naturally inject (comma-separated)
            </label>
            <input
              type="text"
              value={genKeywords}
              onChange={(e) => setGenKeywords(e.target.value)}
              placeholder="e.g. steam valve insulation jacket, aerogel thermal conductivity, ASTM C1129, ROI payback"
              className="w-full bg-slate-950/80 border border-slate-700 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-brand-accent transition"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Target Category
            </label>
            <select
              value={genCategory}
              onChange={(e) => setGenCategory(e.target.value)}
              className="w-full bg-slate-950/80 border border-slate-700 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-brand-accent"
            >
              <option value="Technical Guide">Technical Guide</option>
              <option value="Case Studies">Case Studies</option>
              <option value="Industry Insights">Industry Insights</option>
              <option value="Standards & Testing">Standards & Testing</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Target Language
            </label>
            <select
              value={genLanguage}
              onChange={(e) => setGenLanguage(e.target.value)}
              className="w-full bg-slate-950/80 border border-slate-700 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-brand-accent"
            >
              <option value="English">English</option>
              <option value="Spanish">Spanish (Español)</option>
              <option value="German">German (Deutsch)</option>
              <option value="French">French (Français)</option>
              <option value="Russian">Russian (Русский)</option>
              <option value="Arabic">Arabic (العربية)</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            onClick={() => handleInstantGenerate(true)}
            disabled={generating || !genTopic}
            className="px-6 py-3 bg-gradient-to-r from-brand-accent to-orange-600 hover:from-orange-500 hover:to-orange-700 text-white rounded-xl text-xs font-bold transition shadow-lg shadow-orange-500/25 active:scale-95 disabled:opacity-50 flex items-center gap-2 glow-accent"
          >
            <Sparkles className="w-4 h-4" />
            {generating ? 'Generating 1200+ Word Guide...' : 'Generate & Publish to Website Immediately'}
          </button>

          <button
            onClick={() => handleInstantGenerate(false)}
            disabled={generating || !genTopic}
            className="px-5 py-3 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold transition border border-slate-700 disabled:opacity-50"
          >
            Generate Preview Only
          </button>
        </div>

        {/* Generated Preview Card */}
        {genResult && (
          <div className="p-6 rounded-2xl bg-slate-950/90 border border-emerald-500/40 space-y-4 animate-in fade-in duration-300">
            <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold">
              <CheckCircle2 className="w-4 h-4" />
              <span>Article Generated Successfully!</span>
            </div>

            <div>
              <h3 className="text-lg font-bold text-white">{genResult.title}</h3>
              <p className="text-xs text-slate-400 mt-1 font-mono">Slug: /news/{genResult.slug}</p>
            </div>

            <div className="p-3 bg-slate-900 rounded-xl text-xs text-slate-300 italic border border-slate-800">
              "{genResult.summary}"
            </div>

            <div className="text-xs text-slate-400 space-y-1">
              <div><strong>Meta Title:</strong> {genResult.metaTitle}</div>
              <div><strong>Meta Keywords:</strong> {genResult.metaKeywords}</div>
              <div><strong>Meta Description:</strong> {genResult.metaDescription}</div>
              <div><strong>FAQ Items Generated:</strong> {genResult.faqs?.length || 0} questions</div>
            </div>

            <div className="pt-2">
              <a
                href={`/news/${genResult.slug}`}
                target="_blank"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-brand-500/20 text-brand-teal text-xs font-semibold hover:bg-brand-500/30 transition border border-brand-500/40"
              >
                <span>Open & View Live Article Page</span>
                <span>→</span>
              </a>
            </div>
          </div>
        )}
      </div>

      {/* Section 2: Scheduled AI SEO Tasks List */}
      <div className="glass-panel rounded-2xl border border-slate-800 overflow-hidden">
        <div className="p-6 border-b border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-white tracking-tight">
              Scheduled AI SEO Tasks & Automatic Dispatchers
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Configured cron tasks that automatically publish fresh technical articles at set intervals.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/60 text-slate-400">
                <th className="py-3 px-4 font-semibold">Task Name</th>
                <th className="py-3 px-4 font-semibold">Target Topic & Keywords</th>
                <th className="py-3 px-4 font-semibold">Category / Lang</th>
                <th className="py-3 px-4 font-semibold">Interval</th>
                <th className="py-3 px-4 font-semibold">Articles Created</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    Loading AI SEO tasks...
                  </td>
                </tr>
              ) : tasks.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    No scheduled AI SEO tasks yet. Create one above!
                  </td>
                </tr>
              ) : (
                tasks.map((task) => (
                  <tr key={task.id} className="hover:bg-slate-900/50 transition">
                    <td className="py-3.5 px-4 font-bold text-white">
                      {task.name}
                    </td>
                    <td className="py-3.5 px-4 max-w-xs">
                      <span className="block truncate text-white">{task.targetTopic}</span>
                      <span className="text-[11px] text-slate-400 truncate block">{task.keywords}</span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="text-brand-teal font-medium block">{task.category}</span>
                      <span className="text-[10px] text-slate-500">{task.targetLanguage} ({task.model})</span>
                    </td>
                    <td className="py-3.5 px-4 font-mono">
                      Every {task.intervalHours}h
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-brand-accent">
                      {task.articlesGenerated} articles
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
