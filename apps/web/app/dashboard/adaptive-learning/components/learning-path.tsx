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

interface LearningPathData {
  currentModule: string;
  completedModules: string[];
  upcomingModules: string[];
  estimatedCompletion: string;
}

interface LearningPathProps {
  userProfile: UserProfile;
  learningPath: LearningPathData;
}

interface Module {
  id: string;
  title: string;
  description: string;
  status: 'completed' | 'current' | 'upcoming' | 'locked';
  progress: number;
  estimatedHours: number;
  concepts: string[];
  lessons: Array<{
    id: string;
    title: string;
    type: 'lesson' | 'puzzle' | 'practice' | 'assessment';
    duration: number;
    completed: boolean;
  }>;
  prerequisites: string[];
  difficulty: number;
  category: 'fundamentals' | 'tactics' | 'strategy' | 'endgames' | 'openings';
}

export function LearningPath({ userProfile, learningPath }: LearningPathProps) {
  const [selectedModule, setSelectedModule] = useState<string | null>(null);
  const [pathView, setPathView] = useState<'visual' | 'list'>('visual');

  const modules: Module[] = [
    {
      id: 'mod_001',
      title: 'Chess Fundamentals',
      description: 'Master the basic rules, piece movements, and essential chess concepts.',
      status: 'completed',
      progress: 100,
      estimatedHours: 8,
      concepts: ['Piece movements', 'Special rules', 'Basic tactics', 'Check & checkmate'],
      lessons: [
        { id: 'lesson_001', title: 'How Pieces Move', type: 'lesson', duration: 15, completed: true },
        { id: 'lesson_002', title: 'Special Rules (Castling, En passant)', type: 'lesson', duration: 20, completed: true },
        { id: 'lesson_003', title: 'Basic Tactics Practice', type: 'puzzle', duration: 30, completed: true },
        { id: 'lesson_004', title: 'Checkmate Patterns', type: 'lesson', duration: 25, completed: true },
        { id: 'lesson_005', title: 'Fundamentals Assessment', type: 'assessment', duration: 45, completed: true },
      ],
      prerequisites: [],
      difficulty: 800,
      category: 'fundamentals',
    },
    {
      id: 'mod_002',
      title: 'Opening Principles',
      description: 'Learn the fundamental principles of chess openings and early game development.',
      status: 'completed',
      progress: 100,
      estimatedHours: 6,
      concepts: ['Development', 'Center control', 'King safety', 'Opening principles'],
      lessons: [
        { id: 'lesson_006', title: 'Development Principles', type: 'lesson', duration: 20, completed: true },
        { id: 'lesson_007', title: 'Controlling the Center', type: 'lesson', duration: 15, completed: true },
        { id: 'lesson_008', title: 'King Safety & Castling', type: 'lesson', duration: 18, completed: true },
        { id: 'lesson_009', title: 'Opening Practice Games', type: 'practice', duration: 40, completed: true },
        { id: 'lesson_010', title: 'Opening Knowledge Test', type: 'assessment', duration: 30, completed: true },
      ],
      prerequisites: ['Chess Fundamentals'],
      difficulty: 900,
      category: 'openings',
    },
    {
      id: 'mod_003',
      title: 'Basic Tactics',
      description: 'Develop tactical vision with pins, forks, skewers, and discovered attacks.',
      status: 'completed',
      progress: 100,
      estimatedHours: 10,
      concepts: ['Pins', 'Forks', 'Skewers', 'Discovered attacks', 'Tactical patterns'],
      lessons: [
        { id: 'lesson_011', title: 'Pin Tactics', type: 'lesson', duration: 25, completed: true },
        { id: 'lesson_012', title: 'Fork Mastery', type: 'lesson', duration: 25, completed: true },
        { id: 'lesson_013', title: 'Skewer Techniques', type: 'lesson', duration: 20, completed: true },
        { id: 'lesson_014', title: 'Discovered Attacks', type: 'lesson', duration: 22, completed: true },
        { id: 'lesson_015', title: 'Mixed Tactical Puzzles', type: 'puzzle', duration: 60, completed: true },
        { id: 'lesson_016', title: 'Tactics Assessment', type: 'assessment', duration: 40, completed: true },
      ],
      prerequisites: ['Opening Principles'],
      difficulty: 1000,
      category: 'tactics',
    },
    {
      id: 'mod_004',
      title: 'Intermediate Tactics',
      description: 'Advanced tactical patterns including deflection, decoy, and combination attacks.',
      status: 'current',
      progress: 67,
      estimatedHours: 12,
      concepts: ['Deflection', 'Decoy', 'Clearance', 'Interference', 'Complex combinations'],
      lessons: [
        { id: 'lesson_017', title: 'Deflection Tactics', type: 'lesson', duration: 30, completed: true },
        { id: 'lesson_018', title: 'Decoy Sacrifices', type: 'lesson', duration: 28, completed: true },
        { id: 'lesson_019', title: 'Clearance & Interference', type: 'lesson', duration: 25, completed: false },
        { id: 'lesson_020', title: 'Complex Combinations', type: 'lesson', duration: 35, completed: false },
        { id: 'lesson_021', title: 'Advanced Puzzle Set', type: 'puzzle', duration: 90, completed: false },
        { id: 'lesson_022', title: 'Intermediate Tactics Test', type: 'assessment', duration: 50, completed: false },
      ],
      prerequisites: ['Basic Tactics'],
      difficulty: 1200,
      category: 'tactics',
    },
    {
      id: 'mod_005',
      title: 'Advanced Tactics',
      description: 'Master complex tactical themes and multi-move combinations.',
      status: 'upcoming',
      progress: 0,
      estimatedHours: 15,
      concepts: ['Double attacks', 'X-ray attacks', 'Zugzwang', 'Quiet moves', 'Sacrifice patterns'],
      lessons: [
        { id: 'lesson_023', title: 'Double Attack Mastery', type: 'lesson', duration: 35, completed: false },
        { id: 'lesson_024', title: 'X-ray & Through Attacks', type: 'lesson', duration: 30, completed: false },
        { id: 'lesson_025', title: 'Zugzwang Concepts', type: 'lesson', duration: 25, completed: false },
        { id: 'lesson_026', title: 'Quiet Move Tactics', type: 'lesson', duration: 40, completed: false },
        { id: 'lesson_027', title: 'Sacrifice Calculations', type: 'lesson', duration: 45, completed: false },
        { id: 'lesson_028', title: 'Complex Tactical Puzzles', type: 'puzzle', duration: 120, completed: false },
        { id: 'lesson_029', title: 'Advanced Assessment', type: 'assessment', duration: 60, completed: false },
      ],
      prerequisites: ['Intermediate Tactics'],
      difficulty: 1400,
      category: 'tactics',
    },
    {
      id: 'mod_006',
      title: 'Endgame Basics',
      description: 'Essential endgame knowledge including basic checkmates and key positions.',
      status: 'upcoming',
      progress: 0,
      estimatedHours: 14,
      concepts: ['Basic checkmates', 'King & pawn endings', 'Rook endings', 'Opposition', 'Key squares'],
      lessons: [
        { id: 'lesson_030', title: 'Queen & King vs King', type: 'lesson', duration: 20, completed: false },
        { id: 'lesson_031', title: 'Rook & King vs King', type: 'lesson', duration: 25, completed: false },
        { id: 'lesson_032', title: 'King & Pawn Endings', type: 'lesson', duration: 40, completed: false },
        { id: 'lesson_033', title: 'Opposition Concepts', type: 'lesson', duration: 30, completed: false },
        { id: 'lesson_034', title: 'Basic Rook Endings', type: 'lesson', duration: 45, completed: false },
        { id: 'lesson_035', title: 'Endgame Practice Positions', type: 'practice', duration: 60, completed: false },
        { id: 'lesson_036', title: 'Endgame Assessment', type: 'assessment', duration: 45, completed: false },
      ],
      prerequisites: ['Intermediate Tactics'],
      difficulty: 1150,
      category: 'endgames',
    },
    {
      id: 'mod_007',
      title: 'Strategic Concepts',
      description: 'Understand positional play, pawn structure, and long-term planning.',
      status: 'locked',
      progress: 0,
      estimatedHours: 16,
      concepts: ['Pawn structure', 'Piece activity', 'Weaknesses', 'Planning', 'Positional evaluation'],
      lessons: [
        { id: 'lesson_037', title: 'Pawn Structure Basics', type: 'lesson', duration: 35, completed: false },
        { id: 'lesson_038', title: 'Piece Activity & Coordination', type: 'lesson', duration: 30, completed: false },
        { id: 'lesson_039', title: 'Weak Squares & Holes', type: 'lesson', duration: 25, completed: false },
        { id: 'lesson_040', title: 'Strategic Planning', type: 'lesson', duration: 40, completed: false },
        { id: 'lesson_041', title: 'Positional Evaluation', type: 'lesson', duration: 35, completed: false },
        { id: 'lesson_042', title: 'Strategic Practice Games', type: 'practice', duration: 90, completed: false },
        { id: 'lesson_043', title: 'Strategy Assessment', type: 'assessment', duration: 50, completed: false },
      ],
      prerequisites: ['Advanced Tactics', 'Endgame Basics'],
      difficulty: 1300,
      category: 'strategy',
    },
  ];

  const getStatusColor = (status: Module['status']) => {
    const colors = {
      completed: 'bg-green-100 text-green-800 border-green-200',
      current: 'bg-blue-100 text-blue-800 border-blue-200',
      upcoming: 'bg-yellow-100 text-yellow-800 border-yellow-200',
      locked: 'bg-gray-100 text-gray-800 border-gray-200',
    };
    return colors[status];
  };

  const getCategoryColor = (category: Module['category']) => {
    const colors = {
      fundamentals: 'bg-purple-100 text-purple-800',
      tactics: 'bg-red-100 text-red-800',
      strategy: 'bg-blue-100 text-blue-800',
      endgames: 'bg-green-100 text-green-800',
      openings: 'bg-orange-100 text-orange-800',
    };
    return colors[category];
  };

  const getLessonIcon = (type: string) => {
    const icons = {
      lesson: '📚',
      puzzle: '🧩',
      practice: '♟️',
      assessment: '📝',
    };
    return icons[type as keyof typeof icons] || '📄';
  };

  const totalProgress = modules.reduce((sum, mod) => sum + mod.progress, 0) / modules.length;
  const completedModules = modules.filter(mod => mod.status === 'completed').length;
  const totalEstimatedHours = modules.reduce((sum, mod) => sum + mod.estimatedHours, 0);

  return (
    <div className="space-y-6">
      {/* Path Overview */}
      <div className="bg-gradient-to-r from-green-50 to-blue-50 border border-green-200 rounded-lg p-6">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Your Learning Journey</h3>
            <p className="text-gray-700 mb-4">
              A personalized curriculum designed to take you from {userProfile.level} to the next level.
              Focus areas: {userProfile.goals.join(', ')}.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm">
              <div className="flex items-center space-x-2">
                <span className="text-green-600">✅</span>
                <span>{completedModules} / {modules.length} modules completed</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-blue-600">📊</span>
                <span>{Math.round(totalProgress)}% overall progress</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-purple-600">⏱️</span>
                <span>{totalEstimatedHours}h total content</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-orange-600">🎯</span>
                <span>Est. completion: {learningPath.estimatedCompletion}</span>
              </div>
            </div>
          </div>
          <div className="flex space-x-2">
            <button
              onClick={() => setPathView('visual')}
              className={`px-3 py-2 text-sm rounded ${
                pathView === 'visual' ? 'bg-blue-600 text-white' : 'bg-white text-gray-700 border'
              }`}
            >
              Visual
            </button>
            <button
              onClick={() => setPathView('list')}
              className={`px-3 py-2 text-sm rounded ${
                pathView === 'list' ? 'bg-blue-600 text-white' : 'bg-white text-gray-700 border'
              }`}
            >
              List
            </button>
          </div>
        </div>

        {/* Overall Progress Bar */}
        <div className="mt-4">
          <div className="flex items-center justify-between text-sm mb-2">
            <span className="text-gray-600">Overall Progress</span>
            <span className="font-medium">{Math.round(totalProgress)}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-3">
            <div
              className="bg-gradient-to-r from-green-400 to-blue-500 h-3 rounded-full transition-all duration-500"
              style={{ width: `${totalProgress}%` }}
            ></div>
          </div>
        </div>
      </div>

      {/* Learning Path Visualization */}
      {pathView === 'visual' ? (
        <div className="space-y-4">
          {modules.map((module, index) => (
            <div key={module.id} className="relative">
              {/* Connection Line */}
              {index < modules.length - 1 && (
                <div className="absolute left-6 top-16 w-0.5 h-16 bg-gray-300 z-0"></div>
              )}

              {/* Module Card */}
              <div
                className={`relative bg-white rounded-lg shadow-sm border-2 hover:shadow-md transition-all cursor-pointer z-10 ${
                  module.status === 'current' ? 'border-blue-300 shadow-md' : 'border-gray-200'
                } ${module.status === 'locked' ? 'opacity-60' : ''}`}
                onClick={() => setSelectedModule(selectedModule === module.id ? null : module.id)}
              >
                <div className="p-6">
                  <div className="flex items-start space-x-4">
                    {/* Status Indicator */}
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center border-2 ${getStatusColor(module.status)}`}>
                      {module.status === 'completed' && <span className="text-lg">✅</span>}
                      {module.status === 'current' && <span className="text-lg">🔄</span>}
                      {module.status === 'upcoming' && <span className="text-lg">⏳</span>}
                      {module.status === 'locked' && <span className="text-lg">🔒</span>}
                    </div>

                    {/* Module Info */}
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="text-lg font-medium text-gray-900">{module.title}</h3>
                        <div className="flex items-center space-x-2">
                          <span className={`px-2 py-1 rounded text-xs font-medium ${getCategoryColor(module.category)}`}>
                            {module.category}
                          </span>
                          <span className="text-sm text-gray-500">{module.estimatedHours}h</span>
                        </div>
                      </div>
                      <p className="text-gray-600 mb-3">{module.description}</p>

                      {/* Progress Bar */}
                      <div className="mb-3">
                        <div className="flex items-center justify-between text-sm mb-1">
                          <span className="text-gray-600">Progress</span>
                          <span className="font-medium">{module.progress}%</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div
                            className={`h-2 rounded-full transition-all duration-500 ${
                              module.status === 'completed' ? 'bg-green-500' :
                              module.status === 'current' ? 'bg-blue-500' :
                              'bg-gray-400'
                            }`}
                            style={{ width: `${module.progress}%` }}
                          ></div>
                        </div>
                      </div>

                      {/* Concepts */}
                      <div className="flex flex-wrap gap-2">
                        {module.concepts.slice(0, 4).map((concept) => (
                          <span key={concept} className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs">
                            {concept}
                          </span>
                        ))}
                        {module.concepts.length > 4 && (
                          <span className="px-2 py-1 bg-gray-100 text-gray-500 rounded text-xs">
                            +{module.concepts.length - 4} more
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Expanded Details */}
                  {selectedModule === module.id && (
                    <div className="mt-6 pt-6 border-t">
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {/* Lessons */}
                        <div>
                          <h4 className="font-medium text-gray-900 mb-3">Lessons ({module.lessons.length})</h4>
                          <div className="space-y-2">
                            {module.lessons.map((lesson) => (
                              <div
                                key={lesson.id}
                                className={`flex items-center justify-between p-3 rounded border ${
                                  lesson.completed ? 'bg-green-50 border-green-200' : 'bg-gray-50 border-gray-200'
                                }`}
                              >
                                <div className="flex items-center space-x-3">
                                  <span className="text-lg">{getLessonIcon(lesson.type)}</span>
                                  <div>
                                    <p className="text-sm font-medium text-gray-900">{lesson.title}</p>
                                    <p className="text-xs text-gray-500">{lesson.type} • {lesson.duration} min</p>
                                  </div>
                                </div>
                                {lesson.completed ? (
                                  <span className="text-green-600 text-sm">✓</span>
                                ) : (
                                  <button className="px-2 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700 transition-colors">
                                    Start
                                  </button>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Prerequisites & Info */}
                        <div className="space-y-4">
                          <div>
                            <h4 className="font-medium text-gray-900 mb-2">Prerequisites</h4>
                            {module.prerequisites.length > 0 ? (
                              <ul className="space-y-1">
                                {module.prerequisites.map((prereq) => (
                                  <li key={prereq} className="flex items-center space-x-2 text-sm text-gray-600">
                                    <span className="text-green-500">✓</span>
                                    <span>{prereq}</span>
                                  </li>
                                ))}
                              </ul>
                            ) : (
                              <p className="text-sm text-gray-500">No prerequisites required</p>
                            )}
                          </div>

                          <div>
                            <h4 className="font-medium text-gray-900 mb-2">Module Stats</h4>
                            <div className="space-y-2 text-sm">
                              <div className="flex justify-between">
                                <span className="text-gray-600">Difficulty Level:</span>
                                <span className="font-medium">{module.difficulty}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-600">Estimated Time:</span>
                                <span className="font-medium">{module.estimatedHours} hours</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-600">Lessons:</span>
                                <span className="font-medium">{module.lessons.length} activities</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-600">Concepts:</span>
                                <span className="font-medium">{module.concepts.length} topics</span>
                              </div>
                            </div>
                          </div>

                          {module.status === 'current' && (
                            <button className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors">
                              Continue Learning
                            </button>
                          )}
                          {module.status === 'upcoming' && (
                            <button className="w-full px-4 py-2 bg-gray-300 text-gray-600 rounded-md cursor-not-allowed">
                              Complete Prerequisites First
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* List View */
        <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
          <div className="px-6 py-4 border-b bg-gray-50">
            <div className="grid grid-cols-12 gap-4 text-sm font-medium text-gray-700">
              <div className="col-span-4">Module</div>
              <div className="col-span-2">Status</div>
              <div className="col-span-2">Progress</div>
              <div className="col-span-2">Duration</div>
              <div className="col-span-2">Actions</div>
            </div>
          </div>

          <div className="divide-y">
            {modules.map((module) => (
              <div key={module.id} className="px-6 py-4 hover:bg-gray-50">
                <div className="grid grid-cols-12 gap-4 items-center">
                  <div className="col-span-4">
                    <h4 className="font-medium text-gray-900">{module.title}</h4>
                    <p className="text-sm text-gray-600 truncate">{module.description}</p>
                    <div className="flex items-center space-x-2 mt-1">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${getCategoryColor(module.category)}`}>
                        {module.category}
                      </span>
                    </div>
                  </div>
                  <div className="col-span-2">
                    <span className={`px-2 py-1 rounded text-xs font-medium border ${getStatusColor(module.status)}`}>
                      {module.status}
                    </span>
                  </div>
                  <div className="col-span-2">
                    <div className="flex items-center space-x-2">
                      <div className="flex-1 bg-gray-200 rounded-full h-2">
                        <div
                          className={`h-2 rounded-full ${
                            module.status === 'completed' ? 'bg-green-500' :
                            module.status === 'current' ? 'bg-blue-500' :
                            'bg-gray-400'
                          }`}
                          style={{ width: `${module.progress}%` }}
                        ></div>
                      </div>
                      <span className="text-sm font-medium">{module.progress}%</span>
                    </div>
                  </div>
                  <div className="col-span-2">
                    <p className="text-sm text-gray-900">{module.estimatedHours}h</p>
                    <p className="text-xs text-gray-500">{module.lessons.length} lessons</p>
                  </div>
                  <div className="col-span-2">
                    {module.status === 'current' && (
                      <button className="px-3 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 transition-colors">
                        Continue
                      </button>
                    )}
                    {module.status === 'completed' && (
                      <button className="px-3 py-1 bg-green-100 text-green-700 text-sm rounded hover:bg-green-200 transition-colors">
                        Review
                      </button>
                    )}
                    {(module.status === 'upcoming' || module.status === 'locked') && (
                      <button className="px-3 py-1 bg-gray-100 text-gray-500 text-sm rounded cursor-not-allowed">
                        Locked
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}