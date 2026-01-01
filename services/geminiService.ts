import { GoogleGenAI, Type, Chat } from "@google/genai";
import { AnalysisResult, Scenario, SuggestionResponse, MessageHints } from "../types";

const apiKey = process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

const ANALYSIS_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    original: { type: Type.STRING },
    corrected: { type: Type.STRING, description: "Corrected version of the user's sentence fixing grammar errors." },
    betterWay: { type: Type.STRING, description: "A more natural, native-speaker way to say the same thing." },
    explanation: { type: Type.STRING, description: "Detailed explanation in Chinese (中文) about the errors and why the native version is better." },
    grammarScore: { type: Type.INTEGER, description: "A score from 1 to 10 based on grammar and naturalness." }
  },
  required: ["corrected", "betterWay", "explanation", "grammarScore"]
};

const SUGGESTION_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    suggestions: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "3 natural, complete English sentences as potential responses. They should be detailed (10-20 words) and grammatically rich."
    }
  }
};

const HINT_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    translation: { type: Type.STRING, description: "Translation of the AI's question into Chinese." },
    exampleAnswer: { type: Type.STRING, description: "A Band 9 IELTS level example answer in English. Must be 3-5 sentences long, featuring complex sentence structures and idiomatic collocations." },
    exampleAnswerTranslation: { type: Type.STRING, description: "The Chinese translation of the provided example answer." }
  },
  required: ["translation", "exampleAnswer", "exampleAnswerTranslation"]
};

export class GeminiService {
  private chatSession: Chat | null = null;
  private currentModel = 'gemini-3-flash-preview';

  /**
   * Starts a new chat session with a specific scenario.
   */
  startSession(scenario: Scenario): void {
    let systemInstruction = "";

    if (scenario.type === 'exam') {
      systemInstruction = `
        You are a professional IELTS Speaking Examiner. 
        Current Context: ${scenario.title}.
        
        Your Goal:
        1. Conduct a mock speaking test (Part 1, 2, or 3 style depending on flow).
        2. Ask ONE question at a time.
        3. Do NOT provide feedback or corrections during the conversation unless explicitly asked.
        4. Keep your output to just the question to simulate a real exam environment.
        5. Be formal but polite.

        Start immediately by introducing yourself as the examiner and asking for the candidate's full name.
      `;
    } else {
      systemInstruction = `
        You are an encouraging and patient English tutor.
        Current Roleplay Scenario: ${scenario.title}.
        Scenario Description: ${scenario.description}.
        
        Your Goal:
        1. Engage the user in a natural conversation based on the scenario.
        2. Keep your responses concise (1-3 sentences) to allow the user to speak more.
        3. Do NOT correct the user in the main chat flow unless the error makes it impossible to understand. 
        4. Support the conversation naturally.
        
        Begin by introducing yourself in character and asking an opening question.
      `;
    }

    this.chatSession = ai.chats.create({
      model: this.currentModel,
      config: {
        systemInstruction: systemInstruction.trim(),
        temperature: 0.7,
      }
    });
  }

  /**
   * Sends a message to the AI and gets a text response.
   */
  async sendMessage(message: string): Promise<string> {
    if (!this.chatSession) {
      throw new Error("Session not started");
    }
    
    try {
      const result = await this.chatSession.sendMessage({ message });
      return result.text || "I'm sorry, I didn't catch that.";
    } catch (error) {
      console.error("Gemini Chat Error:", error);
      return "Connection error. Please try again.";
    }
  }

  /**
   * Analyzes a specific user message for grammar, naturalness, and provides Chinese explanation.
   */
  async analyzeMessage(text: string, context: string): Promise<AnalysisResult> {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `
          Context of conversation: "${context}"
          
          User said: "${text}"
          
          Please analyze the user's sentence. 
          Provide a correction, a more native/idiomatic alternative, and a helpful explanation in Chinese (Simple Simplified Chinese).
          Rate the grammar/naturalness from 1-10.
        `,
        config: {
          responseMimeType: "application/json",
          responseSchema: ANALYSIS_SCHEMA
        }
      });

      const jsonStr = response.text || "{}";
      const result = JSON.parse(jsonStr) as AnalysisResult;
      // Ensure original is passed back
      result.original = text;
      return result;
    } catch (error) {
      console.error("Analysis Error:", error);
      return {
        original: text,
        corrected: "Error analyzing.",
        betterWay: "N/A",
        explanation: "Could not retrieve analysis at this time.",
        grammarScore: 0
      };
    }
  }

  /**
   * Translates a text to Chinese
   */
  async translateText(text: string): Promise<string> {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Translate the following English text to Chinese (Simplified). Only output the translation. Text: "${text}"`
      });
      return response.text || "Translation error.";
    } catch (error) {
      console.error("Translation Error:", error);
      return "Could not translate.";
    }
  }

  /**
   * Generates hints (translation + example answer) for the last AI message.
   */
  async getMessageHints(aiMessageText: string): Promise<MessageHints> {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `
          The English Tutor/Examiner asked: "${aiMessageText}"
          
          Task 1: Translate the question/statement into Chinese.
          
          Task 2: Provide a Band 9 IELTS Example Answer in English.
             - Length: 3-5 sentences (Detailed and substantial).
             - Content: Must give a direct answer, followed by an explanation, and a specific example.
             - Language: Must use complex sentence structures (conditionals, relative clauses, etc.) and native fixed collocations/idioms.
          
          Task 3: Translate that specific Example Answer into Chinese.
        `,
        config: {
          responseMimeType: "application/json",
          responseSchema: HINT_SCHEMA
        }
      });

      const jsonStr = response.text || "{}";
      return JSON.parse(jsonStr) as MessageHints;
    } catch (error) {
      console.error("Hint Error:", error);
      return { translation: "Error fetching translation", exampleAnswer: "Error fetching example." };
    }
  }

  /**
   * Generates 3 suggested replies for the user based on conversation history.
   */
  async getSuggestions(lastAiMessage: string): Promise<string[]> {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `
          The AI just said: "${lastAiMessage}"
          
          Provide 3 distinct, detailed, and natural English responses the user could say back.
          Requirements:
          1. Complete sentences (not just "Yes" or "No").
          2. Use good grammar and slightly advanced vocabulary.
          3. Length should be around 10-20 words each.
          4. Contextually relevant to the scenario.
        `,
        config: {
          responseMimeType: "application/json",
          responseSchema: SUGGESTION_SCHEMA
        }
      });

      const jsonStr = response.text || "{}";
      const parsed = JSON.parse(jsonStr) as SuggestionResponse;
      return parsed.suggestions || [];
    } catch (error) {
      console.error("Suggestion Error:", error);
      return ["Yes, please.", "Could you explain more?", "I'm not sure."];
    }
  }
}

export const geminiService = new GeminiService();
