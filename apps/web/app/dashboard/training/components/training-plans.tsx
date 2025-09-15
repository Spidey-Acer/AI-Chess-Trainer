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

interface TrainingPlansProps {
  userProfile: UserProfile;
  onStartSession: (session: TrainingSession) => void;
}

interface TrainingPlan {
  id: string;
  name: string;
  description: string;
  category: 'rating_climb' | 'skill_focus' | 'tournament_prep' | 'foundation' | 'advanced';
  targetRating: number;
  duration: string;
  totalSessions: number;
  completedSessions: number;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  focus: string[];
  estimatedTimePerWeek: number;
  features: string[];
  sessions: Array<{
    id: string;
    week: number;
    day: number;
    name: string;
    type: string;
    duration: number;
    completed: boolean;
    locked: boolean;
  }>;
  progress: number;
  enrolled: boolean;
  popularity: number;
  rating: number;
  reviews: number;
}

export function TrainingPlans({ userProfile, onStartSession }: TrainingPlansProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [enrollmentModal, setEnrollmentModal] = useState<string | null>(null);

  const trainingPlans: TrainingPlan[] = [
    {
      id: 'rating_boost_1300',
      name: 'Rating Boost to 1300',
      description: 'Systematic improvement plan to reach 1300 rating through balanced training',
      category: 'rating_climb',
      targetRating: 1300,
      duration: '8 weeks',
      totalSessions: 32,
      completedSessions: 8,
      difficulty: 'intermediate',
      focus: ['Tactical patterns', 'Endgame basics', 'Opening principles'],
      estimatedTimePerWeek: 4,
      features: ['AI-adapted difficulty', 'Progress tracking', 'Weakness identification', 'Performance analytics'],
      sessions: [
        { id: 's1', week: 1, day: 1, name: 'Tactical Foundations', type: 'Mixed', duration: 30, completed: true, locked: false },
        { id: 's2', week: 1, day: 3, name: 'Opening Principles', type: 'Theory', duration: 25, completed: true, locked: false },
        { id: 's3', week: 1, day: 5, name: 'Basic Endgames', type: 'Positions', duration: 35, completed: true, locked: false },
        { id: 's4', week: 1, day: 7, name: 'Practice Games', type: 'Games', duration: 45, completed: true, locked: false },
        { id: 's5', week: 2, day: 1, name: 'Pin & Fork Mastery', type: 'Puzzles', duration: 30, completed: true, locked: false },
        { id: 's6', week: 2, day: 3, name: 'Pawn Structure Basics', type: 'Theory', duration: 30, completed: true, locked: false },
        { id: 's7', week: 2, day: 5, name: 'King & Pawn Endings', type: 'Positions', duration: 25, completed: true, locked: false },
        { id: 's8', week: 2, day: 7, name: 'Timed Practice', type: 'Games', duration: 40, completed: true, locked: false },
        { id: 's9', week: 3, day: 1, name: 'Advanced Tactics', type: 'Puzzles', duration: 35, completed: false, locked: false },
      ],
      progress: 25,
      enrolled: true,
      popularity: 92,
      rating: 4.7,
      reviews: 1247,
    },
    {
      id: 'tactical_mastery',
      name: 'Tactical Mastery Program',
      description: 'Intensive tactical training to dramatically improve pattern recognition',
      category: 'skill_focus',
      targetRating: 1400,
      duration: '6 weeks',
      totalSessions: 24,
      completedSessions: 0,
      difficulty: 'intermediate',
      focus: ['Advanced tactics', 'Pattern recognition', 'Calculation speed'],
      estimatedTimePerWeek: 5,
      features: ['1000+ tactical puzzles', 'Speed training', 'Pattern drills', 'Progress analytics'],
      sessions: [
        { id: 't1', week: 1, day: 1, name: 'Pin Mastery', type: 'Puzzles', duration: 30, completed: false, locked: false },
        { id: 't2', week: 1, day: 2, name: 'Fork Patterns', type: 'Puzzles', duration: 30, completed: false, locked: true },
      ],
      progress: 0,
      enrolled: false,
      popularity: 89,
      rating: 4.8,
      reviews: 892,
    },
    {
      id: 'endgame_excellence',
      name: 'Endgame Excellence',
      description: 'Master essential endgames and conversion techniques',
      category: 'skill_focus',
      targetRating: 1350,
      duration: '10 weeks',
      totalSessions: 40,
      completedSessions: 0,
      difficulty: 'intermediate',
      focus: ['Basic endgames', 'Practical technique', 'Complex endings'],
      estimatedTimePerWeek: 4,
      features: ['200+ key positions', 'Technique training', 'Practical play', 'Master examples'],
      sessions: [],
      progress: 0,
      enrolled: false,
      popularity: 85,
      rating: 4.6,
      reviews: 654,
    },
    {
      id: 'tournament_warrior',
      name: 'Tournament Warrior',
      description: 'Complete preparation for competitive tournament play',
      category: 'tournament_prep',
      targetRating: 1500,
      duration: '12 weeks',
      totalSessions: 48,
      completedSessions: 0,
      difficulty: 'advanced',
      focus: ['Opening preparation', 'Time management', 'Psychology', 'Analysis skills'],
      estimatedTimePerWeek: 6,
      features: ['Opening repertoire', 'Clock training', 'Mental preparation', 'Game analysis'],
      sessions: [],
      progress: 0,
      enrolled: false,
      popularity: 94,
      rating: 4.9,
      reviews: 1589,
    },
    {
      id: 'chess_foundations',
      name: 'Chess Foundations',
      description: 'Solid foundation for beginning chess players',
      category: 'foundation',
      targetRating: 1000,
      duration: '6 weeks',
      totalSessions: 18,
      completedSessions: 0,
      difficulty: 'beginner',
      focus: ['Basic rules', 'Elementary tactics', 'Simple endgames', 'Opening principles'],
      estimatedTimePerWeek: 3,
      features: ['Step-by-step learning', 'Interactive lessons', 'Basic patterns', 'Confidence building'],
      sessions: [],
      progress: 0,
      enrolled: false,
      popularity: 96,
      rating: 4.8,
      reviews: 2341,
    },
    {
      id: 'master_candidate',
      name: 'Master Candidate',
      description: 'Advanced training for aspiring chess masters',
      category: 'advanced',
      targetRating: 2000,
      duration: '16 weeks',
      totalSessions: 64,
      completedSessions: 0,
      difficulty: 'advanced',
      focus: ['Deep analysis', 'Advanced strategy', 'Complex tactics', 'Master techniques'],
      estimatedTimePerWeek: 8,
      features: ['Master games', 'Deep analysis', 'Advanced concepts', 'Professional insights'],
      sessions: [],
      progress: 0,
      enrolled: false,
      popularity: 78,
      rating: 4.9,
      reviews: 234,
    },
  ];

  const categories = [
    { id: 'all', name: 'All Plans', icon: '📚' },
    { id: 'rating_climb', name: 'Rating Climb', icon: '📈' },
    { id: 'skill_focus', name: 'Skill Focus', icon: '🎯' },
    { id: 'tournament_prep', name: 'Tournament Prep', icon: '🏆' },
    { id: 'foundation', name: 'Foundation', icon: '🏗️' },
    { id: 'advanced', name: 'Advanced', icon: '🎓' },
  ];

  const filteredPlans = trainingPlans.filter(plan =>
    selectedCategory === 'all' || plan.category === selectedCategory
  );

  const getCategoryColor = (category: string) => {
    const colors = {
      rating_climb: 'bg-green-100 text-green-800',
      skill_focus: 'bg-blue-100 text-blue-800',
      tournament_prep: 'bg-purple-100 text-purple-800',
      foundation: 'bg-orange-100 text-orange-800',
      advanced: 'bg-red-100 text-red-800',
    };
    return colors[category as keyof typeof colors] || 'bg-gray-100 text-gray-800';
  };

  const getDifficultyColor = (difficulty: string) => {
    const colors = {
      beginner: 'text-green-600',
      intermediate: 'text-yellow-600',
      advanced: 'text-red-600',
    };
    return colors[difficulty as keyof typeof colors];
  };

  const getStarRating = (rating: number) => {
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 >= 0.5;
    return '★'.repeat(fullStars) + (hasHalfStar ? '☆' : '') + '☆'.repeat(5 - fullStars - (hasHalfStar ? 1 : 0));
  };

  const startPlanSession = (plan: TrainingPlan) => {
    // Find next available session
    const nextSession = plan.sessions.find(s => !s.completed && !s.locked);
    if (!nextSession) return;

    const session: TrainingSession = {
      id: `plan_${plan.id}_${nextSession.id}`,
      name: `${plan.name}: ${nextSession.name}`,
      type: 'plan_based',
      status: 'not_started',
      difficulty: userProfile.rating,
      estimatedDuration: nextSession.duration,
      activities: [
        {
          id: 'activity_1',
          type: 'puzzle',
          title: nextSession.name,
          completed: false,
        },
      ],
      progress: 0,
      createdAt: new Date().toISOString(),
    };

    onStartSession(session);
  };

  const enrollInPlan = (planId: string) => {
    setEnrollmentModal(null);
    // Handle enrollment logic here
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-50 to-blue-50 border border-purple-200 rounded-lg p-6">
        <div className="flex items-start space-x-4">
          <div className="p-3 bg-purple-100 rounded-full">
            <span className="text-2xl">📋</span>
          </div>
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Structured Training Plans</h3>
            <p className="text-gray-700 mb-3">
              Follow proven training programs designed by chess experts to achieve specific goals
              and systematic improvement.
            </p>
            <div className="flex flex-wrap gap-4 text-sm">
              <div className="flex items-center space-x-2">
                <span className="text-purple-600">🎯</span>
                <span>Goal-oriented programs</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-blue-600">📊</span>
                <span>Progress tracking</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-green-600">🤖</span>
                <span>AI-adapted difficulty</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex space-x-2 overflow-x-auto pb-2">
        {categories.map((category) => (
          <button
            key={category.id}
            onClick={() => setSelectedCategory(category.id)}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg font-medium text-sm whitespace-nowrap transition-colors ${
              selectedCategory === category.id
                ? 'bg-purple-600 text-white'
                : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
            }`}
          >
            <span>{category.icon}</span>
            <span>{category.name}</span>
          </button>
        ))}
      </div>

      {/* Training Plans Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {filteredPlans.map((plan) => (
          <div
            key={plan.id}
            className={`bg-white rounded-lg shadow-sm border-2 hover:shadow-md transition-shadow ${
              plan.enrolled ? 'border-green-300' : 'border-gray-200'
            }`}
          >
            <div className="p-6">
              {/* Plan Header */}
              <div className="flex items-start justify-between mb-3">
                <div>
                  <div className="flex items-center space-x-2 mb-1">
                    <h3 className="text-lg font-medium text-gray-900">{plan.name}</h3>
                    {plan.enrolled && (
                      <span className="px-2 py-1 bg-green-100 text-green-800 rounded text-xs font-medium">
                        Enrolled
                      </span>
                    )}
                  </div>
                  <div className="flex items-center space-x-3 text-sm">
                    <span className={`px-2 py-1 rounded text-xs font-medium ${getCategoryColor(plan.category)}`}>
                      {plan.category.replace('_', ' ')}
                    </span>
                    <span className={`font-medium ${getDifficultyColor(plan.difficulty)}`}>
                      {plan.difficulty}
                    </span>
                    <span className="text-gray-600">Target: {plan.targetRating}</span>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-yellow-500 text-sm">{getStarRating(plan.rating)}</div>
                  <p className="text-xs text-gray-500">{plan.reviews} reviews</p>
                </div>
              </div>

              <p className="text-gray-700 mb-4">{plan.description}</p>

              {/* Plan Stats */}
              <div className="grid grid-cols-3 gap-4 mb-4 text-sm">
                <div>
                  <p className="text-gray-600">Duration</p>
                  <p className="font-medium text-gray-900">{plan.duration}</p>
                </div>
                <div>
                  <p className="text-gray-600">Sessions</p>
                  <p className="font-medium text-gray-900">{plan.totalSessions}</p>
                </div>
                <div>
                  <p className="text-gray-600">Time/Week</p>
                  <p className="font-medium text-gray-900">{plan.estimatedTimePerWeek}h</p>
                </div>
              </div>

              {/* Progress Bar for Enrolled Plans */}
              {plan.enrolled && (
                <div className="mb-4">
                  <div className="flex items-center justify-between text-sm mb-1">
                    <span className="text-gray-600">Progress</span>
                    <span className="font-medium">{plan.progress}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-green-500 h-2 rounded-full"
                      style={{ width: `${plan.progress}%` }}
                    ></div>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    {plan.completedSessions} of {plan.totalSessions} sessions completed
                  </p>
                </div>
              )}

              {/* Focus Areas */}
              <div className="mb-4">
                <p className="text-sm font-medium text-gray-700 mb-2">Focus Areas</p>
                <div className="flex flex-wrap gap-2">
                  {plan.focus.map((area) => (
                    <span key={area} className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs">
                      {area}
                    </span>
                  ))}
                </div>
              </div>

              {/* Features */}
              <div className="mb-6">
                <p className="text-sm font-medium text-gray-700 mb-2">Features</p>
                <ul className="space-y-1">
                  {plan.features.slice(0, 3).map((feature, index) => (
                    <li key={index} className="flex items-center space-x-2 text-sm text-gray-600">
                      <span className="text-green-500">✓</span>
                      <span>{feature}</span>
                    </li>
                  ))}
                  {plan.features.length > 3 && (
                    <li className="text-sm text-gray-500">+{plan.features.length - 3} more features</li>
                  )}
                </ul>
              </div>

              {/* Action Buttons */}
              <div className="flex space-x-3">
                {plan.enrolled ? (
                  <button
                    onClick={() => startPlanSession(plan)}
                    className="flex-1 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
                  >
                    Continue Plan
                  </button>
                ) : (
                  <button
                    onClick={() => setEnrollmentModal(plan.id)}
                    className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700 transition-colors"
                  >
                    Enroll Now
                  </button>
                )}
                <button
                  onClick={() => setSelectedPlan(selectedPlan === plan.id ? null : plan.id)}
                  className="px-4 py-2 text-purple-600 border border-purple-600 rounded-md hover:bg-purple-50 transition-colors"
                >
                  Details
                </button>
              </div>

              {/* Expanded Details */}
              {selectedPlan === plan.id && plan.sessions.length > 0 && (
                <div className="mt-6 pt-6 border-t">
                  <h4 className="font-medium text-gray-900 mb-3">Session Schedule</h4>
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {plan.sessions.slice(0, 10).map((session) => (
                      <div
                        key={session.id}
                        className={`flex items-center justify-between p-2 rounded ${
                          session.completed
                            ? 'bg-green-50 border border-green-200'
                            : session.locked
                            ? 'bg-gray-50 border border-gray-200 opacity-60'
                            : 'bg-blue-50 border border-blue-200'
                        }`}
                      >
                        <div className="flex items-center space-x-3">
                          <span className="text-sm text-gray-600">
                            Week {session.week}, Day {session.day}
                          </span>
                          <span className="font-medium text-sm">{session.name}</span>
                          <span className="text-xs text-gray-500">({session.type})</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <span className="text-xs text-gray-600">{session.duration}min</span>
                          {session.completed && <span className="text-green-600 text-sm">✓</span>}
                          {session.locked && <span className="text-gray-400 text-sm">🔒</span>}
                        </div>
                      </div>
                    ))}
                    {plan.sessions.length > 10 && (
                      <p className="text-sm text-gray-500 text-center">
                        ... and {plan.sessions.length - 10} more sessions
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Enrollment Modal */}
      {enrollmentModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-lg w-full">
            <div className="p-6 border-b">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-semibold text-gray-900">Enroll in Training Plan</h3>
                <button
                  onClick={() => setEnrollmentModal(null)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            <div className="p-6">
              {(() => {
                const plan = trainingPlans.find(p => p.id === enrollmentModal);
                if (!plan) return null;

                return (
                  <div className="space-y-4">
                    <div>
                      <h4 className="font-medium text-gray-900 mb-2">{plan.name}</h4>
                      <p className="text-gray-600 text-sm">{plan.description}</p>
                    </div>

                    <div className="bg-blue-50 border border-blue-200 rounded p-4">
                      <h5 className="font-medium text-blue-900 mb-2">Plan Benefits</h5>
                      <ul className="space-y-1 text-sm text-blue-800">
                        {plan.features.map((feature, index) => (
                          <li key={index} className="flex items-center space-x-2">
                            <span className="text-blue-600">✓</span>
                            <span>{feature}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="text-gray-600">Duration:</p>
                        <p className="font-medium">{plan.duration}</p>
                      </div>
                      <div>
                        <p className="text-gray-600">Sessions:</p>
                        <p className="font-medium">{plan.totalSessions}</p>
                      </div>
                      <div>
                        <p className="text-gray-600">Time per week:</p>
                        <p className="font-medium">{plan.estimatedTimePerWeek} hours</p>
                      </div>
                      <div>
                        <p className="text-gray-600">Target rating:</p>
                        <p className="font-medium">{plan.targetRating}</p>
                      </div>
                    </div>

                    <div className="flex space-x-3 pt-4">
                      <button
                        onClick={() => setEnrollmentModal(null)}
                        className="flex-1 px-4 py-2 text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => enrollInPlan(plan.id)}
                        className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700 transition-colors"
                      >
                        Enroll Now
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {filteredPlans.length === 0 && (
        <div className="text-center py-12">
          <div className="text-4xl mb-4">📋</div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No plans found</h3>
          <p className="text-gray-600 mb-4">Try selecting a different category to see more training plans.</p>
          <button
            onClick={() => setSelectedCategory('all')}
            className="px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700 transition-colors"
          >
            View All Plans
          </button>
        </div>
      )}
    </div>
  );
}