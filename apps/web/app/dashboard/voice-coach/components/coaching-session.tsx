'use client';

import React, { useRef, useEffect } from 'react';

interface ConversationMessage {
  id: string;
  type: 'user' | 'coach';
  content: string;
  timestamp: Date;
  audioUrl?: string;
}

interface CoachingConfig {
  mode: 'analysis' | 'training' | 'practice';
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  focus: 'general' | 'tactics' | 'strategy' | 'endgame';
}

interface CoachingSessionProps {
  conversationHistory: ConversationMessage[];
  coaching: CoachingConfig;
  onCoachingChange: (config: CoachingConfig) => void;
  isSpeaking: boolean;
}

export function CoachingSession({
  conversationHistory,
  coaching,
  onCoachingChange,
  isSpeaking,
}: CoachingSessionProps) {
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [conversationHistory]);

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const getModeColor = (mode: string) => {
    switch (mode) {
      case 'analysis': return 'bg-blue-100 text-blue-800';
      case 'training': return 'bg-green-100 text-green-800';
      case 'practice': return 'bg-purple-100 text-purple-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'beginner': return 'bg-green-100 text-green-800';
      case 'intermediate': return 'bg-yellow-100 text-yellow-800';
      case 'advanced': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getFocusIcon = (focus: string) => {
    switch (focus) {
      case 'tactics': return '⚡';
      case 'strategy': return '🎯';
      case 'endgame': return '👑';
      default: return '♟️';
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border">
      {/* Session Configuration */}
      <div className="p-4 border-b bg-gradient-to-r from-green-50 to-blue-50">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-medium text-gray-900">Coaching Session</h3>
          <div className="flex items-center space-x-2">
            <span className={`px-2 py-1 rounded text-xs font-medium ${getModeColor(coaching.mode)}`}>
              {coaching.mode.charAt(0).toUpperCase() + coaching.mode.slice(1)}
            </span>
            <span className={`px-2 py-1 rounded text-xs font-medium ${getDifficultyColor(coaching.difficulty)}`}>
              {coaching.difficulty.charAt(0).toUpperCase() + coaching.difficulty.slice(1)}
            </span>
          </div>
        </div>

        {/* Quick Configuration */}
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="text-xs text-gray-600 block mb-1">Mode</label>
            <select
              value={coaching.mode}
              onChange={(e) => onCoachingChange({ ...coaching, mode: e.target.value as any })}
              className="w-full text-xs border border-gray-300 rounded px-2 py-1 focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="analysis">Analysis</option>
              <option value="training">Training</option>
              <option value="practice">Practice</option>
            </select>
          </div>

          <div>
            <label className="text-xs text-gray-600 block mb-1">Level</label>
            <select
              value={coaching.difficulty}
              onChange={(e) => onCoachingChange({ ...coaching, difficulty: e.target.value as any })}
              className="w-full text-xs border border-gray-300 rounded px-2 py-1 focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </div>

          <div>
            <label className="text-xs text-gray-600 block mb-1">Focus</label>
            <select
              value={coaching.focus}
              onChange={(e) => onCoachingChange({ ...coaching, focus: e.target.value as any })}
              className="w-full text-xs border border-gray-300 rounded px-2 py-1 focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="general">General</option>
              <option value="tactics">Tactics</option>
              <option value="strategy">Strategy</option>
              <option value="endgame">Endgame</option>
            </select>
          </div>
        </div>
      </div>

      {/* Conversation History */}
      <div className="h-80 overflow-y-auto p-4">
        {conversationHistory.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <div className="w-16 h-16 mx-auto mb-4 bg-gradient-to-br from-green-400 to-blue-500 rounded-full flex items-center justify-center">
                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 14.142M8.5 21l3-3h5.5A2.5 2.5 0 0019.5 16V6A2.5 2.5 0 0017 3.5H6.5A2.5 2.5 0 004 6v10A2.5 2.5 0 006.5 18.5h3l3 3z" />
                </svg>
              </div>
              <h4 className="font-medium text-gray-900 mb-2">Ready for Voice Coaching</h4>
              <p className="text-gray-600 text-sm">Start a session to begin your interactive chess coaching experience</p>
              <div className="mt-4 flex items-center justify-center space-x-2 text-xs text-gray-500">
                <span>{getFocusIcon(coaching.focus)}</span>
                <span>Focus: {coaching.focus}</span>
                <span>•</span>
                <span>Level: {coaching.difficulty}</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {conversationHistory.map((message) => (
              <div
                key={message.id}
                className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-xs lg:max-w-md ${
                    message.type === 'user'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-900'
                  } rounded-lg px-4 py-3`}
                >
                  {message.type === 'coach' && (
                    <div className="flex items-center space-x-2 mb-2">
                      <div className="w-6 h-6 bg-gradient-to-br from-green-400 to-blue-500 rounded-full flex items-center justify-center">
                        <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                        </svg>
                      </div>
                      <span className="text-xs font-medium text-gray-600">AI Coach</span>
                    </div>
                  )}

                  <p className="text-sm leading-relaxed">{message.content}</p>

                  <div className="flex items-center justify-between mt-2">
                    <p className={`text-xs ${
                      message.type === 'user' ? 'text-blue-100' : 'text-gray-500'
                    }`}>
                      {formatTime(message.timestamp)}
                    </p>

                    {message.type === 'coach' && message.audioUrl && (
                      <button className="text-xs text-gray-500 hover:text-gray-700 flex items-center space-x-1">
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 14.142M8.5 21l3-3h5.5A2.5 2.5 0 0019.5 16V6A2.5 2.5 0 0017 3.5H6.5A2.5 2.5 0 004 6v10A2.5 2.5 0 006.5 18.5h3l3 3z" />
                        </svg>
                        <span>Replay</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}

            {/* Speaking Indicator */}
            {isSpeaking && (
              <div className="flex justify-start">
                <div className="bg-gray-100 rounded-lg px-4 py-3 max-w-xs">
                  <div className="flex items-center space-x-2">
                    <div className="flex space-x-1">
                      <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce"></div>
                      <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                      <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                    </div>
                    <span className="text-sm text-gray-600">Coach is speaking...</span>
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Session Statistics */}
      {conversationHistory.length > 0 && (
        <div className="border-t p-4 bg-gray-50">
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <div className="text-lg font-bold text-gray-900">
                {conversationHistory.length}
              </div>
              <div className="text-xs text-gray-600">Total Messages</div>
            </div>
            <div>
              <div className="text-lg font-bold text-gray-900">
                {conversationHistory.filter(m => m.type === 'user').length}
              </div>
              <div className="text-xs text-gray-600">Your Questions</div>
            </div>
            <div>
              <div className="text-lg font-bold text-gray-900">
                {Math.round((Date.now() - conversationHistory[0]?.timestamp.getTime()) / 60000) || 0}
              </div>
              <div className="text-xs text-gray-600">Minutes Active</div>
            </div>
          </div>
        </div>
      )}

      {/* Quick Coaching Actions */}
      <div className="border-t p-4">
        <div className="text-sm font-medium text-gray-700 mb-2">Quick Actions</div>
        <div className="grid grid-cols-2 gap-2">
          <button className="px-3 py-2 text-xs bg-blue-100 text-blue-700 rounded hover:bg-blue-200 transition-colors">
            📊 Session Summary
          </button>
          <button className="px-3 py-2 text-xs bg-green-100 text-green-700 rounded hover:bg-green-200 transition-colors">
            💾 Save Conversation
          </button>
          <button className="px-3 py-2 text-xs bg-purple-100 text-purple-700 rounded hover:bg-purple-200 transition-colors">
            📚 Coaching Tips
          </button>
          <button className="px-3 py-2 text-xs bg-orange-100 text-orange-700 rounded hover:bg-orange-200 transition-colors">
            🎯 Set Learning Goals
          </button>
        </div>
      </div>
    </div>
  );
}