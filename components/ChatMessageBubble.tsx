import React from 'react';
import { ChatMessage, Sender } from '../types';

interface Props {
  message: ChatMessage;
  onAnalyze?: (msg: ChatMessage) => void;
  onSpeak?: (text: string) => void;
  onRequestHint?: (msg: ChatMessage) => void;
  onTranslate?: (msg: ChatMessage) => void;
  isHintLoading?: boolean;
}

export const ChatMessageBubble: React.FC<Props> = ({ message, onAnalyze, onSpeak, onRequestHint, onTranslate, isHintLoading }) => {
  const isUser = message.sender === Sender.USER;
  const showHints = message.hints && !isUser;
  const showUserTranslation = isUser && message.hints?.translation;

  const handleSpeak = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onSpeak) onSpeak(message.text);
  };

  return (
    <div className={`flex w-full mb-4 animate-fade-in ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div className={`flex flex-col max-w-[90%] sm:max-w-[80%] ${isUser ? 'items-end' : 'items-start'}`}>
        
        {/* Bubble */}
        <div 
          className={`rounded-2xl px-5 py-3 shadow-sm relative group
            ${isUser 
              ? 'bg-primary text-white rounded-br-none' 
              : 'bg-white border border-gray-200 text-gray-800 rounded-bl-none'
            }`}
        >
          <p className="text-[15px] leading-relaxed whitespace-pre-wrap">{message.text}</p>
          
          {/* Controls */}
          <div className={`mt-2 flex flex-wrap items-center gap-2 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity duration-200 ${isUser ? 'justify-end' : 'justify-start'}`}>
            <button 
              onClick={handleSpeak}
              className={`p-1.5 rounded-full hover:bg-black/10 transition-colors ${isUser ? 'text-indigo-100' : 'text-gray-400'}`}
              title="Read Aloud"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path></svg>
            </button>

            {/* User Actions: Polish & Translate */}
            {isUser && (
              <>
                {onAnalyze && (
                  <button 
                    onClick={() => onAnalyze(message)}
                    className="flex items-center gap-1 text-xs font-medium bg-white/20 hover:bg-white/30 text-white px-2 py-1 rounded-md transition-colors"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
                    Polish
                  </button>
                )}
                {onTranslate && !showUserTranslation && (
                   <button 
                    onClick={() => onTranslate(message)}
                    className="flex items-center gap-1 text-xs font-medium bg-white/20 hover:bg-white/30 text-white px-2 py-1 rounded-md transition-colors"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m5 8 6 6"/><path d="m4 14 6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="m22 22-5-10-5 10"/><path d="M14 18h6"/></svg>
                    Translate
                  </button>
                )}
              </>
            )}

            {/* AI Actions: Hint */}
            {!isUser && onRequestHint && !message.hints && (
              <button 
                onClick={() => onRequestHint(message)}
                disabled={isHintLoading}
                className="flex items-center gap-1 text-xs font-medium text-primary hover:bg-indigo-50 px-2 py-1 rounded-md transition-colors disabled:opacity-50"
              >
                {isHintLoading ? (
                  <span className="animate-spin h-3 w-3 border-2 border-primary border-t-transparent rounded-full"></span>
                ) : (
                  <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
                )}
                Translate & Example
              </button>
            )}
          </div>
        </div>

        {/* User Translation Bubble */}
        {showUserTranslation && (
          <div className="mt-1 mr-1 text-right animate-fade-in">
             <div className="inline-block bg-indigo-50 border border-indigo-100 rounded-lg p-2 text-sm text-gray-700 max-w-md text-left">
               <span className="text-xs font-semibold text-indigo-400 block mb-1">Translation</span>
               {message.hints?.translation}
             </div>
          </div>
        )}

        {/* AI Expanded Hints Area */}
        {showHints && (
          <div className="mt-2 ml-1 w-full max-w-md animate-fade-in space-y-2">
            
            {/* Translation of Question */}
            <div className="bg-orange-50 border border-orange-100 rounded-lg p-3 text-sm text-gray-700">
               <div className="flex items-center gap-2 mb-1 text-orange-600 font-semibold text-xs uppercase tracking-wide">
                 <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m5 8 6 6"/><path d="m4 14 6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="m22 22-5-10-5 10"/><path d="M14 18h6"/></svg>
                 Question Translation
               </div>
               {message.hints?.translation}
            </div>

            {/* Example Answer */}
            <div className="bg-indigo-50 border border-indigo-100 rounded-lg p-3 text-sm text-gray-800 space-y-2">
              <div className="flex items-center gap-2 mb-1 text-indigo-600 font-semibold text-xs uppercase tracking-wide">
                <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><path d="M16 13H8"/><path d="M16 17H8"/><path d="M10 9H8"/></svg>
                Band 9 Example Answer
              </div>
              <p className="italic font-medium text-indigo-900 leading-relaxed">"{message.hints?.exampleAnswer}"</p>
              
              {message.hints?.exampleAnswerTranslation && (
                <div className="pt-2 border-t border-indigo-200 text-gray-600">
                  <p className="text-xs">{message.hints.exampleAnswerTranslation}</p>
                </div>
              )}
            </div>

          </div>
        )}

      </div>
    </div>
  );
};
