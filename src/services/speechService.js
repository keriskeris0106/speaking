// Web Speech API (STT & TTS) Service - Upgraded Toggle Mode & Real-time Live Transcription

export const speakText = (text, rate = 1.0, onEndCallback = null) => {
  if (!('speechSynthesis' in window)) {
    console.warn('Speech Synthesis not supported in this browser.');
    if (onEndCallback) onEndCallback();
    return;
  }

  window.speechSynthesis.cancel();
  const cleanText = text.replace(/[*_~`]/g, '').replace(/<[^>]*>?/gm, '');

  const utterance = new SpeechSynthesisUtterance(cleanText);
  utterance.lang = 'en-US';
  utterance.rate = rate;
  utterance.pitch = 1.0;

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

export const isSpeechRecognitionSupported = () => {
  return !!(window.SpeechRecognition || window.webkitSpeechRecognition);
};

// Upgraded SpeechRecognizer supporting Toggle Mode & Live Transcription
export class SpeechRecognizer {
  constructor() {
    this.recognition = null;
    this.isListening = false;
    this.lastTranscript = '';
  }

  createRecognitionInstance() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return null;

    const instance = new SpeechRecognition();
    instance.continuous = true;
    instance.interimResults = true;
    instance.lang = 'en-US';
    instance.maxAlternatives = 1;
    return instance;
  }

  startListening(onResult, onError, onSpeechEnd) {
    this.stopListening();
    this.lastTranscript = '';

    this.recognition = this.createRecognitionInstance();

    if (!this.recognition) {
      if (onError) onError('이 브라우저는 음성 인식을 지원하지 않습니다. Chrome/Safari 브라우저를 이용해 주세요.');
      return;
    }

    this.isListening = true;

    this.recognition.onstart = () => {
      console.log('Speech recognition engine started listening...');
    };

    this.recognition.onresult = (event) => {
      let finalTranscript = '';
      let interimTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        const transcriptPart = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += transcriptPart + ' ';
        } else {
          interimTranscript += transcriptPart;
        }
      }

      const combined = (finalTranscript + interimTranscript).trim();
      if (combined) {
        this.lastTranscript = combined;
        onResult(combined);
      }
    };

    this.recognition.onerror = (event) => {
      console.warn('Speech recognition event error:', event.error);

      if (event.error === 'no-speech') {
        // Continue listening or notify
        if (onError) onError('소리가 들리지 않았어요. 마이크에 대고 영어로 말씀해 보세요!');
        return;
      }

      if (event.error === 'aborted') {
        return;
      }

      this.isListening = false;
      let friendlyMsg = '';
      switch (event.error) {
        case 'not-allowed':
        case 'service-not-allowed':
          friendlyMsg = '마이크 사용 권한이 차단되어 있습니다. 주소창 마이크 허용 후 다시 눌러주세요!';
          break;
        case 'audio-capture':
          friendlyMsg = '마이크 장치를 찾을 수 없습니다. 마이크 연결을 확인해 주세요.';
          break;
        case 'network':
          friendlyMsg = '네트워크 인식 연결이 불안정합니다. 하단 직접입력을 이용하셔도 됩니다.';
          break;
        default:
          friendlyMsg = `음성 인식 알림 (${event.error}). 하단 직접입력으로도 대화 가능합니다.`;
          break;
      }

      if (onError) onError(friendlyMsg);
    };

    this.recognition.onspeechend = () => {
      // Speech finished
      if (onSpeechEnd) onSpeechEnd(this.lastTranscript);
    };

    this.recognition.onend = () => {
      this.isListening = false;
    };

    try {
      this.recognition.start();
    } catch (e) {
      console.warn('Recognition start exception:', e);
      this.isListening = false;
      if (onError) onError('마이크를 시작할 수 없습니다. 다시 한 번 눌러주세요.');
    }
  }

  stopListening() {
    if (this.recognition) {
      try {
        this.recognition.stop();
      } catch (e) {
        // ignore
      }
    }
    this.isListening = false;
    return this.lastTranscript;
  }
}
