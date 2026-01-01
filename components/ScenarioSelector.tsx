import React from 'react';
import { Scenario } from '../types';

interface Props {
  onSelect: (scenario: Scenario) => void;
}

const SCENARIOS: Scenario[] = [
  {
    id: 'ielts-1',
    title: 'IELTS Speaking',
    description: 'Simulated Part 1 & 2 exam with a strict examiner. Features example answers.',
    icon: '🎓',
    difficulty: 'Advanced',
    type: 'exam',
    initialPrompt: "" // Handled in service
  },
  {
    id: '1',
    title: 'Ordering Coffee',
    description: 'Practice ordering a drink and a pastry at a busy Starbucks.',
    icon: '☕',
    difficulty: 'Beginner',
    type: 'roleplay',
    initialPrompt: "You are a barista at a coffee shop. I am a customer. Ask me what I would like to order."
  },
  {
    id: '2',
    title: 'Job Interview',
    description: 'Answer common questions for a marketing manager position.',
    icon: '💼',
    difficulty: 'Advanced',
    type: 'roleplay',
    initialPrompt: "You are a hiring manager. I am a candidate for a job. Start the interview by asking me to introduce myself."
  },
  {
    id: '3',
    title: 'Making a Friend',
    description: 'Casual chat with a stranger at a park bench.',
    icon: '🌳',
    difficulty: 'Intermediate',
    type: 'roleplay',
    initialPrompt: "You are sitting on a park bench. I sit down next to you. Say hello and comment on the nice weather."
  },
  {
    id: '4',
    title: 'Airport Check-in',
    description: 'Navigate checking bags and getting a boarding pass.',
    icon: '✈️',
    difficulty: 'Beginner',
    type: 'roleplay',
    initialPrompt: "You are an airline check-in agent. I am a passenger. Ask for my passport and where I am flying today."
  },
  {
    id: '5',
    title: 'Asking Directions',
    description: 'You are lost in New York City and need to find the subway.',
    icon: '🗺️',
    difficulty: 'Intermediate',
    type: 'roleplay',
    initialPrompt: "You are a local New Yorker. I am a tourist stopping you on the street. Wait for me to ask for help."
  },
  {
    id: '6',
    title: 'Free Talk',
    description: 'Chat about anything you want with your AI Tutor.',
    icon: '🗣️',
    difficulty: 'Intermediate',
    type: 'roleplay',
    initialPrompt: "You are a friendly English tutor. Just have a casual chat with me about my day or any topic I choose."
  }
];

export const ScenarioSelector: React.FC<Props> = ({ onSelect }) => {
  return (
    <div className="p-6 max-w-4xl mx-auto animate-fade-in">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Choose a Scenario</h1>
        <p className="text-gray-500">Select a topic to start practicing your English conversation skills.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {SCENARIOS.map((scenario) => (
          <button
            key={scenario.id}
            onClick={() => onSelect(scenario)}
            className={`flex flex-col text-left bg-white p-6 rounded-xl border shadow-sm hover:shadow-md hover:scale-[1.02] transition-all duration-300 group
              ${scenario.type === 'exam' ? 'border-purple-200 bg-purple-50/50' : 'border-gray-200'}`}
          >
            <div className="flex justify-between items-start w-full mb-4">
              <span className="text-4xl">{scenario.icon}</span>
              <span className={`px-2 py-1 rounded text-xs font-semibold
                ${scenario.difficulty === 'Beginner' ? 'bg-green-100 text-green-700' : 
                  scenario.difficulty === 'Intermediate' ? 'bg-yellow-100 text-yellow-700' : 
                  'bg-red-100 text-red-700'}`}>
                {scenario.difficulty}
              </span>
            </div>
            <h3 className="text-lg font-bold text-gray-800 mb-2 group-hover:text-primary">{scenario.title}</h3>
            <p className="text-sm text-gray-500 leading-relaxed">{scenario.description}</p>
            {scenario.type === 'exam' && (
              <span className="mt-3 text-xs font-medium text-purple-600 bg-purple-100 px-2 py-1 rounded w-fit">
                Test Mode
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
};
