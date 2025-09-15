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

interface ClassManagementProps {
  schoolData: SchoolData;
}

interface ClassData {
  id: string;
  name: string;
  description: string;
  teacher: {
    id: string;
    name: string;
    email: string;
  };
  students: Array<{
    id: string;
    name: string;
    email: string;
    rating: number;
    lastActive: string;
    status: 'active' | 'inactive';
  }>;
  schedule: {
    days: string[];
    startTime: string;
    endTime: string;
    timezone: string;
  };
  settings: {
    maxStudents: number;
    allowSelfEnroll: boolean;
    requireApproval: boolean;
    isPublic: boolean;
  };
  statistics: {
    totalSessions: number;
    averageRating: number;
    completionRate: number;
    lastActivity: string;
  };
}

export function ClassManagement({ schoolData }: ClassManagementProps) {
  const [selectedView, setSelectedView] = useState<'grid' | 'list'>('grid');
  const [showCreateClass, setShowCreateClass] = useState(false);
  const [selectedClass, setSelectedClass] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'inactive'>('all');

  // Mock class data - in production this would come from your database
  const classes: ClassData[] = [
    {
      id: 'class_001',
      name: 'Chess Beginners 5A',
      description: 'Introduction to chess for 5th grade students. Learn basic rules, opening principles, and simple tactics.',
      teacher: {
        id: 'teacher_001',
        name: 'Mrs. Sarah Anderson',
        email: 'sarah.anderson@school.edu',
      },
      students: [
        { id: 'student_001', name: 'Emma Johnson', email: 'emma.j@student.edu', rating: 1156, lastActive: '2 hours ago', status: 'active' },
        { id: 'student_002', name: 'Michael Chen', email: 'michael.c@student.edu', rating: 1203, lastActive: '1 day ago', status: 'active' },
        { id: 'student_003', name: 'Sofia Rodriguez', email: 'sofia.r@student.edu', rating: 1089, lastActive: '3 days ago', status: 'inactive' },
        { id: 'student_004', name: 'James Wilson', email: 'james.w@student.edu', rating: 1178, lastActive: '1 hour ago', status: 'active' },
      ],
      schedule: {
        days: ['Monday', 'Wednesday', 'Friday'],
        startTime: '10:00',
        endTime: '11:00',
        timezone: 'EST',
      },
      settings: {
        maxStudents: 25,
        allowSelfEnroll: false,
        requireApproval: true,
        isPublic: false,
      },
      statistics: {
        totalSessions: 48,
        averageRating: 1157,
        completionRate: 87,
        lastActivity: '2 hours ago',
      },
    },
    {
      id: 'class_002',
      name: 'Advanced Chess 6C',
      description: 'Advanced tactics and strategy for experienced players. Focus on complex positions and tournament preparation.',
      teacher: {
        id: 'teacher_002',
        name: 'Mr. David Thompson',
        email: 'david.thompson@school.edu',
      },
      students: [
        { id: 'student_005', name: 'Alex Rivera', email: 'alex.r@student.edu', rating: 1445, lastActive: '30 minutes ago', status: 'active' },
        { id: 'student_006', name: 'Maya Patel', email: 'maya.p@student.edu', rating: 1398, lastActive: '4 hours ago', status: 'active' },
        { id: 'student_007', name: 'Noah Brown', email: 'noah.b@student.edu', rating: 1356, lastActive: '1 day ago', status: 'active' },
      ],
      schedule: {
        days: ['Tuesday', 'Thursday'],
        startTime: '14:00',
        endTime: '15:30',
        timezone: 'EST',
      },
      settings: {
        maxStudents: 15,
        allowSelfEnroll: false,
        requireApproval: true,
        isPublic: false,
      },
      statistics: {
        totalSessions: 32,
        averageRating: 1400,
        completionRate: 95,
        lastActivity: '30 minutes ago',
      },
    },
    {
      id: 'class_003',
      name: 'Chess Club 4B',
      description: 'After-school chess club for 4th grade students. Fun, engaging activities with basic chess instruction.',
      teacher: {
        id: 'teacher_003',
        name: 'Ms. Jennifer Rodriguez',
        email: 'jennifer.rodriguez@school.edu',
      },
      students: [
        { id: 'student_008', name: 'Olivia Davis', email: 'olivia.d@student.edu', rating: 1067, lastActive: '5 hours ago', status: 'active' },
        { id: 'student_009', name: 'Ethan Miller', email: 'ethan.m@student.edu', rating: 1123, lastActive: '2 days ago', status: 'inactive' },
        { id: 'student_010', name: 'Isabella Garcia', email: 'isabella.g@student.edu', rating: 1045, lastActive: '1 hour ago', status: 'active' },
      ],
      schedule: {
        days: ['Monday', 'Wednesday'],
        startTime: '15:30',
        endTime: '16:30',
        timezone: 'EST',
      },
      settings: {
        maxStudents: 20,
        allowSelfEnroll: true,
        requireApproval: false,
        isPublic: true,
      },
      statistics: {
        totalSessions: 28,
        averageRating: 1078,
        completionRate: 78,
        lastActivity: '1 hour ago',
      },
    },
  ];

  const filteredClasses = classes.filter(classData => {
    if (filterStatus === 'all') return true;
    const hasActiveStudents = classData.students.some(s => s.status === 'active');
    return filterStatus === 'active' ? hasActiveStudents : !hasActiveStudents;
  });

  const getStatusColor = (status: string) => {
    return status === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800';
  };

  const getRatingColor = (rating: number) => {
    if (rating >= 1400) return 'text-purple-600';
    if (rating >= 1200) return 'text-blue-600';
    if (rating >= 1000) return 'text-green-600';
    return 'text-orange-600';
  };

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0">
        <div>
          <h2 className="text-xl font-semibold text-gray-900">Class Management</h2>
          <p className="text-gray-600">Manage classes, students, and schedules</p>
        </div>

        <div className="flex items-center space-x-3">
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as any)}
            className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="all">All Classes</option>
            <option value="active">Active Classes</option>
            <option value="inactive">Inactive Classes</option>
          </select>

          <div className="flex border border-gray-300 rounded-md">
            <button
              onClick={() => setSelectedView('grid')}
              className={`px-3 py-2 text-sm ${
                selectedView === 'grid'
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              Grid
            </button>
            <button
              onClick={() => setSelectedView('list')}
              className={`px-3 py-2 text-sm ${
                selectedView === 'list'
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              List
            </button>
          </div>

          <button
            onClick={() => setShowCreateClass(true)}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
          >
            + New Class
          </button>
        </div>
      </div>

      {/* Classes Display */}
      {selectedView === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredClasses.map((classData) => (
            <div
              key={classData.id}
              className="bg-white rounded-lg shadow-sm border hover:shadow-md transition-shadow cursor-pointer"
              onClick={() => setSelectedClass(classData.id)}
            >
              <div className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-medium text-gray-900 mb-1">{classData.name}</h3>
                    <p className="text-sm text-gray-600">{classData.teacher.name}</p>
                  </div>
                  <div className={`px-2 py-1 rounded text-xs font-medium ${
                    classData.students.some(s => s.status === 'active')
                      ? 'bg-green-100 text-green-800'
                      : 'bg-gray-100 text-gray-800'
                  }`}>
                    {classData.students.some(s => s.status === 'active') ? 'Active' : 'Inactive'}
                  </div>
                </div>

                <p className="text-sm text-gray-700 mb-4 line-clamp-2">{classData.description}</p>

                <div className="space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Students:</span>
                    <span className="font-medium">{classData.students.length}/{classData.settings.maxStudents}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Avg. Rating:</span>
                    <span className={`font-medium ${getRatingColor(classData.statistics.averageRating)}`}>
                      {classData.statistics.averageRating}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Completion:</span>
                    <span className="font-medium">{classData.statistics.completionRate}%</span>
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t">
                  <div className="flex items-center justify-between text-xs text-gray-500">
                    <span>Last activity: {classData.statistics.lastActivity}</span>
                    <span>{classData.schedule.days.length} days/week</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
          <div className="px-6 py-4 border-b bg-gray-50">
            <div className="grid grid-cols-12 gap-4 text-sm font-medium text-gray-700">
              <div className="col-span-3">Class Name</div>
              <div className="col-span-2">Teacher</div>
              <div className="col-span-2">Students</div>
              <div className="col-span-2">Schedule</div>
              <div className="col-span-2">Performance</div>
              <div className="col-span-1">Status</div>
            </div>
          </div>

          <div className="divide-y">
            {filteredClasses.map((classData) => (
              <div
                key={classData.id}
                className="px-6 py-4 hover:bg-gray-50 cursor-pointer transition-colors"
                onClick={() => setSelectedClass(classData.id)}
              >
                <div className="grid grid-cols-12 gap-4 items-center">
                  <div className="col-span-3">
                    <h4 className="font-medium text-gray-900">{classData.name}</h4>
                    <p className="text-sm text-gray-600 truncate">{classData.description}</p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-sm text-gray-900">{classData.teacher.name}</p>
                    <p className="text-xs text-gray-600">{classData.teacher.email}</p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-sm font-medium">{classData.students.length}/{classData.settings.maxStudents}</p>
                    <p className="text-xs text-gray-600">
                      {classData.students.filter(s => s.status === 'active').length} active
                    </p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-sm">{classData.schedule.days.join(', ')}</p>
                    <p className="text-xs text-gray-600">
                      {classData.schedule.startTime} - {classData.schedule.endTime}
                    </p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-sm font-medium">Avg: {classData.statistics.averageRating}</p>
                    <p className="text-xs text-gray-600">{classData.statistics.completionRate}% completion</p>
                  </div>
                  <div className="col-span-1">
                    <span className={`px-2 py-1 rounded text-xs font-medium ${
                      classData.students.some(s => s.status === 'active')
                        ? 'bg-green-100 text-green-800'
                        : 'bg-gray-100 text-gray-800'
                    }`}>
                      {classData.students.some(s => s.status === 'active') ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Class Details Modal */}
      {selectedClass && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-semibold text-gray-900">
                  {classes.find(c => c.id === selectedClass)?.name}
                </h3>
                <button
                  onClick={() => setSelectedClass(null)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            <div className="p-6">
              {/* Class details content would go here */}
              <p className="text-gray-600">
                Detailed class management interface with student roster, assignments, and analytics would be implemented here.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Create Class Modal */}
      {showCreateClass && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full">
            <div className="p-6 border-b">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-semibold text-gray-900">Create New Class</h3>
                <button
                  onClick={() => setShowCreateClass(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            <div className="p-6">
              {/* Create class form would go here */}
              <p className="text-gray-600">
                Class creation form with name, description, schedule, and settings would be implemented here.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}