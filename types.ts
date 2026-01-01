export enum Sender {
  USER = 'user',
  AI = 'ai'
}

export interface MessageHints {
  translation?: string; // Chinese translation of the question/message
  exampleAnswer?: string; // A native sample answer (useful for exam mode)
  exampleAnswerTranslation?: string; // Chinese translation of the example answer
}

export interface ChatMessage {
  id: string;
  text: string;
  sender: Sender;
  timestamp: number;
  analysis?: AnalysisResult; // If the user requested analysis for this message
  hints?: MessageHints; // Expanded helper content
}

export type ScenarioType = 'roleplay' | 'exam';

export interface Scenario {
  id: string;
  title: string;
  description: string;
  icon: string;
  type: ScenarioType;
  initialPrompt: string; // Internal system prompt to set the scene
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
}

export interface AnalysisResult {
  original: string;
  corrected: string;
  betterWay: string; // "Native Speaker" version
  explanation: string; // Chinese explanation
  grammarScore: number;
}

export interface SuggestionResponse {
  suggestions: string[];
}
