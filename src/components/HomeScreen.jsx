import React from 'react';
import { TOPICS } from '../services/aiService';
import { MessageSquare, Clock, HeartHandshake, ChevronRight, Zap } from './Icons';

export default function HomeScreen({ student, onSelectTopic }) {
  const teacherNotes = student?.teacherNotes || [];
  const latestNote = teacherNotes.length > 0 ? teacherNotes[teacherNotes.length - 1] : null;

  return (
    <div className="space-y-6 pb-8">
      
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-900/80 via-purple-900/80 to-slate-900 border border-indigo-500/30 p-6 text-white shadow-xl">
        <div className="absolute top-0 right-0 -mt-4 -mr-4 w-32 h-32 bg-indigo-500/20 rounded-full blur-2xl pointer-events-none" />
        
        <div className="flex items-center justify-between mb-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-500/40 text-indigo-300 text-xs font-bold">
            <Zap className="w-3.5 h-3.5 text-yellow-300 animate-pulse" />
            학생 PIN: {student?.pin}
          </span>
          <span className="text-xs text-slate-400 font-semibold flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-indigo-400" />
            총 대화 {student?.totalTurns || 0}턴
          </span>
        </div>

        <h2 className="text-xl font-extrabold tracking-tight mb-1">
          반가워요! <span className="bg-gradient-to-r from-indigo-300 to-pink-300 bg-clip-text text-transparent">[{student?.title || '말문이 트이는 초보자'}]</span>
        </h2>
        <p className="text-xs text-slate-300 leading-relaxed">
          오늘 어떤 상황에서 영어로 이야기해 볼까요? 실수해도 전혀 상관없어요!
        </p>

        {/* Teacher Note Box if present */}
        {latestNote && (
          <div className="mt-4 p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-3">
            <HeartHandshake className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-[11px] font-bold text-amber-300 mb-0.5">선생님의 응원 피드백</p>
              <p className="text-xs text-amber-100/90 font-medium leading-snug">{latestNote}</p>
            </div>
          </div>
        )}
      </div>

      {/* Topic Selection Grid */}
      <div>
        <div className="flex items-center justify-between mb-3 px-1">
          <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-indigo-400" />
            대화 상황 & 페르소나 선택
          </h3>
          <span className="text-[11px] text-slate-400">터치하여 대화 시작</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {TOPICS.map((topic) => (
            <div
              key={topic.id}
              onClick={() => onSelectTopic(topic)}
              className="group relative overflow-hidden rounded-2xl bg-slate-900 border border-slate-800 p-4 hover:border-indigo-500/60 transition-all duration-300 cursor-pointer hover:shadow-lg hover:shadow-indigo-500/10 active:scale-[0.99]"
            >
              <div className={`absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl ${topic.bgGradient} opacity-10 group-hover:opacity-20 transition-opacity rounded-bl-full pointer-events-none`} />

              <div className="flex items-start justify-between mb-2">
                <span className="text-3xl p-2 rounded-2xl bg-slate-800 border border-slate-700/60 shadow-inner">
                  {topic.emoji}
                </span>
                <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-slate-800 text-indigo-300 border border-slate-700/80 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                  대화하기
                </span>
              </div>

              <h4 className="font-bold text-sm text-slate-100 group-hover:text-indigo-300 transition-colors mb-1">
                {topic.title}
              </h4>
              <p className="text-xs text-slate-400 mb-3 line-clamp-1 font-medium">
                AI 페르소나: <span className="text-slate-300">{topic.persona}</span>
              </p>

              <div className="flex items-center text-[11px] text-indigo-400/90 font-semibold group-hover:translate-x-1 transition-transform">
                <span>첫 질문 들으며 시작하기</span>
                <ChevronRight className="w-3.5 h-3.5 ml-1" />
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}
