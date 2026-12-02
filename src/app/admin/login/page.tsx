'use client';

import React, { useState, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Lock, User, AlertCircle, ArrowRight, ArrowLeft } from 'lucide-react';
import Logo from '@/components/Logo';
import TurnstileWidget from '@/components/TurnstileWidget';

export default function AdminLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleTurnstileVerify = useCallback((t: string) => {
    setTurnstileToken(t);
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password, turnstileToken }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || '登录失败，请检查账号或密码');
      }

      router.push('/admin');
      router.refresh();
    } catch (err: any) {
      setError(err.message || '账号或密码错误');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-stonebg bg-arch-grid flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md bg-surface border border-rule rounded shadow-elevated overflow-hidden">
        {/* Top Accent Strip */}
        <div className="h-1 bg-terracotta w-full" />

        <div className="p-8 sm:p-10 space-y-7">
          <div className="space-y-4">
            <Logo size="md" theme="light" subtitle="外贸运营管理后台" />
            <div className="pt-2 border-t border-rule">
              <h1 className="font-display text-xl font-bold text-ink tracking-tight">
                管理员安全登录
              </h1>
              <p className="text-xs text-graphite mt-1">
                用于处理海外工程询盘、管理产品规格书、运行 AI SEO 与主动获客任务。
              </p>
            </div>
          </div>

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded text-red-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1.5">
                管理员账号
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-graphite absolute left-3.5 top-3" />
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="请输入管理员用户名"
                  className="w-full bg-stonebg border border-rule rounded pl-10 pr-4 py-2.5 text-sm text-ink placeholder-stone-400 focus:outline-none focus:border-terracotta transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1.5">
                登录密码
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-graphite absolute left-3.5 top-3" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-stonebg border border-rule rounded pl-10 pr-4 py-2.5 text-sm text-ink placeholder-stone-400 focus:outline-none focus:border-terracotta transition"
                />
              </div>
            </div>

            <TurnstileWidget onVerify={handleTurnstileVerify} theme="light" />

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-5 bg-terracotta hover:bg-terracotta-hover text-white font-semibold rounded text-sm transition disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <span>{loading ? '正在验证身份...' : '登录外贸控制台'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="pt-4 border-t border-rule flex items-center justify-between text-xs text-graphite">
            <Link
              href="/"
              className="inline-flex items-center gap-1 hover:text-terracotta transition font-medium"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>返回外贸官网首页</span>
            </Link>
            <span className="font-mono text-[10px]">ARMORTHERM V2</span>
          </div>
        </div>
      </div>
    </div>
  );
}
