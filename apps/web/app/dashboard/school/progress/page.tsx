'use client';

import React, { useState } from 'react';

interface Student {
  id: string;
  name: string;
  email: string;
  grade: string;
  rating: number;
  level: 'beginner' | 'intermediate' | 'advanced';
  enrolledDate: string;
  lastActiveDate: string;
  totalSessions: number;
  averageScore: number;
  trainingStreak: number;
  goals: string[];
  weaknesses: string[];
  strengths: string[];
  group: string;
  instructor: string;
}

interface ProgressData {
  studentId: string;
  date: string;
  rating: number;
  sessionScore: number;
  timeSpent: number;
  activitiesCompleted: number;
  skillScores: {
    tactical: number;
    positional: number;
    endgame: number;
    opening: number;
    calculation: number;
  };
}

interface ClassGroup {
  id: string;
  name: string;
  grade: string;
  instructor: string;
  students: number;
  averageRating: number;
  averageProgress: number;
  schedule: string;
}

export default function StudentProgressPage() {
  const [selectedView, setSelectedView] = useState<'overview' | 'individual' | 'groups' | 'analytics'>('overview');
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [selectedGroup, setSelectedGroup] = useState<string>('all');
  const [timeframe, setTimeframe] = useState<'week' | 'month' | 'quarter' | 'year'>('month');
  const [sortBy, setSortBy] = useState<'name' | 'rating' | 'progress' | 'lastActive'>('rating');

  // Mock student data
  const students: Student[] = [
    {
      id: 'student_001',
      name: 'Alex Chen',
      email: 'alex.chen@school.edu',
      grade: '8th Grade',
      rating: 1247,
      level: 'intermediate',
      enrolledDate: '2024-01-15',
      lastActiveDate: '2024-01-25',
      totalSessions: 45,
      averageScore: 82.5,
      trainingStreak: 12,
      goals: ['Improve tactical vision', 'Master endgames'],
      weaknesses: ['Time management', 'Complex calculations'],
      strengths: ['Opening knowledge', 'Pattern recognition'],
      group: 'Advanced 8th Grade',
      instructor: 'Mr. Johnson',
    },
    {
      id: 'student_002',
      name: 'Sarah Williams',
      email: 'sarah.williams@school.edu',
      grade: '7th Grade',
      rating: 1089,
      level: 'beginner',
      enrolledDate: '2024-01-20',
      lastActiveDate: '2024-01-24',
      totalSessions: 28,
      averageScore: 75.3,
      trainingStreak: 8,
      goals: ['Learn basic tactics', 'Understand piece values'],
      weaknesses: ['Basic tactics', 'Piece coordination'],
      strengths: ['Rule knowledge', 'Concentration'],
      group: 'Beginner 7th Grade',
      instructor: 'Ms. Davis',
    },
    {
      id: 'student_003',
      name: 'Michael Rodriguez',
      email: 'michael.rodriguez@school.edu',
      grade: '9th Grade',
      rating: 1456,
      level: 'advanced',
      enrolledDate: '2024-01-10',
      lastActiveDate: '2024-01-25',
      totalSessions: 62,
      averageScore: 88.7,
      trainingStreak: 18,
      goals: ['Tournament preparation', 'Master complex strategies'],
      weaknesses: ['Endgame technique', 'Time pressure'],
      strengths: ['Strategic planning', 'Tactical vision'],
      group: 'Advanced 9th Grade',
      instructor: 'Mr. Johnson',
    },
    {
      id: 'student_004',
      name: 'Emma Thompson',
      email: 'emma.thompson@school.edu',
      grade: '6th Grade',
      rating: 891,
      level: 'beginner',
      enrolledDate: '2024-01-25',
      lastActiveDate: '2024-01-25',
      totalSessions: 12,
      averageScore: 68.2,
      trainingStreak: 5,
      goals: ['Learn basic rules', 'Have fun playing'],
      weaknesses: ['All areas - new student'],
      strengths: ['Enthusiasm', 'Quick learning'],
      group: 'Beginner 6th Grade',
      instructor: 'Ms. Davis',
    },
  ];

  // Mock class groups
  const classGroups: ClassGroup[] = [
    {
      id: 'group_001',
      name: 'Advanced 9th Grade',
      grade: '9th Grade',
      instructor: 'Mr. Johnson',
      students: 8,
      averageRating: 1425,
      averageProgress: 87.5,
      schedule: 'Mon/Wed 3:30 PM',
    },
    {
      id: 'group_002',
      name: 'Advanced 8th Grade',
      grade: '8th Grade',
      instructor: 'Mr. Johnson',
      students: 12,
      averageRating: 1245,
      averageProgress: 82.1,
      schedule: 'Tue/Thu 3:30 PM',
    },
    {
      id: 'group_003',
      name: 'Beginner 7th Grade',
      grade: '7th Grade',
      instructor: 'Ms. Davis',
      students: 15,
      averageRating: 1089,
      averageProgress: 74.3,
      schedule: 'Mon/Wed 2:30 PM',
    },
    {
      id: 'group_004',
      name: 'Beginner 6th Grade',
      grade: '6th Grade',
      instructor: 'Ms. Davis',
      students: 18,
      averageRating: 967,
      averageProgress: 69.8,
      schedule: 'Tue/Thu 2:30 PM',
    },
  ];

  // Mock progress data
  const progressData: ProgressData[] = [
    {
      studentId: 'student_001',
      date: '2024-01-25',
      rating: 1247,
      sessionScore: 85,
      timeSpent: 45,
      activitiesCompleted: 8,
      skillScores: { tactical: 82, positional: 78, endgame: 75, opening: 88, calculation: 79 },
    },
    {
      studentId: 'student_002',
      date: '2024-01-24',
      rating: 1089,
      sessionScore: 78,
      timeSpent: 35,
      activitiesCompleted: 6,
      skillScores: { tactical: 72, positional: 68, endgame: 65, opening: 75, calculation: 70 },
    },
  ];

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const getDaysAgo = (dateStr: string) => {
    const days = Math.floor((Date.now() - new Date(dateStr).getTime()) / (1000 * 60 * 60 * 24));
    return days === 0 ? 'Today' : days === 1 ? '1 day ago' : `${days} days ago`;
  };

  const getLevelColor = (level: string) => {
    const colors = {
      beginner: 'bg-green-100 text-green-800',
      intermediate: 'bg-yellow-100 text-yellow-800',
      advanced: 'bg-red-100 text-red-800',
    };
    return colors[level as keyof typeof colors] || 'bg-gray-100 text-gray-800';
  };

  const getActivityStatus = (daysAgo: number) => {
    if (daysAgo === 0) return { color: 'text-green-600', label: 'Active Today' };
    if (daysAgo === 1) return { color: 'text-yellow-600', label: 'Active Yesterday' };
    if (daysAgo <= 3) return { color: 'text-orange-600', label: 'Recent' };
    if (daysAgo <= 7) return { color: 'text-red-600', label: 'Inactive' };
    return { color: 'text-gray-500', label: 'Long Inactive' };
  };

  const filteredStudents = students.filter(student =>
    selectedGroup === 'all' || student.group === selectedGroup
  );

  const sortedStudents = [...filteredStudents].sort((a, b) => {
    switch (sortBy) {
      case 'name': return a.name.localeCompare(b.name);
      case 'rating': return b.rating - a.rating;
      case 'progress': return b.averageScore - a.averageScore;
      case 'lastActive': return new Date(b.lastActiveDate).getTime() - new Date(a.lastActiveDate).getTime();
      default: return 0;
    }
  });

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Student Progress Tracking</h1>
              <p className="text-gray-600">Monitor and analyze student chess development</p>
            </div>
            <div className="flex items-center space-x-3">
              <select
                value={timeframe}
                onChange={(e) => setTimeframe(e.target.value as any)}
                className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-1 focus:ring-blue-500"
              >
                <option value="week">This Week</option>
                <option value="month">This Month</option>
                <option value="quarter">This Quarter</option>
                <option value="year">This Year</option>
              </select>
              <button className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors">
                📊 Export Report
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <p className="text-2xl font-bold text-blue-600">{students.length}</p>
              <p className="text-sm text-gray-600">Total Students</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-green-600">
                {Math.round(students.reduce((acc, s) => acc + s.averageScore, 0) / students.length)}%
              </p>
              <p className="text-sm text-gray-600">Average Score</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-purple-600">
                {students.filter(s => {
                  const daysAgo = Math.floor((Date.now() - new Date(s.lastActiveDate).getTime()) / (1000 * 60 * 60 * 24));
                  return daysAgo <= 1;
                }).length}
              </p>
              <p className="text-sm text-gray-600">Active Today/Yesterday</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-orange-600">
                {Math.round(students.reduce((acc, s) => acc + s.rating, 0) / students.length)}
              </p>
              <p className="text-sm text-gray-600">Average Rating</p>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex space-x-1">
            {[
              { id: 'overview', label: 'Overview', icon: '📊' },
              { id: 'individual', label: 'Individual Students', icon: '👤' },
              { id: 'groups', label: 'Class Groups', icon: '👥' },
              { id: 'analytics', label: 'Analytics', icon: '📈' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setSelectedView(tab.id as any)}
                className={`flex items-center space-x-2 px-4 py-3 border-b-2 font-medium text-sm transition-colors ${
                  selectedView === tab.id
                    ? 'text-blue-600 border-blue-500 bg-blue-50'
                    : 'text-gray-500 border-transparent hover:text-gray-700 hover:bg-gray-50'
                }`}
              >
                <span>{tab.icon}</span>
                <span>{tab.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {selectedView === 'overview' && (
          <div className="space-y-6">
            {/* Quick Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-lg shadow-sm border p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">High Performers</p>
                    <p className="text-2xl font-bold text-green-600">
                      {students.filter(s => s.averageScore >= 85).length}
                    </p>
                  </div>
                  <span className="text-green-600 text-3xl">🏆</span>
                </div>
                <p className="text-xs text-gray-500 mt-2">Students with 85%+ average</p>
              </div>

              <div className="bg-white rounded-lg shadow-sm border p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Need Attention</p>
                    <p className="text-2xl font-bold text-orange-600">
                      {students.filter(s => {
                        const daysAgo = Math.floor((Date.now() - new Date(s.lastActiveDate).getTime()) / (1000 * 60 * 60 * 24));
                        return daysAgo > 3;
                      }).length}
                    </p>
                  </div>
                  <span className="text-orange-600 text-3xl">⚠️</span>
                </div>
                <p className="text-xs text-gray-500 mt-2">Inactive for 3+ days</p>
              </div>

              <div className="bg-white rounded-lg shadow-sm border p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Beginner Students</p>
                    <p className="text-2xl font-bold text-blue-600">
                      {students.filter(s => s.level === 'beginner').length}
                    </p>
                  </div>
                  <span className="text-blue-600 text-3xl">🌱</span>
                </div>
                <p className="text-xs text-gray-500 mt-2">Starting their journey</p>
              </div>

              <div className="bg-white rounded-lg shadow-sm border p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Strong Streaks</p>
                    <p className="text-2xl font-bold text-purple-600">
                      {students.filter(s => s.trainingStreak >= 10).length}
                    </p>
                  </div>
                  <span className="text-purple-600 text-3xl">🔥</span>
                </div>
                <p className="text-xs text-gray-500 mt-2">10+ day training streaks</p>
              </div>
            </div>

            {/* Recent Activity */}
            <div className="bg-white rounded-lg shadow-sm border p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Student Activity</h3>
              <div className="space-y-3">
                {students
                  .sort((a, b) => new Date(b.lastActiveDate).getTime() - new Date(a.lastActiveDate).getTime())
                  .slice(0, 5)
                  .map((student) => {
                    const daysAgo = Math.floor((Date.now() - new Date(student.lastActiveDate).getTime()) / (1000 * 60 * 60 * 24));
                    const status = getActivityStatus(daysAgo);
                    return (
                      <div key={student.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                            <span className="text-blue-600 font-medium">
                              {student.name.split(' ').map(n => n[0]).join('')}
                            </span>
                          </div>
                          <div>
                            <p className="font-medium text-gray-900">{student.name}</p>
                            <p className="text-sm text-gray-600">{student.group}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className={`text-sm font-medium ${status.color}`}>{status.label}</p>
                          <p className="text-xs text-gray-500">{getDaysAgo(student.lastActiveDate)}</p>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>
        )}

        {selectedView === 'individual' && (
          <div className="space-y-6">
            {/* Filters */}
            <div className="bg-white rounded-lg shadow-sm border p-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Class Group</label>
                  <select
                    value={selectedGroup}
                    onChange={(e) => setSelectedGroup(e.target.value)}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="all">All Groups</option>
                    {classGroups.map(group => (
                      <option key={group.id} value={group.name}>{group.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Sort By</label>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as any)}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="name">Name</option>
                    <option value="rating">Rating</option>
                    <option value="progress">Progress</option>
                    <option value="lastActive">Last Active</option>
                  </select>
                </div>
                <div className="flex items-end">
                  <button
                    onClick={() => setSelectedStudent(null)}
                    className="w-full px-4 py-2 text-blue-600 border border-blue-600 rounded-md hover:bg-blue-50 transition-colors"
                  >
                    📋 Bulk Actions
                  </button>
                </div>
              </div>
            </div>

            {/* Student List */}
            <div className="bg-white rounded-lg shadow-sm border">
              <div className="grid grid-cols-1 gap-1">
                {sortedStudents.map((student) => {
                  const daysAgo = Math.floor((Date.now() - new Date(student.lastActiveDate).getTime()) / (1000 * 60 * 60 * 24));
                  const status = getActivityStatus(daysAgo);

                  return (
                    <div
                      key={student.id}
                      className="p-6 border-b hover:bg-gray-50 cursor-pointer transition-colors"
                      onClick={() => setSelectedStudent(selectedStudent?.id === student.id ? null : student)}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                          <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                            <span className="text-blue-600 font-medium text-lg">
                              {student.name.split(' ').map(n => n[0]).join('')}
                            </span>
                          </div>
                          <div>
                            <h3 className="font-semibold text-gray-900">{student.name}</h3>
                            <div className="flex items-center space-x-3 text-sm text-gray-600">
                              <span>{student.grade}</span>
                              <span>•</span>
                              <span>{student.group}</span>
                              <span>•</span>
                              <span className={getLevelColor(student.level) + ' px-2 py-1 rounded-full text-xs font-medium'}>
                                {student.level}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-4 gap-6 text-center">
                          <div>
                            <p className="text-lg font-bold text-blue-600">{student.rating}</p>
                            <p className="text-xs text-gray-600">Rating</p>
                          </div>
                          <div>
                            <p className="text-lg font-bold text-green-600">{student.averageScore}%</p>
                            <p className="text-xs text-gray-600">Avg Score</p>
                          </div>
                          <div>
                            <p className="text-lg font-bold text-purple-600">{student.trainingStreak}</p>
                            <p className="text-xs text-gray-600">Streak</p>
                          </div>
                          <div>
                            <p className={`text-lg font-bold ${status.color}`}>{daysAgo}d</p>
                            <p className="text-xs text-gray-600">Last Active</p>
                          </div>
                        </div>
                      </div>

                      {/* Expanded Student Details */}
                      {selectedStudent?.id === student.id && (
                        <div className="mt-6 pt-6 border-t">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                              <h4 className="font-medium text-gray-900 mb-3">Learning Goals</h4>
                              <div className="space-y-2">
                                {student.goals.map((goal, index) => (
                                  <div key={index} className="flex items-center space-x-2">
                                    <span className="text-blue-600">🎯</span>
                                    <span className="text-sm text-gray-700">{goal}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                            <div>
                              <h4 className="font-medium text-gray-900 mb-3">Areas for Improvement</h4>
                              <div className="space-y-2">
                                {student.weaknesses.map((weakness, index) => (
                                  <div key={index} className="flex items-center space-x-2">
                                    <span className="text-orange-600">⚠️</span>
                                    <span className="text-sm text-gray-700">{weakness}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>

                          <div className="mt-4 flex space-x-3">
                            <button className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors text-sm">
                              📧 Send Message
                            </button>
                            <button className="px-4 py-2 text-blue-600 border border-blue-600 rounded-md hover:bg-blue-50 transition-colors text-sm">
                              📊 View Detailed Progress
                            </button>
                            <button className="px-4 py-2 text-green-600 border border-green-600 rounded-md hover:bg-green-50 transition-colors text-sm">
                              🎯 Assign Training
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {selectedView === 'groups' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {classGroups.map((group) => (
                <div key={group.id} className="bg-white rounded-lg shadow-sm border p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-gray-900">{group.name}</h3>
                    <span className="text-2xl">👥</span>
                  </div>

                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Instructor:</span>
                      <span className="text-sm font-medium text-gray-900">{group.instructor}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Schedule:</span>
                      <span className="text-sm font-medium text-gray-900">{group.schedule}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Students:</span>
                      <span className="text-sm font-medium text-gray-900">{group.students}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Avg Rating:</span>
                      <span className="text-sm font-bold text-blue-600">{group.averageRating}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Avg Progress:</span>
                      <span className="text-sm font-bold text-green-600">{group.averageProgress}%</span>
                    </div>
                  </div>

                  <div className="mt-4 pt-4 border-t">
                    <div className="flex space-x-2">
                      <button className="flex-1 px-3 py-2 text-blue-600 border border-blue-600 rounded-md hover:bg-blue-50 transition-colors text-sm">
                        📊 View Details
                      </button>
                      <button className="flex-1 px-3 py-2 text-green-600 border border-green-600 rounded-md hover:bg-green-50 transition-colors text-sm">
                        🎯 Assign Group Training
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {selectedView === 'analytics' && (
          <div className="space-y-6">
            {/* Performance Distribution */}
            <div className="bg-white rounded-lg shadow-sm border p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-6">Performance Distribution</h3>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="text-center">
                  <div className="text-4xl font-bold text-green-600 mb-2">
                    {students.filter(s => s.averageScore >= 85).length}
                  </div>
                  <div className="text-sm text-gray-600">High Performers (85%+)</div>
                  <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                    <div
                      className="bg-green-500 h-2 rounded-full"
                      style={{ width: `${(students.filter(s => s.averageScore >= 85).length / students.length) * 100}%` }}
                    ></div>
                  </div>
                </div>

                <div className="text-center">
                  <div className="text-4xl font-bold text-yellow-600 mb-2">
                    {students.filter(s => s.averageScore >= 70 && s.averageScore < 85).length}
                  </div>
                  <div className="text-sm text-gray-600">Average Performers (70-84%)</div>
                  <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                    <div
                      className="bg-yellow-500 h-2 rounded-full"
                      style={{ width: `${(students.filter(s => s.averageScore >= 70 && s.averageScore < 85).length / students.length) * 100}%` }}
                    ></div>
                  </div>
                </div>

                <div className="text-center">
                  <div className="text-4xl font-bold text-red-600 mb-2">
                    {students.filter(s => s.averageScore < 70).length}
                  </div>
                  <div className="text-sm text-gray-600">Need Support (<70%)</div>
                  <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                    <div
                      className="bg-red-500 h-2 rounded-full"
                      style={{ width: `${(students.filter(s => s.averageScore < 70).length / students.length) * 100}%` }}
                    ></div>
                  </div>
                </div>
              </div>
            </div>

            {/* Engagement Metrics */}
            <div className="bg-white rounded-lg shadow-sm border p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-6">Student Engagement</h3>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="text-center p-4 bg-blue-50 rounded-lg">
                  <div className="text-2xl font-bold text-blue-600 mb-1">
                    {Math.round(students.reduce((acc, s) => acc + s.totalSessions, 0) / students.length)}
                  </div>
                  <div className="text-sm text-gray-600">Avg Sessions</div>
                </div>

                <div className="text-center p-4 bg-green-50 rounded-lg">
                  <div className="text-2xl font-bold text-green-600 mb-1">
                    {Math.round(students.reduce((acc, s) => acc + s.trainingStreak, 0) / students.length)}
                  </div>
                  <div className="text-sm text-gray-600">Avg Streak</div>
                </div>

                <div className="text-center p-4 bg-purple-50 rounded-lg">
                  <div className="text-2xl font-bold text-purple-600 mb-1">
                    {students.filter(s => {
                      const daysAgo = Math.floor((Date.now() - new Date(s.lastActiveDate).getTime()) / (1000 * 60 * 60 * 24));
                      return daysAgo <= 1;
                    }).length}
                  </div>
                  <div className="text-sm text-gray-600">Daily Active</div>
                </div>

                <div className="text-center p-4 bg-orange-50 rounded-lg">
                  <div className="text-2xl font-bold text-orange-600 mb-1">
                    {Math.round((students.filter(s => {
                      const daysAgo = Math.floor((Date.now() - new Date(s.lastActiveDate).getTime()) / (1000 * 60 * 60 * 24));
                      return daysAgo <= 7;
                    }).length / students.length) * 100)}%
                  </div>
                  <div className="text-sm text-gray-600">Weekly Retention</div>
                </div>
              </div>
            </div>

            {/* Level Distribution */}
            <div className="bg-white rounded-lg shadow-sm border p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-6">Skill Level Distribution</h3>

              <div className="space-y-4">
                {['beginner', 'intermediate', 'advanced'].map((level) => {
                  const count = students.filter(s => s.level === level).length;
                  const percentage = (count / students.length) * 100;

                  return (
                    <div key={level} className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <span className={`px-3 py-1 rounded-full text-sm font-medium ${getLevelColor(level)}`}>
                          {level.charAt(0).toUpperCase() + level.slice(1)}
                        </span>
                        <span className="text-sm text-gray-600">{count} students</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <div className="w-32 bg-gray-200 rounded-full h-2">
                          <div
                            className="bg-blue-500 h-2 rounded-full"
                            style={{ width: `${percentage}%` }}
                          ></div>
                        </div>
                        <span className="text-sm font-medium text-gray-900 w-12">
                          {Math.round(percentage)}%
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}