// AI Service: Intent Extraction, Grammar Correction, Stress Bolding & Conversation Logic
// 100% Free Smart Pattern Engine + Optional OpenAI API Integration

export const TOPICS = [
  {
    id: 'supermarket',
    title: '마트 계산대 (Supermarket)',
    emoji: '🛒',
    persona: '친절한 마트 점원 (Cashier)',
    bgGradient: 'from-amber-500 to-orange-600',
    initialQuestion: "Hello! Welcome to Fresh Market. Did you find everything you were looking for today?",
    initialTranslation: "안녕하세요! 프레시 마트에 오신 것을 환영합니다. 오늘 찾으시는 물건은 다 찾으셨나요?",
    hints: [
      "Yes, I found everything I needed.",
      "Where can I find milk?",
      "Can I pay with credit card?"
    ]
  },
  {
    id: 'daily',
    title: '친구와 일상 수다 (Daily Life)',
    emoji: '☕',
    persona: '동갑내기 친구 (Friend)',
    bgGradient: 'from-blue-500 to-indigo-600',
    initialQuestion: "Hey there! What are you planning to do after school today?",
    initialTranslation: "안녕! 너 오늘 방과 후에 뭐 할 계획이야?",
    hints: [
      "I am going to play basketball with friends.",
      "I have to study English at home.",
      "I am planning to watch movies."
    ]
  },
  {
    id: 'movie',
    title: '영화관 매표소 (Cinema)',
    emoji: '🎬',
    persona: '영화관 매표원 (Ticket Clerk)',
    bgGradient: 'from-purple-500 to-pink-600',
    initialQuestion: "Hi! Welcome to CGV Cinemas. Which movie would you like to see today?",
    initialTranslation: "안녕하세요! CGV 영화관입니다. 오늘 어떤 영화를 보고 싶으신가요?",
    hints: [
      "I want two tickets for Spider-Man.",
      "What movies are popular right now?",
      "Can I get popcorn and soda?"
    ]
  },
  {
    id: 'weather',
    title: '날씨 이야기 (Weather & Season)',
    emoji: '☀️',
    persona: '기상캐스터 지망생 친구 (Weather Fan)',
    bgGradient: 'from-emerald-500 to-teal-600',
    initialQuestion: "Wow, it's so sunny today! Do you prefer warm sunny days or rainy days?",
    initialTranslation: "와, 오늘 정말 화창하다! 너는 따뜻하고 화창한 날이 좋아, 아니면 비 오는 날이 좋아?",
    hints: [
      "I prefer sunny days because I can go outside.",
      "I like rainy days when I stay home.",
      "It is a bit too hot today."
    ]
  },
  {
    id: 'intro',
    title: '자기소개 & 취미 (Self Intro)',
    emoji: '👋',
    persona: '교환학생 잭 (Jack, Exchange Student)',
    bgGradient: 'from-cyan-500 to-blue-600',
    initialQuestion: "Hi! My name is Jack from Canada. Nice to meet you! What is your name and favorite hobby?",
    initialTranslation: "안녕! 나는 캐나다에서 온 잭이야. 만나서 반가워! 너 이름이 뭐야? 취미는 어떤 거야?",
    hints: [
      "My name is Minsoo and I love listening to music.",
      "Nice to meet you Jack! I enjoy playing video games.",
      "I like reading comic books."
    ]
  },
  {
    id: 'school',
    title: '학교 생활 (School Life)',
    emoji: '🏫',
    persona: '짝꿍 반장 (Class President)',
    bgGradient: 'from-rose-500 to-red-600',
    initialQuestion: "Hey! Math class was so tough today. What subject do you like the most?",
    initialTranslation: "야! 오늘 수학 수업 진짜 어렵지 않았어? 너는 어떤 과목을 제일 좋아해?",
    hints: [
      "I like English and PE the most.",
      "Math was hard, but science is fun.",
      "I prefer lunch time the most!"
    ]
  }
];

// Add stress bolding to key content words in a sentence
export const formatWithStress = (sentence) => {
  const words = sentence.split(' ');
  const contentWordRegex = /\b(want|like|go|buy|find|see|need|have|play|watch|enjoy|prefer|love|favorite|movie|school|ticket|card|milk|sun|rain|popcorn|music|games|book|today|tomorrow|yes|no|very|much|good|great|hard|tough|sunny|rainy|happy|food|water|drink|friend|house|home|apple)\b/gi;

  return words.map((w) => {
    // Clean word for checking
    const clean = w.replace(/[^a-zA-Z]/g, '');
    if (clean.length >= 4 || contentWordRegex.test(clean)) {
      return `**${w}**`;
    }
    return w;
  }).join(' ');
};

