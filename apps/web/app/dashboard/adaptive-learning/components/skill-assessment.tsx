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

interface SkillAssessmentProps {
  userProfile: UserProfile;
}

interface SkillArea {
  id: string;
  name: string;
  description: string;
  currentLevel: number;
  maxLevel: number;
  lastAssessed: string;
  strengths: string[];
  weaknesses: string[];
  improvementAreas: string[];
  assessmentAvailable: boolean;
}

interface AssessmentQuestion {
  id: string;
  type: 'position' | 'multiple_choice' | 'calculation' | 'evaluation';
  question: string;
  difficulty: number;
  timeLimit: number;
  skillArea: string;
  options?: string[];
  correctAnswer?: string;
  explanation: string;
}

export function SkillAssessment({ userProfile }: SkillAssessmentProps) {
  const [activeView, setActiveView] = useState<'overview' | 'assessment' | 'history'>('overview');
  const [selectedSkillArea, setSelectedSkillArea] = useState<string | null>(null);
  const [currentAssessment, setCurrentAssessment] = useState<AssessmentQuestion | null>(null);
  const [assessmentProgress, setAssessmentProgress] = useState({ current: 0, total: 0 });

  const skillAreas: SkillArea[] = [
    {
      id: 'tactics',
      name: 'Tactical Vision',
      description: 'Pattern recognition, calculation, and tactical awareness',
      currentLevel: 7,
      maxLevel: 10,
      lastAssessed: '2024-01-20',
      strengths: ['Pin recognition', 'Fork identification', 'Basic combinations'],
      weaknesses: ['Complex calculations', 'Quiet tactical moves', 'Defensive resources'],
      improvementAreas: ['Calculation depth', 'Time management', 'Pattern variety'],
      assessmentAvailable: true,
    },
    {
      id: 'strategy',
      name: 'Strategic Understanding',
      description: 'Positional evaluation, planning, and strategic concepts',
      currentLevel: 5,
      maxLevel: 10,
      lastAssessed: '2024-01-18',
      strengths: ['Basic pawn structure', 'Piece activity', 'King safety'],
      weaknesses: ['Long-term planning', 'Weak square assessment', 'Positional sacrifices'],
      improvementAreas: ['Strategic planning', 'Positional evaluation', 'Pawn structure mastery'],
      assessmentAvailable: true,
    },
    {
      id: 'endgames',
      name: 'Endgame Technique',
      description: 'Essential endgame knowledge and practical technique',
      currentLevel: 4,
      maxLevel: 10,
      lastAssessed: '2024-01-15',
      strengths: ['Basic checkmates', 'K+P vs K', 'Simple rook endings'],
      weaknesses: ['Complex rook endings', 'Minor piece endings', 'Multi-piece endings'],
      improvementAreas: ['Rook endgame technique', 'Opposition concepts', 'Practical conversion'],
      assessmentAvailable: true,
    },
    {
      id: 'openings',
      name: 'Opening Knowledge',
      description: 'Opening principles, theory, and repertoire development',
      currentLevel: 6,
      maxLevel: 10,
      lastAssessed: '2024-01-22',
      strengths: ['Development principles', 'Central control', 'Basic theory'],
      weaknesses: ['Deep variations', 'Transpositions', 'Opening traps'],
      improvementAreas: ['Repertoire depth', 'Variation memory', 'Understanding plans'],
      assessmentAvailable: true,
    },
    {
      id: 'calculation',
      name: 'Calculation Skills',
      description: 'Visualization, calculation depth, and accuracy',
      currentLevel: 6,
      maxLevel: 10,
      lastAssessed: '2024-01-19',
      strengths: ['Short calculations', 'Forcing sequences', 'Basic visualization'],
      weaknesses: ['Deep calculations', 'Quiet moves', 'Complex positions'],
      improvementAreas: ['Calculation methodology', 'Visualization training', 'Error reduction'],
      assessmentAvailable: false,
    },
    {
      id: 'time_management',
      name: 'Time Management',
      description: 'Clock usage, decision speed, and time pressure handling',
      currentLevel: 5,
      maxLevel: 10,
      lastAssessed: '2024-01-17',
      strengths: ['Opening speed', 'Simple positions', 'Basic time allocation'],
      weaknesses: ['Complex decisions', 'Time pressure', 'Critical moments'],
      improvementAreas: ['Decision efficiency', 'Time allocation', 'Pressure handling'],
      assessmentAvailable: true,
    },
  ];

  const sampleQuestions: AssessmentQuestion[] = [
    {
      id: 'q001',
      type: 'position',
      question: 'White to move. Find the best tactical shot.',
      difficulty: 1300,
      timeLimit: 120,
      skillArea: 'tactics',
      correctAnswer: 'Bxf7+',
      explanation: 'This is a classic deflection tactic. After Bxf7+ Kxf7, Qd5+ wins the rook on a8.',
    },
    {
      id: 'q002',
      type: 'multiple_choice',
      question: 'In the King and Pawn vs King endgame, what is the most important concept?',
      difficulty: 1100,
      timeLimit: 60,
      skillArea: 'endgames',
      options: ['King activity', 'Pawn promotion', 'Opposition', 'Centralization'],
      correctAnswer: 'Opposition',
      explanation: 'Opposition is the key concept in K+P vs K endings, determining whether the stronger side can promote the pawn.',
    },
    {
      id: 'q003',
      type: 'evaluation',
      question: 'Evaluate this position and explain your reasoning.',
      difficulty: 1250,
      timeLimit: 180,
      skillArea: 'strategy',
      explanation: 'This position requires evaluation of pawn structure, piece activity, and king safety.',
    },
  ];

  const startAssessment = (skillAreaId: string) => {
    const questions = sampleQuestions.filter(q => q.skillArea === skillAreaId);
    if (questions.length > 0) {
      setCurrentAssessment(questions[0]);
      setAssessmentProgress({ current: 1, total: questions.length });
      setActiveView('assessment');
    }
  };

  const getSkillLevelColor = (level: number, maxLevel: number) => {
    const percentage = (level / maxLevel) * 100;
    if (percentage >= 80) return 'text-green-600';
    if (percentage >= 60) return 'text-yellow-600';
    if (percentage >= 40) return 'text-orange-600';
    return 'text-red-600';
  };

  const getSkillLevelBg = (level: number, maxLevel: number) => {
    const percentage = (level / maxLevel) * 100;
    if (percentage >= 80) return 'bg-green-500';
    if (percentage >= 60) return 'bg-yellow-500';
    if (percentage >= 40) return 'bg-orange-500';
    return 'bg-red-500';
  };

  const getSkillIcon = (skillId: string) => {
    const icons = {
      tactics: '⚡',
      strategy: '🧠',
      endgames: '👑',
      openings: '🚀',
      calculation: '🔢',
      time_management: '⏰',
    };
    return icons[skillId as keyof typeof icons] || '📊';
  };

  const getDaysAgo = (dateString: string) => {
    const date = new Date(dateString);
    const today = new Date();
    const diffTime = Math.abs(today.getTime() - date.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const overallSkillLevel = Math.round(skillAreas.reduce((sum, skill) => sum + skill.currentLevel, 0) / skillAreas.length);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-orange-50 to-red-50 border border-orange-200 rounded-lg p-6">
        <div className="flex items-start space-x-4">
          <div className="p-3 bg-orange-100 rounded-full">
            <span className="text-2xl">📊</span>
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Skill Assessment Center</h3>
            <p className="text-gray-700 mb-3">
              Track your chess skills across different areas with AI-powered assessments.
              Get detailed insights into your strengths and improvement areas.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div className="flex items-center space-x-2">
                <span className="text-orange-600">🎯</span>
                <span>Overall Level: {overallSkillLevel}/10</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-red-600">📈</span>
                <span>Rating: {userProfile.rating}</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-purple-600">✅</span>
                <span>{skillAreas.filter(s => s.assessmentAvailable).length} assessments available</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <div className="flex space-x-1 bg-gray-100 rounded-lg p-1">
        <button
          onClick={() => setActiveView('overview')}
          className={`flex-1 px-4 py-2 text-sm font-medium rounded-md transition-colors ${
            activeView === 'overview'
              ? 'bg-white text-orange-600 shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          📊 Skill Overview
        </button>
        <button
          onClick={() => setActiveView('assessment')}
          className={`flex-1 px-4 py-2 text-sm font-medium rounded-md transition-colors ${
            activeView === 'assessment'
              ? 'bg-white text-orange-600 shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          }`}
          disabled={!currentAssessment}
        >
          📝 Take Assessment
        </button>
        <button
          onClick={() => setActiveView('history')}
          className={`flex-1 px-4 py-2 text-sm font-medium rounded-md transition-colors ${
            activeView === 'history'
              ? 'bg-white text-orange-600 shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          📚 Assessment History
        </button>
      </div>

      {/* Skill Overview */}
      {activeView === 'overview' && (
        <div className="space-y-6">
          {/* Skill Areas Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {skillAreas.map((skill) => (
              <div key={skill.id} className="bg-white rounded-lg shadow-sm border hover:shadow-md transition-shadow">
                <div className="p-6">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center space-x-3">
                      <span className="text-2xl">{getSkillIcon(skill.id)}</span>
                      <div>
                        <h3 className="text-lg font-medium text-gray-900">{skill.name}</h3>
                        <p className="text-sm text-gray-600">{skill.description}</p>
                      </div>
                    </div>
                    {skill.assessmentAvailable && (
                      <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs font-medium">
                        Available
                      </span>
                    )}
                  </div>

                  {/* Skill Level */}
                  <div className="mb-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-gray-700">Skill Level</span>
                      <span className={`text-lg font-bold ${getSkillLevelColor(skill.currentLevel, skill.maxLevel)}`}>
                        {skill.currentLevel}/{skill.maxLevel}
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-3">
                      <div
                        className={`h-3 rounded-full ${getSkillLevelBg(skill.currentLevel, skill.maxLevel)}`}
                        style={{ width: `${(skill.currentLevel / skill.maxLevel) * 100}%` }}
                      ></div>
                    </div>
                  </div>

                  {/* Last Assessment */}
                  <div className="mb-4">
                    <p className="text-sm text-gray-600">
                      Last assessed: {getDaysAgo(skill.lastAssessed)} days ago
                    </p>
                  </div>

                  {/* Strengths & Weaknesses */}
                  <div className="space-y-3">
                    <div>
                      <p className="text-xs font-medium text-green-700 mb-1">Strengths</p>
                      <div className="flex flex-wrap gap-1">
                        {skill.strengths.slice(0, 2).map((strength) => (
                          <span key={strength} className="px-2 py-1 bg-green-100 text-green-700 rounded text-xs">
                            {strength}
                          </span>
                        ))}
                        {skill.strengths.length > 2 && (
                          <span className="px-2 py-1 bg-green-100 text-green-600 rounded text-xs">
                            +{skill.strengths.length - 2}
                          </span>
                        )}
                      </div>
                    </div>

                    <div>
                      <p className="text-xs font-medium text-red-700 mb-1">Areas to Improve</p>
                      <div className="flex flex-wrap gap-1">
                        {skill.weaknesses.slice(0, 2).map((weakness) => (
                          <span key={weakness} className="px-2 py-1 bg-red-100 text-red-700 rounded text-xs">
                            {weakness}
                          </span>
                        ))}
                        {skill.weaknesses.length > 2 && (
                          <span className="px-2 py-1 bg-red-100 text-red-600 rounded text-xs">
                            +{skill.weaknesses.length - 2}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex space-x-2 mt-4 pt-4 border-t">
                    {skill.assessmentAvailable ? (
                      <button
                        onClick={() => startAssessment(skill.id)}
                        className="flex-1 px-3 py-2 bg-orange-600 text-white rounded-md hover:bg-orange-700 transition-colors text-sm"
                      >
                        Take Assessment
                      </button>
                    ) : (
                      <button className="flex-1 px-3 py-2 bg-gray-300 text-gray-600 rounded-md cursor-not-allowed text-sm">
                        Coming Soon
                      </button>
                    )}
                    <button
                      onClick={() => setSelectedSkillArea(skill.id)}
                      className="px-3 py-2 text-orange-600 border border-orange-600 rounded-md hover:bg-orange-50 transition-colors text-sm"
                    >
                      Details
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Detailed View Modal */}
          {selectedSkillArea && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
              <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                <div className="p-6 border-b">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xl font-semibold text-gray-900">
                      {skillAreas.find(s => s.id === selectedSkillArea)?.name} Details
                    </h3>
                    <button
                      onClick={() => setSelectedSkillArea(null)}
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
                    const skill = skillAreas.find(s => s.id === selectedSkillArea);
                    if (!skill) return null;

                    return (
                      <div className="space-y-6">
                        {/* Skill Analysis */}
                        <div>
                          <h4 className="font-medium text-gray-900 mb-3">Detailed Analysis</h4>
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            <div>
                              <h5 className="text-sm font-medium text-green-700 mb-2">Strengths</h5>
                              <ul className="space-y-1">
                                {skill.strengths.map((strength) => (
                                  <li key={strength} className="text-sm text-gray-600 flex items-center space-x-2">
                                    <span className="text-green-500">✓</span>
                                    <span>{strength}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                            <div>
                              <h5 className="text-sm font-medium text-red-700 mb-2">Weaknesses</h5>
                              <ul className="space-y-1">
                                {skill.weaknesses.map((weakness) => (
                                  <li key={weakness} className="text-sm text-gray-600 flex items-center space-x-2">
                                    <span className="text-red-500">×</span>
                                    <span>{weakness}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                            <div>
                              <h5 className="text-sm font-medium text-blue-700 mb-2">Improvement Areas</h5>
                              <ul className="space-y-1">
                                {skill.improvementAreas.map((area) => (
                                  <li key={area} className="text-sm text-gray-600 flex items-center space-x-2">
                                    <span className="text-blue-500">→</span>
                                    <span>{area}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </div>
                        </div>

                        {/* Recommendations */}
                        <div className="bg-blue-50 border border-blue-200 rounded p-4">
                          <h5 className="font-medium text-blue-900 mb-2">AI Recommendations</h5>
                          <ul className="space-y-2 text-sm text-blue-800">
                            <li>• Focus on {skill.improvementAreas[0]?.toLowerCase()} in your next training sessions</li>
                            <li>• Practice {skill.weaknesses[0]?.toLowerCase()} with targeted exercises</li>
                            <li>• Take a reassessment in 2 weeks to track improvement</li>
                          </ul>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex space-x-3">
                          {skill.assessmentAvailable && (
                            <button
                              onClick={() => {
                                setSelectedSkillArea(null);
                                startAssessment(skill.id);
                              }}
                              className="px-4 py-2 bg-orange-600 text-white rounded-md hover:bg-orange-700 transition-colors"
                            >
                              Take Assessment
                            </button>
                          )}
                          <button className="px-4 py-2 text-blue-600 border border-blue-600 rounded-md hover:bg-blue-50 transition-colors">
                            View Training Plan
                          </button>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Assessment Interface */}
      {activeView === 'assessment' && currentAssessment && (
        <div className="space-y-6">
          <div className="bg-white rounded-lg shadow-sm border p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-lg font-medium text-gray-900">
                  {skillAreas.find(s => s.id === currentAssessment.skillArea)?.name} Assessment
                </h3>
                <p className="text-sm text-gray-600">
                  Question {assessmentProgress.current} of {assessmentProgress.total}
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm text-gray-600">Time Limit</p>
                <p className="text-lg font-medium text-orange-600">{currentAssessment.timeLimit}s</p>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="mb-6">
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-orange-500 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${(assessmentProgress.current / assessmentProgress.total) * 100}%` }}
                ></div>
              </div>
            </div>

            {/* Question */}
            <div className="space-y-6">
              <div>
                <h4 className="text-lg font-medium text-gray-900 mb-2">{currentAssessment.question}</h4>
                <p className="text-sm text-gray-600">Difficulty: {currentAssessment.difficulty}</p>
              </div>

              {/* Question Content Based on Type */}
              {currentAssessment.type === 'position' && (
                <div className="bg-gray-100 rounded-lg p-8 text-center">
                  <div className="text-4xl mb-4">♟️</div>
                  <p className="text-gray-600">Chess position would be displayed here</p>
                  <div className="mt-4">
                    <input
                      type="text"
                      placeholder="Enter your move (e.g., Nf3, Bxf7+)"
                      className="border border-gray-300 rounded-md px-3 py-2 w-64 focus:ring-1 focus:ring-orange-500 focus:border-orange-500"
                    />
                  </div>
                </div>
              )}

              {currentAssessment.type === 'multiple_choice' && currentAssessment.options && (
                <div className="space-y-3">
                  {currentAssessment.options.map((option, index) => (
                    <label key={index} className="flex items-center p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer">
                      <input
                        type="radio"
                        name="assessment-answer"
                        value={option}
                        className="text-orange-600 focus:ring-orange-500"
                      />
                      <span className="ml-3 text-gray-900">{option}</span>
                    </label>
                  ))}
                </div>
              )}

              {currentAssessment.type === 'evaluation' && (
                <div className="space-y-4">
                  <div className="bg-gray-100 rounded-lg p-8 text-center">
                    <div className="text-4xl mb-4">♟️</div>
                    <p className="text-gray-600">Position to evaluate would be displayed here</p>
                  </div>
                  <textarea
                    placeholder="Provide your evaluation and reasoning..."
                    rows={4}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-1 focus:ring-orange-500 focus:border-orange-500"
                  />
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex justify-between pt-6 border-t">
                <button className="px-4 py-2 text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors">
                  Skip Question
                </button>
                <div className="space-x-3">
                  <button className="px-4 py-2 text-orange-600 border border-orange-600 rounded-md hover:bg-orange-50 transition-colors">
                    Hint
                  </button>
                  <button className="px-4 py-2 bg-orange-600 text-white rounded-md hover:bg-orange-700 transition-colors">
                    Submit Answer
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Assessment History */}
      {activeView === 'history' && (
        <div className="space-y-6">
          <div className="bg-white rounded-lg shadow-sm border p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Assessment History</h3>
            <div className="text-center py-12">
              <div className="text-4xl mb-4">📚</div>
              <h4 className="text-lg font-medium text-gray-900 mb-2">No Assessment History</h4>
              <p className="text-gray-600 mb-4">Take your first assessment to start tracking your progress over time.</p>
              <button
                onClick={() => setActiveView('overview')}
                className="px-4 py-2 bg-orange-600 text-white rounded-md hover:bg-orange-700 transition-colors"
              >
                Start Assessment
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}