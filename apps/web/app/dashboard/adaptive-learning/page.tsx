'use client';

import React, { useState } from 'react';
import { ContentRecommendations } from './components/content-recommendations';
import { LearningPath } from './components/learning-path';
import { PersonalizedCurriculum } from './components/personalized-curriculum';
import { SkillAssessment } from './components/skill-assessment';
import { AdaptiveProgress } from './components/adaptive-progress';
import { LearningAnalytics } from './components/learning-analytics';

type AdaptiveLearningTab = 'recommendations' | 'path' | 'curriculum' | 'assessment' | 'progress' | 'analytics';

interface UserProfile {
  id: string;
  name: string;
  level: 'beginner' | 'intermediate' | 'advanced';
  rating: number;
  goals: string[];
  preferences: {
    learningStyle: 'visual' | 'auditory' | 'kinesthetic' | 'mixed';
    sessionLength: number;
    difficulty: 'adaptive' | 'fixed';
    topics: string[];
  };
  progress: {
    totalSessions: number;
    hoursLearned: number;
    conceptsMastered: number;
    currentStreak: number;
    lastActive: string;
  };
}

interface AdaptiveLearningData {
  userProfile: UserProfile;
  nextRecommendations: Array<{
    id: string;
    type: 'lesson' | 'puzzle' | 'game' | 'review';
    title: string;
    estimatedTime: number;
    difficulty: number;
    concepts: string[];
    priority: 'high' | 'medium' | 'low';
  }>;
  learningPath: {
    currentModule: string;
    completedModules: string[];
    upcomingModules: string[];
    estimatedCompletion: string;
  };
}

export default function AdaptiveLearningPage() {
  const [activeTab, setActiveTab] = useState<AdaptiveLearningTab>('recommendations');
  const [selectedTimeFrame, setSelectedTimeFrame] = useState<'today' | 'week' | 'month'>('today');

  // Mock adaptive learning data
  const adaptiveData: AdaptiveLearningData = {
    userProfile: {
      id: 'user_001',
      name: 'Alex Johnson',
      level: 'intermediate',
      rating: 1247,
      goals: ['Improve tactical vision', 'Master endgames', 'Tournament preparation'],
      preferences: {
        learningStyle: 'visual',
        sessionLength: 30,
        difficulty: 'adaptive',
        topics: ['tactics', 'endgames', 'openings'],
      },
      progress: {
        totalSessions: 156,
        hoursLearned: 78,
        conceptsMastered: 45,
        currentStreak: 7,
        lastActive: '2 hours ago',
      },
    },
    nextRecommendations: [
      {
        id: 'rec_001',
        type: 'puzzle',
        title: 'Pin and Fork Tactics',
        estimatedTime: 15,
        difficulty: 1250,
        concepts: ['pins', 'forks', 'tactical vision'],
        priority: 'high',
      },
      {
        id: 'rec_002',
        type: 'lesson',
        title: 'Rook Endgame Fundamentals',
        estimatedTime: 25,
        difficulty: 1200,
        concepts: ['rook endgames', 'king activity', 'pawn promotion'],
        priority: 'high',
      },
      {
        id: 'rec_003',
        type: 'game',
        title: 'Practice Game vs AI (1250)',
        estimatedTime: 20,
        difficulty: 1250,
        concepts: ['time management', 'practical play', 'decision making'],
        priority: 'medium',
      },
    ],
    learningPath: {
      currentModule: 'Intermediate Tactics',
      completedModules: ['Basic Rules', 'Opening Principles', 'Basic Tactics'],
      upcomingModules: ['Advanced Tactics', 'Endgame Basics', 'Strategic Concepts'],
      estimatedCompletion: '3 weeks',
    },
  };

  const tabs = [
    { id: 'recommendations', label: 'Recommendations', icon: '🎯', description: 'AI-powered content suggestions' },
    { id: 'path', label: 'Learning Path', icon: '🛤️', description: 'Your personalized journey' },
    { id: 'curriculum', label: 'Curriculum', icon: '📚', description: 'Adaptive curriculum builder' },
    { id: 'assessment', label: 'Assessment', icon: '📊', description: 'Skill evaluation & testing' },
    { id: 'progress', label: 'Progress', icon: '📈', description: 'Learning progress tracking' },
    { id: 'analytics', label: 'Analytics', icon: '🔍', description: 'Detailed learning insights' },
  ];

  const getTabColor = (tabId: string) => {
    const colors = {
      recommendations: 'text-blue-600 bg-blue-50 border-blue-500',
      path: 'text-green-600 bg-green-50 border-green-500',
      curriculum: 'text-purple-600 bg-purple-50 border-purple-500',
      assessment: 'text-orange-600 bg-orange-50 border-orange-500',
      progress: 'text-pink-600 bg-pink-50 border-pink-500',
      analytics: 'text-indigo-600 bg-indigo-50 border-indigo-500',
    };
    return colors[tabId as keyof typeof colors] || 'text-gray-600 bg-gray-50 border-gray-500';
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Adaptive Learning</h1>
              <div className="flex items-center space-x-4 text-sm text-gray-600 mt-1">
                <span>👤 {adaptiveData.userProfile.name}</span>
                <span>📊 {adaptiveData.userProfile.rating} Rating</span>
                <span>🎯 {adaptiveData.userProfile.level.charAt(0).toUpperCase() + adaptiveData.userProfile.level.slice(1)}</span>
                <span>🔥 {adaptiveData.userProfile.progress.currentStreak} day streak</span>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <select
                value={selectedTimeFrame}
                onChange={(e) => setSelectedTimeFrame(e.target.value as any)}
                className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="today">Today</option>
                <option value="week">This Week</option>
                <option value="month">This Month</option>
              </select>
              <button className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors">
                🧠 AI Tutor
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <p className="text-2xl font-bold text-blue-600">{adaptiveData.userProfile.progress.totalSessions}</p>
              <p className="text-sm text-gray-600">Total Sessions</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-green-600">{adaptiveData.userProfile.progress.hoursLearned}h</p>
              <p className="text-sm text-gray-600">Hours Learned</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-purple-600">{adaptiveData.userProfile.progress.conceptsMastered}</p>
              <p className="text-sm text-gray-600">Concepts Mastered</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-orange-600">{adaptiveData.userProfile.progress.currentStreak}</p>
              <p className="text-sm text-gray-600">Day Streak</p>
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
                onClick={() => setActiveTab(tab.id as AdaptiveLearningTab)}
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
        {activeTab === 'recommendations' && (
          <ContentRecommendations
            userProfile={adaptiveData.userProfile}
            recommendations={adaptiveData.nextRecommendations}
            timeFrame={selectedTimeFrame}
          />
        )}

        {activeTab === 'path' && (
          <LearningPath
            userProfile={adaptiveData.userProfile}
            learningPath={adaptiveData.learningPath}
          />
        )}

        {activeTab === 'curriculum' && (
          <PersonalizedCurriculum
            userProfile={adaptiveData.userProfile}
          />
        )}

        {activeTab === 'assessment' && (
          <SkillAssessment
            userProfile={adaptiveData.userProfile}
          />
        )}

        {activeTab === 'progress' && (
          <AdaptiveProgress
            userProfile={adaptiveData.userProfile}
            timeFrame={selectedTimeFrame}
          />
        )}

        {activeTab === 'analytics' && (
          <LearningAnalytics
            userProfile={adaptiveData.userProfile}
            timeFrame={selectedTimeFrame}
          />
        )}
      </div>
    </div>
  );
}