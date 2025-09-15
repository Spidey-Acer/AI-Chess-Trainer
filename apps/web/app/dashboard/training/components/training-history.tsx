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

interface TrainingHistoryProps {
  userProfile: UserProfile;
  onReplaySession: (session: TrainingSession) => void;
}

interface HistoryFilters {
  timeframe: 'week' | 'month' | 'quarter' | 'all';
  type: 'all' | 'custom' | 'ai_generated' | 'plan_based';
  status: 'all' | 'completed' | 'paused';
  minScore: number;
}

export function TrainingHistory({ userProfile, onReplaySession }: TrainingHistoryProps) {
  const [filters, setFilters] = useState<HistoryFilters>({
    timeframe: 'month',
    type: 'all',
    status: 'all',
    minScore: 0,
  });
  const [selectedSession, setSelectedSession] = useState<TrainingSession | null>(null);
  const [sortBy, setSortBy] = useState<'date' | 'score' | 'duration'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // Mock training history data
  const trainingHistory: TrainingSession[] = [
    {
      id: 'session_015',
      name: 'Advanced Endgame Mastery',
      type: 'plan_based',
      status: 'completed',
      difficulty: 1350,
      estimatedDuration: 60,
      actualDuration: 58,
      activities: [
        { id: 'act_01', type: 'position', title: 'King & Pawn vs King', completed: true, score: 92 },
        { id: 'act_02', type: 'drill', title: 'Opposition Practice', completed: true, score: 88 },
        { id: 'act_03', type: 'quiz', title: 'Endgame Principles', completed: true, score: 95 },
        { id: 'act_04', type: 'position', title: 'Rook Endgames', completed: true, score: 87 },
      ],
      progress: 100,
      createdAt: '2024-01-25T14:30:00Z',
      completedAt: '2024-01-25T15:28:00Z',
      score: 90,
      insights: ['Excellent grasp of basic endgame principles', 'Work on complex rook endgames'],
    },
    {
      id: 'session_014',
      name: 'Tactical Storm - Pin & Fork',
      type: 'ai_generated',
      status: 'completed',
      difficulty: 1280,
      estimatedDuration: 45,
      actualDuration: 43,
      activities: [
        { id: 'act_05', type: 'puzzle', title: 'Pin Tactics', completed: true, score: 85 },
        { id: 'act_06', type: 'puzzle', title: 'Fork Combinations', completed: true, score: 91 },
        { id: 'act_07', type: 'drill', title: 'Pattern Speed', completed: true, score: 78 },
        { id: 'act_08', type: 'quiz', title: 'Tactical Knowledge', completed: true, score: 89 },
      ],
      progress: 100,
      createdAt: '2024-01-24T16:15:00Z',
      completedAt: '2024-01-24T16:58:00Z',
      score: 86,
      insights: ['Strong tactical vision improvement', 'Speed could be enhanced'],
    },
    {
      id: 'session_013',
      name: 'Custom Opening Prep',
      type: 'custom',
      status: 'completed',
      difficulty: 1200,
      estimatedDuration: 30,
      actualDuration: 35,
      activities: [
        { id: 'act_09', type: 'quiz', title: 'Sicilian Defense', completed: true, score: 92 },
        { id: 'act_10', type: 'position', title: 'Middlegame Plans', completed: true, score: 88 },
        { id: 'act_11', type: 'drill', title: 'Move Recognition', completed: true, score: 84 },
      ],
      progress: 100,
      createdAt: '2024-01-23T10:00:00Z',
      completedAt: '2024-01-23T10:35:00Z',
      score: 88,
      insights: ['Good opening understanding', 'Focus on transition to middlegame'],
    },
    {
      id: 'session_012',
      name: 'Positional Understanding',
      type: 'plan_based',
      status: 'paused',
      difficulty: 1320,
      estimatedDuration: 50,
      actualDuration: 25,
      activities: [
        { id: 'act_12', type: 'position', title: 'Pawn Structure', completed: true, score: 79 },
        { id: 'act_13', type: 'quiz', title: 'Piece Activity', completed: true, score: 85 },
        { id: 'act_14', type: 'position', title: 'Weak Squares', completed: false },
        { id: 'act_15', type: 'drill', title: 'Planning Practice', completed: false },
      ],
      progress: 50,
      createdAt: '2024-01-22T14:20:00Z',
    },
    {
      id: 'session_011',
      name: 'Speed Chess Training',
      type: 'custom',
      status: 'completed',
      difficulty: 1150,
      estimatedDuration: 25,
      actualDuration: 28,
      activities: [
        { id: 'act_16', type: 'drill', title: 'Blitz Tactics', completed: true, score: 76 },
        { id: 'act_17', type: 'game', title: 'Rapid Practice', completed: true, score: 82 },
        { id: 'act_18', type: 'quiz', title: 'Time Management', completed: true, score: 88 },
      ],
      progress: 100,
      createdAt: '2024-01-21T19:45:00Z',
      completedAt: '2024-01-21T20:13:00Z',
      score: 82,
      insights: ['Time management improving', 'Maintain accuracy under pressure'],
    },
  ];

  const getTypeIcon = (type: string) => {
    const icons = {
      custom: '🛠️',
      ai_generated: '🤖',
      plan_based: '📋',
    };
    return icons[type as keyof typeof icons] || '📄';
  };

  const getStatusColor = (status: string) => {
    const colors = {
      completed: 'bg-green-100 text-green-800',
      paused: 'bg-yellow-100 text-yellow-800',
      in_progress: 'bg-blue-100 text-blue-800',
    };
    return colors[status as keyof typeof colors] || 'bg-gray-100 text-gray-800';
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatDuration = (minutes?: number) => {
    if (!minutes) return 'N/A';
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
  };

  const filteredSessions = trainingHistory.filter(session => {
    // Timeframe filter
    const sessionDate = new Date(session.createdAt);
    const now = new Date();
    const daysDiff = (now.getTime() - sessionDate.getTime()) / (1000 * 60 * 60 * 24);

    if (filters.timeframe === 'week' && daysDiff > 7) return false;
    if (filters.timeframe === 'month' && daysDiff > 30) return false;
    if (filters.timeframe === 'quarter' && daysDiff > 90) return false;

    // Type filter
    if (filters.type !== 'all' && session.type !== filters.type) return false;

    // Status filter
    if (filters.status !== 'all' && session.status !== filters.status) return false;

    // Score filter
    if (session.score && session.score < filters.minScore) return false;

    return true;
  });

  const sortedSessions = [...filteredSessions].sort((a, b) => {
    let comparison = 0;

    switch (sortBy) {
      case 'date':
        comparison = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        break;
      case 'score':
        comparison = (a.score || 0) - (b.score || 0);
        break;
      case 'duration':
        comparison = (a.actualDuration || 0) - (b.actualDuration || 0);
        break;
    }

    return sortOrder === 'desc' ? -comparison : comparison;
  });

  const handleSort = (newSortBy: 'date' | 'score' | 'duration') => {
    if (sortBy === newSortBy) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(newSortBy);
      setSortOrder('desc');
    }
  };

  const replaySession = (session: TrainingSession) => {
    const replayableSession: TrainingSession = {
      ...session,
      id: `replay-${session.id}`,
      status: 'not_started',
      progress: 0,
      actualDuration: undefined,
      completedAt: undefined,
      score: undefined,
      activities: session.activities.map(activity => ({
        ...activity,
        completed: false,
        score: undefined,
      })),
    };
    onReplaySession(replayableSession);
  };

  return (
    <div className="space-y-6">
      {/* Header and Statistics */}
      <div className="flex justify-between items-start">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Training History</h2>
          <p className="text-gray-600">Review your past training sessions and progress</p>
        </div>
        <div className="bg-white rounded-lg shadow-sm border p-4">
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <p className="text-2xl font-bold text-blue-600">{trainingHistory.filter(s => s.status === 'completed').length}</p>
              <p className="text-sm text-gray-600">Completed</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-green-600">
                {Math.round(trainingHistory.filter(s => s.score).reduce((acc, s) => acc + (s.score || 0), 0) / trainingHistory.filter(s => s.score).length)}%
              </p>
              <p className="text-sm text-gray-600">Avg Score</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-purple-600">
                {Math.round(trainingHistory.filter(s => s.actualDuration).reduce((acc, s) => acc + (s.actualDuration || 0), 0) / trainingHistory.filter(s => s.actualDuration).length)}m
              </p>
              <p className="text-sm text-gray-600">Avg Duration</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters and Sorting */}
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Timeframe</label>
            <select
              value={filters.timeframe}
              onChange={(e) => setFilters({ ...filters, timeframe: e.target.value as any })}
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="week">This Week</option>
              <option value="month">This Month</option>
              <option value="quarter">Last 3 Months</option>
              <option value="all">All Time</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Session Type</label>
            <select
              value={filters.type}
              onChange={(e) => setFilters({ ...filters, type: e.target.value as any })}
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="all">All Types</option>
              <option value="custom">Custom</option>
              <option value="ai_generated">AI Generated</option>
              <option value="plan_based">Plan Based</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
            <select
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value as any })}
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="all">All Status</option>
              <option value="completed">Completed</option>
              <option value="paused">Paused</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Min Score</label>
            <input
              type="number"
              min="0"
              max="100"
              value={filters.minScore}
              onChange={(e) => setFilters({ ...filters, minScore: parseInt(e.target.value) || 0 })}
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
              placeholder="0"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Sort By</label>
            <div className="flex space-x-1">
              {(['date', 'score', 'duration'] as const).map((option) => (
                <button
                  key={option}
                  onClick={() => handleSort(option)}
                  className={`px-3 py-2 text-xs font-medium rounded transition-colors ${
                    sortBy === option
                      ? 'bg-blue-100 text-blue-700'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {option}
                  {sortBy === option && (
                    <span className="ml-1">{sortOrder === 'desc' ? '↓' : '↑'}</span>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Session List */}
      <div className="space-y-4">
        {sortedSessions.map((session) => (
          <div key={session.id} className="bg-white rounded-lg shadow-sm border hover:shadow-md transition-shadow">
            <div className="p-6">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-2">
                    <span className="text-2xl">{getTypeIcon(session.type)}</span>
                    <h3 className="text-lg font-semibold text-gray-900">{session.name}</h3>
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(session.status)}`}>
                      {session.status.replace('_', ' ')}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                    <div>
                      <p className="text-sm text-gray-600">Created</p>
                      <p className="font-medium">{formatDate(session.createdAt)}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Duration</p>
                      <p className="font-medium">{formatDuration(session.actualDuration)}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Score</p>
                      <p className="font-medium">{session.score ? `${session.score}%` : 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Progress</p>
                      <p className="font-medium">{session.progress}%</p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-4">
                    <div className="text-sm text-gray-600">
                      <span>{session.activities.filter(a => a.completed).length} / {session.activities.length} activities</span>
                    </div>
                    <div className="flex space-x-1">
                      {session.activities.map((activity, index) => (
                        <div
                          key={index}
                          className={`w-3 h-3 rounded-full ${
                            activity.completed ? 'bg-green-500' : 'bg-gray-300'
                          }`}
                          title={activity.title}
                        ></div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col space-y-2 ml-4">
                  <button
                    onClick={() => setSelectedSession(selectedSession?.id === session.id ? null : session)}
                    className="px-3 py-2 text-sm text-blue-600 border border-blue-600 rounded-md hover:bg-blue-50 transition-colors"
                  >
                    📊 Details
                  </button>
                  {session.status === 'completed' && (
                    <button
                      onClick={() => replaySession(session)}
                      className="px-3 py-2 text-sm text-green-600 border border-green-600 rounded-md hover:bg-green-50 transition-colors"
                    >
                      🔄 Replay
                    </button>
                  )}
                  {session.status === 'paused' && (
                    <button
                      onClick={() => onReplaySession(session)}
                      className="px-3 py-2 text-sm text-orange-600 border border-orange-600 rounded-md hover:bg-orange-50 transition-colors"
                    >
                      ▶️ Resume
                    </button>
                  )}
                </div>
              </div>

              {/* Expanded Details */}
              {selectedSession?.id === session.id && (
                <div className="mt-6 pt-6 border-t space-y-4">
                  <div>
                    <h4 className="font-medium text-gray-900 mb-3">Activities Breakdown</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {session.activities.map((activity, index) => (
                        <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                          <div className="flex items-center space-x-3">
                            <span className={`w-3 h-3 rounded-full ${activity.completed ? 'bg-green-500' : 'bg-gray-300'}`}></span>
                            <span className="text-sm font-medium">{activity.title}</span>
                            <span className="text-xs text-gray-500">{activity.type}</span>
                          </div>
                          {activity.score && (
                            <span className="text-sm font-medium text-green-600">{activity.score}%</span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {session.insights && session.insights.length > 0 && (
                    <div>
                      <h4 className="font-medium text-gray-900 mb-3">Session Insights</h4>
                      <div className="space-y-2">
                        {session.insights.map((insight, index) => (
                          <div key={index} className="flex items-start space-x-2 text-sm">
                            <span className="text-blue-600">💡</span>
                            <span className="text-gray-700">{insight}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {sortedSessions.length === 0 && (
        <div className="text-center py-12">
          <div className="text-4xl mb-4">📚</div>
          <h3 className="text-xl font-medium text-gray-900 mb-2">No sessions found</h3>
          <p className="text-gray-600">Try adjusting your filters or create a new training session.</p>
        </div>
      )}
    </div>
  );
}