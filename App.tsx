import React, { useState, useRef, useEffect, useCallback } from 'react';
import { geminiService } from './services/geminiService';
import { ChatMessage, Scenario, Sender, AnalysisResult } from './types';
import { ChatMessageBubble } from './components/ChatMessageBubble';
import { ScenarioSelector } from './components/ScenarioSelector';
import { AnalysisPanel } from './components/AnalysisPanel';

// Helper for generating IDs
const generateId = () => Math.random().toString(36).substr(2, 9);

// Extend Window interface for SpeechRecognition
declare global {
  interface Window {
    webkitSpeechRecognition: any;
    SpeechRecognition: any;
  }
}

function App() {
  const [currentScenario, setCurrentScenario] = useState<Scenario | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  // Analysis Panel State
  const [showAnalysis, setShowAnalysis] = useState(false);
  const [isAnalysisLoading, setIsAnalysisLoading] = useState(false);
  const [currentAnalysis, setCurrentAnalysis] = useState<AnalysisResult | null>(null);

  // Suggestions State
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);

  // Hint State
  const [loadingHintId, setLoadingHintId] = useState<string | null>(null);

  // Voice Mode State
  const [isVoiceMode, setIsVoiceMode] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false); // AI is speaking

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<any>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, suggestions]);

  // Init Speech Recognition
  useEffect(() => {
    if (typeof window !== 'undefined' && (window.webkitSpeechRecognition || window.SpeechRecognition)) {
      const SpeechRecognition = window.webkitSpeechRecognition || window.SpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onstart = () => setIsListening(true);
      recognitionRef.current.onend = () => setIsListening(false);
      
      recognitionRef.current.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        if (transcript) {
           handleSend(transcript);
        }
      };
      
      recognitionRef.current.onerror = (event: any) => {
        console.error("Speech recognition error", event.error);
        setIsListening(false);
      };
    }
  }, []);

  // Voice Flow Logic
  useEffect(() => {
    if (isVoiceMode && !isLoading && !isSpeaking && !isListening) {
      // Auto start listening if in voice mode and nothing is happening
      // Small delay to ensure previous turn is fully done
      const timer = setTimeout(() => {
        try {
          recognitionRef.current?.start();
        } catch (e) {
          // Already started or error
        }
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [isVoiceMode, isLoading, isSpeaking, isListening]);

  // Stop listening if we exit voice mode
  useEffect(() => {
    if (!isVoiceMode && isListening) {
      recognitionRef.current?.stop();
    }
  }, [isVoiceMode]);


  // Init Scenario
  const handleSelectScenario = async (scenario: Scenario) => {
    setCurrentScenario(scenario);
    setMessages([]);
    setSuggestions([]);
    setIsLoading(true);

    try {
      geminiService.startSession(scenario);
      
      const startPrompt = scenario.type === 'exam' 
        ? "Start the exam now." 
        : "Start the conversation now.";

      const response = await geminiService.sendMessage(startPrompt);
      
      const aiMsg: ChatMessage = {
        id: generateId(),
        text: response,
        sender: Sender.AI,
        timestamp: Date.now()
      };
      setMessages([aiMsg]);
      fetchSuggestions(response);
      
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchSuggestions = async (lastAiText: string) => {
    setLoadingSuggestions(true);
    const result = await geminiService.getSuggestions(lastAiText);
    setSuggestions(result);
    setLoadingSuggestions(false);
  };

  const handleSend = async (text: string) => {
    if (!text.trim() || isLoading) return;

    const userMsg: ChatMessage = {
      id: generateId(),
      text: text,
      sender: Sender.USER,
      timestamp: Date.now()
    };

    setMessages(prev => [...prev, userMsg]);
    setInputText('');
    setSuggestions([]);
    setIsLoading(true);

    try {
      const response = await geminiService.sendMessage(text);
      const aiMsg: ChatMessage = {
        id: generateId(),
        text: response,
        sender: Sender.AI,
        timestamp: Date.now()
      };
      setMessages(prev => [...prev, aiMsg]);
      
      // Auto Speak in Voice Mode
      if (isVoiceMode) {
        handleSpeak(response);
      }
      
      fetchSuggestions(response);
    } catch (error) {
      console.error("Error sending message", error);
    } finally {
      setIsLoading(false);
      if (window.matchMedia("(min-width: 768px)").matches && !isVoiceMode) {
          inputRef.current?.focus();
      }
    }
  };

  const handleSuggestionClick = (text: string) => {
    handleSend(text);
  };

  const handleSpeak = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-US';
      utterance.rate = 0.9;
      
      const voices = window.speechSynthesis.getVoices();
      const preferredVoice = voices.find(v => v.name.includes('Google US English')) || voices.find(v => v.lang === 'en-US');
      if (preferredVoice) utterance.voice = preferredVoice;

      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);

      window.speechSynthesis.speak(utterance);
    }
  };

  const handleRequestHint = async (msg: ChatMessage) => {
    if (msg.hints || loadingHintId) return;

    setLoadingHintId(msg.id);
    const hints = await geminiService.getMessageHints(msg.text);
    
    setMessages(prev => prev.map(m => 
      m.id === msg.id ? { ...m, hints } : m
    ));
    setLoadingHintId(null);
  };

  const handleTranslate = async (msg: ChatMessage) => {
    if (msg.hints?.translation) return; // Already translated

    // Optimistic update or simple load handling could be added
    const translation = await geminiService.translateText(msg.text);
    
    setMessages(prev => prev.map(m => 
        m.id === msg.id 
        ? { ...m, hints: { ...m.hints, translation } } 
        : m
    ));
  };

  const handleAnalyze = async (msg: ChatMessage) => {
    setShowAnalysis(true);
    setCurrentAnalysis(null);
    setIsAnalysisLoading(true);

    const msgIndex = messages.findIndex(m => m.id === msg.id);
    const contextMsg = msgIndex > 0 ? messages[msgIndex - 1].text : "Start of conversation";

    const result = await geminiService.analyzeMessage(msg.text, contextMsg);
    setCurrentAnalysis(result);
    setIsAnalysisLoading(false);
  };

  const handleExit = () => {
    if (confirm("End current session?")) {
      setCurrentScenario(null);
      setMessages([]);
      setIsVoiceMode(false);
      window.speechSynthesis.cancel();
    }
  };

  const toggleVoiceMode = () => {
    if (isVoiceMode) {
      setIsVoiceMode(false);
      recognitionRef.current?.stop();
      window.speechSynthesis.cancel();
    } else {
      setIsVoiceMode(true);
      // If AI is not speaking and we are not loading, start listening
      if (!isSpeaking && !isLoading) {
         try { recognitionRef.current?.start(); } catch(e) {}
      }
    }
  };

  if (!currentScenario) {
    return (
      <div className="min-h-screen bg-gray-50 overflow-y-auto animate-fade-in">
        <header className="bg-white shadow-sm sticky top-0 z-10">
          <div className="max-w-4xl mx-auto px-6 py-4 flex items-center gap-2">
            <div className="bg-primary rounded-lg p-2 text-white">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2-2z"></path></svg>
            </div>
            <span className="font-bold text-xl text-gray-800 tracking-tight">FluentFlow AI</span>
          </div>
        </header>
        <ScenarioSelector onSelect={handleSelectScenario} />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full relative bg-gray-50 animate-fade-in">
      {/* Header */}
      <header className="flex-none bg-white border-b px-4 py-3 flex items-center justify-between shadow-sm z-10">
        <button onClick={handleExit} className="p-2 -ml-2 text-gray-500 hover:text-gray-800 rounded-full hover:bg-gray-100 transition-colors">
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>
        </button>
        <div className="flex flex-col items-center">
          <h2 className="font-semibold text-gray-800 flex items-center gap-2">
            {currentScenario.title}
            {currentScenario.type === 'exam' && (
               <span className="text-[10px] bg-purple-100 text-purple-600 px-1.5 py-0.5 rounded uppercase tracking-wide font-bold">Exam</span>
            )}
          </h2>
          <span className="text-xs text-gray-500 flex items-center gap-1">
            <span className={`w-1.5 h-1.5 rounded-full ${isVoiceMode ? 'bg-red-500' : 'bg-green-500'} animate-pulse`}></span>
            {isVoiceMode ? 'Voice Mode' : 'Chat Mode'}
          </span>
        </div>
        
        {/* Voice Toggle Button */}
        <button 
          onClick={toggleVoiceMode}
          className={`p-2 rounded-full transition-all ${isVoiceMode ? 'bg-red-100 text-red-600 ring-2 ring-red-200' : 'text-gray-500 hover:bg-gray-100'}`}
          title={isVoiceMode ? "Switch to Text" : "Switch to Voice"}
        >
          {isVoiceMode ? (
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg>
          ) : (
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/><line x1="2" y1="2" x2="22" y2="22"/></svg>
          )}
        </button>
      </header>

      {/* Messages Area */}
      <main className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Empty State */}
        {messages.length === 0 && isLoading && (
           <div className="flex justify-center mt-20 animate-fade-in">
             <div className="animate-bounce bg-white p-2 w-10 h-10 ring-1 ring-slate-900/5 shadow-lg rounded-full flex items-center justify-center">
               <svg className="w-6 h-6 text-primary" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" stroke="currentColor" viewBox="0 0 24 24">
                 <path d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"></path>
               </svg>
             </div>
           </div>
        )}
        
        {messages.map((msg) => (
          <ChatMessageBubble 
            key={msg.id} 
            message={msg} 
            onAnalyze={handleAnalyze} 
            onSpeak={handleSpeak}
            onRequestHint={handleRequestHint}
            onTranslate={handleTranslate}
            isHintLoading={loadingHintId === msg.id}
          />
        ))}

        {isLoading && (
          <div className="flex items-center gap-2 text-gray-400 text-sm ml-4 animate-fade-in">
            <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
            <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
            <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </main>

      {/* Input Area */}
      <footer className="flex-none bg-white border-t p-4 pb-6 sm:pb-4 transition-all duration-300">
        
        {/* Voice Mode Active Overlay */}
        {isVoiceMode ? (
          <div className="flex flex-col items-center justify-center py-4 space-y-4 animate-fade-in">
            <div className={`w-16 h-16 rounded-full flex items-center justify-center transition-all duration-500
              ${isListening ? 'bg-red-500 shadow-[0_0_0_10px_rgba(239,68,68,0.2)] scale-110' : 
                isSpeaking ? 'bg-green-500 scale-100' : 'bg-gray-200'}`}>
              <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                {isListening ? (
                   <><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></>
                ) : isSpeaking ? (
                   <><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path></>
                ) : (
                   <circle cx="12" cy="12" r="10"></circle>
                )}
              </svg>
            </div>
            <p className="text-sm font-medium text-gray-500">
              {isListening ? "Listening..." : isSpeaking ? "Speaking..." : "Waiting..."}
            </p>
            <button onClick={() => toggleVoiceMode()} className="text-xs text-gray-400 hover:text-gray-600 underline">
              Back to keyboard
            </button>
          </div>
        ) : (
          /* Standard Text Input */
          <div className="max-w-4xl mx-auto w-full flex flex-col gap-3">
            {suggestions.length > 0 && !isLoading && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2 animate-fade-in">
                 {suggestions.map((s, i) => (
                   <button 
                    key={i}
                    onClick={() => handleSuggestionClick(s)}
                    className="bg-indigo-50 hover:bg-indigo-100 text-primary text-xs sm:text-sm px-4 py-3 rounded-xl border border-indigo-200 transition-all text-left whitespace-normal shadow-sm hover:shadow hover:-translate-y-0.5"
                   >
                     {s}
                   </button>
                 ))}
              </div>
            )}

            <div className="flex items-center gap-2 w-full">
              <div className="flex-1 relative">
                <input
                  ref={inputRef}
                  type="text"
                  className="w-full bg-gray-100 border-0 rounded-full px-5 py-3 pr-12 text-gray-800 placeholder-gray-400 focus:ring-2 focus:ring-primary focus:bg-white transition-all shadow-sm"
                  placeholder="Type your reply..."
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSend(inputText)}
                  disabled={isLoading}
                />
                <button 
                  onClick={toggleVoiceMode}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-gray-400 hover:text-primary transition-colors"
                  title="Switch to Voice Mode"
                >
                   <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg>
                </button>
              </div>
              <button 
                onClick={() => handleSend(inputText)}
                disabled={!inputText.trim() || isLoading}
                className={`p-3 rounded-full transition-all shadow-md flex items-center justify-center
                  ${!inputText.trim() || isLoading 
                    ? 'bg-gray-200 text-gray-400 cursor-not-allowed' 
                    : 'bg-primary text-white hover:bg-indigo-700 hover:scale-105'}`}
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
              </button>
            </div>
          </div>
        )}
      </footer>

      {/* Analysis Panel */}
      {showAnalysis && (
        <AnalysisPanel 
          analysis={currentAnalysis} 
          isLoading={isAnalysisLoading} 
          onClose={() => setShowAnalysis(false)} 
        />
      )}
    </div>
  );
}

export default App;
