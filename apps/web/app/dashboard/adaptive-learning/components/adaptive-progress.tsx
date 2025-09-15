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

interface AdaptiveProgressProps {
  userProfile: UserProfile;
  timeFrame: 'today' | 'week' | 'month';
}

interface ProgressMetric {
  id: string;
  name: string;
  value: number;
  previousValue: number;
  unit: string;
  trend: 'up' | 'down' | 'stable';
  icon: string;
  description: string;
}

interface LearningSession {
  id: string;
  date: string;
  duration: number;
  type: 'lesson' | 'puzzle' | 'game' | 'assessment';
  topic: string;
  difficulty: number;
  score: number;
  completionRate: number;
  concepts: string[];
  mistakes: number;
  improvements: string[];
}

interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlockedDate: string;
  category: 'skill' | 'streak' | 'milestone' | 'improvement';
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
}

export function AdaptiveProgress({ userProfile, timeFrame }: AdaptiveProgressProps) {
  const [selectedMetric, setSelectedMetric] = useState<string | null>(null);
  const [progressView, setProgressView] = useState<'overview' | 'detailed' | 'achievements'>('overview');

  const progressMetrics: ProgressMetric[] = [
    {
      id: 'rating',
      name: 'Rating Progress',
      value: userProfile.rating,
      previousValue: 1189,
      unit: '',
      trend: 'up',
      icon: '📈',
      description: 'Your current chess rating and recent changes',
    },
    {
      id: 'accuracy',
      name: 'Accuracy Rate',
      value: 82.5,
      previousValue: 78.3,
      unit: '%',
      trend: 'up',
      icon: '🎯',
      description: 'Percentage of correct moves in tactical puzzles',
    },
    {
      id: 'speed',
      name: 'Problem Solving Speed',
      value: 1.8,
      previousValue: 2.3,
      unit: 'min/problem',
      trend: 'up',
      icon: '⚡',
      description: 'Average time to solve tactical problems',
    },
    {
      id: 'consistency',
      name: 'Learning Consistency',
      value: 85,
      previousValue: 72,
      unit: '%',
      trend: 'up',
      icon: '🔄',
      description: 'Regularity of study sessions and engagement',
    },
    {
      id: 'retention',
      name: 'Knowledge Retention',
      value: 91,
      previousValue: 88,
      unit: '%',
      trend: 'up',
      icon: '🧠',
      description: 'How well you remember previously learned concepts',
    },
    {
      id: 'difficulty',
      name: 'Difficulty Adaptation',
      value: 1247,
      previousValue: 1200,
      unit: 'level',
      trend: 'up',
      icon: '🎚️',
      description: 'Current difficulty level the AI adapts to your skills',
    },
  ];

  const recentSessions: LearningSession[] = [
    {
      id: 'session_001',
      date: '2024-01-25',
      duration: 35,
      type: 'puzzle',
      topic: 'Pin Tactics',
      difficulty: 1250,
      score: 87,
      completionRate: 92,
      concepts: ['pins', 'tactical vision', 'pattern recognition'],
      mistakes: 2,
      improvements: ['Faster pattern recognition', 'Improved calculation depth'],
    },
    {
      id: 'session_002',
      date: '2024-01-24',
      duration: 28,
      type: 'lesson',
      topic: 'Rook Endgames',
      difficulty: 1200,
      score: 95,
      completionRate: 100,
      concepts: ['rook endgames', 'king activity', 'opposition'],
      mistakes: 0,
      improvements: ['Better endgame understanding', 'Improved technique'],
    },
    {
      id: 'session_003',
      date: '2024-01-23',
      duration: 42,
      type: 'game',
      topic: 'Practical Play',
      difficulty: 1260,
      score: 76,
      completionRate: 85,
      concepts: ['time management', 'decision making', 'practical play'],
      mistakes: 4,
      improvements: ['Better time management', 'Reduced blunders'],
    },
    {
      id: 'session_004',
      date: '2024-01-22',
      duration: 31,
      type: 'assessment',
      topic: 'Tactical Skills',
      difficulty: 1300,
      score: 89,
      completionRate: 94,
      concepts: ['complex tactics', 'calculation', 'evaluation'],
      mistakes: 1,
      improvements: ['Stronger tactical vision', 'Better calculation'],
    },
  ];

  const achievements: Achievement[] = [
    {
      id: 'ach_001',
      title: 'Tactical Master',
      description: 'Solved 100 tactical puzzles with 90%+ accuracy',
      icon: '🏆',
      unlockedDate: '2024-01-20',
      category: 'skill',
      rarity: 'epic',
    },
    {
      id: 'ach_002',
      title: 'Consistency Champion',
      description: 'Maintained a 7-day learning streak',
      icon: '🔥',
      unlockedDate: '2024-01-18',
      category: 'streak',
      rarity: 'rare',
    },
    {
      id: 'ach_003',
      title: 'Rating Climber',
      description: 'Gained 50+ rating points in one month',
      icon: '📈',
      unlockedDate: '2024-01-15',
      category: 'improvement',
      rarity: 'epic',
    },
    {
      id: 'ach_004',
      title: 'Speed Demon',
      description: 'Solved 10 puzzles in under 30 seconds each',
      icon: '⚡',
      unlockedDate: '2024-01-12',
      category: 'skill',
      rarity: 'rare',
    },
  ];

  const getTrendIcon = (trend: string) => {
    const icons = {
      up: '↗️',
      down: '↘️',
      stable: '→',
    };
    return icons[trend as keyof typeof icons];
  };

  const getTrendColor = (trend: string) => {
    const colors = {
      up: 'text-green-600',
      down: 'text-red-600',
      stable: 'text-gray-600',
    };
    return colors[trend as keyof typeof colors];
  };

  const getSessionTypeIcon = (type: string) => {
    const icons = {
      lesson: '📚',
      puzzle: '🧩',
      game: '♟️',
      assessment: '📝',
    };
    return icons[type as keyof typeof icons];
  };

  const getSessionTypeColor = (type: string) => {
    const colors = {
      lesson: 'bg-blue-100 text-blue-800',
      puzzle: 'bg-green-100 text-green-800',
      game: 'bg-purple-100 text-purple-800',
      assessment: 'bg-orange-100 text-orange-800',
    };
    return colors[type as keyof typeof colors];
  };

  const getRarityColor = (rarity: string) => {
    const colors = {
      common: 'border-gray-300 bg-gray-50',
      rare: 'border-blue-300 bg-blue-50',
      epic: 'border-purple-300 bg-purple-50',
      legendary: 'border-yellow-300 bg-yellow-50',
    };
    return colors[rarity as keyof typeof colors];
  };

  const getChangeValue = (current: number, previous: number, unit: string) => {
    const change = current - previous;
    const isPercentage = unit === '%';
    const isTime = unit.includes('min');

    if (isTime) {
      const improvement = previous - current; // For time, lower is better
      return improvement > 0 ? `${improvement.toFixed(1)}${unit} faster` : `${Math.abs(improvement).toFixed(1)}${unit} slower`;
    }

    return change > 0 ? `+${change.toFixed(isPercentage ? 1 : 0)}${unit}` : `${change.toFixed(isPercentage ? 1 : 0)}${unit}`;
  };

  const timeFrameData = {
    today: { sessions: 2, hours: 1.2, concepts: 3, streak: userProfile.progress.currentStreak },
    week: { sessions: 8, hours: 5.5, concepts: 12, streak: userProfile.progress.currentStreak },
    month: { sessions: 25, hours: 18.5, concepts: 45, streak: userProfile.progress.currentStreak },
  };

  const currentData = timeFrameData[timeFrame];

  return (
    <div className="space-y-6">
      {/* Progress Summary */}
      <div className="bg-gradient-to-r from-green-50 to-blue-50 border border-green-200 rounded-lg p-6">
        <div className="flex items-start space-x-4">
          <div className="p-3 bg-green-100 rounded-full">
            <span className="text-2xl">📈</span>
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Progress Summary</h3>
            <p className="text-gray-700 mb-3">
              Track your learning progress with AI-powered insights and adaptive metrics.
              Your learning is optimized based on your performance patterns.
            </p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div className="flex items-center space-x-2">
                <span className="text-green-600">📊</span>
                <span>{currentData.sessions} sessions</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-blue-600">⏱️</span>
                <span>{currentData.hours}h learned</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-purple-600">🧠</span>
                <span>{currentData.concepts} concepts</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-orange-600">🔥</span>
                <span>{currentData.streak} day streak</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <div className="flex space-x-1 bg-gray-100 rounded-lg p-1">
        <button
          onClick={() => setProgressView('overview')}
          className={`flex-1 px-4 py-2 text-sm font-medium rounded-md transition-colors ${
            progressView === 'overview'
              ? 'bg-white text-green-600 shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          📊 Progress Overview
        </button>
        <button
          onClick={() => setProgressView('detailed')}
          className={`flex-1 px-4 py-2 text-sm font-medium rounded-md transition-colors ${
            progressView === 'detailed'
              ? 'bg-white text-green-600 shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          📈 Detailed Analytics
        </button>
        <button
          onClick={() => setProgressView('achievements')}
          className={`flex-1 px-4 py-2 text-sm font-medium rounded-md transition-colors ${
            progressView === 'achievements'
              ? 'bg-white text-green-600 shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          🏆 Achievements
        </button>
      </div>

      {/* Progress Overview */}
      {progressView === 'overview' && (
        <div className="space-y-6">
          {/* Key Metrics Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {progressMetrics.map((metric) => (
              <div key={metric.id} className="bg-white rounded-lg shadow-sm border p-4 hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center space-x-3">
                    <span className="text-2xl">{metric.icon}</span>
                    <div>
                      <h4 className="font-medium text-gray-900">{metric.name}</h4>
                      <p className="text-xs text-gray-600">{metric.description}</p>
                    </div>
                  </div>
                </div>

                <div className="flex items-end justify-between">
                  <div>
                    <p className="text-2xl font-bold text-gray-900">
                      {metric.value}{metric.unit}
                    </p>
                    <div className={`flex items-center space-x-1 text-sm ${getTrendColor(metric.trend)}`}>
                      <span>{getTrendIcon(metric.trend)}</span>
                      <span>{getChangeValue(metric.value, metric.previousValue, metric.unit)}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => setSelectedMetric(selectedMetric === metric.id ? null : metric.id)}
                    className="text-xs text-blue-600 hover:text-blue-800 transition-colors"
                  >
                    Details
                  </button>
                </div>

                {/* Expanded Details */}
                {selectedMetric === metric.id && (
                  <div className="mt-4 pt-4 border-t bg-gray-50 -mx-4 -mb-4 px-4 pb-4 rounded-b-lg">
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Current:</span>
                        <span className="font-medium">{metric.value}{metric.unit}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Previous:</span>
                        <span>{metric.previousValue}{metric.unit}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Change:</span>
                        <span className={getTrendColor(metric.trend)}>
                          {getChangeValue(metric.value, metric.previousValue, metric.unit)}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Recent Sessions */}
          <div className="bg-white rounded-lg shadow-sm border">
            <div className="px-6 py-4 border-b">
              <h3 className="text-lg font-medium text-gray-900">Recent Learning Sessions</h3>
            </div>
            <div className="p-6">
              <div className="space-y-4">
                {recentSessions.map((session) => (
                  <div key={session.id} className="border border-gray-200 rounded-lg p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center space-x-3">
                        <span className="text-xl">{getSessionTypeIcon(session.type)}</span>
                        <div>
                          <h4 className="font-medium text-gray-900">{session.topic}</h4>
                          <div className="flex items-center space-x-3 text-sm text-gray-600">
                            <span>{new Date(session.date).toLocaleDateString()}</span>
                            <span>•</span>
                            <span>{session.duration} min</span>
                            <span>•</span>
                            <span className={`px-2 py-1 rounded text-xs font-medium ${getSessionTypeColor(session.type)}`}>
                              {session.type}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-medium text-gray-900">{session.score}%</p>
                        <p className="text-sm text-gray-600">Score</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                      <div>
                        <p className="text-gray-600 mb-1">Progress</p>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div
                            className="bg-green-500 h-2 rounded-full"
                            style={{ width: `${session.completionRate}%` }}
                          ></div>
                        </div>
                        <p className="text-xs text-gray-500 mt-1">{session.completionRate}% completed</p>
                      </div>

                      <div>
                        <p className="text-gray-600 mb-1">Concepts Covered</p>
                        <div className="flex flex-wrap gap-1">
                          {session.concepts.slice(0, 3).map((concept) => (
                            <span key={concept} className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs">
                              {concept}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div>
                        <p className="text-gray-600 mb-1">Improvements</p>
                        <ul className="space-y-1">
                          {session.improvements.slice(0, 2).map((improvement, index) => (
                            <li key={index} className="text-xs text-green-700 flex items-center space-x-1">
                              <span className="text-green-500">✓</span>
                              <span>{improvement}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Detailed Analytics */}
      {progressView === 'detailed' && (
        <div className="space-y-6">
          <div className="bg-white rounded-lg shadow-sm border p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Performance Analytics</h3>
            <div className="text-center py-12">
              <div className="text-4xl mb-4">📊</div>
              <h4 className="text-lg font-medium text-gray-900 mb-2">Advanced Analytics</h4>
              <p className="text-gray-600 mb-4">
                Detailed charts and graphs showing your learning patterns, skill development,
                and performance trends would be displayed here.
              </p>
              <button className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors">
                View Full Analytics
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Achievements */}
      {progressView === 'achievements' && (
        <div className="space-y-6">
          <div className="bg-white rounded-lg shadow-sm border">
            <div className="px-6 py-4 border-b">
              <h3 className="text-lg font-medium text-gray-900">Your Achievements</h3>
              <p className="text-sm text-gray-600 mt-1">Unlock badges and milestones as you progress</p>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {achievements.map((achievement) => (
                  <div
                    key={achievement.id}
                    className={`border-2 rounded-lg p-4 ${getRarityColor(achievement.rarity)}`}
                  >
                    <div className="flex items-start space-x-3">
                      <span className="text-3xl">{achievement.icon}</span>
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-1">
                          <h4 className="font-medium text-gray-900">{achievement.title}</h4>
                          <span className={`px-2 py-1 rounded text-xs font-medium capitalize ${
                            achievement.rarity === 'legendary' ? 'bg-yellow-200 text-yellow-900' :
                            achievement.rarity === 'epic' ? 'bg-purple-200 text-purple-900' :
                            achievement.rarity === 'rare' ? 'bg-blue-200 text-blue-900' :
                            'bg-gray-200 text-gray-900'
                          }`}>
                            {achievement.rarity}
                          </span>
                        </div>
                        <p className="text-sm text-gray-700 mb-2">{achievement.description}</p>
                        <p className="text-xs text-gray-500">
                          Unlocked on {new Date(achievement.unlockedDate).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Next Achievements */}
              <div className="mt-8">
                <h4 className="font-medium text-gray-900 mb-4">Next Achievements</h4>
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <span className="text-2xl opacity-50">🎯</span>
                      <div>
                        <p className="font-medium text-gray-900">Endgame Expert</p>
                        <p className="text-sm text-gray-600">Complete 50 endgame lessons</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium text-gray-900">32/50</p>
                      <div className="w-24 bg-gray-200 rounded-full h-2 mt-1">
                        <div className="bg-blue-500 h-2 rounded-full" style={{ width: '64%' }}></div>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <span className="text-2xl opacity-50">🏃‍♂️</span>
                      <div>
                        <p className="font-medium text-gray-900">Speed Master</p>
                        <p className="text-sm text-gray-600">Solve 50 puzzles under 15 seconds</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium text-gray-900">23/50</p>
                      <div className="w-24 bg-gray-200 rounded-full h-2 mt-1">
                        <div className="bg-green-500 h-2 rounded-full" style={{ width: '46%' }}></div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}