import React, { useEffect, useState } from 'react';
import { CheckCircle2, Database, RotateCcw, Wifi, WifiOff, X } from 'lucide-react';
import {
  getSupabaseRuntimeConfig,
  resetSupabaseOverride,
  saveSupabaseOverride,
} from '../lib/supabase';
import { testSupabaseConnection } from '../lib/marketService';

interface SupabaseConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfigUpdated: () => void;
}

export const SupabaseConfigModal: React.FC<SupabaseConfigModalProps> = ({
  isOpen,
  onClose,
  onConfigUpdated,
}) => {
  const [urlInput, setUrlInput] = useState('');
  const [keyInput, setKeyInput] = useState('');
  const [statusMsg, setStatusMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [isTesting, setIsTesting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const cfg = getSupabaseRuntimeConfig();
    setUrlInput(cfg.url);
    setKeyInput(cfg.anonKey);
    setStatusMsg(null);
  }, [isOpen]);

  if (!isOpen) return null;

  const currentCfg = getSupabaseRuntimeConfig();

  const handleSaveAndTest = async (e: React.FormEvent) => {
    e.preventDefault();
    saveSupabaseOverride(urlInput, keyInput);
    setIsTesting(true);
    const result = await testSupabaseConnection();
    setIsTesting(false);
    setStatusMsg({ ok: result.ok, text: result.message });
    onConfigUpdated();
  };

  const handleReset = async () => {
    const resetCfg = resetSupabaseOverride();
    setUrlInput(resetCfg.url);
    setKeyInput(resetCfg.anonKey);
    setStatusMsg({ ok: true, text: '기본 설정으로 복원되었습니다.' });
    onConfigUpdated();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-3xl bg-white p-5 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#4F46E5]">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Supabase 백엔드 연동 설정</h3>
              <p className="text-xs text-slate-500">URL 및 Anon Key를 입력하면 즉시 실연동됩니다.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="설정 모달 닫기"
            className="flex h-10 w-10 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div
          className={`mb-4 flex items-center gap-2 rounded-2xl px-3.5 py-2.5 text-xs font-medium ${
            currentCfg.isConfigured
              ? 'bg-emerald-50 text-emerald-700'
              : 'bg-amber-50 text-amber-800'
          }`}
        >
          {currentCfg.isConfigured ? (
            <>
              <Wifi className="h-4 w-4 shrink-0" />
              <span>현재 설정: 실연동 모드 ({new URL(currentCfg.url).hostname})</span>
            </>
          ) : (
            <>
              <WifiOff className="h-4 w-4 shrink-0" />
              <span>현재 설정: 로컬 Fallback 모드 (기본값 또는 미설정)</span>
            </>
          )}
        </div>

        <form onSubmit={handleSaveAndTest} className="space-y-3.5">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              SUPABASE_URL
            </label>
            <input
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://xxxxx.supabase.co"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-[#4F46E5] focus:bg-white"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              SUPABASE_ANON_KEY
            </label>
            <textarea
              rows={3}
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              placeholder="sb_publishable_... 또는 eyJ..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-xs text-slate-900 outline-none focus:border-[#4F46E5] focus:bg-white"
            />
          </div>

          {statusMsg && (
            <div
              className={`flex items-start gap-2 rounded-xl px-3 py-2.5 text-xs font-medium ${
                statusMsg.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
              }`}
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{statusMsg.text}</span>
            </div>
          )}

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={handleReset}
              className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              기본값
            </button>
            <button
              type="submit"
              disabled={isTesting}
              className="flex h-11 flex-1 items-center justify-center rounded-xl bg-[#4F46E5] text-sm font-semibold text-white transition-colors hover:bg-[#4338CA] disabled:opacity-60"
            >
              {isTesting ? '연결 확인 중...' : '저장하고 즉시 실연동'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
