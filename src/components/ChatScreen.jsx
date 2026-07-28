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

  // STT & Toggle Mic State
  const [isRecording, setIsRecording] = useState(false);
  const [sttTranscript, setSttTranscript] = useState('');
  const [sttStatusMsg, setSttStatusMsg] = useState('마이크 버튼을 한 번 눌러 말씀해 주세요 (토글 방식)');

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

  // Toggle Microphone Click Handler (1st click = Start, 2nd click = Stop & Submit)
  const handleToggleMicClick = () => {
    if (isRecording) {
      // 2nd Click -> Stop & Submit
      stopMicAndSubmit();
    } else {
      // 1st Click -> Start Recording
      startMicRecording();
    }
  };

  const startMicRecording = () => {
    stopSpeech();

    if (!isSpeechRecognitionSupported()) {
      setSttStatusMsg('이 브라우저는 음성 인식을 지원하지 않습니다. 아래 직접입력을 이용해 주세요.');
      setShowKeyboardInput(true);
      return;
    }

    setIsRecording(true);
    setSttTranscript('');
    setSttStatusMsg('🎙️ 음성 인식 중... 말씀하신 후 다시 마이크를 누르면 전송됩니다!');

    recognizerRef.current.startListening(
      // On live transcript result
      (liveText) => {
        setSttTranscript(liveText);
        setSttStatusMsg(`인식 중: "${liveText}" (마이크를 다시 누르면 완료)`);
      },
      // On friendly error
      (friendlyErr) => {
        setIsRecording(false);
        setSttStatusMsg(friendlyErr);
      },
      // On speech end
      (finalText) => {
        // Speech ended naturally
      }
    );
  };

  const stopMicAndSubmit = async () => {
    setIsRecording(false);
    let capturedText = sttTranscript;

    if (recognizerRef.current) {
      const lastText = recognizerRef.current.stopListening();
      if (lastText && lastText.length > capturedText.length) {
        capturedText = lastText;
      }
    }

    const cleanText = capturedText.trim();
    if (!cleanText) {
      setSttStatusMsg('소리가 인식되지 않았습니다. 마이크를 켜고 큰 소리로 말씀하거나 입력창을 이용해 보세요!');
      return;
    }

    setSttTranscript('');
    await submitStudentText(cleanText);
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
    setSttStatusMsg('마이크 버튼을 한 번 누르고 답변해 주세요!');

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
    <div className="flex flex-col h-[calc(100vh-65px)] max-w-md mx-auto bg-[#FAF7F2] text-slate-950">
      
      {/* Top Session Nav - Solid Opaque Background */}
      <div className="flex items-center justify-between px-4 py-3 bg-[#FAF7F2] border-b-2 border-amber-200/90 sticky top-0 z-20 shadow-sm">
        <button
          onClick={handleFinishSession}
          className="px-3 py-1.5 rounded-xl bg-white border border-amber-300 text-slate-950 hover:bg-amber-100 flex items-center gap-1 text-xs font-black shadow-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>홈으로</span>
        </button>

        <div className="text-center">
          <span className="text-xs font-black text-amber-950 block">{topic.title}</span>
          <span className="text-[11px] text-slate-900 font-extrabold">페르소나: {topic.persona}</span>
        </div>

        <button
          onClick={handleFinishSession}
          className="px-3 py-1.5 rounded-xl bg-rose-100 border border-rose-300 text-rose-950 hover:bg-rose-200 text-xs font-black flex items-center gap-1 shadow-sm"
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
                <div className="w-9 h-9 rounded-2xl bg-amber-500 flex items-center justify-center text-slate-950 text-xs font-black shadow-sm shrink-0 mt-0.5">
                  AI
                </div>
                <div 
                  onClick={() => toggleTranslation(msg.id)}
                  className="rounded-2xl rounded-tl-none bg-white border-2 border-amber-200 p-4 text-slate-950 shadow-sm cursor-pointer hover:border-amber-400 transition-all"
                >
                  <p className="text-sm font-black leading-relaxed mb-2 text-slate-950">{msg.text}</p>
                  
                  <div className="flex items-center justify-between text-xs border-t border-amber-100 pt-2 mt-1">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={(e) => { e.stopPropagation(); handlePlayTTS(msg.text, 1.0); }}
                        className="flex items-center gap-1 text-amber-900 hover:text-amber-950 font-black"
                      >
                        <Volume2 className="w-4 h-4" />
                        <span>1.0x</span>
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); handlePlayTTS(msg.text, 0.8); }}
                        className="flex items-center gap-1 text-slate-900 font-extrabold"
                      >
                        <span>🐢 0.8x</span>
                      </button>
                    </div>

                    <span className="text-[11px] text-amber-950 font-black flex items-center gap-1">
                      <Languages className="w-3.5 h-3.5 text-amber-700" />
                      터치 시 한글
                    </span>
                  </div>

                  {msg.showTranslation && (
                    <div className="mt-2.5 p-2.5 rounded-xl bg-amber-100 border border-amber-300 text-xs text-amber-950 font-black">
                      💡 {msg.translation}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Student Raw STT Bubble */}
            {msg.sender === 'USER_RAW' && (
              <div className="flex justify-end">
                <div className="rounded-2xl rounded-tr-none bg-amber-500 text-slate-950 p-3.5 max-w-[80%] text-sm font-black shadow-sm">
                  <p className="text-[10px] text-slate-900 font-black mb-0.5">내 답변 (Raw STT)</p>
                  {msg.text}
                </div>
              </div>
            )}

            {/* Saved Past Correction Bubble */}
            {msg.sender === 'AI_CORRECTION' && (
              <div className="rounded-2xl bg-amber-100 border-2 border-amber-300 p-3.5 text-slate-950 text-xs my-2 shadow-sm">
                <div className="flex items-center justify-between font-black text-amber-950 mb-1">
                  <span>✨ 올바른 교정 표현</span>
                  <button
                    onClick={() => handleSaveToScrapbook(msg.text)}
                    className="flex items-center gap-1 text-amber-900 hover:text-slate-950 font-black"
                  >
                    <Star className={`w-4 h-4 ${savedStarIds.has(msg.text) ? 'fill-amber-500 text-amber-600' : ''}`} />
                    <span>저장</span>
                  </button>
                </div>
                <p className="text-sm font-black text-slate-950">{msg.text}</p>
              </div>
            )}

          </div>
        ))}

        {/* Current Active Correction Card (Step 4 & 5 Drilling Focus) */}
        {currentCorrection && (
          <div className="my-4 rounded-3xl bg-amber-100/95 border-2 border-amber-500 p-4 text-slate-950 shadow-md animate-fade-in">
            
            <div className="flex items-center justify-between mb-2">
              <span className="px-3 py-1 rounded-full bg-amber-500 text-slate-950 font-black text-xs flex items-center gap-1 shadow-sm">
                <Sparkles className="w-3.5 h-3.5" />
                AI 의도 파악 & 올바른 문장 교정
              </span>
              
              <button
                onClick={() => handleSaveToScrapbook(currentCorrection.correctedSentence)}
                className={`px-3 py-1 rounded-xl text-xs font-black flex items-center gap-1 transition-all ${
                  savedStarIds.has(currentCorrection.correctedSentence)
                    ? 'bg-amber-500 text-slate-950 border border-amber-600'
                    : 'bg-white text-slate-950 border border-amber-300 hover:bg-amber-100'
                }`}
              >
                <Star className="w-4 h-4 fill-current" />
                <span>{savedStarIds.has(currentCorrection.correctedSentence) ? '저장됨 ★' : '보관함 저장'}</span>
              </button>
            </div>

            {/* Corrected Sentence with Stress Bolding */}
            <div className="bg-white rounded-2xl p-4 border border-amber-300 mb-3 shadow-inner">
              <p className="text-xs text-amber-950 font-black mb-1">원어민 추천 표현 (강세 강조):</p>
              <p className="text-base font-black text-slate-950 leading-relaxed">
                {formatWithStress(currentCorrection.correctedSentence).split(' ').map((word, idx) => {
                  const isBold = word.startsWith('**') && word.endsWith('**');
                  const cleanWord = word.replace(/\*\*/g, '');
                  return (
                    <span 
                      key={idx} 
                      className={isBold ? 'text-amber-950 underline underline-offset-4 decoration-amber-600 font-black mr-1 inline-block' : 'mr-1 inline-block'}
                    >
                      {cleanWord}
                    </span>
                  );
                })}
              </p>
            </div>

            {/* Audio Playback Control */}
            <div className="flex items-center justify-between bg-white rounded-xl p-2.5 px-3 border border-amber-300 mb-3">
              <span className="text-xs text-slate-950 font-black">원어민 발음 듣기:</span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handlePlayTTS(currentCorrection.correctedSentence, 1.0)}
                  className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-black flex items-center gap-1 shadow-sm"
                >
                  <Volume2 className="w-4 h-4" />
                  <span>1.0x 정속</span>
                </button>
                <button
                  onClick={() => handlePlayTTS(currentCorrection.correctedSentence, 0.8)}
                  className="px-3 py-1.5 rounded-lg bg-amber-200 text-slate-950 text-xs font-black flex items-center gap-1"
                >
                  <span>🐢 0.8x 천천히</span>
                </button>
              </div>
            </div>

            {/* Drilling Instruction Notice */}
            <div className="text-xs text-slate-950 font-black bg-amber-200/90 p-3 rounded-xl flex items-center gap-2 border border-amber-400">
              <CheckCircle2 className="w-5 h-5 text-amber-800 shrink-0" />
              <span>마이크를 한 번 누르고 이 교정 문장을 따라 읽은 후 다시 눌러주세요!</span>
            </div>

            {/* 2-Out Skip Button (Step 6) */}
            {showSkipButton && (
              <div className="mt-3 text-center animate-bounce">
                <button
                  onClick={handleSkipRepeat}
                  className="w-full py-3 rounded-2xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs shadow-md flex items-center justify-center gap-2 border border-amber-600"
                >
                  <SkipForward className="w-4 h-4 text-slate-950" />
                  <span>⏭️ 스킵하고 대화 이어가기 (스트레스 방지)</span>
                </button>
              </div>
            )}

          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Bottom Controller - Single Click Toggle Microphone */}
      <div className="p-4 bg-white border-t-2 border-amber-200/90 rounded-t-3xl shadow-xl">
        
        {/* Status helper text */}
        <p className="text-center text-xs font-black text-slate-950 mb-3 animate-pulse">
          {sttStatusMsg}
        </p>

        {/* Keyboard Input Fallback Toggle View */}
        {showKeyboardInput ? (
          <form onSubmit={handleKeyboardFormSubmit} className="flex items-center gap-2 mb-3">
            <input
              type="text"
              value={textInputValue}
              onChange={(e) => setTextInputValue(e.target.value)}
              placeholder={stage === 'DRILLING_REPEAT' ? '교정 문장을 입력해 보세요...' : '영어 문장을 직접 입력해 보세요...'}
              className="flex-1 px-4 py-3 rounded-2xl bg-amber-50 border-2 border-amber-300 text-sm font-black text-slate-950 focus:outline-none focus:border-amber-500 shadow-inner"
            />
            <button
              type="submit"
              className="px-4 py-3 rounded-2xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs flex items-center gap-1 shadow-md"
            >
              <Send className="w-4 h-4" />
              <span>전송</span>
            </button>
            <button
              type="button"
              onClick={() => setShowKeyboardInput(false)}
              className="px-3 py-3 rounded-2xl bg-slate-200 text-slate-950 text-xs font-black"
            >
              닫기
            </button>
          </form>
        ) : null}

        <div className="flex items-center justify-between gap-3">
          
          {/* SOS Hint Button */}
          <button
            onClick={() => setShowSosModal(true)}
            className="p-3.5 rounded-2xl bg-amber-100 border-2 border-amber-300 text-slate-950 hover:bg-amber-200 flex flex-col items-center justify-center gap-1 transition-all text-xs font-black shadow-sm"
          >
            <HelpCircle className="w-5 h-5 text-amber-800" />
            <span>SOS 힌트</span>
          </button>

          {/* Toggle Microphone Button (Single Click Start / Stop) */}
          <button
            onClick={handleToggleMicClick}
            className={`flex-1 py-4 rounded-3xl font-black text-sm tracking-wide shadow-lg flex items-center justify-center gap-2 transition-all duration-200 select-none ${
              isRecording
                ? 'bg-rose-600 text-white scale-105 shadow-rose-600/40 animate-pulse border-2 border-rose-700'
                : 'bg-amber-500 text-slate-950 hover:bg-amber-600 shadow-amber-500/30 border-2 border-amber-600'
            }`}
          >
            {isRecording ? (
              <>
                <MicOff className="w-6 h-6 animate-spin" />
                <span>🎙️ 녹음 중... (한 번 더 누르면 완료)</span>
              </>
            ) : (
              <>
                <Mic className="w-6 h-6 text-slate-950" />
                <span>{stage === 'DRILLING_REPEAT' ? '🎙️ 누르고 따라 읽기 (클릭 토글)' : '🎙️ 누르고 말하기 (클릭 토글)'}</span>
              </>
            )}
          </button>

          {/* Keyboard Input Toggle Button */}
          <button
            onClick={() => setShowKeyboardInput(!showKeyboardInput)}
            className="p-3.5 rounded-2xl bg-amber-100 border-2 border-amber-300 text-slate-950 hover:bg-amber-200 flex flex-col items-center justify-center gap-1 transition-all text-xs font-black shadow-sm"
            title="텍스트 직접 입력"
          >
            <Keyboard className="w-5 h-5 text-amber-800" />
            <span>직접입력</span>
          </button>

        </div>
      </div>

      {/* SOS Hint Modal */}
      {showSosModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-white border-4 border-amber-400 rounded-3xl p-6 text-slate-950 shadow-2xl">
            <h3 className="text-base font-black text-slate-950 mb-2 flex items-center gap-2">
              <HelpCircle className="w-5 h-5 text-amber-700" />
              추천 SOS 답변 힌트
            </h3>
            <p className="text-xs text-slate-900 font-extrabold mb-4">어떻게 말할지 막힐 때 아래 추천 문장을 따라 말해보세요!</p>

            <div className="space-y-2.5 mb-5">
              {topic.hints.map((hint, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    handlePlayTTS(hint, 1.0);
                    submitStudentText(hint);
                    setShowSosModal(false);
                  }}
                  className="w-full text-left p-3.5 rounded-2xl bg-amber-100 hover:bg-amber-200 border-2 border-amber-300 text-xs font-black text-slate-950 transition-all flex items-center justify-between shadow-sm"
                >
                  <span>"{hint}"</span>
                  <Volume2 className="w-4 h-4 text-amber-800 shrink-0 ml-2" />
                </button>
              ))}
            </div>

            <button
              onClick={() => setShowSosModal(false)}
              className="w-full py-3 rounded-2xl bg-slate-200 text-slate-950 text-xs font-black hover:bg-slate-300"
            >
              닫기
            </button>
          </div>
        </div>
      )}

      {/* Level Up Modal */}
      {levelUpModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-xs bg-white border-4 border-amber-400 rounded-3xl p-6 text-center text-slate-950 shadow-2xl animate-bounce">
            <div className="w-16 h-16 mx-auto mb-3 rounded-2xl bg-amber-500 flex items-center justify-center shadow-md">
              <Sparkles className="w-8 h-8 text-slate-950" />
            </div>

            <h3 className="text-xl font-black text-amber-950 mb-2">LEVEL UP! 🎉</h3>
            <p className="text-xs text-slate-950 font-black leading-relaxed mb-6">
              {levelUpModal}
            </p>

            <button
              onClick={() => setLevelUpModal(null)}
              className="w-full py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-sm shadow-md border border-amber-600"
            >
              계속 도전하기! 🔥
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
