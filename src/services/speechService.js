// Web Speech API (STT & TTS) Service - Robust Error Handling

// Speech Synthesis (Text-to-Speech)
export const speakText = (text, rate = 1.0, onEndCallback = null) => {
  if (!('speechSynthesis' in window)) {
    console.warn('Speech Synthesis not supported in this browser.');
    if (onEndCallback) onEndCallback();
    return;
  }

  // Cancel any ongoing speech
  window.speechSynthesis.cancel();

  // Clean Markdown markers or html tags before speaking
  const cleanText = text.replace(/[*_~`]/g, '').replace(/<[^>]*>?/gm, '');

  const utterance = new SpeechSynthesisUtterance(cleanText);
  utterance.lang = 'en-US';
  utterance.rate = rate; // 1.0 for normal, 0.8 for slow
  utterance.pitch = 1.0;

  // Try to pick a natural English voice if available
  const voices = window.speechSynthesis.getVoices();
  const englishVoice = voices.find(v => v.lang.includes('en-US') && (v.name.includes('Google') || v.name.includes('Natural') || v.name.includes('Samantha') || v.name.includes('Karen')))
    || voices.find(v => v.lang.startsWith('en'));

  if (englishVoice) {
    utterance.voice = englishVoice;
  }

  if (onEndCallback) {
    utterance.onend = () => onEndCallback();
    utterance.onerror = () => onEndCallback();
  }

  window.speechSynthesis.speak(utterance);
};

export const stopSpeech = () => {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
};

// Check if browser supports Web Speech API
export const isSpeechRecognitionSupported = () => {
  return !!(window.SpeechRecognition || window.webkitSpeechRecognition);
};

// Speech Recognition (Speech-to-Text - Push-to-Talk)
export class SpeechRecognizer {
  constructor() {
    this.recognition = null;
    this.isListening = false;
  }

  createRecognitionInstance() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return null;

    const instance = new SpeechRecognition();
    instance.continuous = true;
    instance.interimResults = true;
    instance.lang = 'en-US';
    return instance;
  }

  startListening(onResult, onError, onEnd) {
    // Re-create instance for fresh state
    this.recognition = this.createRecognitionInstance();

    if (!this.recognition) {
      if (onError) onError('이 브라우저는 음성 인식을 지원하지 않습니다. Chrome/Safari 브라우저를 이용해 주세요.');
      return;
    }

    this.isListening = true;
    let finalTranscript = '';

    this.recognition.onresult = (event) => {
      let interimTranscript = '';
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript + ' ';
        } else {
          interimTranscript += event.results[i][0].transcript;
        }
      }
      const combined = (finalTranscript + interimTranscript).trim();
      onResult(combined);
    };

    this.recognition.onerror = (event) => {
      console.warn('Speech recognition event error:', event.error);
      this.isListening = false;

      let friendlyMsg = '';
      switch (event.error) {
        case 'no-speech':
          friendlyMsg = '소리가 들리지 않았어요. 마이크 버튼을 누른 상태에서 다시 말씀해 주세요!';
          break;
        case 'not-allowed':
        case 'service-not-allowed':
          friendlyMsg = '마이크 사용 권한이 거부되었습니다. 브라우저 주소창 차단을 해제해 주세요.';
          break;
        case 'audio-capture':
          friendlyMsg = '마이크 장치를 찾을 수 없습니다. 마이크 연결을 확인해 주세요.';
          break;
        case 'network':
          friendlyMsg = '네트워크 연결이 불안정합니다. 잠시 후 다시 시도해 주세요.';
          break;
        case 'aborted':
          // User released mic or stopped manually
          return;
        default:
          friendlyMsg = `음성 인식 오류 (${event.error}). 아래 텍스트 입력창으로도 입력 가능합니다!`;
          break;
      }

      if (onError) onError(friendlyMsg);
    };

    this.recognition.onend = () => {
      this.isListening = false;
      if (onEnd) onEnd();
    };

    try {
      this.recognition.start();
    } catch (e) {
      console.warn('Recognition start exception:', e);
      this.isListening = false;
    }
  }

  stopListening() {
    if (this.recognition && this.isListening) {
      try {
        this.recognition.stop();
      } catch (e) {
        console.warn('Recognition stop exception:', e);
      }
      this.isListening = false;
    }
  }
}
