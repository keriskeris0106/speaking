import React, { useState, useEffect, useRef } from 'react';
import { triggerConfetti } from '../utils/confetti';
import { 
  speakText, 
  stopSpeech, 
  SpeechRecognizer 
} from '../services/speechService';
import { 
  formatWithStress, 
  checkRepeatMatch, 
  processStudentResponse 
} from '../services/aiService';
import { 
  Mic, 
  MicOff, 
  Volume2, 
  Star, 
  HelpCircle, 
  SkipForward, 
  ArrowLeft, 
  LogOut, 
  Languages, 
  CheckCircle2, 
  Sparkles 
} from './Icons';

export default function ChatScreen({ topic, student, onSaveScrapbook, onEndSession, onUpdateStudent }) {
  const [messages, setMessages] = useState([]);
  const [stage, setStage] = useState('STUDENT_SPEAK'); // STUDENT_SPEAK | DRILLING_REPEAT
  const [currentCorrection, setCurrentCorrection] = useState(null); // { rawText, correctedSentence, nextQuestion, koreanTranslation }
  
  // Drilling State
  const [repeatFailCount, setRepeatFailCount] = useState(0);
  const [showSkipButton, setShowSkipButton] = useState(false);
  const [consecutiveSuccess, setConsecutiveSuccess] = useState(0);

  // STT & Voice State
  const [isRecording, setIsRecording] = useState(false);
  const [sttTranscript, setSttTranscript] = useState('');
  const [sttStatusMsg, setSttStatusMsg] = useState('마이크 버튼을 누르고 말씀하세요');

  // UI Modals
  const [showSosModal, setShowSosModal] = useState(false);
  const [levelUpModal, setLevelUpModal] = useState(null); // string or null
  const [savedStarIds, setSavedStarIds] = useState(new Set());

  // Session duration tracking
  const sessionStartTime = useRef(Date.now());
  const recognizerRef = useRef(null);
  const messagesEndRef = useRef(null);

  // Initialize Chat with AI First Question
  useEffect(() => {
    recognizerRef.current = new SpeechRecognizer();

    const initialAiMsg = {
      id: Date.now(),
      sender: 'AI',
      text: topic.initialQuestion,
      translation: topic.initialTranslation,
      showTranslation: false
    };

    setMessages([initialAiMsg]);
    // Auto speak initial AI question
    speakText(topic.initialQuestion, 1.0);

    return () => {
      stopSpeech();
      if (recognizerRef.current) {
        recognizerRef.current.stopListening();
      }
    };
  }, [topic]);

  // Auto scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, currentCorrection, sttTranscript]);

  // Handle Speech Speech Synthesis
  const handlePlayTTS = (text, rate = 1.0) => {
    speakText(text, rate);
  };

  // Toggle Translation Visibility
  const toggleTranslation = (id) => {
    setMessages(prev => prev.map(msg => 
      msg.id === id ? { ...msg, showTranslation: !msg.showTranslation } : msg
    ));
  };

  // Start Mic Recording (Push-to-Talk)
  const handleMicMouseDown = () => {
    if (isRecording) return;
    stopSpeech();
    setIsRecording(true);
    setSttTranscript('');
    setSttStatusMsg('음성 듣는 중... (손을 떼면 완료)');

    recognizerRef.current.startListening(
      (text) => {
        setSttTranscript(text);
      },
      (err) => {
        setSttStatusMsg('음성 인식 오류: 다시 시도해 주세요.');
        setIsRecording(false);
      }
    );
  };

  // Stop Mic Recording
  const handleMicMouseUp = async () => {
    if (!isRecording) return;
    setIsRecording(false);
    recognizerRef.current.stopListening();

    const finalRaw = sttTranscript.trim();
    if (!finalRaw) {
      setSttStatusMsg('마이크 버튼을 누르고 말씀하세요');
      return;
    }

    // Branch 1: Normal Student Turn -> AI Intent Correction
    if (stage === 'STUDENT_SPEAK') {
      await handleStudentFirstTurn(finalRaw);
    } 
    // Branch 2: Drilling / Repeat Turn
    else if (stage === 'DRILLING_REPEAT') {
      handleStudentRepeatTurn(finalRaw);
    }
  };

  // Step 3 & 4: Process First Turn
  const handleStudentFirstTurn = async (rawText) => {
    setSttStatusMsg('AI가 의도를 파악하여 교정 문장을 만들고 있습니다...');
    
    // Add raw user message
    const userMsg = {
      id: Date.now(),
      sender: 'USER_RAW',
      text: rawText
    };
    setMessages(prev => [...prev, userMsg]);

    // AI Intent & Correction Processing
    const result = await processStudentResponse(
      rawText, 
      topic, 
      student?.level || 1, 
      consecutiveSuccess
    );

    setCurrentCorrection({
      id: Date.now() + 1,
      rawText,
      correctedSentence: result.correctedSentence,
      nextQuestion: result.nextQuestion,
      koreanTranslation: result.koreanTranslation,
      isLevelUp: result.isLevelUp
    });

    setStage('DRILLING_REPEAT');
    setRepeatFailCount(0);
    setShowSkipButton(false);
    setSttStatusMsg('위 교정 문장을 마이크를 누르고 똑같이 따라 읽어주세요! 🗣️');

    // Auto play corrected TTS
    speakText(result.correctedSentence, 1.0);
  };

  // Step 5: Process Drilling / Repeat Turn
  const handleStudentRepeatTurn = (repeatText) => {
    if (!currentCorrection) return;

    const isMatched = checkRepeatMatch(repeatText, currentCorrection.correctedSentence);

    if (isMatched) {
      // SUCCESS!
      setSttStatusMsg('완벽해요! 다음 질문으로 진행합니다 🎉');
      advanceTurn(true);
    } else {
      // FAIL
      const newFailCount = repeatFailCount + 1;
      setRepeatFailCount(newFailCount);
      
      if (newFailCount >= 2) {
        setShowSkipButton(true);
        setSttStatusMsg('단어가 조금 달라요! 2회 실패 시 스킵 버튼이 활성화됩니다.');
      } else {
        setSttStatusMsg('조금 더 또박또박 따라 읽어주세요! 1회 더 시도해 보세요.');
      }
    }
  };

  // Skip Button Action (Step 6)
  const handleSkipRepeat = () => {
    setSttStatusMsg('스킵되었습니다! 다음 대화로 진행합니다 ⏭️');
    advanceTurn(false);
  };

  // Advance to Next AI Question (Step 7 Check Level Up)
  const advanceTurn = (isSuccess) => {
    if (!currentCorrection) return;

    // Save Chat Log for Admin Dashboard
    const logEntry = {
      timestamp: new Date().toISOString(),
      topicId: topic.id,
      topicTitle: topic.title,
      rawInput: currentCorrection.rawText,
      corrected: currentCorrection.correctedSentence,
      nextQuestion: currentCorrection.nextQuestion,
      isSuccess
    };
    
    // Update EXP & consecutive success
    const newConsecutive = isSuccess ? consecutiveSuccess + 1 : 0;
    setConsecutiveSuccess(newConsecutive);

    const expGained = isSuccess ? 25 : 10;
    const newExp = (student?.exp || 0) + expGained;
    let newLevel = student?.level || 1;
    let newTitle = student?.title || '말문이 트이는 초보자';

    // Level up calculation
    if (newExp >= newLevel * 100) {
      newLevel += 1;
      if (newLevel >= 10) newTitle = '원어민 뺨치는 회화왕 👑';
      else if (newLevel >= 5) newTitle = '자신감 넘치는 스피커 🔥';
      else if (newLevel >= 2) newTitle = '말문이 빵 터진 학습자 ✨';
    }

    onUpdateStudent({
      exp: newExp,
      level: newLevel,
      title: newTitle,
      chatLogEntry: logEntry
    });

    // Add Correction & Next AI Message to History
    const aiNextMsg = {
      id: Date.now() + 10,
      sender: 'AI',
      text: currentCorrection.nextQuestion.replace('[LEVEL_UP]', '').trim(),
      translation: currentCorrection.koreanTranslation,
      showTranslation: false
    };

    setMessages(prev => [
      ...prev,
      {
        id: currentCorrection.id,
        sender: 'AI_CORRECTION',
        text: currentCorrection.correctedSentence,
        rawText: currentCorrection.rawText
      },
      aiNextMsg
    ]);

    // Check Level Up Modal
    if (currentCorrection.isLevelUp || newLevel > (student?.level || 1)) {
      triggerConfetti();
      setLevelUpModal("영어가 많이 늘었네! 이제 조금 더 긴 문장으로 이야기해 보자! 🚀");
    }

    // Reset Stage
    setCurrentCorrection(null);
    setStage('STUDENT_SPEAK');
    setSttStatusMsg('마이크 버튼을 누르고 답변해 주세요!');

    // Speak Next AI Question
    speakText(aiNextMsg.text, 1.0);
  };

  // Toggle Scrapbook Bookmark
  const handleSaveToScrapbook = (sentence) => {
    onSaveScrapbook(sentence);
    setSavedStarIds(prev => new Set(prev).add(sentence));
  };

  // End Session
  const handleFinishSession = () => {
    const elapsedSeconds = Math.round((Date.now() - sessionStartTime.current) / 1000);
    onEndSession(elapsedSeconds);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-65px)] max-w-md mx-auto bg-slate-950 text-slate-100">
      
      {/* Top Session Nav */}
      <div className="flex items-center justify-between px-4 py-2.5 bg-slate-900/90 border-b border-slate-800 backdrop-blur-md sticky top-0 z-10">
        <button
          onClick={handleFinishSession}
          className="p-1.5 rounded-xl bg-slate-800 text-slate-300 hover:text-white flex items-center gap-1 text-xs font-semibold"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>홈으로</span>
        </button>

        <div className="text-center">
          <span className="text-xs font-bold text-indigo-300 block">{topic.title}</span>
          <span className="text-[10px] text-slate-400 font-medium">페르소나: {topic.persona}</span>
        </div>

        <button
          onClick={handleFinishSession}
          className="px-2.5 py-1 rounded-xl bg-rose-500/20 border border-rose-500/30 text-rose-300 hover:bg-rose-500/30 text-xs font-bold flex items-center gap-1 transition-all"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>종료</span>
        </button>
      </div>

      {/* Chat Messages Scroll Container */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg) => (
          <div key={msg.id} className="space-y-1">
            
            {/* AI Question Bubble */}
            {msg.sender === 'AI' && (
              <div className="flex items-start gap-2.5 max-w-[88%]">
                <div className="w-8 h-8 rounded-2xl bg-indigo-600 flex items-center justify-center text-white text-xs font-black shadow-md shrink-0 mt-0.5">
                  AI
                </div>
                <div 
                  onClick={() => toggleTranslation(msg.id)}
                  className="rounded-2xl rounded-tl-none bg-slate-800 border border-slate-700/80 p-3.5 text-slate-100 shadow-md cursor-pointer hover:border-indigo-500/40 transition-all"
                >
                  <p className="text-sm font-medium leading-relaxed mb-2">{msg.text}</p>
                  
                  {/* Speaker Control & Translation indicator */}
                  <div className="flex items-center justify-between text-xs text-slate-400 border-t border-slate-700/60 pt-2 mt-1">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={(e) => { e.stopPropagation(); handlePlayTTS(msg.text, 1.0); }}
                        className="flex items-center gap-1 text-indigo-400 hover:text-indigo-300 font-semibold"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>1.0x</span>
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); handlePlayTTS(msg.text, 0.8); }}
                        className="flex items-center gap-1 text-slate-400 hover:text-slate-200 font-semibold"
                      >
                        <span>🐢 0.8x</span>
                      </button>
                    </div>

                    <span className="text-[10px] text-slate-500 flex items-center gap-1">
                      <Languages className="w-3 h-3 text-indigo-400" />
                      터치 시 한글
                    </span>
                  </div>

                  {msg.showTranslation && (
                    <div className="mt-2.5 p-2 rounded-xl bg-indigo-950/60 border border-indigo-500/30 text-xs text-indigo-200 font-medium">
                      💡 {msg.translation}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Student Raw STT Bubble */}
            {msg.sender === 'USER_RAW' && (
              <div className="flex justify-end">
                <div className="rounded-2xl rounded-tr-none bg-indigo-600/90 text-white p-3 max-w-[80%] text-sm font-medium shadow-md">
                  <p className="text-[10px] text-indigo-200 font-bold mb-0.5">내 답변 (Raw STT)</p>
                  {msg.text}
                </div>
              </div>
            )}

            {/* Saved Past Correction Bubble */}
            {msg.sender === 'AI_CORRECTION' && (
              <div className="rounded-2xl bg-amber-500/10 border border-amber-500/30 p-3 text-amber-100 text-xs my-2">
                <div className="flex items-center justify-between font-bold text-amber-300 mb-1">
                  <span>✨ 올바른 교정 표현</span>
                  <button
                    onClick={() => handleSaveToScrapbook(msg.text)}
                    className="flex items-center gap-1 text-amber-400 hover:text-amber-200"
                  >
                    <Star className={`w-3.5 h-3.5 ${savedStarIds.has(msg.text) ? 'fill-amber-400 text-amber-400' : ''}`} />
                    <span>저장</span>
                  </button>
                </div>
                <p className="text-sm font-semibold text-white">{msg.text}</p>
              </div>
            )}

          </div>
        ))}

        {/* Current Active Correction Card (Step 4 & 5 Drilling Focus) */}
        {currentCorrection && (
          <div className="my-4 rounded-3xl bg-gradient-to-br from-amber-500/20 via-orange-500/10 to-slate-900 border-2 border-amber-400/60 p-4 text-white shadow-2xl animate-fade-in">
            
            <div className="flex items-center justify-between mb-2">
              <span className="px-2.5 py-1 rounded-full bg-amber-400 text-slate-950 font-black text-[11px] flex items-center gap-1 shadow-sm">
                <Sparkles className="w-3 h-3 fill-slate-950" />
                AI 의도 파악 & 올바른 문장 교정
              </span>
              
              <button
                onClick={() => handleSaveToScrapbook(currentCorrection.correctedSentence)}
                className={`px-2.5 py-1 rounded-xl text-xs font-bold flex items-center gap-1 transition-all ${
                  savedStarIds.has(currentCorrection.correctedSentence)
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-slate-800 text-amber-300 border border-amber-500/40 hover:bg-amber-500/20'
                }`}
              >
                <Star className="w-3.5 h-3.5 fill-current" />
                <span>{savedStarIds.has(currentCorrection.correctedSentence) ? '저장됨 ★' : '보관함 저장'}</span>
              </button>
            </div>

            {/* Corrected Sentence with Stress Bolding */}
            <div className="bg-slate-950/80 rounded-2xl p-3.5 border border-amber-500/30 mb-3">
              <p className="text-xs text-amber-400 font-bold mb-1">원어민 추천 표현 (강세 강조):</p>
              <p className="text-base font-extrabold text-white leading-relaxed">
                {formatWithStress(currentCorrection.correctedSentence).split(' ').map((word, idx) => {
                  const isBold = word.startsWith('**') && word.endsWith('**');
                  const cleanWord = word.replace(/\*\*/g, '');
                  return (
                    <span 
                      key={idx} 
                      className={isBold ? 'text-amber-300 underline underline-offset-4 decoration-amber-400 font-black mr-1 inline-block' : 'mr-1 inline-block'}
                    >
                      {cleanWord}
                    </span>
                  );
                })}
              </p>
            </div>

            {/* Audio Playback Control */}
            <div className="flex items-center justify-between bg-slate-900/90 rounded-xl p-2 px-3 border border-slate-700/60 mb-3">
              <span className="text-xs text-slate-300 font-semibold">원어민 발음 듣기:</span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handlePlayTTS(currentCorrection.correctedSentence, 1.0)}
                  className="px-2.5 py-1 rounded-lg bg-amber-500/30 hover:bg-amber-500/50 text-amber-200 text-xs font-bold flex items-center gap-1"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>1.0x 정속</span>
                </button>
                <button
                  onClick={() => handlePlayTTS(currentCorrection.correctedSentence, 0.8)}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold flex items-center gap-1"
                >
                  <span>🐢 0.8x 천천히</span>
                </button>
              </div>
            </div>

            {/* Drilling Instruction Notice */}
            <div className="text-xs text-amber-200 font-semibold bg-amber-500/20 border border-amber-500/30 p-2.5 rounded-xl flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-amber-300 shrink-0" />
              <span>하단 마이크를 누르고 이 교정 문장을 따라 읽어야 다음 대화로 진행됩니다!</span>
            </div>

            {/* 2-Out Skip Button (Step 6) */}
            {showSkipButton && (
              <div className="mt-3 text-center animate-bounce">
                <button
                  onClick={handleSkipRepeat}
                  className="w-full py-2.5 rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-extrabold text-xs shadow-lg shadow-purple-500/30 flex items-center justify-center gap-2 hover:scale-[1.02] transition-transform"
                >
                  <SkipForward className="w-4 h-4 text-yellow-300" />
                  <span>⏭️ 스킵하고 대화 이어가기 (스트레스 방지)</span>
                </button>
              </div>
            )}

          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Bottom Push-To-Talk Controller */}
      <div className="p-4 bg-slate-900/95 border-t border-slate-800 rounded-t-3xl shadow-2xl backdrop-blur-xl">
        
        {/* Status helper text */}
        <p className="text-center text-xs font-semibold text-indigo-300 mb-3 animate-pulse">
          {sttStatusMsg}
        </p>

        <div className="flex items-center justify-between gap-3">
          
          {/* SOS Hint Button */}
          <button
            onClick={() => setShowSosModal(true)}
            className="p-3 rounded-2xl bg-slate-800 border border-slate-700 text-slate-300 hover:text-amber-300 hover:border-amber-500/50 flex flex-col items-center justify-center gap-1 transition-all text-[11px] font-bold"
          >
            <HelpCircle className="w-5 h-5 text-amber-400" />
            <span>SOS 힌트</span>
          </button>

          {/* Push-to-Talk Microphone Button */}
          <button
            onMouseDown={handleMicMouseDown}
            onMouseUp={handleMicMouseUp}
            onTouchStart={handleMicMouseDown}
            onTouchEnd={handleMicMouseUp}
            className={`flex-1 py-4 rounded-3xl font-black text-sm tracking-wide shadow-xl flex items-center justify-center gap-2 transition-all duration-200 select-none ${
              isRecording
                ? 'bg-rose-600 text-white scale-95 shadow-rose-600/50 animate-pulse'
                : stage === 'DRILLING_REPEAT'
                ? 'bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 text-slate-950 shadow-amber-500/30 hover:scale-[1.02]'
                : 'bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 text-white shadow-indigo-500/30 hover:scale-[1.02]'
            }`}
          >
            {isRecording ? (
              <>
                <MicOff className="w-6 h-6 animate-spin" />
                <span>녹음 중... (손을 떼면 입력)</span>
              </>
            ) : (
              <>
                <Mic className="w-6 h-6" />
                <span>{stage === 'DRILLING_REPEAT' ? '🎙️ 누르고 따라 읽기' : '🎙️ 누르고 말하기'}</span>
              </>
            )}
          </button>

        </div>
      </div>

      {/* SOS Hint Modal */}
      {showSosModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-3xl p-5 text-white shadow-2xl">
            <h3 className="text-base font-extrabold text-amber-300 mb-2 flex items-center gap-2">
              <HelpCircle className="w-5 h-5 text-amber-400" />
              추천 SOS 답변 힌트
            </h3>
            <p className="text-xs text-slate-400 mb-4">어떻게 말할지 막힐 때 아래 추천 문장을 따라 말해보세요!</p>

            <div className="space-y-2 mb-4">
              {topic.hints.map((hint, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    handlePlayTTS(hint, 1.0);
                    setSttTranscript(hint);
                    setShowSosModal(false);
                  }}
                  className="w-full text-left p-3 rounded-2xl bg-slate-800 hover:bg-indigo-600/30 border border-slate-700 text-xs font-semibold text-slate-200 transition-all flex items-center justify-between"
                >
                  <span>"{hint}"</span>
                  <Volume2 className="w-4 h-4 text-indigo-400 shrink-0 ml-2" />
                </button>
              ))}
            </div>

            <button
              onClick={() => setShowSosModal(false)}
              className="w-full py-2.5 rounded-2xl bg-slate-800 text-slate-400 text-xs font-bold hover:text-white"
            >
              닫기
            </button>
          </div>
        </div>
      )}

      {/* Level Up Modal (Step 7) */}
      {levelUpModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-xs bg-slate-900 border-2 border-indigo-500 rounded-3xl p-6 text-center text-white shadow-2xl animate-bounce">
            <div className="w-16 h-16 mx-auto mb-3 rounded-2xl bg-gradient-to-tr from-yellow-400 to-amber-500 flex items-center justify-center shadow-lg">
              <Sparkles className="w-8 h-8 text-slate-950" />
            </div>

            <h3 className="text-xl font-black text-yellow-300 mb-2">LEVEL UP! 🎉</h3>
            <p className="text-xs text-slate-200 leading-relaxed font-semibold mb-6">
              {levelUpModal}
            </p>

            <button
              onClick={() => setLevelUpModal(null)}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-indigo-500 to-purple-600 font-extrabold text-sm shadow-lg shadow-indigo-500/30"
            >
              계속 도전하기! 🔥
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
