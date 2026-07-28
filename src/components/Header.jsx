import React from 'react';
import { Award, ShieldCheck, Bookmark, Settings, Sparkles } from './Icons';

export default function Header({ student, onOpenAdmin, onOpenScrapbook, onOpenSettings, currentTab, setCurrentTab }) {
  const exp = student?.exp || 0;
  const level = student?.level || 1;
  const title = student?.title || '말문이 트이는 초보자';
  const expMax = level * 100;
  const progressPercent = Math.min(100, Math.round((exp % 100) / 100 * 100));

  return (
    <header className="sticky top-0 z-40 bg-slate-900/90 backdrop-blur-md border-b border-slate-800 text-white px-4 py-3 shadow-lg">
      <div className="max-w-md mx-auto flex items-center justify-between">
        
        {/* Logo & Brand */}
        <div 
          onClick={() => setCurrentTab('home')}
          className="flex items-center gap-2 cursor-pointer group"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center text-white shadow-md shadow-indigo-500/30 group-hover:scale-105 transition-transform">
            <Sparkles className="w-5 h-5 text-yellow-300 animate-pulse" />
          </div>
          <div>
            <h1 className="font-extrabold text-base tracking-tight bg-gradient-to-r from-indigo-300 via-purple-200 to-pink-300 bg-clip-text text-transparent">
              Speak & Grow
            </h1>
            <p className="text-[10px] text-slate-400 font-medium">AI 영어 회화</p>
          </div>
        </div>

        {/* EXP Bar & Title */}
        <div className="flex-1 mx-3 bg-slate-800/80 rounded-xl p-2 border border-slate-700/50">
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="font-bold text-indigo-400 flex items-center gap-1">
              <Award className="w-3.5 h-3.5 text-yellow-400" />
              Lv.{level} <span className="text-slate-300 text-[11px] font-normal truncate max-w-[90px]">[{title}]</span>
            </span>
            <span className="text-[10px] text-slate-400 font-semibold">{exp} EXP</span>
          </div>
          <div className="w-full bg-slate-700 rounded-full h-2 overflow-hidden">
            <div 
              className="bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 h-full rounded-full transition-all duration-500"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Quick Action Icons */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={onOpenScrapbook}
            className={`p-2 rounded-xl border transition-all ${
              currentTab === 'scrapbook' 
                ? 'bg-amber-500/20 border-amber-500/50 text-amber-300' 
                : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
            }`}
            title="단어/문장 보관함"
          >
            <Bookmark className="w-4 h-4" />
          </button>

          <button
            onClick={onOpenAdmin}
            className="p-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-300 hover:text-indigo-400 transition-all flex items-center gap-1 text-xs font-semibold"
            title="관리자 (PIN 0000)"
          >
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span className="hidden sm:inline">관리자</span>
          </button>

          <button
            onClick={onOpenSettings}
            className="p-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-400 hover:text-slate-200 transition-all"
            title="설정"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>

      </div>
    </header>
  );
}
