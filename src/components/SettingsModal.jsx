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
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-3xl p-5 text-white shadow-2xl space-y-4">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
            <Settings className="w-4 h-4 text-indigo-400" />
            앱 및 AI 엔진 설정 (⚙️)
          </h3>
          <button
            onClick={onClose}
            className="p-1 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Free Mode Notice */}
        <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-start gap-2.5 text-xs text-emerald-200">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-emerald-300 mb-0.5">100% 무료 모드 가동 중</p>
            <p className="text-[11px] text-emerald-200/90 leading-snug">
              별도의 API 결제 없이 브라우저 내장 음성(Web Speech STT/TTS)과 스마트 무료 알고리즘으로 완전하게 작동합니다.
            </p>
          </div>
        </div>

        {/* Optional OpenAI Key */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
            <Key className="w-3.5 h-3.5 text-indigo-400" />
            OpenAI API Key (선택 사항):
          </label>
          <input
            type="password"
            value={openAiKey}
            onChange={(e) => setOpenAiKey(e.target.value)}
            placeholder="sk-proj-..."
            className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500"
          />
          <p className="text-[10px] text-slate-500">
            * 입력하지 않아도 무료 모드로 100% 이용 가능합니다.
          </p>
        </div>

        {statusMsg && (
          <p className="text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 py-2 text-center rounded-xl font-bold">
            {statusMsg}
          </p>
        )}

        {/* Buttons */}
        <div className="flex gap-2 pt-2">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 rounded-2xl bg-slate-800 text-slate-400 text-xs font-bold hover:text-white"
          >
            취소
          </button>
          <button
            onClick={handleSave}
            className="flex-1 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-md shadow-indigo-600/30"
          >
            저장하기
          </button>
        </div>

      </div>
    </div>
  );
}
