import React from 'react';
import { Award, ShieldCheck, Bookmark, Settings, Sparkles } from './Icons';

export default function Header({ student, onOpenAdmin, onOpenScrapbook, onOpenSettings, currentTab, setCurrentTab }) {
  const exp = student?.exp || 0;
  const level = student?.level || 1;
  const title = student?.title || '말문이 트이는 초보자';
  const progressPercent = Math.min(100, Math.round((exp % 100) / 100 * 100));

  return (
    <header className="sticky top-0 z-50 bg-[#FAF7F2] border-b-2 border-amber-200/90 text-slate-900 px-4 py-3 shadow-md">
      <div className="max-w-md mx-auto flex items-center justify-between">
        
        {/* Logo & Brand */}
        <div 
          onClick={() => setCurrentTab('home')}
          className="flex items-center gap-2.5 cursor-pointer group"
        >
          <div className="w-10 h-10 rounded-2xl bg-amber-500 flex items-center justify-center text-slate-950 shadow-sm group-hover:scale-105 transition-transform">
            <Sparkles className="w-5 h-5 text-slate-950 animate-pulse" />
          </div>
          <div>
            <h1 className="font-black text-lg tracking-tight text-slate-900 leading-tight">
              Speak & Grow
            </h1>
            <p className="text-[11px] text-amber-900 font-extrabold">AI 영어 회화</p>
          </div>
        </div>

        {/* EXP Bar & Title */}
        <div className="flex-1 mx-3 bg-white rounded-2xl p-2 border border-amber-300 shadow-sm">
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="font-black text-slate-900 flex items-center gap-1">
              <Award className="w-4 h-4 text-amber-600" />
              Lv.{level} <span className="text-slate-900 text-[11px] font-black truncate max-w-[85px]">[{title}]</span>
            </span>
            <span className="text-[11px] text-amber-900 font-black">{exp} EXP</span>
          </div>
          <div className="w-full bg-amber-100 rounded-full h-2 overflow-hidden border border-amber-200">
            <div 
              className="bg-amber-500 h-full rounded-full transition-all duration-500"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Quick Action Icons */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={onOpenScrapbook}
            className={`p-2.5 rounded-2xl border-2 transition-all ${
              currentTab === 'scrapbook' 
                ? 'bg-amber-500 text-white border-amber-600 shadow-sm' 
                : 'bg-white border-amber-300 text-slate-900 hover:bg-amber-100 shadow-sm'
            }`}
            title="단어/문장 보관함"
          >
            <Bookmark className="w-4.5 h-4.5" />
          </button>

          <button
            onClick={onOpenAdmin}
            className="p-2.5 rounded-2xl bg-white border-2 border-emerald-400 text-emerald-950 hover:bg-emerald-100 transition-all flex items-center gap-1 text-xs font-black shadow-sm"
            title="관리자 (PIN 0000)"
          >
            <ShieldCheck className="w-4.5 h-4.5 text-emerald-700" />
            <span className="hidden sm:inline">관리자</span>
          </button>

          <button
            onClick={onOpenSettings}
            className="p-2.5 rounded-2xl bg-white border-2 border-amber-300 text-slate-900 hover:bg-amber-100 transition-all shadow-sm"
            title="설정"
          >
            <Settings className="w-4.5 h-4.5" />
          </button>
        </div>

      </div>
    </header>
  );
}
