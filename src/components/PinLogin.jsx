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
    <div className="min-h-screen bg-[#FAF7F2] text-slate-900 flex flex-col items-center justify-center p-4">
      
      {/* Background Soft Glow */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-amber-200/40 rounded-full blur-3xl"></div>
        <div className="absolute bottom-1/4 left-1/2 -translate-x-1/2 w-80 h-80 bg-orange-200/30 rounded-full blur-3xl"></div>
      </div>

      <div className="relative w-full max-w-sm bg-white border border-amber-200/80 rounded-3xl p-7 shadow-xl text-center">
        
        {/* App Logo Header */}
        <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-tr from-amber-500 via-orange-500 to-amber-600 flex items-center justify-center shadow-md shadow-amber-500/20">
          <Sparkles className="w-8 h-8 text-yellow-100 animate-bounce" />
        </div>

        <h1 className="text-2xl font-black tracking-tight text-slate-900 mb-1">Speak & Grow</h1>
        <p className="text-xs text-slate-600 mb-6 font-semibold">
          틀려도 괜찮아요! 자신만의 <span className="text-amber-700 font-extrabold">4자리 PIN 코드</span>로 시작하세요
        </p>

        {/* PIN Indicators */}
        <div className="flex justify-center items-center gap-3 mb-6">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className={`w-12 h-12 rounded-2xl border-2 flex items-center justify-center text-xl font-black transition-all ${
                pin.length > idx
                  ? 'border-amber-500 bg-amber-50 text-amber-700 shadow-sm scale-105'
                  : 'border-slate-200 bg-slate-50 text-slate-400'
              }`}
            >
              {pin.length > idx ? '●' : ''}
            </div>
          ))}
        </div>

        {errorMsg && (
          <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 py-2 rounded-xl mb-4 font-bold animate-shake">
            {errorMsg}
          </p>
        )}

        {/* Keypad Grid */}
        <div className="grid grid-cols-3 gap-3 max-w-[260px] mx-auto mb-6">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
            <button
              key={num}
              onClick={() => handleKeyPress(num.toString())}
              className="h-14 rounded-2xl bg-slate-50 hover:bg-amber-100 border border-slate-200 active:scale-95 text-2xl font-bold transition-all text-slate-900 shadow-sm flex items-center justify-center"
            >
              {num}
            </button>
          ))}
          
          <button
            onClick={() => submitPin('0000')}
            className="h-14 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-black hover:bg-emerald-100 active:scale-95 transition-all flex flex-col items-center justify-center gap-0.5 shadow-sm"
            title="관리자 접근 PIN (0000)"
          >
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>0000 관리자</span>
          </button>

          <button
            onClick={() => handleKeyPress('0')}
            className="h-14 rounded-2xl bg-slate-50 hover:bg-amber-100 border border-slate-200 active:scale-95 text-2xl font-bold transition-all text-slate-900 shadow-sm flex items-center justify-center"
          >
            0
          </button>

          <button
            onClick={handleDelete}
            className="h-14 rounded-2xl bg-slate-100 border border-slate-200 text-slate-600 hover:text-rose-600 hover:bg-rose-50 active:scale-95 text-sm font-bold transition-all flex items-center justify-center shadow-sm"
          >
            지우기
          </button>
        </div>

        <div className="border-t border-slate-100 pt-4 text-xs text-slate-500 font-medium flex items-center justify-center gap-1.5">
          <KeyRound className="w-4 h-4 text-amber-600" />
          <span>처음 접속 시 코드가 자율 생성됩니다!</span>
        </div>

      </div>
    </div>
  );
}
