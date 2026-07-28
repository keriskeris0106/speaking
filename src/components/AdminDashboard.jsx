import React, { useState, useEffect } from 'react';
import { getAllStudentsForAdmin, saveStudentProfile } from '../firebase/config';
import { 
  ShieldCheck, 
  Users, 
  MessageSquare, 
  Send, 
  ArrowLeft, 
  Sparkles 
} from './Icons';

export default function AdminDashboard({ onBack }) {
  const [students, setStudents] = useState([]);
  const [selectedStudentPin, setSelectedStudentPin] = useState(null);
  const [noteInput, setNoteInput] = useState('');
  const [noteStatus, setNoteStatus] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadStudents();
  }, []);

  const loadStudents = async () => {
    setIsLoading(true);
    const list = await getAllStudentsForAdmin();
    setStudents(list);
    if (list.length > 0 && !selectedStudentPin) {
      setSelectedStudentPin(list[0].pin);
    }
    setIsLoading(false);
  };

  const selectedStudent = students.find(s => s.pin === selectedStudentPin);

  const handleSendTeacherNote = async () => {
    if (!noteInput.trim() || !selectedStudentPin) return;

    const currentNotes = selectedStudent?.teacherNotes || [];
    const updatedNotes = [...currentNotes, noteInput.trim()];

    await saveStudentProfile(selectedStudentPin, { teacherNotes: updatedNotes });
    
    setNoteStatus('피드백이 학생 화면에 전송되었습니다! 🌟');
    setNoteInput('');
    loadStudents();

    setTimeout(() => setNoteStatus(''), 3000);
  };

  return (
    <div className="max-w-xl mx-auto min-h-[calc(100vh-65px)] bg-slate-950 text-slate-100 p-4 space-y-6 pb-12">
      
      {/* Admin Header */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
        <button
          onClick={onBack}
          className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white flex items-center gap-1 text-xs font-semibold"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>나가기</span>
        </button>

        <h2 className="text-base font-extrabold text-emerald-400 flex items-center gap-1.5">
          <ShieldCheck className="w-5 h-5 text-emerald-400" />
          관리자 대시보드 (PIN 0000)
        </h2>

        <span className="text-xs font-bold text-slate-400 bg-slate-900 px-2.5 py-1 rounded-full border border-slate-800">
          총 {students.length}명 학생 등록
        </span>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-slate-500 text-xs animate-pulse">
          학생 대시보드 데이터를 불러오는 중입니다...
        </div>
      ) : students.length === 0 ? (
        <div className="text-center py-16 text-slate-500 space-y-2 bg-slate-900 border border-slate-800 rounded-3xl p-6">
          <Users className="w-12 h-12 mx-auto text-slate-700 stroke-1" />
          <p className="text-xs font-semibold">아직 접속한 학생이 없습니다.</p>
          <p className="text-[11px]">첫 번째 학생이 4자리 PIN을 생성하여 로그인하면 여기에 자동으로 목록이 나타납니다.</p>
        </div>
      ) : (
        <>
          {/* Student Selector Cards */}
          <div>
            <p className="text-xs font-bold text-slate-300 mb-2 flex items-center gap-1">
              <Users className="w-4 h-4 text-emerald-400" />
              학생 선택 (클릭하여 로그 보기):
            </p>

            <div className="grid grid-cols-2 gap-3">
              {students.map((st) => (
                <div
                  key={st.pin}
                  onClick={() => setSelectedStudentPin(st.pin)}
                  className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
                    selectedStudentPin === st.pin
                      ? 'bg-emerald-950/40 border-emerald-500/80 shadow-lg shadow-emerald-500/10'
                      : 'bg-slate-900 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-black text-white">학생 PIN: {st.pin}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold">
                      Lv.{st.level || 1}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 truncate mb-1">[{st.title || '말문이 트이는 초보자'}]</p>
                  <div className="flex items-center gap-3 text-[10px] text-slate-500 font-medium">
                    <span>{st.totalTurns || 0}턴 진행</span>
                    <span>{st.scrapbook?.length || 0}개 저장</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Selected Student Details */}
          {selectedStudent && (
            <div className="space-y-4">
              
              {/* Stats Bar */}
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4 grid grid-cols-3 gap-2 text-center">
                <div className="p-2 bg-slate-950/60 rounded-2xl border border-slate-800/80">
                  <span className="text-[10px] text-slate-400 font-bold block mb-1">총 대화 턴 수</span>
                  <span className="text-base font-extrabold text-indigo-400">{selectedStudent.totalTurns || 0}턴</span>
                </div>
                <div className="p-2 bg-slate-950/60 rounded-2xl border border-slate-800/80">
                  <span className="text-[10px] text-slate-400 font-bold block mb-1">누적 경험치</span>
                  <span className="text-base font-extrabold text-yellow-400">{selectedStudent.exp || 0} EXP</span>
                </div>
                <div className="p-2 bg-slate-950/60 rounded-2xl border border-slate-800/80">
                  <span className="text-[10px] text-slate-400 font-bold block mb-1">현재 레벨</span>
                  <span className="text-base font-extrabold text-emerald-400">Lv.{selectedStudent.level || 1}</span>
                </div>
              </div>

              {/* Teacher Encouraging Note Sender */}
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4 space-y-2">
                <h3 className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  선생님 피드백 / 칭찬 메시지 작성 (학생 홈 화면에 표출)
                </h3>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    placeholder="예: 오늘 발음이 아주 좋았어! 👏"
                    className="flex-1 px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    onClick={handleSendTeacherNote}
                    className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold text-xs flex items-center gap-1 shadow-md shadow-emerald-500/20"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>전송</span>
                  </button>
                </div>
                {noteStatus && (
                  <p className="text-[11px] text-emerald-400 font-semibold">{noteStatus}</p>
                )}
              </div>

              {/* AI Correction Log Table (Raw STT vs AI Correction) */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold text-slate-200 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <MessageSquare className="w-4 h-4 text-indigo-400" />
                    학생 발화 (Raw STT) vs AI 교정 로그 대조표
                  </span>
                  <span className="text-[10px] text-slate-500 font-normal">수행평가 지도 데이터</span>
                </h3>

                {(!selectedStudent.chatLogs || selectedStudent.chatLogs.length === 0) ? (
                  <div className="text-center py-8 text-slate-500 text-xs bg-slate-900 border border-slate-800 rounded-2xl">
                    아직 기록된 대화 로그가 없습니다.
                  </div>
                ) : (
                  <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
                    {selectedStudent.chatLogs.map((log, idx) => (
                      <div
                        key={idx}
                        className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 text-xs space-y-2"
                      >
                        <div className="flex items-center justify-between text-[10px] text-slate-400 border-b border-slate-800 pb-1.5">
                          <span className="font-semibold text-indigo-300">{log.topicTitle || '회화 대화'}</span>
                          <span>{new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>

                        {/* Student Raw STT */}
                        <div className="flex items-start gap-2">
                          <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 font-bold text-[10px] shrink-0">
                            학생 Raw STT
                          </span>
                          <p className="text-slate-300 font-medium leading-relaxed">{log.rawInput}</p>
                        </div>

                        {/* AI Corrected Sentence */}
                        <div className="flex items-start gap-2">
                          <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold text-[10px] shrink-0">
                            AI 교정 표현
                          </span>
                          <p className="text-amber-300 font-bold leading-relaxed">{log.corrected}</p>
                        </div>

                      </div>
                    ))}
                  </div>
                )}
              </div>

            </div>
          )}
        </>
      )}

    </div>
  );
}
