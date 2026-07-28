import React from 'react';
import { TOPICS } from '../services/aiService';
import { MessageSquare, Clock, HeartHandshake, ChevronRight, Zap } from './Icons';

export default function HomeScreen({ student, onSelectTopic }) {
  const teacherNotes = student?.teacherNotes || [];
  const latestNote = teacherNotes.length > 0 ? teacherNotes[teacherNotes.length - 1] : null;

  return (
    <div className="space-y-6 pb-8">
      
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 p-6 text-white shadow-lg">
        <div className="absolute top-0 right-0 -mt-4 -mr-4 w-32 h-32 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        
        <div className="flex items-center justify-between mb-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 text-white text-xs font-black backdrop-blur-sm">
            <Zap className="w-3.5 h-3.5 text-yellow-200 animate-pulse" />
            학생 PIN: {student?.pin}
          </span>
          <span className="text-xs text-amber-100 font-bold flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            총 대화 {student?.totalTurns || 0}턴
          </span>
        </div>

        <h2 className="text-xl font-black tracking-tight mb-1 text-white">
          반가워요! <span className="underline decoration-yellow-300 underline-offset-4">[{student?.title || '말문이 트이는 초보자'}]</span>
        </h2>
        <p className="text-xs text-amber-50 font-medium leading-relaxed">
          오늘 어떤 상황에서 영어로 이야기해 볼까요? 실수해도 전혀 상관없어요!
        </p>

        {/* Teacher Note Box if present */}
        {latestNote && (
          <div className="mt-4 p-4 rounded-2xl bg-white/95 text-slate-900 border border-amber-200 flex items-start gap-3 shadow-md">
            <HeartHandshake className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-black text-amber-800 mb-0.5">선생님의 응원 피드백</p>
              <p className="text-xs text-slate-800 font-semibold leading-snug">{latestNote}</p>
            </div>
          </div>
        )}
      </div>

      {/* Topic Selection Grid */}
      <div>
        <div className="flex items-center justify-between mb-3.5 px-1">
          <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-amber-600" />
            대화 상황 & 페르소나 선택
          </h3>
          <span className="text-xs text-slate-500 font-semibold">터치하여 시작</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {TOPICS.map((topic) => (
            <div
              key={topic.id}
              onClick={() => onSelectTopic(topic)}
              className="group relative overflow-hidden rounded-3xl bg-white border border-amber-200/80 p-5 hover:border-amber-500 transition-all duration-200 cursor-pointer shadow-sm hover:shadow-md active:scale-[0.99]"
            >
              <div className="flex items-start justify-between mb-3">
                <span className="text-4xl p-2.5 rounded-2xl bg-amber-50 border border-amber-100 shadow-inner">
                  {topic.emoji}
                </span>
                <span className="text-xs font-black px-3 py-1.5 rounded-xl bg-amber-100 text-amber-900 border border-amber-200 group-hover:bg-amber-500 group-hover:text-white transition-colors">
                  대화하기
                </span>
              </div>

              <h4 className="font-black text-base text-slate-900 group-hover:text-amber-700 transition-colors mb-1">
                {topic.title}
              </h4>
              <p className="text-xs text-slate-600 mb-4 line-clamp-1 font-semibold">
                AI 페르소나: <span className="text-slate-900 font-extrabold">{topic.persona}</span>
              </p>

              <div className="flex items-center text-xs text-amber-700 font-extrabold group-hover:translate-x-1 transition-transform">
                <span>첫 질문 들으며 시작하기</span>
                <ChevronRight className="w-4 h-4 ml-1" />
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}
