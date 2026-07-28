import React from 'react';
import { Award, ShieldCheck, Bookmark, Settings, Sparkles } from './Icons';

export default function Header({ student, onOpenAdmin, onOpenScrapbook, onOpenSettings, currentTab, setCurrentTab }) {
  const exp = student?.exp || 0;
  const level = student?.level || 1;
  const title = student?.title || '말문이 트이는 초보자';
  const progressPercent = Math.min(100, Math.round((exp % 100) / 100 * 100));

  return (
    <header className="sticky top-0 z-40 bg-[#FAF7F2]/95 backdrop-blur-md border-b border-amber-200/60 text-slate-800 px-4 py-3 shadow-sm">
      <div className="max-w-md mx-auto flex items-center justify-between">
        
        {/* Logo & Brand */}
        <div 
          onClick={() => setCurrentTab('home')}
          className="flex items-center gap-2.5 cursor-pointer group"
        >
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-amber-500 via-orange-500 to-amber-600 flex items-center justify-center text-white shadow-md shadow-amber-500/20 group-hover:scale-105 transition-transform">
            <Sparkles className="w-5 h-5 text-yellow-100 animate-pulse" />
          </div>
          <div>
            <h1 className="font-extrabold text-lg tracking-tight text-slate-900 leading-tight">
              Speak & Grow
            </h1>
            <p className="text-[11px] text-amber-700 font-bold">AI 영어 회화</p>
          </div>
        </div>

        {/* EXP Bar & Title */}
        <div className="flex-1 mx-3 bg-white/90 rounded-2xl p-2 border border-amber-200/80 shadow-sm">
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="font-bold text-amber-900 flex items-center gap-1">
              <Award className="w-4 h-4 text-amber-500" />
              Lv.{level} <span className="text-slate-600 text-[11px] font-medium truncate max-w-[85px]">[{title}]</span>
            </span>
            <span className="text-[11px] text-amber-700 font-extrabold">{exp} EXP</span>
          </div>
          <div className="w-full bg-amber-100 rounded-full h-2 overflow-hidden">
            <div 
              className="bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 h-full rounded-full transition-all duration-500"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Quick Action Icons */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={onOpenScrapbook}
            className={`p-2.5 rounded-2xl border transition-all ${
              currentTab === 'scrapbook' 
                ? 'bg-amber-500 text-white border-amber-500 shadow-md shadow-amber-500/20' 
                : 'bg-white border-amber-200/80 text-slate-700 hover:bg-amber-50 hover:text-slate-900 shadow-sm'
            }`}
            title="단어/문장 보관함"
          >
            <Bookmark className="w-4.5 h-4.5" />
          </button>

          <button
            onClick={onOpenAdmin}
            className="p-2.5 rounded-2xl bg-white border border-amber-200/80 text-emerald-700 hover:bg-emerald-50 transition-all flex items-center gap-1 text-xs font-extrabold shadow-sm"
            title="관리자 (PIN 0000)"
          >
            <ShieldCheck className="w-4.5 h-4.5 text-emerald-600" />
            <span className="hidden sm:inline">관리자</span>
          </button>

          <button
            onClick={onOpenSettings}
            className="p-2.5 rounded-2xl bg-white border border-amber-200/80 text-slate-600 hover:text-slate-900 hover:bg-amber-50 transition-all shadow-sm"
            title="설정"
          >
            <Settings className="w-4.5 h-4.5" />
          </button>
        </div>

      </div>
    </header>
  );
}
