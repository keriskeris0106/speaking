import React from 'react';
import { TOPICS } from '../services/aiService';
import { MessageSquare, Clock, HeartHandshake, ChevronRight, Zap } from './Icons';

export default function HomeScreen({ student, onSelectTopic }) {
  const teacherNotes = student?.teacherNotes || [];
  const latestNote = teacherNotes.length > 0 ? teacherNotes[teacherNotes.length - 1] : null;

  return (
    <div className="space-y-6 pb-8 text-slate-900">
      
      {/* Welcome Banner - Warm Cream Ivory Card with Crisp Black Text */}
      <div className="relative overflow-hidden rounded-3xl bg-amber-100/90 border-2 border-amber-400 p-6 text-slate-900 shadow-md">
        
        <div className="flex items-center justify-between mb-3">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-amber-300 text-slate-950 text-xs font-black border border-amber-400 shadow-sm">
            <Zap className="w-4 h-4 text-slate-950" />
            학생 PIN: {student?.pin}
          </span>
          <span className="text-xs text-slate-950 font-black flex items-center gap-1">
            <Clock className="w-4 h-4 text-amber-800" />
            총 대화 {student?.totalTurns || 0}턴
          </span>
        </div>

        <h2 className="text-xl font-black tracking-tight mb-1 text-slate-950">
          반가워요! <span className="text-amber-900 underline decoration-amber-500 underline-offset-4 font-black">[{student?.title || '말문이 트이는 초보자'}]</span>
        </h2>
        <p className="text-xs text-slate-900 font-extrabold leading-relaxed">
          오늘 어떤 상황에서 영어로 이야기해 볼까요? 실수해도 전혀 상관없어요!
        </p>

        {/* Teacher Note Box if present */}
        {latestNote && (
          <div className="mt-4 p-4 rounded-2xl bg-white text-slate-950 border-2 border-amber-300 flex items-start gap-3 shadow-sm">
            <HeartHandshake className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-black text-amber-950 mb-0.5">선생님의 응원 피드백</p>
              <p className="text-xs text-slate-950 font-extrabold leading-snug">{latestNote}</p>
            </div>
          </div>
        )}
      </div>

      {/* Topic Selection Grid */}
      <div>
        <div className="flex items-center justify-between mb-3.5 px-1">
          <h3 className="text-base font-black text-slate-950 flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-amber-800" />
            대화 상황 & 페르소나 선택
          </h3>
          <span className="text-xs text-slate-900 font-black">터치하여 시작</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {TOPICS.map((topic) => (
            <div
              key={topic.id}
              onClick={() => onSelectTopic(topic)}
              className="group relative overflow-hidden rounded-3xl bg-white border-2 border-amber-200 p-5 hover:border-amber-500 transition-all duration-200 cursor-pointer shadow-sm hover:shadow-md active:scale-[0.99]"
            >
              <div className="flex items-start justify-between mb-3">
                <span className="text-4xl p-2.5 rounded-2xl bg-amber-50 border border-amber-200 shadow-inner">
                  {topic.emoji}
                </span>
                <span className="text-xs font-black px-3.5 py-1.5 rounded-xl bg-amber-500 text-slate-950 border border-amber-600 shadow-sm">
                  대화하기
                </span>
              </div>

              <h4 className="font-black text-base text-slate-950 group-hover:text-amber-800 transition-colors mb-1">
                {topic.title}
              </h4>
              <p className="text-xs text-slate-900 mb-4 line-clamp-1 font-bold">
                AI 페르소나: <span className="text-slate-950 font-black">{topic.persona}</span>
              </p>

              <div className="flex items-center text-xs text-amber-950 font-black group-hover:translate-x-1 transition-transform">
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
