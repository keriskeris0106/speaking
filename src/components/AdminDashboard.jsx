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
    <div className="max-w-xl mx-auto min-h-[calc(100vh-65px)] bg-[#FAF7F2] text-slate-900 p-4 space-y-6 pb-12">
      
      {/* Admin Header */}
      <div className="flex items-center justify-between border-b border-amber-200/80 pb-3">
        <button
          onClick={onBack}
          className="px-3 py-1.5 rounded-xl bg-white border border-amber-200 text-slate-800 hover:bg-amber-50 flex items-center gap-1 text-xs font-bold shadow-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>나가기</span>
        </button>

        <h2 className="text-base font-black text-emerald-800 flex items-center gap-1.5">
          <ShieldCheck className="w-5 h-5 text-emerald-600" />
          관리자 대시보드 (PIN 0000)
        </h2>

        <span className="text-xs font-black text-emerald-900 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
          총 {students.length}명 학생 등록
        </span>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-slate-600 text-xs font-semibold animate-pulse">
          학생 대시보드 데이터를 불러오는 중입니다...
        </div>
      ) : students.length === 0 ? (
        <div className="text-center py-16 text-slate-600 space-y-2 bg-white border border-amber-200/80 rounded-3xl p-6 shadow-sm">
          <Users className="w-12 h-12 mx-auto text-slate-400 stroke-1" />
          <p className="text-xs font-bold text-slate-800">아직 접속한 학생이 없습니다.</p>
          <p className="text-[11px] text-slate-500">첫 번째 학생이 4자리 PIN을 생성하여 로그인하면 여기에 자동으로 목록이 나타납니다.</p>
        </div>
      ) : (
        <>
          {/* Student Selector Cards */}
          <div>
            <p className="text-xs font-black text-slate-900 mb-2 flex items-center gap-1">
              <Users className="w-4 h-4 text-emerald-600" />
              학생 선택 (클릭하여 로그 보기):
            </p>

            <div className="grid grid-cols-2 gap-3">
              {students.map((st) => (
                <div
                  key={st.pin}
                  onClick={() => setSelectedStudentPin(st.pin)}
                  className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
                    selectedStudentPin === st.pin
                      ? 'bg-emerald-50 border-emerald-500 shadow-md ring-2 ring-emerald-500/20'
                      : 'bg-white border-amber-200/80 hover:border-amber-300 shadow-sm'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-black text-slate-900">학생 PIN: {st.pin}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 font-extrabold border border-emerald-200">
                      Lv.{st.level || 1}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 truncate font-semibold mb-1">[{st.title || '말문이 트이는 초보자'}]</p>
                  <div className="flex items-center gap-3 text-[10px] text-slate-500 font-bold">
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
              <div className="bg-white border border-amber-200/80 rounded-3xl p-4 grid grid-cols-3 gap-2 text-center shadow-sm">
                <div className="p-2.5 bg-slate-50 rounded-2xl border border-slate-100">
                  <span className="text-[10px] text-slate-500 font-bold block mb-1">총 대화 턴 수</span>
                  <span className="text-base font-black text-amber-700">{selectedStudent.totalTurns || 0}턴</span>
                </div>
                <div className="p-2.5 bg-slate-50 rounded-2xl border border-slate-100">
                  <span className="text-[10px] text-slate-500 font-bold block mb-1">누적 경험치</span>
                  <span className="text-base font-black text-orange-600">{selectedStudent.exp || 0} EXP</span>
                </div>
                <div className="p-2.5 bg-slate-50 rounded-2xl border border-slate-100">
                  <span className="text-[10px] text-slate-500 font-bold block mb-1">현재 레벨</span>
                  <span className="text-base font-black text-emerald-700">Lv.{selectedStudent.level || 1}</span>
                </div>
              </div>

              {/* Teacher Encouraging Note Sender */}
              <div className="bg-white border border-amber-200/80 rounded-3xl p-4 space-y-2 shadow-sm">
                <h3 className="text-xs font-black text-amber-900 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-amber-600" />
                  선생님 피드백 / 칭찬 메시지 작성 (학생 홈 화면 표출)
                </h3>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    placeholder="예: 오늘 발음이 아주 좋았어! 👏"
                    className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    onClick={handleSendTeacherNote}
                    className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1 shadow-sm"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>전송</span>
                  </button>
                </div>
                {noteStatus && (
                  <p className="text-[11px] text-emerald-700 font-bold">{noteStatus}</p>
                )}
              </div>

              {/* AI Correction Log Table */}
              <div className="space-y-3">
                <h3 className="text-xs font-black text-slate-900 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <MessageSquare className="w-4 h-4 text-amber-600" />
                    학생 발화 (Raw STT) vs AI 교정 로그 대조표
                  </span>
                  <span className="text-[10px] text-slate-500 font-semibold">수행평가 지도 데이터</span>
                </h3>

                {(!selectedStudent.chatLogs || selectedStudent.chatLogs.length === 0) ? (
                  <div className="text-center py-8 text-slate-500 text-xs bg-white border border-amber-200/80 rounded-2xl font-semibold">
                    아직 기록된 대화 로그가 없습니다.
                  </div>
                ) : (
                  <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
                    {selectedStudent.chatLogs.map((log, idx) => (
                      <div
                        key={idx}
                        className="p-4 rounded-2xl bg-white border border-amber-200/80 text-xs space-y-2 shadow-sm"
                      >
                        <div className="flex items-center justify-between text-[10px] text-slate-500 border-b border-slate-100 pb-1.5">
                          <span className="font-extrabold text-amber-900">{log.topicTitle || '회화 대화'}</span>
                          <span>{new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>

                        {/* Student Raw STT */}
                        <div className="flex items-start gap-2">
                          <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-800 font-bold text-[10px] shrink-0 border border-rose-200">
                            학생 Raw STT
                          </span>
                          <p className="text-slate-800 font-semibold leading-relaxed">{log.rawInput}</p>
                        </div>

                        {/* AI Corrected Sentence */}
                        <div className="flex items-start gap-2">
                          <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-900 font-bold text-[10px] shrink-0 border border-emerald-200">
                            AI 교정 표현
                          </span>
                          <p className="text-amber-900 font-extrabold leading-relaxed">{log.corrected}</p>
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
