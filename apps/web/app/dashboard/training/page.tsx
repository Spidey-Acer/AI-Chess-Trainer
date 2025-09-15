'use client';

import React, { useState } from 'react';
import { SessionBuilder } from './components/session-builder';
import { ActiveTraining } from './components/active-training';
import { TrainingHistory } from './components/training-history';
import { PerformanceMetrics } from './components/performance-metrics';
import { TrainingPlans } from './components/training-plans';
import { SkillDrills } from './components/skill-drills';

type TrainingTab = 'builder' | 'active' | 'plans' | 'drills' | 'metrics' | 'history';

interface UserProfile {
  id: string;
  name: string;
  rating: number;
  level: 'beginner' | 'intermediate' | 'advanced';
  goals: string[];
  weaknesses: string[];
  strengths: string[];
  preferredSessionLength: number;
  trainingStreak: number;
  totalTrainingSessions: number;
  averageSessionScore: number;
}

interface TrainingSession {
  id: string;
  name: string;
  type: 'custom' | 'ai_generated' | 'plan_based';
  status: 'not_started' | 'in_progress' | 'completed' | 'paused';
  difficulty: number;
  estimatedDuration: number;
  actualDuration?: number;
  activities: Array<{
    id: string;
    type: 'puzzle' | 'position' | 'drill' | 'quiz' | 'game';
    title: string;
    completed: boolean;
    score?: number;
  }>;
  progress: number;
  createdAt: string;
  completedAt?: string;
  score?: number;
  insights?: string[];
}

