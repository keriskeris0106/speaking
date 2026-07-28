import React, { useState } from 'react';
import { Settings, Key, X, CheckCircle2 } from './Icons';

export default function SettingsModal({ onClose }) {
  const [openAiKey, setOpenAiKey] = useState(localStorage.getItem('speak_grow_openai_key') || '');
  const [statusMsg, setStatusMsg] = useState('');

  const handleSave = () => {
    if (openAiKey.trim()) {
      localStorage.setItem('speak_grow_openai_key', openAiKey.trim());
    } else {
      localStorage.removeItem('speak_grow_openai_key');
    }

    setStatusMsg('설정이 성공적으로 저장되었습니다! 100% 무료 브라우저 음성 모드로 작동합니다.');
    setTimeout(() => {
      onClose();
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      {/* Solid opaque white card popup */}
      <div className="w-full max-w-sm bg-white border-2 border-amber-300 rounded-3xl p-6 text-slate-900 shadow-2xl space-y-4">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
            <Settings className="w-4 h-4 text-amber-600" />
            앱 및 AI 엔진 설정 (⚙️)
          </h3>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Free Mode Notice */}
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-start gap-2.5 text-xs text-emerald-900 shadow-sm">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-black text-emerald-900 mb-0.5">100% 무료 모드 가동 중</p>
            <p className="text-[11px] text-emerald-800 font-semibold leading-snug">
              별도의 API 결제 없이 브라우저 내장 음성(Web Speech STT/TTS)과 스마트 무료 알고리즘으로 완전하게 작동합니다.
            </p>
          </div>
        </div>

        {/* Optional OpenAI Key */}
        <div className="space-y-1.5">
          <label className="text-xs font-black text-slate-800 flex items-center gap-1.5">
            <Key className="w-4 h-4 text-amber-600" />
            OpenAI API Key (선택 사항):
          </label>
          <input
            type="password"
            value={openAiKey}
            onChange={(e) => setOpenAiKey(e.target.value)}
            placeholder="sk-proj-..."
            className="w-full px-3.5 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500 shadow-sm"
          />
          <p className="text-[10px] text-slate-500 font-medium">
            * 입력하지 않아도 무료 모드로 100% 이용 가능합니다.
          </p>
        </div>

        {statusMsg && (
          <p className="text-xs text-emerald-800 bg-emerald-100 border border-emerald-300 py-2.5 text-center rounded-xl font-black">
            {statusMsg}
          </p>
        )}

        {/* Buttons */}
        <div className="flex gap-2.5 pt-2">
          <button
            onClick={onClose}
            className="flex-1 py-3 rounded-2xl bg-slate-100 text-slate-700 text-xs font-black hover:bg-slate-200 transition-colors"
          >
            취소
          </button>
          <button
            onClick={handleSave}
            className="flex-1 py-3 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white font-black text-xs shadow-md shadow-amber-500/20 transition-all"
          >
            저장하기
          </button>
        </div>

      </div>
    </div>
  );
}
