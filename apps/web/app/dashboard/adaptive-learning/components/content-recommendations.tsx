'use client';

import React, { useState } from 'react';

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

interface Recommendation {
  id: string;
  type: 'lesson' | 'puzzle' | 'game' | 'review';
  title: string;
  estimatedTime: number;
  difficulty: number;
  concepts: string[];
  priority: 'high' | 'medium' | 'low';
}

interface ContentRecommendationsProps {
  userProfile: UserProfile;
  recommendations: Recommendation[];
  timeFrame: 'today' | 'week' | 'month';
}

export function ContentRecommendations({ userProfile, recommendations, timeFrame }: ContentRecommendationsProps) {
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'high' | 'medium' | 'low'>('all');
  const [selectedType, setSelectedType] = useState<'all' | Recommendation['type']>('all');

  const extendedRecommendations: (Recommendation & {
    description: string;
    completionRate: number;
    aiReasoning: string;
    prerequisites: string[];
    nextSteps: string[];
  })[] = [
    {
      ...recommendations[0],
      description: 'Master the art of pins and forks with interactive tactical puzzles designed for your skill level.',
      completionRate: 78,
      aiReasoning: 'Based on your recent games, you missed 3 tactical opportunities involving pins. This will strengthen your pattern recognition.',
      prerequisites: ['Basic piece movements', 'Understanding of piece values'],
      nextSteps: ['Discovered attacks', 'Double attacks', 'Deflection tactics'],
    },
    {
      ...recommendations[1],
      description: 'Learn essential rook endgame techniques with step-by-step explanations and practice positions.',
      completionRate: 85,
      aiReasoning: 'Your recent games show excellent middle game play, but endgame conversion needs improvement. Focus on rook activity.',
      prerequisites: ['Basic endgame principles', 'King activity concepts'],
      nextSteps: ['Queen endgames', 'Minor piece endgames', 'Complex endgames'],
    },
    {
      ...recommendations[2],
      description: 'Practice against AI opponent calibrated to your rating with real-time coaching hints.',
      completionRate: 65,
      aiReasoning: 'You learn best through practical play. This AI opponent will adapt to challenge you appropriately.',
      prerequisites: ['Opening principles', 'Basic tactical knowledge'],
      nextSteps: ['Tournament games', 'Higher rated opponents', 'Time pressure training'],
    },
    {
      id: 'rec_004',
      type: 'lesson',
      title: 'Opening Principles Deep Dive',
      estimatedTime: 30,
      difficulty: 1200,
      concepts: ['opening principles', 'development', 'center control'],
      priority: 'medium',
      description: 'Comprehensive review of opening fundamentals with modern examples and common mistakes.',
      completionRate: 92,
      aiReasoning: 'Your opening play is solid but could benefit from understanding why certain moves are played.',
      prerequisites: ['Basic chess rules', 'Piece development'],
      nextSteps: ['Specific opening systems', 'Opening traps', 'Transpositions'],
    },
    {
      id: 'rec_005',
      type: 'puzzle',
      title: 'Checkmate in 2 Collection',
      estimatedTime: 20,
      difficulty: 1300,
      concepts: ['checkmate patterns', 'calculation', 'visualization'],
      priority: 'low',
      description: 'Sharpen your calculation skills with beautiful checkmate puzzles requiring 2-move solutions.',
      completionRate: 71,
      aiReasoning: 'Quick tactical exercises will improve your board visualization and pattern recognition speed.',
      prerequisites: ['Basic checkmate patterns', 'Piece coordination'],
      nextSteps: ['Checkmate in 3', 'Complex combinations', 'Study endings'],
    },
    {
      id: 'rec_006',
      type: 'review',
      title: 'Analyze Your Recent Games',
      estimatedTime: 25,
      difficulty: 1247,
      concepts: ['game analysis', 'mistake identification', 'improvement planning'],
      priority: 'high',
      description: 'AI-powered analysis of your last 5 games with personalized improvement suggestions.',
      completionRate: 88,
      aiReasoning: 'Regular game analysis is crucial for improvement. Focus on recurring patterns in your play.',
      prerequisites: ['Recent game history', 'Basic analysis knowledge'],
      nextSteps: ['Database study', 'Master game analysis', 'Opening preparation'],
    },
  ];

  const filteredRecommendations = extendedRecommendations.filter(rec => {
    const matchesCategory = selectedCategory === 'all' || rec.priority === selectedCategory;
    const matchesType = selectedType === 'all' || rec.type === selectedType;
    return matchesCategory && matchesType;
  });

  const getTypeIcon = (type: Recommendation['type']) => {
    const icons = {
      lesson: '📚',
      puzzle: '🧩',
      game: '♟️',
      review: '🔍',
    };
    return icons[type];
  };

  const getTypeColor = (type: Recommendation['type']) => {
    const colors = {
      lesson: 'bg-blue-100 text-blue-800',
      puzzle: 'bg-green-100 text-green-800',
      game: 'bg-purple-100 text-purple-800',
      review: 'bg-orange-100 text-orange-800',
    };
    return colors[type];
  };

  const getPriorityColor = (priority: string) => {
    const colors = {
      high: 'bg-red-100 text-red-800 border-red-200',
      medium: 'bg-yellow-100 text-yellow-800 border-yellow-200',
      low: 'bg-gray-100 text-gray-800 border-gray-200',
    };
    return colors[priority as keyof typeof colors];
  };

  const getDifficultyLevel = (rating: number, userRating: number) => {
    const diff = rating - userRating;
    if (diff > 100) return { label: 'Challenging', color: 'text-red-600' };
    if (diff > 50) return { label: 'Moderate', color: 'text-orange-600' };
    if (diff > -50) return { label: 'Appropriate', color: 'text-green-600' };
    return { label: 'Easy', color: 'text-blue-600' };
  };

  const timeFrameData = {
    today: { label: 'Today', sessions: 2, targetHours: 1.5 },
    week: { label: 'This Week', sessions: 8, targetHours: 6 },
    month: { label: 'This Month', sessions: 25, targetHours: 20 },
  };

  return (
    <div className="space-y-6">
      {/* Header with AI Insights */}
      <div className="bg-gradient-to-r from-blue-50 to-purple-50 border border-blue-200 rounded-lg p-6">
        <div className="flex items-start space-x-4">
          <div className="p-3 bg-blue-100 rounded-full">
            <span className="text-2xl">🤖</span>
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">AI Recommendations for {timeFrameData[timeFrame].label}</h3>
            <p className="text-gray-700 mb-3">
              Based on your recent performance and learning patterns, I've curated {filteredRecommendations.length} activities
              to help you reach your goals: {userProfile.goals.join(', ')}.
            </p>
            <div className="flex flex-wrap gap-4 text-sm">
              <div className="flex items-center space-x-2">
                <span className="text-blue-600">🎯</span>
                <span>Target: {timeFrameData[timeFrame].sessions} sessions</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-purple-600">⏱️</span>
                <span>Est. {timeFrameData[timeFrame].targetHours}h total</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-green-600">📈</span>
                <span>Focus: {userProfile.preferences.topics.join(', ')}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0">
        <div>
          <h2 className="text-xl font-semibold text-gray-900">Personalized Content</h2>
          <p className="text-gray-600">AI-curated learning activities based on your progress</p>
        </div>

        <div className="flex items-center space-x-3">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value as any)}
            className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="all">All Priorities</option>
            <option value="high">High Priority</option>
            <option value="medium">Medium Priority</option>
            <option value="low">Low Priority</option>
          </select>

          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value as any)}
            className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="all">All Types</option>
            <option value="lesson">Lessons</option>
            <option value="puzzle">Puzzles</option>
            <option value="game">Games</option>
            <option value="review">Reviews</option>
          </select>
        </div>
      </div>

      {/* Recommendations Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {filteredRecommendations.map((recommendation) => {
          const difficultyInfo = getDifficultyLevel(recommendation.difficulty, userProfile.rating);

          return (
            <div
              key={recommendation.id}
              className={`bg-white rounded-lg shadow-sm border-2 hover:shadow-md transition-shadow ${
                recommendation.priority === 'high' ? 'border-red-200' : 'border-gray-200'
              }`}
            >
              <div className="p-6">
                {/* Header */}
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center space-x-3">
                    <span className="text-2xl">{getTypeIcon(recommendation.type)}</span>
                    <div>
                      <h3 className="text-lg font-medium text-gray-900">{recommendation.title}</h3>
                      <div className="flex items-center space-x-2 mt-1">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${getTypeColor(recommendation.type)}`}>
                          {recommendation.type}
                        </span>
                        <span className={`px-2 py-1 rounded text-xs font-medium border ${getPriorityColor(recommendation.priority)}`}>
                          {recommendation.priority} priority
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-gray-900">{recommendation.estimatedTime} min</p>
                    <p className={`text-xs ${difficultyInfo.color}`}>{difficultyInfo.label}</p>
                  </div>
                </div>

                {/* Description */}
                <p className="text-gray-700 mb-4">{recommendation.description}</p>

                {/* AI Reasoning */}
                <div className="bg-blue-50 border border-blue-200 rounded p-3 mb-4">
                  <div className="flex items-start space-x-2">
                    <span className="text-blue-600 text-sm">🧠</span>
                    <div>
                      <p className="text-sm font-medium text-blue-900">AI Insight</p>
                      <p className="text-sm text-blue-800">{recommendation.aiReasoning}</p>
                    </div>
                  </div>
                </div>

                {/* Concepts & Progress */}
                <div className="space-y-3 mb-4">
                  <div>
                    <p className="text-sm font-medium text-gray-700 mb-2">Concepts Covered</p>
                    <div className="flex flex-wrap gap-2">
                      {recommendation.concepts.map((concept) => (
                        <span key={concept} className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs">
                          {concept}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-sm mb-1">
                      <span className="text-gray-600">Success Rate</span>
                      <span className="font-medium">{recommendation.completionRate}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-green-500 h-2 rounded-full"
                        style={{ width: `${recommendation.completionRate}%` }}
                      ></div>
                    </div>
                  </div>
                </div>

                {/* Prerequisites & Next Steps */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  <div>
                    <p className="text-xs font-medium text-gray-600 mb-1">Prerequisites</p>
                    <ul className="text-xs text-gray-500 space-y-1">
                      {recommendation.prerequisites.map((prereq, index) => (
                        <li key={index} className="flex items-center space-x-1">
                          <span className="text-green-500">✓</span>
                          <span>{prereq}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-gray-600 mb-1">Next Steps</p>
                    <ul className="text-xs text-gray-500 space-y-1">
                      {recommendation.nextSteps.slice(0, 3).map((step, index) => (
                        <li key={index} className="flex items-center space-x-1">
                          <span className="text-blue-500">→</span>
                          <span>{step}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center justify-between pt-4 border-t">
                  <div className="flex items-center space-x-3">
                    <button className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors text-sm">
                      Start Now
                    </button>
                    <button className="px-3 py-2 text-blue-600 border border-blue-600 rounded-md hover:bg-blue-50 transition-colors text-sm">
                      Schedule
                    </button>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button className="p-1 text-gray-400 hover:text-gray-600 transition-colors">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                      </svg>
                    </button>
                    <button className="p-1 text-gray-400 hover:text-gray-600 transition-colors">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.367 2.684 3 3 0 00-5.367-2.684z" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {filteredRecommendations.length === 0 && (
        <div className="text-center py-12">
          <div className="text-4xl mb-4">🎯</div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No recommendations found</h3>
          <p className="text-gray-600 mb-4">Try adjusting your filters or check back later for new content.</p>
          <button className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors">
            Refresh Recommendations
          </button>
        </div>
      )}
    </div>
  );
}