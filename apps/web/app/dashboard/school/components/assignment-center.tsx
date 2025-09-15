'use client';

import React, { useState } from 'react';

interface SchoolData {
  organization: {
    id: string;
    name: string;
    type: 'school' | 'district' | 'academy';
    students: number;
    teachers: number;
    classes: number;
  };
  userRole: 'teacher' | 'admin' | 'super_admin';
  permissions: string[];
}

interface AssignmentCenterProps {
  schoolData: SchoolData;
}

interface Assignment {
  id: string;
  title: string;
  description: string;
  type: 'puzzle' | 'game_analysis' | 'opening_study' | 'endgame' | 'theory';
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  estimatedTime: number;
  points: number;
  dueDate: string;
  createdBy: {
    id: string;
    name: string;
    email: string;
  };
  assignedTo: Array<{
    type: 'class' | 'student';
    id: string;
    name: string;
  }>;
  submissions: {
    total: number;
    completed: number;
    pending: number;
    averageScore: number;
  };
  status: 'draft' | 'published' | 'archived';
  createdAt: string;
  publishedAt?: string;
  settings: {
    allowLateSubmission: boolean;
    showSolutions: boolean;
    randomizeOrder: boolean;
    attemptsAllowed: number;
  };
}

export function AssignmentCenter({ schoolData }: AssignmentCenterProps) {
  const [selectedView, setSelectedView] = useState<'all' | 'published' | 'draft' | 'archived'>('published');
  const [selectedType, setSelectedType] = useState<'all' | Assignment['type']>('all');
  const [showCreateAssignment, setShowCreateAssignment] = useState(false);
  const [selectedAssignment, setSelectedAssignment] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const assignments: Assignment[] = [
    {
      id: 'assignment_001',
      title: 'Basic Chess Tactics - Week 1',
      description: 'Practice fundamental tactical patterns including pins, forks, and skewers. Complete 10 tactical puzzles with at least 80% accuracy.',
      type: 'puzzle',
      difficulty: 'beginner',
      estimatedTime: 30,
      points: 100,
      dueDate: '2024-01-20',
      createdBy: {
        id: 'teacher_001',
        name: 'Mrs. Sarah Anderson',
        email: 'sarah.anderson@school.edu',
      },
      assignedTo: [
        { type: 'class', id: 'class_001', name: 'Chess Beginners 5A' },
        { type: 'class', id: 'class_003', name: 'Chess Club 4B' },
      ],
      submissions: {
        total: 47,
        completed: 32,
        pending: 15,
        averageScore: 78.5,
      },
      status: 'published',
      createdAt: '2024-01-10',
      publishedAt: '2024-01-12',
      settings: {
        allowLateSubmission: true,
        showSolutions: true,
        randomizeOrder: false,
        attemptsAllowed: 3,
      },
    },
    {
      id: 'assignment_002',
      title: 'King and Queen Endgame',
      description: 'Master the fundamental King and Queen vs King endgame. Learn the systematic approach to delivering checkmate.',
      type: 'endgame',
      difficulty: 'intermediate',
      estimatedTime: 45,
      points: 150,
      dueDate: '2024-01-25',
      createdBy: {
        id: 'teacher_002',
        name: 'Mr. David Thompson',
        email: 'david.thompson@school.edu',
      },
      assignedTo: [
        { type: 'class', id: 'class_002', name: 'Advanced Chess 6C' },
      ],
      submissions: {
        total: 23,
        completed: 18,
        pending: 5,
        averageScore: 85.2,
      },
      status: 'published',
      createdAt: '2024-01-08',
      publishedAt: '2024-01-10',
      settings: {
        allowLateSubmission: false,
        showSolutions: true,
        randomizeOrder: true,
        attemptsAllowed: 2,
      },
    },
    {
      id: 'assignment_003',
      title: 'Italian Game Opening Study',
      description: 'Study the Italian Game opening system. Analyze key variations and understand the typical pawn structures and piece placements.',
      type: 'opening_study',
      difficulty: 'intermediate',
      estimatedTime: 60,
      points: 200,
      dueDate: '2024-02-01',
      createdBy: {
        id: 'teacher_001',
        name: 'Mrs. Sarah Anderson',
        email: 'sarah.anderson@school.edu',
      },
      assignedTo: [
        { type: 'class', id: 'class_001', name: 'Chess Beginners 5A' },
        { type: 'class', id: 'class_002', name: 'Advanced Chess 6C' },
      ],
      submissions: {
        total: 49,
        completed: 12,
        pending: 37,
        averageScore: 72.8,
      },
      status: 'published',
      createdAt: '2024-01-15',
      publishedAt: '2024-01-17',
      settings: {
        allowLateSubmission: true,
        showSolutions: false,
        randomizeOrder: false,
        attemptsAllowed: 1,
      },
    },
    {
      id: 'assignment_004',
      title: 'Advanced Tactical Combinations',
      description: 'Complex tactical puzzles featuring multiple themes. Practice calculating deep variations and finding spectacular combinations.',
      type: 'puzzle',
      difficulty: 'advanced',
      estimatedTime: 90,
      points: 300,
      dueDate: '2024-02-05',
      createdBy: {
        id: 'teacher_002',
        name: 'Mr. David Thompson',
        email: 'david.thompson@school.edu',
      },
      assignedTo: [
        { type: 'class', id: 'class_002', name: 'Advanced Chess 6C' },
      ],
      submissions: {
        total: 23,
        completed: 5,
        pending: 18,
        averageScore: 91.4,
      },
      status: 'published',
      createdAt: '2024-01-20',
      publishedAt: '2024-01-22',
      settings: {
        allowLateSubmission: false,
        showSolutions: true,
        randomizeOrder: true,
        attemptsAllowed: 5,
      },
    },
    {
      id: 'assignment_005',
      title: 'Rook Endgames Fundamentals',
      description: 'Learn the essential rook endgame principles. Practice key positions including rook vs pawn and rook and pawn vs rook.',
      type: 'endgame',
      difficulty: 'beginner',
      estimatedTime: 40,
      points: 120,
      dueDate: '2024-01-30',
      createdBy: {
        id: 'teacher_003',
        name: 'Ms. Jennifer Rodriguez',
        email: 'jennifer.rodriguez@school.edu',
      },
      assignedTo: [
        { type: 'class', id: 'class_003', name: 'Chess Club 4B' },
      ],
      submissions: {
        total: 20,
        completed: 20,
        pending: 0,
        averageScore: 76.3,
      },
      status: 'archived',
      createdAt: '2024-01-05',
      publishedAt: '2024-01-07',
      settings: {
        allowLateSubmission: true,
        showSolutions: true,
        randomizeOrder: false,
        attemptsAllowed: 2,
      },
    },
    {
      id: 'assignment_006',
      title: 'Game Analysis: Capablanca vs Marshall',
      description: 'Analyze the famous game between Capablanca and Marshall. Focus on positional understanding and endgame technique.',
      type: 'game_analysis',
      difficulty: 'advanced',
      estimatedTime: 75,
      points: 250,
      dueDate: '2024-02-10',
      createdBy: {
        id: 'teacher_002',
        name: 'Mr. David Thompson',
        email: 'david.thompson@school.edu',
      },
      assignedTo: [
        { type: 'class', id: 'class_002', name: 'Advanced Chess 6C' },
      ],
      submissions: {
        total: 23,
        completed: 0,
        pending: 23,
        averageScore: 0,
      },
      status: 'draft',
      createdAt: '2024-01-25',
      settings: {
        allowLateSubmission: true,
        showSolutions: true,
        randomizeOrder: false,
        attemptsAllowed: 1,
      },
    },
  ];

  const filteredAssignments = assignments.filter(assignment => {
    const matchesView = selectedView === 'all' || assignment.status === selectedView;
    const matchesType = selectedType === 'all' || assignment.type === selectedType;
    const matchesSearch = assignment.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         assignment.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesView && matchesType && matchesSearch;
  });

  const getTypeIcon = (type: Assignment['type']) => {
    const icons = {
      puzzle: '🧩',
      game_analysis: '🔍',
      opening_study: '📖',
      endgame: '👑',
      theory: '🎓',
    };
    return icons[type];
  };

  const getTypeColor = (type: Assignment['type']) => {
    const colors = {
      puzzle: 'bg-blue-100 text-blue-800',
      game_analysis: 'bg-green-100 text-green-800',
      opening_study: 'bg-purple-100 text-purple-800',
      endgame: 'bg-orange-100 text-orange-800',
      theory: 'bg-gray-100 text-gray-800',
    };
    return colors[type];
  };

  const getDifficultyColor = (difficulty: Assignment['difficulty']) => {
    const colors = {
      beginner: 'text-green-600',
      intermediate: 'text-yellow-600',
      advanced: 'text-red-600',
    };
    return colors[difficulty];
  };

  const getStatusColor = (status: Assignment['status']) => {
    const colors = {
      draft: 'bg-gray-100 text-gray-800',
      published: 'bg-green-100 text-green-800',
      archived: 'bg-red-100 text-red-800',
    };
    return colors[status];
  };

  const getCompletionColor = (percentage: number) => {
    if (percentage >= 90) return 'bg-green-500';
    if (percentage >= 70) return 'bg-yellow-500';
    if (percentage >= 50) return 'bg-orange-500';
    return 'bg-red-500';
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
        <div>
          <h2 className="text-xl font-semibold text-gray-900">Assignment Center</h2>
          <p className="text-gray-600">Create, manage, and track student assignments</p>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center space-y-3 sm:space-y-0 sm:space-x-3">
          <div className="flex items-center space-x-3">
            <input
              type="text"
              placeholder="Search assignments..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-1 focus:ring-blue-500 focus:border-blue-500 w-64"
            />

            <select
              value={selectedView}
              onChange={(e) => setSelectedView(e.target.value as any)}
              className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="all">All Status</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
              <option value="archived">Archived</option>
            </select>

            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value as any)}
              className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="all">All Types</option>
              <option value="puzzle">Puzzles</option>
              <option value="game_analysis">Game Analysis</option>
              <option value="opening_study">Opening Study</option>
              <option value="endgame">Endgames</option>
              <option value="theory">Theory</option>
            </select>
          </div>

          <button
            onClick={() => setShowCreateAssignment(true)}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors whitespace-nowrap"
          >
            + Create Assignment
          </button>
        </div>
      </div>

      {/* Assignment Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg shadow-sm border p-4">
          <div className="flex items-center">
            <div className="p-2 bg-blue-100 rounded-lg mr-3">
              <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <div>
              <p className="text-sm text-gray-600">Total Assignments</p>
              <p className="text-xl font-bold text-gray-900">{assignments.length}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border p-4">
          <div className="flex items-center">
            <div className="p-2 bg-green-100 rounded-lg mr-3">
              <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <p className="text-sm text-gray-600">Published</p>
              <p className="text-xl font-bold text-gray-900">{assignments.filter(a => a.status === 'published').length}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border p-4">
          <div className="flex items-center">
            <div className="p-2 bg-yellow-100 rounded-lg mr-3">
              <svg className="w-5 h-5 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <p className="text-sm text-gray-600">Avg. Completion</p>
              <p className="text-xl font-bold text-gray-900">
                {Math.round(assignments.reduce((acc, a) => acc + (a.submissions.completed / a.submissions.total * 100), 0) / assignments.length)}%
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border p-4">
          <div className="flex items-center">
            <div className="p-2 bg-purple-100 rounded-lg mr-3">
              <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
              </svg>
            </div>
            <div>
              <p className="text-sm text-gray-600">Avg. Score</p>
              <p className="text-xl font-bold text-gray-900">
                {Math.round(assignments.reduce((acc, a) => acc + a.submissions.averageScore, 0) / assignments.length)}%
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Assignments List */}
      <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
        <div className="px-6 py-4 border-b bg-gray-50">
          <h3 className="text-lg font-medium text-gray-900">
            Assignments ({filteredAssignments.length})
          </h3>
        </div>

        <div className="divide-y">
          {filteredAssignments.map((assignment) => (
            <div
              key={assignment.id}
              className="p-6 hover:bg-gray-50 cursor-pointer transition-colors"
              onClick={() => setSelectedAssignment(assignment.id)}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center space-x-3 mb-2">
                    <span className="text-2xl">{getTypeIcon(assignment.type)}</span>
                    <h4 className="text-lg font-medium text-gray-900 truncate">{assignment.title}</h4>
                    <span className={`px-2 py-1 rounded text-xs font-medium ${getTypeColor(assignment.type)}`}>
                      {assignment.type.replace('_', ' ')}
                    </span>
                    <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(assignment.status)}`}>
                      {assignment.status}
                    </span>
                  </div>

                  <p className="text-gray-600 mb-3 line-clamp-2">{assignment.description}</p>

                  <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500">
                    <div className="flex items-center">
                      <span className="mr-1">👨‍🏫</span>
                      {assignment.createdBy.name}
                    </div>
                    <div className="flex items-center">
                      <span className="mr-1">📅</span>
                      Due {formatDate(assignment.dueDate)}
                    </div>
                    <div className="flex items-center">
                      <span className="mr-1">⏱️</span>
                      {assignment.estimatedTime} min
                    </div>
                    <div className="flex items-center">
                      <span className="mr-1">🎯</span>
                      {assignment.points} pts
                    </div>
                    <div className={`flex items-center ${getDifficultyColor(assignment.difficulty)}`}>
                      <span className="mr-1">📊</span>
                      {assignment.difficulty}
                    </div>
                  </div>

                  <div className="mt-3">
                    <div className="flex items-center justify-between text-sm mb-1">
                      <span className="text-gray-600">
                        Progress: {assignment.submissions.completed}/{assignment.submissions.total} completed
                      </span>
                      <span className="font-medium">
                        {Math.round((assignment.submissions.completed / assignment.submissions.total) * 100)}%
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full ${getCompletionColor((assignment.submissions.completed / assignment.submissions.total) * 100)}`}
                        style={{
                          width: `${(assignment.submissions.completed / assignment.submissions.total) * 100}%`
                        }}
                      ></div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-end space-y-2 ml-4">
                  <div className="text-right">
                    <p className="text-sm font-medium text-gray-900">
                      Avg: {assignment.submissions.averageScore.toFixed(1)}%
                    </p>
                    <p className="text-xs text-gray-500">
                      {assignment.assignedTo.length} class{assignment.assignedTo.length !== 1 ? 'es' : ''}
                    </p>
                  </div>

                  <div className="flex space-x-2">
                    <button className="px-3 py-1 text-xs bg-blue-100 text-blue-700 rounded hover:bg-blue-200 transition-colors">
                      View Details
                    </button>
                    {(schoolData.userRole === 'admin' || schoolData.userRole === 'super_admin') && (
                      <button className="px-3 py-1 text-xs bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition-colors">
                        Edit
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {filteredAssignments.length === 0 && (
          <div className="p-8 text-center">
            <div className="text-4xl mb-4">📝</div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No assignments found</h3>
            <p className="text-gray-600 mb-4">
              {searchQuery ? 'Try adjusting your search criteria.' : 'Get started by creating your first assignment.'}
            </p>
            {!searchQuery && (
              <button
                onClick={() => setShowCreateAssignment(true)}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
              >
                Create Assignment
              </button>
            )}
          </div>
        )}
      </div>

      {/* Assignment Details Modal */}
      {selectedAssignment && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-semibold text-gray-900">
                  Assignment Details
                </h3>
                <button
                  onClick={() => setSelectedAssignment(null)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            <div className="p-6">
              <p className="text-gray-600">
                Detailed assignment view with student submissions, grading interface, and analytics would be implemented here.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Create Assignment Modal */}
      {showCreateAssignment && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-semibold text-gray-900">Create New Assignment</h3>
                <button
                  onClick={() => setShowCreateAssignment(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            <div className="p-6">
              <p className="text-gray-600">
                Assignment creation form with type selection, content editor, class assignment, and settings would be implemented here.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}