export default function PersonalizedTrainingPage() {
  const [activeTab, setActiveTab] = useState<TrainingTab>('builder');
  const [currentSession, setCurrentSession] = useState<TrainingSession | null>(null);

  // Mock user profile
  const userProfile: UserProfile = {
    id: 'user_001',
    name: 'Alex Johnson',
    rating: 1247,
    level: 'intermediate',
    goals: ['Improve tactical vision', 'Master endgames', 'Tournament preparation'],
    weaknesses: ['Time management', 'Complex calculations', 'Endgame technique'],
    strengths: ['Opening knowledge', 'Pattern recognition', 'Strategic planning'],
    preferredSessionLength: 45,
    trainingStreak: 12,
    totalTrainingSessions: 89,
    averageSessionScore: 78.5,
  };

  // Mock active session
  const mockActiveSession: TrainingSession = {
    id: 'session_001',
    name: 'Tactical Vision Enhancement',
    type: 'ai_generated',
    status: 'in_progress',
    difficulty: 1250,
    estimatedDuration: 45,
    actualDuration: 28,
    activities: [
      { id: 'act_001', type: 'puzzle', title: 'Pin Tactics #1', completed: true, score: 92 },
      { id: 'act_002', type: 'puzzle', title: 'Fork Combinations', completed: true, score: 85 },
      { id: 'act_003', type: 'drill', title: 'Pattern Recognition Speed', completed: false },
      { id: 'act_004', type: 'quiz', title: 'Tactical Knowledge Check', completed: false },
      { id: 'act_005', type: 'position', title: 'Complex Position Analysis', completed: false },
    ],
    progress: 40,
    createdAt: '2024-01-25T10:30:00Z',
    insights: [
      'Your pin recognition has improved significantly',
      'Consider working on calculation depth',
      'Time management in complex positions needs attention',
    ],
  };

  const tabs = [
    { id: 'builder', label: 'Session Builder', icon: '🛠️', description: 'Create custom training sessions' },
    { id: 'active', label: 'Active Session', icon: '🎯', description: 'Current training in progress' },
    { id: 'plans', label: 'Training Plans', icon: '📋', description: 'Structured training programs' },
    { id: 'drills', label: 'Skill Drills', icon: '💪', description: 'Focused skill exercises' },
    { id: 'metrics', label: 'Performance', icon: '📊', description: 'Training analytics' },
    { id: 'history', label: 'History', icon: '📚', description: 'Past training sessions' },
  ];

  const getTabColor = (tabId: string) => {
    const colors = {
      builder: 'text-blue-600 bg-blue-50 border-blue-500',
      active: 'text-green-600 bg-green-50 border-green-500',
      plans: 'text-purple-600 bg-purple-50 border-purple-500',
      drills: 'text-orange-600 bg-orange-50 border-orange-500',
      metrics: 'text-pink-600 bg-pink-50 border-pink-500',
      history: 'text-indigo-600 bg-indigo-50 border-indigo-500',
    };
    return colors[tabId as keyof typeof colors] || 'text-gray-600 bg-gray-50 border-gray-500';
  };

  const startSession = (session: TrainingSession) => {
    setCurrentSession(session);
    setActiveTab('active');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Personalized Training</h1>
              <div className="flex items-center space-x-4 text-sm text-gray-600 mt-1">
                <span>👤 {userProfile.name}</span>
                <span>📊 {userProfile.rating} Rating</span>
                <span>🎯 {userProfile.level.charAt(0).toUpperCase() + userProfile.level.slice(1)}</span>
                <span>🔥 {userProfile.trainingStreak} day streak</span>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              {currentSession && currentSession.status === 'in_progress' && (
                <div className="flex items-center space-x-2 px-3 py-2 bg-green-100 text-green-800 rounded-md">
                  <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                  <span className="text-sm font-medium">Session Active</span>
                </div>
              )}
              <button className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors">
                🚀 Quick Start
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Training Stats */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <p className="text-2xl font-bold text-blue-600">{userProfile.totalTrainingSessions}</p>
              <p className="text-sm text-gray-600">Total Sessions</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-green-600">{userProfile.averageSessionScore}%</p>
              <p className="text-sm text-gray-600">Avg Score</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-purple-600">{userProfile.trainingStreak}</p>
              <p className="text-sm text-gray-600">Day Streak</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-orange-600">{userProfile.preferredSessionLength}min</p>
              <p className="text-sm text-gray-600">Session Length</p>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex space-x-1 overflow-x-auto">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as TrainingTab)}
                className={`flex flex-col items-center space-y-1 px-4 py-3 border-b-2 font-medium text-sm transition-colors whitespace-nowrap min-w-0 ${
                  activeTab === tab.id
                    ? getTabColor(tab.id)
                    : 'text-gray-500 border-transparent hover:text-gray-700 hover:bg-gray-50'
                }`}
              >
                <div className="flex items-center space-x-2">
                  <span className="text-lg">{tab.icon}</span>
                  <span>{tab.label}</span>
                </div>
                <span className="text-xs text-gray-500 hidden sm:block">{tab.description}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {activeTab === 'builder' && (
          <SessionBuilder
            userProfile={userProfile}
            onStartSession={startSession}
          />
        )}

        {activeTab === 'active' && (
          <ActiveTraining
            session={currentSession || mockActiveSession}
            userProfile={userProfile}
            onSessionComplete={(session) => {
              setCurrentSession(null);
              setActiveTab('history');
            }}
            onSessionPause={(session) => {
              setCurrentSession(session);
            }}
          />
        )}

        {activeTab === 'plans' && (
          <TrainingPlans
            userProfile={userProfile}
            onStartSession={startSession}
          />
        )}

        {activeTab === 'drills' && (
          <SkillDrills
            userProfile={userProfile}
            onStartDrill={(drill) => {
              // Convert drill to training session
              const session: TrainingSession = {
                id: `drill-${drill.id}`,
                name: drill.name,
                type: 'custom',
                status: 'not_started',
                difficulty: drill.difficulty,
                estimatedDuration: drill.duration,
                activities: drill.exercises.map(ex => ({
                  id: ex.id,
                  type: ex.type,
                  title: ex.title,
                  completed: false,
                })),
                progress: 0,
                createdAt: new Date().toISOString(),
              };
              startSession(session);
            }}
          />
        )}

        {activeTab === 'metrics' && (
          <PerformanceMetrics
            userProfile={userProfile}
          />
        )}

        {activeTab === 'history' && (
          <TrainingHistory
            userProfile={userProfile}
            onReplaySession={startSession}
          />
        )}
      </div>
    </div>
  );
}