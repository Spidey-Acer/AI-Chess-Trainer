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

interface StudentManagementProps {
  schoolData: SchoolData;
}

interface Student {
  id: string;
  name: string;
  email: string;
  grade: string;
  class: string;
  rating: number;
  gamesPlayed: number;
  winRate: number;
  lastActive: string;
  status: 'active' | 'inactive' | 'suspended';
  joinDate: string;
  performance: {
    accuracy: number;
    improvement: number;
    weaknesses: string[];
    strengths: string[];
  };
  parent: {
    name: string;
    email: string;
    phone: string;
  };
}

export function StudentManagement({ schoolData }: StudentManagementProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterClass, setFilterClass] = useState('all');
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'inactive' | 'suspended'>('all');
  const [sortBy, setSortBy] = useState<'name' | 'rating' | 'lastActive' | 'performance'>('name');
  const [selectedStudent, setSelectedStudent] = useState<string | null>(null);
  const [showBulkActions, setShowBulkActions] = useState(false);
  const [selectedStudents, setSelectedStudents] = useState<string[]>([]);

  // Mock student data - in production this would come from your database
  const students: Student[] = [
    {
      id: 'student_001',
      name: 'Emma Johnson',
      email: 'emma.j@student.edu',
      grade: '5th',
      class: '5A',
      rating: 1156,
      gamesPlayed: 87,
      winRate: 68,
      lastActive: '2 hours ago',
      status: 'active',
      joinDate: '2024-01-15',
      performance: {
        accuracy: 82,
        improvement: 156,
        weaknesses: ['Endgames', 'Time Management'],
        strengths: ['Tactics', 'Opening Theory'],
      },
      parent: {
        name: 'Sarah Johnson',
        email: 'sarah.johnson@email.com',
        phone: '(555) 123-4567',
      },
    },
    {
      id: 'student_002',
      name: 'Michael Chen',
      email: 'michael.c@student.edu',
      grade: '4th',
      class: '4B',
      rating: 1203,
      gamesPlayed: 124,
      winRate: 72,
      lastActive: '1 day ago',
      status: 'active',
      joinDate: '2024-01-08',
      performance: {
        accuracy: 79,
        improvement: 203,
        weaknesses: ['Calculation', 'Strategy'],
        strengths: ['Pattern Recognition', 'Tactics'],
      },
      parent: {
        name: 'Li Chen',
        email: 'li.chen@email.com',
        phone: '(555) 234-5678',
      },
    },
    {
      id: 'student_003',
      name: 'Sofia Rodriguez',
      email: 'sofia.r@student.edu',
      grade: '6th',
      class: '6C',
      rating: 1089,
      gamesPlayed: 56,
      winRate: 64,
      lastActive: '3 days ago',
      status: 'inactive',
      joinDate: '2024-02-01',
      performance: {
        accuracy: 75,
        improvement: 89,
        weaknesses: ['Opening Theory', 'Time Management'],
        strengths: ['Endgames', 'Positional Play'],
      },
      parent: {
        name: 'Maria Rodriguez',
        email: 'maria.rodriguez@email.com',
        phone: '(555) 345-6789',
      },
    },
    {
      id: 'student_004',
      name: 'James Wilson',
      email: 'james.w@student.edu',
      grade: '5th',
      class: '5A',
      rating: 1178,
      gamesPlayed: 98,
      winRate: 69,
      lastActive: '1 hour ago',
      status: 'active',
      joinDate: '2024-01-20',
      performance: {
        accuracy: 84,
        improvement: 178,
        weaknesses: ['Strategy', 'Calculation'],
        strengths: ['Tactics', 'Speed'],
      },
      parent: {
        name: 'David Wilson',
        email: 'david.wilson@email.com',
        phone: '(555) 456-7890',
      },
    },
    {
      id: 'student_005',
      name: 'Alex Rivera',
      email: 'alex.r@student.edu',
      grade: '6th',
      class: '6C',
      rating: 1445,
      gamesPlayed: 156,
      winRate: 78,
      lastActive: '30 minutes ago',
      status: 'active',
      joinDate: '2023-09-15',
      performance: {
        accuracy: 87,
        improvement: 245,
        weaknesses: ['Time Management'],
        strengths: ['Strategy', 'Calculation', 'Endgames'],
      },
      parent: {
        name: 'Carlos Rivera',
        email: 'carlos.rivera@email.com',
        phone: '(555) 567-8901',
      },
    },
  ];

  const classes = ['all', '4A', '4B', '5A', '5B', '6A', '6B', '6C'];

  const filteredStudents = students
    .filter(student => {
      if (searchTerm && !student.name.toLowerCase().includes(searchTerm.toLowerCase()) &&
          !student.email.toLowerCase().includes(searchTerm.toLowerCase())) {
        return false;
      }
      if (filterClass !== 'all' && student.class !== filterClass) return false;
      if (filterStatus !== 'all' && student.status !== filterStatus) return false;
      return true;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'name': return a.name.localeCompare(b.name);
        case 'rating': return b.rating - a.rating;
        case 'lastActive': return new Date(b.lastActive).getTime() - new Date(a.lastActive).getTime();
        case 'performance': return b.performance.improvement - a.performance.improvement;
        default: return 0;
      }
    });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800';
      case 'inactive': return 'bg-gray-100 text-gray-800';
      case 'suspended': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getRatingColor = (rating: number) => {
    if (rating >= 1400) return 'text-purple-600 font-bold';
    if (rating >= 1200) return 'text-blue-600 font-semibold';
    if (rating >= 1000) return 'text-green-600';
    return 'text-orange-600';
  };

  const handleSelectStudent = (studentId: string) => {
    if (selectedStudents.includes(studentId)) {
      setSelectedStudents(selectedStudents.filter(id => id !== studentId));
    } else {
      setSelectedStudents([...selectedStudents, studentId]);
    }
  };

  const handleSelectAll = () => {
    if (selectedStudents.length === filteredStudents.length) {
      setSelectedStudents([]);
    } else {
      setSelectedStudents(filteredStudents.map(s => s.id));
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
        <div>
          <h2 className="text-xl font-semibold text-gray-900">Student Management</h2>
          <p className="text-gray-600">{filteredStudents.length} students found</p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative">
            <input
              type="text"
              placeholder="Search students..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
            />
            <svg className="w-5 h-5 text-gray-400 absolute left-3 top-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>

          <select
            value={filterClass}
            onChange={(e) => setFilterClass(e.target.value)}
            className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
          >
            {classes.map(cls => (
              <option key={cls} value={cls}>
                {cls === 'all' ? 'All Classes' : `Class ${cls}`}
              </option>
            ))}
          </select>

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as any)}
            className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="suspended">Suspended</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="name">Sort by Name</option>
            <option value="rating">Sort by Rating</option>
            <option value="lastActive">Sort by Activity</option>
            <option value="performance">Sort by Performance</option>
          </select>
        </div>
      </div>

      {/* Bulk Actions */}
      {selectedStudents.length > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <span className="text-blue-900 font-medium">{selectedStudents.length} student(s) selected</span>
              <button
                onClick={() => setSelectedStudents([])}
                className="text-blue-600 hover:text-blue-800 text-sm"
              >
                Clear selection
              </button>
            </div>
            <div className="flex items-center space-x-2">
              <button className="px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700">
                Send Message
              </button>
              <button className="px-3 py-1 bg-green-600 text-white rounded text-sm hover:bg-green-700">
                Add to Class
              </button>
              <button className="px-3 py-1 bg-orange-600 text-white rounded text-sm hover:bg-orange-700">
                Export Data
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Students Table */}
      <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
        <div className="px-6 py-4 border-b bg-gray-50">
          <div className="flex items-center">
            <input
              type="checkbox"
              checked={selectedStudents.length === filteredStudents.length && filteredStudents.length > 0}
              onChange={handleSelectAll}
              className="mr-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
            />
            <div className="grid grid-cols-12 gap-4 flex-1 text-sm font-medium text-gray-700">
              <div className="col-span-3">Student</div>
              <div className="col-span-2">Class & Grade</div>
              <div className="col-span-2">Performance</div>
              <div className="col-span-2">Activity</div>
              <div className="col-span-2">Progress</div>
              <div className="col-span-1">Status</div>
            </div>
          </div>
        </div>

        <div className="divide-y">
          {filteredStudents.map((student) => (
            <div
              key={student.id}
              className="px-6 py-4 hover:bg-gray-50 cursor-pointer transition-colors"
              onClick={() => setSelectedStudent(student.id)}
            >
              <div className="flex items-center">
                <input
                  type="checkbox"
                  checked={selectedStudents.includes(student.id)}
                  onChange={(e) => {
                    e.stopPropagation();
                    handleSelectStudent(student.id);
                  }}
                  className="mr-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <div className="grid grid-cols-12 gap-4 flex-1 items-center">
                  <div className="col-span-3">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
                        <span className="text-sm font-medium text-gray-600">
                          {student.name.split(' ').map(n => n[0]).join('')}
                        </span>
                      </div>
                      <div>
                        <h4 className="font-medium text-gray-900">{student.name}</h4>
                        <p className="text-sm text-gray-600">{student.email}</p>
                      </div>
                    </div>
                  </div>
                  <div className="col-span-2">
                    <p className="text-sm font-medium">Class {student.class}</p>
                    <p className="text-xs text-gray-600">{student.grade} Grade</p>
                  </div>
                  <div className="col-span-2">
                    <p className={`text-sm font-medium ${getRatingColor(student.rating)}`}>
                      {student.rating} rating
                    </p>
                    <p className="text-xs text-gray-600">
                      {student.winRate}% win rate • {student.gamesPlayed} games
                    </p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-sm text-gray-900">{student.lastActive}</p>
                    <p className="text-xs text-gray-600">
                      {student.performance.accuracy}% accuracy
                    </p>
                  </div>
                  <div className="col-span-2">
                    <div className="flex items-center space-x-2">
                      <div className="flex-1">
                        <div className="text-xs text-gray-600 mb-1">
                          +{student.performance.improvement} points
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div
                            className="bg-green-500 h-2 rounded-full"
                            style={{ width: `${Math.min((student.performance.improvement / 300) * 100, 100)}%` }}
                          ></div>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="col-span-1">
                    <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(student.status)}`}>
                      {student.status.charAt(0).toUpperCase() + student.status.slice(1)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Student Details Modal */}
      {selectedStudent && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            {(() => {
              const student = students.find(s => s.id === selectedStudent);
              if (!student) return null;

              return (
                <>
                  <div className="p-6 border-b">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center">
                          <span className="text-lg font-medium text-gray-600">
                            {student.name.split(' ').map(n => n[0]).join('')}
                          </span>
                        </div>
                        <div>
                          <h3 className="text-xl font-semibold text-gray-900">{student.name}</h3>
                          <p className="text-gray-600">{student.email} • Class {student.class}</p>
                        </div>
                      </div>
                      <button
                        onClick={() => setSelectedStudent(null)}
                        className="text-gray-400 hover:text-gray-600"
                      >
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  </div>

                  <div className="p-6 space-y-6">
                    {/* Performance Overview */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <div className="bg-blue-50 rounded-lg p-4">
                        <h4 className="font-medium text-blue-900 mb-2">Chess Rating</h4>
                        <p className="text-2xl font-bold text-blue-600">{student.rating}</p>
                        <p className="text-sm text-blue-700">+{student.performance.improvement} improvement</p>
                      </div>
                      <div className="bg-green-50 rounded-lg p-4">
                        <h4 className="font-medium text-green-900 mb-2">Games Played</h4>
                        <p className="text-2xl font-bold text-green-600">{student.gamesPlayed}</p>
                        <p className="text-sm text-green-700">{student.winRate}% win rate</p>
                      </div>
                      <div className="bg-purple-50 rounded-lg p-4">
                        <h4 className="font-medium text-purple-900 mb-2">Accuracy</h4>
                        <p className="text-2xl font-bold text-purple-600">{student.performance.accuracy}%</p>
                        <p className="text-sm text-purple-700">Average move accuracy</p>
                      </div>
                    </div>

                    {/* Strengths and Weaknesses */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <h4 className="font-medium text-gray-900 mb-3">Strengths</h4>
                        <div className="space-y-2">
                          {student.performance.strengths.map((strength, index) => (
                            <div key={index} className="bg-green-50 text-green-800 px-3 py-2 rounded-md text-sm">
                              ✓ {strength}
                            </div>
                          ))}
                        </div>
                      </div>
                      <div>
                        <h4 className="font-medium text-gray-900 mb-3">Areas for Improvement</h4>
                        <div className="space-y-2">
                          {student.performance.weaknesses.map((weakness, index) => (
                            <div key={index} className="bg-orange-50 text-orange-800 px-3 py-2 rounded-md text-sm">
                              ! {weakness}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Parent Information */}
                    <div className="border-t pt-6">
                      <h4 className="font-medium text-gray-900 mb-3">Parent/Guardian Information</h4>
                      <div className="bg-gray-50 rounded-lg p-4">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div>
                            <p className="text-sm text-gray-600">Name</p>
                            <p className="font-medium">{student.parent.name}</p>
                          </div>
                          <div>
                            <p className="text-sm text-gray-600">Email</p>
                            <p className="font-medium">{student.parent.email}</p>
                          </div>
                          <div>
                            <p className="text-sm text-gray-600">Phone</p>
                            <p className="font-medium">{student.parent.phone}</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex space-x-3">
                      <button className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">
                        Send Message
                      </button>
                      <button className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700">
                        View Progress Report
                      </button>
                      <button className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50">
                        Edit Profile
                      </button>
                    </div>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
}