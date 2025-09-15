'use client';

import React, { useState } from 'react';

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

interface PerformanceMetricsProps {
  userProfile: UserProfile;
}

interface MetricData {
  label: string;
  value: number;
  change: number;
  period: string;
  color: string;
}

interface SkillProgress {
  skill: string;
  current: number;
  target: number;
  category: 'tactical' | 'positional' | 'endgame' | 'opening' | 'calculation';
  trend: 'up' | 'down' | 'stable';
  sessions: number;
}

export function PerformanceMetrics({ userProfile }: PerformanceMetricsProps) {
  const [timeframe, setTimeframe] = useState<'week' | 'month' | 'quarter' | 'year'>('month');
  const [selectedMetric, setSelectedMetric] = useState<string | null>(null);

  // Mock performance data
  const keyMetrics: MetricData[] = [
    { label: 'Rating Progress', value: userProfile.rating, change: +47, period: 'this month', color: 'text-blue-600' },
    { label: 'Session Score', value: userProfile.averageSessionScore, change: +5.2, period: 'this month', color: 'text-green-600' },
    { label: 'Training Streak', value: userProfile.trainingStreak, change: +3, period: 'days', color: 'text-orange-600' },
    { label: 'Problem Accuracy', value: 82.5, change: +7.1, period: 'this month', color: 'text-purple-600' },
    { label: 'Speed Improvement', value: 15.2, change: +2.8, period: 'seconds faster', color: 'text-pink-600' },
    { label: 'Concepts Mastered', value: 23, change: +5, period: 'this month', color: 'text-indigo-600' },
  ];

  const skillProgress: SkillProgress[] = [
    { skill: 'Tactical Vision', current: 78, target: 85, category: 'tactical', trend: 'up', sessions: 12 },
    { skill: 'Endgame Technique', current: 65, target: 75, category: 'endgame', trend: 'up', sessions: 8 },
    { skill: 'Opening Preparation', current: 82, target: 90, category: 'opening', trend: 'stable', sessions: 6 },
    { skill: 'Position Evaluation', current: 71, target: 80, category: 'positional', trend: 'up', sessions: 10 },
    { skill: 'Calculation Depth', current: 58, target: 70, category: 'calculation', trend: 'down', sessions: 5 },
    { skill: 'Pattern Recognition', current: 85, target: 90, category: 'tactical', trend: 'up', sessions: 15 },
  ];

  const recentSessionData = [
    { date: '2024-01-25', score: 88, duration: 45, activities: 8, rating: 1247 },
    { date: '2024-01-24', score: 76, duration: 38, activities: 6, rating: 1242 },
    { date: '2024-01-23', score: 92, duration: 52, activities: 10, rating: 1238 },
    { date: '2024-01-22', score: 81, duration: 41, activities: 7, rating: 1235 },
    { date: '2024-01-21', score: 79, duration: 36, activities: 5, rating: 1231 },
    { date: '2024-01-20', score: 85, duration: 47, activities: 9, rating: 1228 },
    { date: '2024-01-19', score: 73, duration: 33, activities: 6, rating: 1225 },
  ];

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'up': return '📈';
      case 'down': return '📉';
      case 'stable': return '➡️';
      default: return '📊';
    }
  };

  const getCategoryColor = (category: string) => {
    const colors = {
      tactical: 'bg-red-100 text-red-700',
      positional: 'bg-blue-100 text-blue-700',
      endgame: 'bg-green-100 text-green-700',
      opening: 'bg-purple-100 text-purple-700',
      calculation: 'bg-orange-100 text-orange-700',
    };
    return colors[category as keyof typeof colors] || 'bg-gray-100 text-gray-700';
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  return (
    <div className="space-y-6">
      {/* Header with Timeframe Selection */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Performance Analytics</h2>
          <p className="text-gray-600">Track your chess improvement over time</p>
        </div>
        <div className="flex items-center space-x-2">
          {(['week', 'month', 'quarter', 'year'] as const).map((period) => (
            <button
              key={period}
              onClick={() => setTimeframe(period)}
              className={`px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                timeframe === period
                  ? 'bg-blue-100 text-blue-700 border border-blue-300'
                  : 'bg-white text-gray-600 border border-gray-300 hover:bg-gray-50'
              }`}
            >
              {period.charAt(0).toUpperCase() + period.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Key Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {keyMetrics.map((metric, index) => (
          <div
            key={index}
            className="bg-white rounded-lg shadow-sm border p-6 hover:shadow-md transition-shadow cursor-pointer"
            onClick={() => setSelectedMetric(selectedMetric === metric.label ? null : metric.label)}
          >
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-medium text-gray-600">{metric.label}</h3>
              <span className={`text-2xl ${metric.color}`}>
                {metric.change > 0 ? '📈' : metric.change < 0 ? '📉' : '➡️'}
              </span>
            </div>
            <div className="flex items-end space-x-2">
              <p className={`text-3xl font-bold ${metric.color}`}>
                {typeof metric.value === 'number' ?
                  (metric.label.includes('Rating') ? Math.round(metric.value) :
                   metric.label.includes('Speed') ? `${metric.value}s` :
                   metric.label.includes('Score') || metric.label.includes('Accuracy') ? `${metric.value}%` :
                   metric.value) : metric.value}
              </p>
              <div className="text-sm">
                <span className={`font-medium ${metric.change >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {metric.change >= 0 ? '+' : ''}{metric.change}
                  {metric.label.includes('Score') || metric.label.includes('Accuracy') ? '%' : ''}
                </span>
                <p className="text-gray-500">{metric.period}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Skill Progress Section */}
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-gray-900">Skill Development Progress</h3>
          <div className="flex items-center space-x-2 text-sm text-gray-600">
            <span>📊</span>
            <span>Current vs Target Performance</span>
          </div>
        </div>

        <div className="space-y-4">
          {skillProgress.map((skill, index) => (
            <div key={index} className="border rounded-lg p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center space-x-3">
                  <h4 className="font-medium text-gray-900">{skill.skill}</h4>
                  <span className={`px-2 py-1 text-xs font-medium rounded-full ${getCategoryColor(skill.category)}`}>
                    {skill.category}
                  </span>
                  <span className="text-lg">{getTrendIcon(skill.trend)}</span>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium text-gray-900">{skill.current}% / {skill.target}%</p>
                  <p className="text-xs text-gray-600">{skill.sessions} sessions</p>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-sm text-gray-600">
                  <span>Progress</span>
                  <span>{Math.round((skill.current / skill.target) * 100)}% to target</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div className="relative w-full h-2">
                    <div
                      className="bg-blue-500 h-2 rounded-full"
                      style={{ width: `${(skill.current / skill.target) * 100}%` }}
                    ></div>
                    <div
                      className="absolute top-0 w-1 h-2 bg-gray-400"
                      style={{ left: `${(skill.target / 100) * 100}%` }}
                      title="Target"
                    ></div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Performance Chart */}
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-6">Recent Session Performance</h3>

        <div className="space-y-4">
          {/* Chart Header */}
          <div className="grid grid-cols-5 gap-4 text-sm font-medium text-gray-600 border-b pb-2">
            <span>Date</span>
            <span>Score</span>
            <span>Duration</span>
            <span>Activities</span>
            <span>Rating</span>
          </div>

          {/* Chart Data */}
          {recentSessionData.map((session, index) => (
            <div key={index} className="grid grid-cols-5 gap-4 items-center py-2 hover:bg-gray-50 rounded">
              <span className="text-sm text-gray-900">{formatDate(session.date)}</span>
              <div className="flex items-center space-x-2">
                <span className="text-sm font-medium text-gray-900">{session.score}%</span>
                <div className="w-16 bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-green-500 h-2 rounded-full"
                    style={{ width: `${session.score}%` }}
                  ></div>
                </div>
              </div>
              <span className="text-sm text-gray-600">{session.duration}min</span>
              <span className="text-sm text-gray-600">{session.activities}</span>
              <span className="text-sm font-medium text-blue-600">{session.rating}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Insights and Recommendations */}
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">AI Insights & Recommendations</h3>

        <div className="space-y-4">
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <div className="flex items-start space-x-3">
              <span className="text-green-600 text-lg">✅</span>
              <div>
                <h4 className="font-medium text-green-900">Strength: Tactical Improvement</h4>
                <p className="text-sm text-green-700">Your tactical vision has improved significantly (+12% this month). Continue with puzzle-focused sessions.</p>
              </div>
            </div>
          </div>

          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <div className="flex items-start space-x-3">
              <span className="text-yellow-600 text-lg">⚠️</span>
              <div>
                <h4 className="font-medium text-yellow-900">Focus Area: Calculation Depth</h4>
                <p className="text-sm text-yellow-700">Your calculation accuracy has decreased. Consider longer time controls and analysis sessions.</p>
              </div>
            </div>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-start space-x-3">
              <span className="text-blue-600 text-lg">💡</span>
              <div>
                <h4 className="font-medium text-blue-900">Recommendation: Balanced Training</h4>
                <p className="text-sm text-blue-700">Mix tactical puzzles with positional exercises. Aim for 60% tactics, 40% strategy based on your current performance.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}