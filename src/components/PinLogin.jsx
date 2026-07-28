import React, { useState } from 'react';
import { KeyRound, Sparkles, ShieldCheck } from './Icons';

export default function PinLogin({ onLogin, onOpenAdminDirectly }) {
  const [pin, setPin] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleKeyPress = (num) => {
    if (pin.length < 4) {
      const nextPin = pin + num;
      setPin(nextPin);
      setErrorMsg('');

      // Auto submit when 4 digits reached
      if (nextPin.length === 4) {
        submitPin(nextPin);
      }
    }
  };

  const handleDelete = () => {
    setPin(prev => prev.slice(0, -1));
    setErrorMsg('');
  };

  const submitPin = (pinCode) => {
    if (pinCode === '0000') {
      onOpenAdminDirectly();
      return;
    }

    if (pinCode.length !== 4) {
      setErrorMsg('4자리 숫자 코드를 모두 입력해 주세요.');
      return;
    }

    onLogin(pinCode);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-4">
      {/* Background Glow */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-indigo-600/20 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-1/4 left-1/2 -translate-x-1/2 w-80 h-80 bg-purple-600/20 rounded-full blur-3xl"></div>
      </div>

      <div className="relative w-full max-w-sm bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-2xl backdrop-blur-xl text-center">
        
        {/* App Logo Header */}
        <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-tr from-indigo-500 via-purple-500 to-pink-500 flex items-center justify-center shadow-lg shadow-indigo-500/30">
          <Sparkles className="w-8 h-8 text-yellow-300 animate-bounce" />
        </div>

        <h1 className="text-2xl font-black tracking-tight text-white mb-1">Speak & Grow</h1>
        <p className="text-xs text-slate-400 mb-6 font-medium">
          틀려도 괜찮아요! 자신만의 <span className="text-indigo-400 font-bold">4자리 PIN 코드</span>로 시작하세요
        </p>

        {/* PIN Indicators */}
        <div className="flex justify-center items-center gap-3 mb-6">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className={`w-12 h-12 rounded-2xl border-2 flex items-center justify-center text-xl font-bold transition-all ${
                pin.length > idx
                  ? 'border-indigo-500 bg-indigo-600/20 text-indigo-300 shadow-md shadow-indigo-500/20 scale-105'
                  : 'border-slate-700 bg-slate-800/50 text-slate-500'
              }`}
            >
              {pin.length > idx ? '●' : ''}
            </div>
          ))}
        </div>

        {errorMsg && (
          <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 py-2 rounded-xl mb-4 font-semibold animate-shake">
            {errorMsg}
          </p>
        )}

        {/* Keypad Grid */}
        <div className="grid grid-cols-3 gap-3 max-w-[260px] mx-auto mb-6">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
            <button
              key={num}
              onClick={() => handleKeyPress(num.toString())}
              className="h-14 rounded-2xl bg-slate-800/80 hover:bg-indigo-600/30 border border-slate-700/60 active:scale-95 text-xl font-bold transition-all text-slate-100 flex items-center justify-center"
            >
              {num}
            </button>
          ))}
          
          <button
            onClick={() => submitPin('0000')}
            className="h-14 rounded-2xl bg-emerald-950/40 border border-emerald-500/30 text-emerald-400 text-xs font-bold hover:bg-emerald-900/40 active:scale-95 transition-all flex flex-col items-center justify-center gap-0.5"
            title="관리자 접근 PIN (0000)"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>0000 관리자</span>
          </button>

          <button
            onClick={() => handleKeyPress('0')}
            className="h-14 rounded-2xl bg-slate-800/80 hover:bg-indigo-600/30 border border-slate-700/60 active:scale-95 text-xl font-bold transition-all text-slate-100 flex items-center justify-center"
          >
            0
          </button>

          <button
            onClick={handleDelete}
            className="h-14 rounded-2xl bg-slate-800/80 border border-slate-700/60 text-slate-400 hover:text-rose-400 active:scale-95 text-sm font-semibold transition-all flex items-center justify-center"
          >
            취소
          </button>
        </div>

        <div className="border-t border-slate-800/80 pt-4 text-[11px] text-slate-400 flex items-center justify-center gap-1.5">
          <KeyRound className="w-3.5 h-3.5 text-indigo-400" />
          <span>처음 접속 시 코드가 자동으로 등록됩니다!</span>
        </div>

      </div>
    </div>
  );
}
