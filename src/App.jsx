import React, { useState, useEffect } from 'react';
import Header from './components/Header';
import PinLogin from './components/PinLogin';
import HomeScreen from './components/HomeScreen';
import ChatScreen from './components/ChatScreen';
import ScrapbookScreen from './components/ScrapbookScreen';
import AdminDashboard from './components/AdminDashboard';
import SettingsModal from './components/SettingsModal';

import { 
  getStudentProfile, 
  saveStudentProfile, 
  saveChatLog 
} from './firebase/config';

export default function App() {
  const [student, setStudent] = useState(null);
  const [currentTab, setCurrentTab] = useState('home'); // 'home' | 'chat' | 'scrapbook' | 'admin'
  const [selectedTopic, setSelectedTopic] = useState(null);
  const [showSettings, setShowSettings] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Check saved session on mount
  useEffect(() => {
    const savedPin = localStorage.getItem('speak_grow_active_pin');
    if (savedPin) {
      if (savedPin === '0000') {
        setCurrentTab('admin');
        setIsLoading(false);
      } else {
        getStudentProfile(savedPin).then(profile => {
          setStudent(profile);
          setIsLoading(false);
        });
      }
    } else {
      setIsLoading(false);
    }
  }, []);

  // Handle Login / Registration by 4-digit PIN
  const handlePinLogin = async (pinCode) => {
    setIsLoading(true);
    localStorage.setItem('speak_grow_active_pin', pinCode);
    
    if (pinCode === '0000') {
      setCurrentTab('admin');
      setIsLoading(false);
      return;
    }

    const profile = await getStudentProfile(pinCode);
    setStudent(profile);
    setCurrentTab('home');
    setIsLoading(false);
  };

  // Open Admin directly
  const handleOpenAdminDirectly = () => {
    localStorage.setItem('speak_grow_active_pin', '0000');
    setCurrentTab('admin');
  };

  // Update Student Profile Data
  const handleUpdateStudent = async (updateData) => {
    if (!student?.pin) return;
    
    // Save chat log entry if provided
    if (updateData.chatLogEntry) {
      await saveChatLog(student.pin, updateData.chatLogEntry);
      delete updateData.chatLogEntry;
    }

    const updated = await saveStudentProfile(student.pin, updateData);
    setStudent(updated);
  };

  // Select Topic & Start Conversation
  const handleSelectTopic = (topic) => {
    setSelectedTopic(topic);
    setCurrentTab('chat');
  };

  // Save Sentence to Scrapbook
  const handleSaveScrapbook = async (sentence) => {
    if (!student?.pin) return;
    const currentScrap = student.scrapbook || [];
    if (!currentScrap.includes(sentence)) {
      const updatedList = [sentence, ...currentScrap];
      await handleUpdateStudent({ scrapbook: updatedList });
    }
  };

  // Remove Sentence from Scrapbook
  const handleRemoveScrapbook = async (sentence) => {
    if (!student?.pin) return;
    const updatedList = (student.scrapbook || []).filter(s => s !== sentence);
    await handleUpdateStudent({ scrapbook: updatedList });
  };

  // Finish Chat Session
  const handleEndSession = async (elapsedSeconds) => {
    if (student?.pin) {
      const newTotalSpeaking = (student.totalSpeakingTime || 0) + elapsedSeconds;
      await handleUpdateStudent({ totalSpeakingTime: newTotalSpeaking });
    }
    setSelectedTopic(null);
    setCurrentTab('home');
  };

  // Logout / Switch User
  const handleLogout = () => {
    localStorage.removeItem('speak_grow_active_pin');
    setStudent(null);
    setCurrentTab('home');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-xs font-semibold text-indigo-300">Speak & Grow 로딩 중...</p>
        </div>
      </div>
    );
  }

  // If not logged in, render PIN login
  if (!student && currentTab !== 'admin') {
    return (
      <PinLogin 
        onLogin={handlePinLogin} 
        onOpenAdminDirectly={handleOpenAdminDirectly} 
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      
      {/* Header Bar */}
      <Header
        student={student}
        onOpenAdmin={() => setCurrentTab('admin')}
        onOpenScrapbook={() => setCurrentTab('scrapbook')}
        onOpenSettings={() => setShowSettings(true)}
        currentTab={currentTab}
        setCurrentTab={setCurrentTab}
      />

      {/* Main Screen Router */}
      <main className="flex-1 max-w-md w-full mx-auto p-4">
        {currentTab === 'home' && (
          <HomeScreen
            student={student}
            onSelectTopic={handleSelectTopic}
          />
        )}

        {currentTab === 'chat' && selectedTopic && (
          <ChatScreen
            topic={selectedTopic}
            student={student}
            onSaveScrapbook={handleSaveScrapbook}
            onEndSession={handleEndSession}
            onUpdateStudent={handleUpdateStudent}
          />
        )}

        {currentTab === 'scrapbook' && (
          <ScrapbookScreen
            scrapbook={student?.scrapbook || []}
            onRemoveItem={handleRemoveScrapbook}
            onBack={() => setCurrentTab('home')}
          />
        )}

        {currentTab === 'admin' && (
          <AdminDashboard
            onBack={() => {
              if (student) setCurrentTab('home');
              else setCurrentTab('login');
            }}
          />
        )}
      </main>

      {/* Global Settings Modal */}
      {showSettings && (
        <SettingsModal onClose={() => setShowSettings(false)} />
      )}

    </div>
  );
}
