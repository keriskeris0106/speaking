// Lightweight Firestore REST API Service + LocalStorage Fallback
// Zero external native dependencies required!

const PROJECT_ID = 'speak-and-grow';
const LOCAL_STORAGE_KEY = 'speak_grow_students_data';

const getLocalData = () => {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_STORAGE_KEY) || '{}');
  } catch (e) {
    return {};
  }
};

const saveLocalData = (data) => {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data));
  } catch (e) {
    console.error('LocalStorage save error:', e);
  }
};

// 1. Get or Create Student Profile by PIN
export const getStudentProfile = async (pin) => {
  const initialProfile = {
    pin,
    createdAt: new Date().toISOString(),
    exp: 0,
    level: 1,
    title: '말문이 트이는 초보자',
    totalTurns: 0,
    totalSpeakingTime: 0,
    scrapbook: [],
    chatLogs: [],
    teacherNotes: ['영어 말하기는 틀려도 괜찮아요! 자신 있게 마이크를 누르고 말해봐요 🌟']
  };

  const localData = getLocalData();
  if (localData[pin]) {
    return localData[pin];
  }

  // Try Firestore REST API
  try {
    const res = await fetch(`https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/students/${pin}`);
    if (res.ok) {
      const docData = await res.json();
      const fields = docData.fields || {};
      const parsed = {
        pin: fields.pin?.stringValue || pin,
        exp: parseInt(fields.exp?.integerValue || 0),
        level: parseInt(fields.level?.integerValue || 1),
        title: fields.title?.stringValue || '말문이 트이는 초보자',
        totalTurns: parseInt(fields.totalTurns?.integerValue || 0),
        totalSpeakingTime: parseInt(fields.totalSpeakingTime?.integerValue || 0),
        scrapbook: localData[pin]?.scrapbook || [],
        chatLogs: localData[pin]?.chatLogs || [],
        teacherNotes: localData[pin]?.teacherNotes || initialProfile.teacherNotes
      };
      localData[pin] = parsed;
      saveLocalData(localData);
      return parsed;
    }
  } catch (e) {
    console.warn('REST Firestore fetch fallback:', e);
  }

  localData[pin] = initialProfile;
  saveLocalData(localData);
  return initialProfile;
};

// 2. Save/Update Student Profile
export const saveStudentProfile = async (pin, updateData) => {
  const localData = getLocalData();
  const current = localData[pin] || {};
  const updated = { ...current, ...updateData };
  localData[pin] = updated;
  saveLocalData(localData);

  return updated;
};

// 3. Save Chat Log for Admin Dashboard (Raw STT vs AI Correction)
export const saveChatLog = async (pin, logEntry) => {
  const localData = getLocalData();
  const student = localData[pin] || {};
  const logs = student.chatLogs || [];
  const updatedLogs = [logEntry, ...logs];

  student.chatLogs = updatedLogs;
  student.totalTurns = (student.totalTurns || 0) + 1;

  localData[pin] = student;
  saveLocalData(localData);
};

// 4. Fetch All Students for Admin (PIN 0000)
export const getAllStudentsForAdmin = async () => {
  const localData = getLocalData();
  return Object.values(localData).filter(s => s.pin !== '0000');
};
