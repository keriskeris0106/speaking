import React, { useState } from 'react';
import { speakText } from '../services/speechService';
import { Bookmark, Volume2, Trash2, ArrowLeft, Search, Sparkles } from './Icons';

export default function ScrapbookScreen({ scrapbook, onRemoveItem, onBack }) {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredItems = (scrapbook || []).filter(item => 
    item.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handlePlay = (text, rate = 1.0) => {
    speakText(text, rate);
  };

  return (
    <div className="max-w-md mx-auto min-h-[calc(100vh-65px)] bg-[#FAF7F2] text-slate-900 p-4 space-y-4 pb-12">
      
      {/* Top Header */}
      <div className="flex items-center justify-between border-b border-amber-200/80 pb-3">
        <button
          onClick={onBack}
          className="px-3 py-1.5 rounded-xl bg-white border border-amber-200 text-slate-800 hover:bg-amber-50 flex items-center gap-1 text-xs font-bold shadow-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>뒤로가기</span>
        </button>

        <h2 className="text-base font-black text-amber-900 flex items-center gap-1.5">
          <Bookmark className="w-5 h-5 fill-amber-500 text-amber-500" />
          단어·문장 보관함 (Scrapbook)
        </h2>

        <span className="text-xs font-black text-amber-900 bg-white px-3 py-1 rounded-full border border-amber-200 shadow-sm">
          {scrapbook.length}개 저장됨
        </span>
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="보관함 문장 검색..."
          className="w-full pl-10 pr-4 py-3 rounded-2xl bg-white border border-amber-200 text-xs font-semibold text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500 shadow-sm"
        />
      </div>

      {/* Item List */}
      {filteredItems.length === 0 ? (
        <div className="text-center py-16 text-slate-500 space-y-2 bg-white border border-amber-200/80 rounded-3xl p-6 shadow-sm">
          <Bookmark className="w-12 h-12 mx-auto text-amber-300 stroke-1" />
          <p className="text-xs font-bold text-slate-700">아직 저장된 문장이 없습니다.</p>
          <p className="text-[11px] text-slate-500">채팅 중 교정된 문장 옆 ★ 버튼을 눌러 보관함에 저장해 보세요!</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredItems.map((sentence, idx) => (
            <div
              key={idx}
              className="p-4 rounded-2xl bg-white border border-amber-200/90 hover:border-amber-400 transition-all shadow-sm space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-black text-slate-900 leading-relaxed">
                  "{sentence}"
                </p>

                <button
                  onClick={() => onRemoveItem(sentence)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                  title="삭제"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              {/* TTS Controls */}
              <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs">
                <span className="text-[11px] text-amber-800 font-bold flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  원어민 섀도잉 음성
                </span>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handlePlay(sentence, 1.0)}
                    className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold flex items-center gap-1 text-[11px] shadow-sm"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>1.0x 들어보기</span>
                  </button>
                  <button
                    onClick={() => handlePlay(sentence, 0.8)}
                    className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px]"
                  >
                    <span>🐢 0.8x</span>
                  </button>
                </div>
              </div>

            </div>
          ))}
        </div>
      )}

    </div>
  );
}