// Evaluate Drilling / Repeat similarity
export const checkRepeatMatch = (rawInput, targetSentence) => {
  if (!rawInput || !targetSentence) return false;

  const cleanRaw = rawInput.toLowerCase().replace(/[^a-z0-9 ]/g, '').split(' ').filter(Boolean);
  const cleanTarget = targetSentence.toLowerCase().replace(/[^a-z0-9 ]/g, '').split(' ').filter(Boolean);

  if (cleanTarget.length === 0) return true;

  // Count matching words
  let matchCount = 0;
  cleanTarget.forEach(w => {
    if (cleanRaw.includes(w)) {
      matchCount++;
    }
  });

  const matchRatio = matchCount / cleanTarget.length;
  // Lenient threshold: if at least 40% of words match, pass!
  return matchRatio >= 0.4 || cleanRaw.length >= Math.max(1, cleanTarget.length - 2);
};

// Process Raw Student STT to generate AI response + Correction + Next Question
export const processStudentResponse = async (rawSTT, topic, currentLevel, consecutiveSuccessCount) => {
  // If user has optional OpenAI API Key, we can call OpenAI
  const apiKey = localStorage.getItem('speak_grow_openai_key');

  if (apiKey) {
    try {
      const systemPrompt = `You are a friendly AI tutor named ${topic.persona} chatting about ${topic.title}.
Target user is a Korean high school student learning English.
Level: ${currentLevel}.

Rules:
1. Understand student's raw messy input: "${rawSTT}".
2. Output a JSON object with:
   - "correctedSentence": Natural & corrected English sentence for what student intended to say.
   - "nextQuestion": Next natural AI question or response continuing the conversation.
   - "koreanTranslation": Korean translation of the next question.
   - "isLevelUp": boolean (set true if student spoke well and consecutiveSuccessCount >= 2).

Return strictly JSON format:
{
  "correctedSentence": "I would like to buy two tickets.",
  "nextQuestion": "Great choice! Would you like popcorn with your movie?",
  "koreanTranslation": "좋은 선택이에요! 영화와 함께 팝콘도 드시겠어요?",
  "isLevelUp": false
}`;

      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: 'gpt-3.5-turbo',
          messages: [{ role: 'system', content: systemPrompt }],
          response_format: { type: 'json_object' }
        })
      });

      if (res.ok) {
        const data = await res.json();
        const parsed = JSON.parse(data.choices[0].message.content);
        return {
          correctedSentence: parsed.correctedSentence,
          nextQuestion: parsed.nextQuestion,
          koreanTranslation: parsed.koreanTranslation,
          isLevelUp: parsed.isLevelUp || (consecutiveSuccessCount >= 2)
        };
      }
    } catch (e) {
      console.warn('OpenAI call failed, falling back to Smart Pattern Engine:', e);
    }
  }

  // 100% Free Smart Pattern Engine Fallback
  return generateSmartFallback(rawSTT, topic, currentLevel, consecutiveSuccessCount);
};

// Smart Free Rule Engine
const generateSmartFallback = (rawSTT, topic, currentLevel, consecutiveSuccessCount) => {
  const cleanInput = rawSTT.trim();

  // Basic corrections based on topic & input
  let correctedSentence = "";
  let nextQuestion = "";
  let koreanTranslation = "";

  if (/like|love|prefer/i.test(cleanInput)) {
    correctedSentence = `I really ${cleanInput.includes('like') ? 'like' : 'enjoy'} this very much.`;
    nextQuestion = "That sounds awesome! Can you tell me a bit more about why you like it?";
    koreanTranslation = "정말 멋지네요! 왜 그것을 좋아하는지 조금 더 이야기해 줄 수 있나요?";
  } else if (/want|buy|need|get/i.test(cleanInput)) {
    correctedSentence = `I would like to get it right now, please.`;
    nextQuestion = "Sure thing! Here you go. Is there anything else I can help you with?";
    koreanTranslation = "물론이죠! 여기 있습니다. 혹시 더 도와드릴 것이 있으신가요?";
  } else if (/yes|yeah|sure|ok/i.test(cleanInput)) {
    correctedSentence = `Yes, that sounds like a great idea!`;
    nextQuestion = "Awesome! What shall we do next?";
    koreanTranslation = "좋아요! 다음으로 우리 뭐 할까요?";
  } else if (/no|don't|not|never/i.test(cleanInput)) {
    correctedSentence = `No, I don't think so, but thanks!`;
    nextQuestion = "No problem at all! What would you prefer instead?";
    koreanTranslation = "전혀 문제없어요! 대신 어떤 걸 선호하시나요?";
  } else {
    // Capitalize and make polite
    const formatted = cleanInput.charAt(0).toUpperCase() + cleanInput.slice(1);
    correctedSentence = `${formatted}. Thank you for asking!`;
    nextQuestion = "That's very interesting! How do you feel about trying something new today?";
    koreanTranslation = "아주 흥미롭네요! 오늘 새로운 것에 도전해보는 건 어때요?";
  }

  const isLevelUp = (consecutiveSuccessCount + 1) >= 3;

  if (isLevelUp) {
    nextQuestion = `[LEVEL_UP] You are doing great! Let's talk with slightly longer sentences now! ` + nextQuestion;
  }

  return {
    correctedSentence,
    nextQuestion,
    koreanTranslation,
    isLevelUp
  };
};
