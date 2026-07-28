import React, { useState, useEffect, useRef } from 'react';
import { triggerConfetti } from '../utils/confetti';
import { 
  speakText, 
  stopSpeech, 
  SpeechRecognizer,
  isSpeechRecognitionSupported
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
  Sparkles,
  Send,
  Keyboard
} from './Icons';

export default function ChatScreen({ topic, student, onSaveScrapbook, onEndSession, onUpdateStudent }) {
  const [messages, setMessages] = useState([]);
  const [stage, setStage] = useState('STUDENT_SPEAK'); // STUDENT_SPEAK | DRILLING_REPEAT
  const [currentCorrection, setCurrentCorrection] = useState(null);
  
  // Drilling State
  const [repeatFailCount, setRepeatFailCount] = useState(0);
  const [showSkipButton, setShowSkipButton] = useState(false);
  const [consecutiveSuccess, setConsecutiveSuccess] = useState(0);

  // STT & Voice State
  const [isRecording, setIsRecording] = useState(false);
  const [sttTranscript, setSttTranscript] = useState('');
  const [sttStatusMsg, setSttStatusMsg] = useState('마이크 버튼을 누르고 말씀하세요');

  // Text Input Fallback
  const [showKeyboardInput, setShowKeyboardInput] = useState(false);
  const [textInputValue, setTextInputValue] = useState('');

  // UI Modals
  const [showSosModal, setShowSosModal] = useState(false);
  const [levelUpModal, setLevelUpModal] = useState(null);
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
    speakText(topic.initialQuestion, 1.0);

    return () => {
      stopSpeech();
      if (recognizerRef.current) {
        recognizerRef.current.stopListening();
      }
    };
  }, [topic]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, currentCorrection, sttTranscript]);

  const handlePlayTTS = (text, rate = 1.0) => {
    speakText(text, rate);
  };

  const toggleTranslation = (id) => {
    setMessages(prev => prev.map(msg => 
      msg.id === id ? { ...msg, showTranslation: !msg.showTranslation } : msg
    ));
  };

  // Start Mic Recording (Push-to-Talk)
  const handleMicMouseDown = (e) => {
    if (e) e.preventDefault();
    if (isRecording) return;
    stopSpeech();

    if (!isSpeechRecognitionSupported()) {
      setSttStatusMsg('이 브라우저는 음성 인식을 지원하지 않습니다. 키보드 입력을 사용해 주세요.');
      setShowKeyboardInput(true);
      return;
    }

    setIsRecording(true);
    setSttTranscript('');
    setSttStatusMsg('음성 듣는 중... (손을 떼면 완료)');

    recognizerRef.current.startListening(
      (text) => {
        setSttTranscript(text);
      },
      (friendlyErr) => {
        setIsRecording(false);
        setSttStatusMsg(friendlyErr);
      },
      () => {
        setIsRecording(false);
      }
    );
  };

  // Stop Mic Recording
  const handleMicMouseUp = async (e) => {
    if (e) e.preventDefault();
    if (!isRecording) return;
    setIsRecording(false);

    if (recognizerRef.current) {
      recognizerRef.current.stopListening();
    }

    const finalRaw = sttTranscript.trim();
    if (!finalRaw) {
      setSttStatusMsg('마이크 버튼을 누르고 말씀하거나, 텍스트 입력을 사용해 보세요!');
      return;
    }

    await submitStudentText(finalRaw);
  };

  // Submit Text (via STT or Keyboard Fallback)
  const submitStudentText = async (text) => {
    const cleanText = text.trim();
    if (!cleanText) return;

    if (stage === 'STUDENT_SPEAK') {
      await handleStudentFirstTurn(cleanText);
    } else if (stage === 'DRILLING_REPEAT') {
      handleStudentRepeatTurn(cleanText);
    }
  };

  // Step 3 & 4: Process First Turn
  const handleStudentFirstTurn = async (rawText) => {
    setSttStatusMsg('AI가 의도를 파악하여 올바른 표현으로 교정 중입니다...');
    
    const userMsg = {
      id: Date.now(),
      sender: 'USER_RAW',
      text: rawText
    };
    setMessages(prev => [...prev, userMsg]);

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

    speakText(result.correctedSentence, 1.0);
  };

  // Step 5: Process Drilling Turn
  const handleStudentRepeatTurn = (repeatText) => {
    if (!currentCorrection) return;

    const isMatched = checkRepeatMatch(repeatText, currentCorrection.correctedSentence);

    if (isMatched) {
      setSttStatusMsg('완벽해요! 다음 질문으로 진행합니다 🎉');
      advanceTurn(true);
    } else {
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

  const handleSkipRepeat = () => {
    setSttStatusMsg('스킵되었습니다! 다음 대화로 진행합니다 ⏭️');
    advanceTurn(false);
  };

  const advanceTurn = (isSuccess) => {
    if (!currentCorrection) return;

    const logEntry = {
      timestamp: new Date().toISOString(),
      topicId: topic.id,
      topicTitle: topic.title,
      rawInput: currentCorrection.rawText,
      corrected: currentCorrection.correctedSentence,
      nextQuestion: currentCorrection.nextQuestion,
      isSuccess
    };
    
    const newConsecutive = isSuccess ? consecutiveSuccess + 1 : 0;
    setConsecutiveSuccess(newConsecutive);

    const expGained = isSuccess ? 25 : 10;
    const newExp = (student?.exp || 0) + expGained;
    let newLevel = student?.level || 1;
    let newTitle = student?.title || '말문이 트이는 초보자';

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

    if (currentCorrection.isLevelUp || newLevel > (student?.level || 1)) {
      triggerConfetti();
      setLevelUpModal("영어가 많이 늘었네! 이제 조금 더 긴 문장으로 이야기해 보자! 🚀");
    }

    setCurrentCorrection(null);
    setStage('STUDENT_SPEAK');
    setSttStatusMsg('마이크 버튼을 누르고 답변해 주세요!');

    speakText(aiNextMsg.text, 1.0);
  };

  const handleSaveToScrapbook = (sentence) => {
    onSaveScrapbook(sentence);
    setSavedStarIds(prev => new Set(prev).add(sentence));
  };

  const handleFinishSession = () => {
    const elapsedSeconds = Math.round((Date.now() - sessionStartTime.current) / 1000);
    onEndSession(elapsedSeconds);
  };

  const handleKeyboardFormSubmit = (e) => {
    e.preventDefault();
    if (!textInputValue.trim()) return;
    submitStudentText(textInputValue.trim());
    setTextInputValue('');
  };

  return (
    <div className="flex flex-col h-[calc(100vh-65px)] max-w-md mx-auto bg-[#FAF7F2] text-slate-900">
      
      {/* Top Session Nav */}
      <div className="flex items-center justify-between px-4 py-2.5 bg-white border-b border-amber-200/80 sticky top-0 z-10 shadow-sm">
        <button
          onClick={handleFinishSession}
          className="px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-slate-800 hover:bg-slate-200 flex items-center gap-1 text-xs font-bold"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>홈으로</span>
        </button>

        <div className="text-center">
          <span className="text-xs font-black text-amber-900 block">{topic.title}</span>
          <span className="text-[11px] text-slate-600 font-semibold">페르소나: {topic.persona}</span>
        </div>

        <button
          onClick={handleFinishSession}
          className="px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100 text-xs font-bold flex items-center gap-1 transition-all"
        >
          <LogOut className="w-4 h-4" />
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
                <div className="w-9 h-9 rounded-2xl bg-amber-500 flex items-center justify-center text-white text-xs font-black shadow-sm shrink-0 mt-0.5">
                  AI
                </div>
                <div 
                  onClick={() => toggleTranslation(msg.id)}
                  className="rounded-2xl rounded-tl-none bg-white border border-amber-200/90 p-4 text-slate-900 shadow-sm cursor-pointer hover:border-amber-400 transition-all"
                >
                  <p className="text-sm font-extrabold leading-relaxed mb-2 text-slate-900">{msg.text}</p>
                  
                  <div className="flex items-center justify-between text-xs border-t border-slate-100 pt-2 mt-1">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={(e) => { e.stopPropagation(); handlePlayTTS(msg.text, 1.0); }}
                        className="flex items-center gap-1 text-amber-700 hover:text-amber-900 font-black"
                      >
                        <Volume2 className="w-4 h-4" />
                        <span>1.0x</span>
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); handlePlayTTS(msg.text, 0.8); }}
                        className="flex items-center gap-1 text-slate-500 hover:text-slate-800 font-bold"
                      >
                        <span>🐢 0.8x</span>
                      </button>
                    </div>

                    <span className="text-[11px] text-amber-800 font-bold flex items-center gap-1">
                      <Languages className="w-3.5 h-3.5 text-amber-600" />
                      터치 시 한글
                    </span>
                  </div>

                  {msg.showTranslation && (
                    <div className="mt-2.5 p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 font-semibold">
                      💡 {msg.translation}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Student Raw STT Bubble */}
            {msg.sender === 'USER_RAW' && (
              <div className="flex justify-end">
                <div className="rounded-2xl rounded-tr-none bg-amber-500 text-white p-3.5 max-w-[80%] text-sm font-bold shadow-sm">
                  <p className="text-[10px] text-amber-100 font-extrabold mb-0.5">내 답변 (Raw STT)</p>
                  {msg.text}
                </div>
              </div>
            )}

            {/* Saved Past Correction Bubble */}
            {msg.sender === 'AI_CORRECTION' && (
              <div className="rounded-2xl bg-amber-100/90 border border-amber-300 p-3.5 text-slate-900 text-xs my-2 shadow-sm">
                <div className="flex items-center justify-between font-black text-amber-900 mb-1">
                  <span>✨ 올바른 교정 표현</span>
                  <button
                    onClick={() => handleSaveToScrapbook(msg.text)}
                    className="flex items-center gap-1 text-amber-800 hover:text-amber-950 font-bold"
                  >
                    <Star className={`w-4 h-4 ${savedStarIds.has(msg.text) ? 'fill-amber-500 text-amber-500' : ''}`} />
                    <span>저장</span>
                  </button>
                </div>
                <p className="text-sm font-extrabold text-slate-900">{msg.text}</p>
              </div>
            )}

          </div>
        ))}

        {/* Current Active Correction Card (Step 4 & 5 Drilling Focus) */}
        {currentCorrection && (
          <div className="my-4 rounded-3xl bg-amber-50 border-2 border-amber-400 p-4 text-slate-900 shadow-md animate-fade-in">
            
            <div className="flex items-center justify-between mb-2">
              <span className="px-3 py-1 rounded-full bg-amber-500 text-white font-black text-xs flex items-center gap-1 shadow-sm">
                <Sparkles className="w-3.5 h-3.5" />
                AI 의도 파악 & 올바른 문장 교정
              </span>
              
              <button
                onClick={() => handleSaveToScrapbook(currentCorrection.correctedSentence)}
                className={`px-3 py-1 rounded-xl text-xs font-black flex items-center gap-1 transition-all ${
                  savedStarIds.has(currentCorrection.correctedSentence)
                    ? 'bg-amber-500 text-white'
                    : 'bg-white text-amber-900 border border-amber-300 hover:bg-amber-100'
                }`}
              >
                <Star className="w-4 h-4 fill-current" />
                <span>{savedStarIds.has(currentCorrection.correctedSentence) ? '저장됨 ★' : '보관함 저장'}</span>
              </button>
            </div>

            {/* Corrected Sentence with Stress Bolding */}
            <div className="bg-white rounded-2xl p-4 border border-amber-200 mb-3 shadow-inner">
              <p className="text-xs text-amber-800 font-black mb-1">원어민 추천 표현 (강세 강조):</p>
              <p className="text-base font-black text-slate-900 leading-relaxed">
                {formatWithStress(currentCorrection.correctedSentence).split(' ').map((word, idx) => {
                  const isBold = word.startsWith('**') && word.endsWith('**');
                  const cleanWord = word.replace(/\*\*/g, '');
                  return (
                    <span 
                      key={idx} 
                      className={isBold ? 'text-amber-800 underline underline-offset-4 decoration-amber-500 font-black mr-1 inline-block' : 'mr-1 inline-block'}
                    >
                      {cleanWord}
                    </span>
                  );
                })}
              </p>
            </div>

            {/* Audio Playback Control */}
            <div className="flex items-center justify-between bg-white/90 rounded-xl p-2.5 px-3 border border-amber-200 mb-3">
              <span className="text-xs text-slate-700 font-bold">원어민 발음 듣기:</span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handlePlayTTS(currentCorrection.correctedSentence, 1.0)}
                  className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-black flex items-center gap-1 shadow-sm"
                >
                  <Volume2 className="w-4 h-4" />
                  <span>1.0x 정속</span>
                </button>
                <button
                  onClick={() => handlePlayTTS(currentCorrection.correctedSentence, 0.8)}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1"
                >
                  <span>🐢 0.8x 천천히</span>
                </button>
              </div>
            </div>

            {/* Drilling Instruction Notice */}
            <div className="text-xs text-amber-950 font-bold bg-amber-200/80 p-3 rounded-xl flex items-center gap-2 border border-amber-300">
              <CheckCircle2 className="w-5 h-5 text-amber-700 shrink-0" />
              <span>하단 마이크를 누르고 이 교정 문장을 따라 읽어야 다음 대화로 진행됩니다!</span>
            </div>

            {/* 2-Out Skip Button (Step 6) */}
            {showSkipButton && (
              <div className="mt-3 text-center animate-bounce">
                <button
                  onClick={handleSkipRepeat}
                  className="w-full py-3 rounded-2xl bg-amber-600 hover:bg-amber-700 text-white font-black text-xs shadow-md flex items-center justify-center gap-2"
                >
                  <SkipForward className="w-4 h-4 text-yellow-200" />
                  <span>⏭️ 스킵하고 대화 이어가기 (스트레스 방지)</span>
                </button>
              </div>
            )}

          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Bottom Push-To-Talk Controller */}
      <div className="p-4 bg-white border-t border-amber-200/80 rounded-t-3xl shadow-xl">
        
        {/* Status helper text */}
        <p className="text-center text-xs font-bold text-amber-900 mb-3 animate-pulse">
          {sttStatusMsg}
        </p>

        {/* Keyboard Input Fallback Toggle View */}
        {showKeyboardInput ? (
          <form onSubmit={handleKeyboardFormSubmit} className="flex items-center gap-2 mb-2">
            <input
              type="text"
              value={textInputValue}
              onChange={(e) => setTextInputValue(e.target.value)}
              placeholder={stage === 'DRILLING_REPEAT' ? '교정 문장을 입력해 보세요...' : '영어 문장을 직접 입력해 보세요...'}
              className="flex-1 px-4 py-3 rounded-2xl bg-slate-50 border border-amber-200 text-sm font-semibold text-slate-900 focus:outline-none focus:border-amber-500"
            />
            <button
              type="submit"
              className="px-4 py-3 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs flex items-center gap-1 shadow-md"
            >
              <Send className="w-4 h-4" />
              <span>전송</span>
            </button>
            <button
              type="button"
              onClick={() => setShowKeyboardInput(false)}
              className="px-3 py-3 rounded-2xl bg-slate-100 text-slate-600 text-xs font-bold"
            >
              닫기
            </button>
          </form>
        ) : null}

        <div className="flex items-center justify-between gap-3">
          
          {/* SOS Hint Button */}
          <button
            onClick={() => setShowSosModal(true)}
            className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 hover:bg-amber-100 flex flex-col items-center justify-center gap-1 transition-all text-xs font-black shadow-sm"
          >
            <HelpCircle className="w-5 h-5 text-amber-600" />
            <span>SOS 힌트</span>
          </button>

          {/* Push-to-Talk Microphone Button */}
          <button
            onMouseDown={handleMicMouseDown}
            onMouseUp={handleMicMouseUp}
            onTouchStart={handleMicMouseDown}
            onTouchEnd={handleMicMouseUp}
            className={`flex-1 py-4 rounded-3xl font-black text-sm tracking-wide shadow-lg flex items-center justify-center gap-2 transition-all duration-200 select-none ${
              isRecording
                ? 'bg-rose-600 text-white scale-95 shadow-rose-600/50 animate-pulse'
                : stage === 'DRILLING_REPEAT'
                ? 'bg-amber-500 text-white hover:bg-amber-600 shadow-amber-500/30'
                : 'bg-amber-500 text-white hover:bg-amber-600 shadow-amber-500/30'
            }`}
          >
            {isRecording ? (
              <>
                <MicOff className="w-6 h-6 animate-spin" />
                <span>녹음 중... (손을 떼면 완료)</span>
              </>
            ) : (
              <>
                <Mic className="w-6 h-6" />
                <span>{stage === 'DRILLING_REPEAT' ? '🎙️ 누르고 따라 읽기' : '🎙️ 누르고 말하기'}</span>
              </>
            )}
          </button>

          {/* Keyboard Input Toggle Button */}
          <button
            onClick={() => setShowKeyboardInput(!showKeyboardInput)}
            className="p-3 rounded-2xl bg-slate-100 border border-slate-200 text-slate-700 hover:bg-slate-200 flex flex-col items-center justify-center gap-1 transition-all text-xs font-bold shadow-sm"
            title="텍스트 직접 입력"
          >
            <Keyboard className="w-5 h-5 text-slate-700" />
            <span>직접입력</span>
          </button>

        </div>
      </div>

      {/* SOS Hint Modal */}
      {showSosModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-white border-2 border-amber-300 rounded-3xl p-6 text-slate-900 shadow-2xl">
            <h3 className="text-base font-black text-amber-900 mb-2 flex items-center gap-2">
              <HelpCircle className="w-5 h-5 text-amber-600" />
              추천 SOS 답변 힌트
            </h3>
            <p className="text-xs text-slate-600 font-semibold mb-4">어떻게 말할지 막힐 때 아래 추천 문장을 따라 말해보세요!</p>

            <div className="space-y-2.5 mb-5">
              {topic.hints.map((hint, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    handlePlayTTS(hint, 1.0);
                    submitStudentText(hint);
                    setShowSosModal(false);
                  }}
                  className="w-full text-left p-3.5 rounded-2xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-xs font-bold text-slate-900 transition-all flex items-center justify-between shadow-sm"
                >
                  <span>"{hint}"</span>
                  <Volume2 className="w-4 h-4 text-amber-600 shrink-0 ml-2" />
                </button>
              ))}
            </div>

            <button
              onClick={() => setShowSosModal(false)}
              className="w-full py-3 rounded-2xl bg-slate-100 text-slate-700 text-xs font-black hover:bg-slate-200"
            >
              닫기
            </button>
          </div>
        </div>
      )}

      {/* Level Up Modal */}
      {levelUpModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-xs bg-white border-4 border-amber-400 rounded-3xl p-6 text-center text-slate-900 shadow-2xl animate-bounce">
            <div className="w-16 h-16 mx-auto mb-3 rounded-2xl bg-gradient-to-tr from-amber-400 to-orange-500 flex items-center justify-center shadow-md">
              <Sparkles className="w-8 h-8 text-white" />
            </div>

            <h3 className="text-xl font-black text-amber-900 mb-2">LEVEL UP! 🎉</h3>
            <p className="text-xs text-slate-700 font-bold leading-relaxed mb-6">
              {levelUpModal}
            </p>

            <button
              onClick={() => setLevelUpModal(null)}
              className="w-full py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white font-black text-sm shadow-md"
            >
              계속 도전하기! 🔥
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
