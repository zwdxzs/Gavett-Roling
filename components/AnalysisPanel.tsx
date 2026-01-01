import React from 'react';
import { AnalysisResult } from '../types';

interface Props {
  analysis: AnalysisResult | null;
  onClose: () => void;
  isLoading: boolean;
}

export const AnalysisPanel: React.FC<Props> = ({ analysis, onClose, isLoading }) => {
  if (!analysis && !isLoading) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:justify-end pointer-events-none">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/30 pointer-events-auto backdrop-blur-sm transition-opacity" 
        onClick={onClose}
      />

      {/* Panel */}
      <div className="bg-white w-full sm:w-[400px] h-[80vh] sm:h-full shadow-2xl rounded-t-2xl sm:rounded-l-2xl sm:rounded-tr-none flex flex-col pointer-events-auto transform transition-transform duration-300">
        <div className="flex items-center justify-between p-4 border-b">
          <h3 className="font-bold text-gray-800 text-lg flex items-center gap-2">
            <span className="bg-accent text-white p-1 rounded-md">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m21.64 3.64-1.28-1.28a1.21 1.21 0 0 0-1.72 0L2.36 18.64a1.21 1.21 0 0 0 0 1.72l1.28 1.28a1.2 1.2 0 0 0 1.72 0L21.64 5.36a1.2 1.2 0 0 0 0-1.72Z"/><path d="m14 7 3 3"/><path d="M5 6v4"/><path d="M19 14v4"/><path d="M10 2v2"/><path d="M7 8H3"/><path d="M21 16h-4"/></svg>
            </span>
            AI Coach Feedback
          </h3>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full text-gray-500">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center h-48 space-y-4">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary"></div>
              <p className="text-gray-500 text-sm">Analyzing your grammar...</p>
            </div>
          ) : analysis ? (
            <>
              {/* Original */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider">You Said</label>
                <div className="bg-gray-50 p-3 rounded-lg border border-gray-100 text-gray-700">
                  "{analysis.original}"
                </div>
              </div>

              {/* Correction */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-secondary uppercase tracking-wider flex items-center gap-1">
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                  Correction
                </label>
                <div className="bg-green-50 p-3 rounded-lg border border-green-100 text-gray-800 font-medium">
                  {analysis.corrected}
                </div>
              </div>

              {/* Native Way */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-primary uppercase tracking-wider flex items-center gap-1">
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2a10 10 0 1 0 10 10 4 4 0 0 1-5-5 4 4 0 0 1-5-5c0-2 2-2 2-2"/></svg>
                  Native Speaker Way
                </label>
                <div className="bg-indigo-50 p-4 rounded-lg border-l-4 border-indigo-500 text-indigo-900 italic">
                  "{analysis.betterWay}"
                </div>
              </div>

              {/* Explanation */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Coach Explanation</label>
                <div className="bg-white p-0 text-gray-600 text-sm leading-relaxed">
                  {analysis.explanation}
                </div>
              </div>

              {/* Score */}
              <div className="pt-4 border-t flex items-center justify-between">
                <span className="text-sm text-gray-500">Grammar Score</span>
                <div className="flex items-center gap-1">
                  {[...Array(10)].map((_, i) => (
                    <div 
                      key={i} 
                      className={`h-2 w-2 rounded-full ${i < analysis.grammarScore ? 'bg-secondary' : 'bg-gray-200'}`}
                    />
                  ))}
                  <span className="ml-2 font-bold text-gray-800">{analysis.grammarScore}/10</span>
                </div>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
};
