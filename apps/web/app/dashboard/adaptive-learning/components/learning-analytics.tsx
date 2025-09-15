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

interface LearningAnalyticsProps {
  userProfile: UserProfile;
  timeFrame: 'today' | 'week' | 'month';
}

interface AnalyticsChart {
  id: string;
  title: string;
  type: 'line' | 'bar' | 'pie' | 'heatmap';
  data: any[];
  insights: string[];
  description: string;
}

interface LearningInsight {
  id: string;
  type: 'strength' | 'weakness' | 'opportunity' | 'trend';
  title: string;
  description: string;
  confidence: number;
  actionable: boolean;
  recommendations: string[];
  impact: 'high' | 'medium' | 'low';
}

interface PredictiveModel {
  id: string;
  name: string;
  prediction: string;
  confidence: number;
  timeframe: string;
  factors: string[];
  description: string;
}

export function LearningAnalytics({ userProfile, timeFrame }: LearningAnalyticsProps) {
  const [selectedChart, setSelectedChart] = useState<string>('rating-progress');
  const [analyticsTab, setAnalyticsTab] = useState<'charts' | 'insights' | 'predictions'>('charts');

  const analyticsCharts: AnalyticsChart[] = [
    {
      id: 'rating-progress',
      title: 'Rating Progress Over Time',
      type: 'line',
      data: [
        { date: '2024-01-01', rating: 1150 },
        { date: '2024-01-05', rating: 1165 },
        { date: '2024-01-10', rating: 1189 },
        { date: '2024-01-15', rating: 1203 },
        { date: '2024-01-20', rating: 1221 },
        { date: '2024-01-25', rating: 1247 },
      ],
      insights: [
        'Consistent upward trend in rating growth',
        'Average gain of 4 points per day',
        'Best improvement period: Jan 15-20',
      ],
      description: 'Track your chess rating evolution and identify growth patterns',
    },
    {
      id: 'skill-distribution',
      title: 'Skill Area Performance',
      type: 'bar',
      data: [
        { skill: 'Tactics', score: 85, target: 90 },
        { skill: 'Strategy', score: 72, target: 80 },
        { skill: 'Endgames', score: 68, target: 75 },
        { skill: 'Openings', score: 78, target: 85 },
        { skill: 'Calculation', score: 82, target: 88 },
      ],
      insights: [
        'Tactics is your strongest area',
        'Endgames need the most improvement',
        'All areas showing steady progress',
      ],
      description: 'Compare your performance across different chess skill areas',
    },
    {
      id: 'learning-efficiency',
      title: 'Learning Efficiency Metrics',
      type: 'line',
      data: [
        { week: 'Week 1', efficiency: 65, hours: 8 },
        { week: 'Week 2', efficiency: 72, hours: 10 },
        { week: 'Week 3', efficiency: 78, hours: 9 },
        { week: 'Week 4', efficiency: 85, hours: 11 },
      ],
      insights: [
        'Learning efficiency improved by 20%',
        'Optimal session length: 45 minutes',
        'Best performance during evening sessions',
      ],
      description: 'Analyze how effectively you learn based on study time and methods',
    },
    {
      id: 'mistake-patterns',
      title: 'Common Mistake Patterns',
      type: 'pie',
      data: [
        { category: 'Tactical Oversights', percentage: 35, count: 28 },
        { category: 'Time Pressure Errors', percentage: 25, count: 20 },
        { category: 'Positional Misjudgments', percentage: 20, count: 16 },
        { category: 'Calculation Errors', percentage: 20, count: 16 },
      ],
      insights: [
        'Tactical oversights are your main weakness',
        'Time pressure significantly affects performance',
        'Calculation accuracy improving steadily',
      ],
      description: 'Identify and address your most common types of mistakes',
    },
    {
      id: 'activity-heatmap',
      title: 'Learning Activity Heatmap',
      type: 'heatmap',
      data: [
        { day: 'Monday', hour: 19, sessions: 2, intensity: 'high' },
        { day: 'Tuesday', hour: 20, sessions: 1, intensity: 'medium' },
        { day: 'Wednesday', hour: 18, sessions: 3, intensity: 'high' },
        { day: 'Thursday', hour: 19, sessions: 2, intensity: 'high' },
        { day: 'Friday', hour: 21, sessions: 1, intensity: 'low' },
        { day: 'Saturday', hour: 10, sessions: 4, intensity: 'very-high' },
        { day: 'Sunday', hour: 15, sessions: 2, intensity: 'medium' },
      ],
      insights: [
        'Most active on Saturday mornings',
        'Evening sessions (7-9 PM) are most productive',
        'Weekend sessions tend to be longer',
      ],
      description: 'Visualize when you learn most effectively throughout the week',
    },
  ];

  const learningInsights: LearningInsight[] = [
    {
      id: 'insight_001',
      type: 'strength',
      title: 'Tactical Pattern Recognition Excellence',
      description: 'You excel at recognizing pin and fork patterns, with 92% accuracy in recent sessions.',
      confidence: 95,
      actionable: true,
      recommendations: [
        'Leverage this strength by tackling more complex tactical combinations',
        'Help other students with basic tactical concepts',
        'Focus on advanced tactical themes like deflection and interference',
      ],
      impact: 'high',
    },
    {
      id: 'insight_002',
      type: 'weakness',
      title: 'Time Management Under Pressure',
      description: 'Performance drops significantly when solving problems under time pressure (60s or less).',
      confidence: 88,
      actionable: true,
      recommendations: [
        'Practice speed drills with gradually decreasing time limits',
        'Focus on quick pattern recognition exercises',
        'Learn to trust intuition for familiar positions',
      ],
      impact: 'high',
    },
    {
      id: 'insight_003',
      type: 'opportunity',
      title: 'Endgame Knowledge Gap',
      description: 'Strong improvement potential in rook endgames and pawn promotion techniques.',
      confidence: 82,
      actionable: true,
      recommendations: [
        'Dedicate 30% of study time to endgame fundamentals',
        'Focus on practical endgames that occur frequently',
        'Study classic endgame compositions for technique improvement',
      ],
      impact: 'medium',
    },
    {
      id: 'insight_004',
      type: 'trend',
      title: 'Learning Velocity Acceleration',
      description: 'Your learning rate has increased by 40% over the past month, indicating effective study methods.',
      confidence: 91,
      actionable: false,
      recommendations: [
        'Continue current study schedule and methods',
        'Consider slightly increasing session complexity',
        'Document what makes your current approach effective',
      ],
      impact: 'high',
    },
    {
      id: 'insight_005',
      type: 'opportunity',
      title: 'Opening Repertoire Expansion',
      description: 'Limited opening knowledge beyond main lines may be hindering middle-game development.',
      confidence: 75,
      actionable: true,
      recommendations: [
        'Choose 2-3 openings to study deeply rather than many superficially',
        'Focus on understanding typical pawn structures and plans',
        'Practice transition from opening to middle-game',
      ],
      impact: 'medium',
    },
  ];

  const predictiveModels: PredictiveModel[] = [
    {
      id: 'rating_prediction',
      name: 'Rating Progression Model',
      prediction: 'Projected rating: 1350-1380 within 3 months',
      confidence: 85,
      timeframe: '3 months',
      factors: ['Current improvement rate', 'Study consistency', 'Skill development balance'],
      description: 'Based on your current learning trajectory and consistency patterns',
    },
    {
      id: 'skill_development',
      name: 'Skill Mastery Timeline',
      prediction: 'Tactical mastery in 6 weeks, Strategic understanding in 3 months',
      confidence: 78,
      timeframe: '6 weeks - 3 months',
      factors: ['Learning velocity', 'Current skill levels', 'Time investment'],
      description: 'Predicted timeline for reaching intermediate skill benchmarks',
    },
    {
      id: 'plateau_risk',
      name: 'Learning Plateau Detection',
      prediction: 'Low risk of plateau in next 2 months',
      confidence: 92,
      timeframe: '2 months',
      factors: ['Variety in study methods', 'Challenge level adaptation', 'Motivation indicators'],
      description: 'Assessment of potential learning stagnation risks',
    },
    {
      id: 'optimal_difficulty',
      name: 'Difficulty Optimization',
      prediction: 'Optimal puzzle difficulty: 1280-1320 range',
      confidence: 89,
      timeframe: 'Current',
      factors: ['Success rate', 'Learning curve', 'Frustration indicators'],
      description: 'AI-calculated optimal challenge level for maximum learning efficiency',
    },
  ];

  const getInsightIcon = (type: string) => {
    const icons = {
      strength: '💪',
      weakness: '⚠️',
      opportunity: '🎯',
      trend: '📈',
    };
    return icons[type as keyof typeof icons];
  };

  const getInsightColor = (type: string) => {
    const colors = {
      strength: 'border-green-200 bg-green-50',
      weakness: 'border-red-200 bg-red-50',
      opportunity: 'border-blue-200 bg-blue-50',
      trend: 'border-purple-200 bg-purple-50',
    };
    return colors[type as keyof typeof colors];
  };

  const getImpactColor = (impact: string) => {
    const colors = {
      high: 'text-red-600 bg-red-100',
      medium: 'text-yellow-600 bg-yellow-100',
      low: 'text-green-600 bg-green-100',
    };
    return colors[impact as keyof typeof colors];
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 90) return 'text-green-600';
    if (confidence >= 75) return 'text-yellow-600';
    return 'text-orange-600';
  };

  const renderChartPlaceholder = (chart: AnalyticsChart) => {
    const chartTypes = {
      line: '📈',
      bar: '📊',
      pie: '🥧',
      heatmap: '🔥',
    };

    return (
      <div className="bg-gray-100 rounded-lg p-8 text-center">
        <div className="text-4xl mb-4">{chartTypes[chart.type]}</div>
        <h4 className="text-lg font-medium text-gray-900 mb-2">{chart.title}</h4>
        <p className="text-gray-600 mb-4">{chart.description}</p>
        <div className="text-sm text-gray-500">
          Interactive {chart.type} chart would be rendered here
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-indigo-50 to-purple-50 border border-indigo-200 rounded-lg p-6">
        <div className="flex items-start space-x-4">
          <div className="p-3 bg-indigo-100 rounded-full">
            <span className="text-2xl">🔍</span>
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Learning Analytics Dashboard</h3>
            <p className="text-gray-700 mb-3">
              Deep insights into your learning patterns, performance trends, and AI-powered predictions
              to optimize your chess improvement journey.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div className="flex items-center space-x-2">
                <span className="text-indigo-600">📊</span>
                <span>{analyticsCharts.length} analytics charts</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-purple-600">💡</span>
                <span>{learningInsights.length} AI insights</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-blue-600">🔮</span>
                <span>{predictiveModels.length} predictions</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <div className="flex space-x-1 bg-gray-100 rounded-lg p-1">
        <button
          onClick={() => setAnalyticsTab('charts')}
          className={`flex-1 px-4 py-2 text-sm font-medium rounded-md transition-colors ${
            analyticsTab === 'charts'
              ? 'bg-white text-indigo-600 shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          📊 Performance Charts
        </button>
        <button
          onClick={() => setAnalyticsTab('insights')}
          className={`flex-1 px-4 py-2 text-sm font-medium rounded-md transition-colors ${
            analyticsTab === 'insights'
              ? 'bg-white text-indigo-600 shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          💡 AI Insights
        </button>
        <button
          onClick={() => setAnalyticsTab('predictions')}
          className={`flex-1 px-4 py-2 text-sm font-medium rounded-md transition-colors ${
            analyticsTab === 'predictions'
              ? 'bg-white text-indigo-600 shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          🔮 Predictions
        </button>
      </div>

      {/* Performance Charts */}
      {analyticsTab === 'charts' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* Chart Selection */}
            <div className="space-y-2">
              <h4 className="font-medium text-gray-900 mb-3">Analytics Charts</h4>
              {analyticsCharts.map((chart) => (
                <button
                  key={chart.id}
                  onClick={() => setSelectedChart(chart.id)}
                  className={`w-full text-left p-3 rounded-lg border transition-colors ${
                    selectedChart === chart.id
                      ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
                      : 'border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  <p className="font-medium text-sm">{chart.title}</p>
                  <p className="text-xs text-gray-600 mt-1">{chart.type} chart</p>
                </button>
              ))}
            </div>

            {/* Chart Display */}
            <div className="lg:col-span-3">
              {(() => {
                const chart = analyticsCharts.find(c => c.id === selectedChart);
                if (!chart) return null;

                return (
                  <div className="bg-white rounded-lg shadow-sm border p-6">
                    {renderChartPlaceholder(chart)}

                    {/* Chart Insights */}
                    <div className="mt-6">
                      <h5 className="font-medium text-gray-900 mb-3">Key Insights</h5>
                      <ul className="space-y-2">
                        {chart.insights.map((insight, index) => (
                          <li key={index} className="flex items-start space-x-2 text-sm">
                            <span className="text-indigo-500 mt-0.5">•</span>
                            <span className="text-gray-700">{insight}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* AI Insights */}
      {analyticsTab === 'insights' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {learningInsights.map((insight) => (
              <div key={insight.id} className={`border-2 rounded-lg p-6 ${getInsightColor(insight.type)}`}>
                <div className="flex items-start space-x-3 mb-4">
                  <span className="text-2xl">{getInsightIcon(insight.type)}</span>
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-medium text-gray-900">{insight.title}</h4>
                      <div className="flex items-center space-x-2">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${getImpactColor(insight.impact)}`}>
                          {insight.impact} impact
                        </span>
                        <span className={`text-sm font-medium ${getConfidenceColor(insight.confidence)}`}>
                          {insight.confidence}%
                        </span>
                      </div>
                    </div>
                    <p className="text-gray-700 text-sm mb-4">{insight.description}</p>

                    {insight.actionable && (
                      <div>
                        <h5 className="font-medium text-gray-900 mb-2 text-sm">Recommendations:</h5>
                        <ul className="space-y-1">
                          {insight.recommendations.map((rec, index) => (
                            <li key={index} className="flex items-start space-x-2 text-sm">
                              <span className="text-blue-500 mt-0.5">→</span>
                              <span className="text-gray-700">{rec}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Predictions */}
      {analyticsTab === 'predictions' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {predictiveModels.map((model) => (
              <div key={model.id} className="bg-white rounded-lg shadow-sm border p-6">
                <div className="flex items-start space-x-3 mb-4">
                  <span className="text-2xl">🔮</span>
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-medium text-gray-900">{model.name}</h4>
                      <span className={`text-sm font-medium ${getConfidenceColor(model.confidence)}`}>
                        {model.confidence}% confidence
                      </span>
                    </div>
                    <p className="text-gray-600 text-sm mb-3">{model.description}</p>

                    <div className="bg-blue-50 border border-blue-200 rounded p-3 mb-4">
                      <h5 className="font-medium text-blue-900 mb-1">Prediction</h5>
                      <p className="text-blue-800 text-sm">{model.prediction}</p>
                      <p className="text-blue-600 text-xs mt-1">Timeframe: {model.timeframe}</p>
                    </div>

                    <div>
                      <h5 className="font-medium text-gray-900 mb-2 text-sm">Key Factors:</h5>
                      <div className="flex flex-wrap gap-2">
                        {model.factors.map((factor, index) => (
                          <span key={index} className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs">
                            {factor}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Model Accuracy */}
          <div className="bg-white rounded-lg shadow-sm border p-6">
            <h4 className="font-medium text-gray-900 mb-4">Prediction Model Performance</h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="text-center">
                <p className="text-2xl font-bold text-green-600 mb-1">87%</p>
                <p className="text-sm text-gray-600">Overall Accuracy</p>
                <p className="text-xs text-gray-500 mt-1">Based on past predictions</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-blue-600 mb-1">2.1</p>
                <p className="text-sm text-gray-600">Avg. Rating Error</p>
                <p className="text-xs text-gray-500 mt-1">Points difference from actual</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-purple-600 mb-1">94%</p>
                <p className="text-sm text-gray-600">Trend Accuracy</p>
                <p className="text-xs text-gray-500 mt-1">Correct direction predictions</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}