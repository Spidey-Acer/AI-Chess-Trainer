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

interface TeacherDashboardProps {
  schoolData: SchoolData;
}

interface Teacher {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  department: string;
  position: string;
  joinDate: string;
  status: 'active' | 'inactive' | 'on_leave';
  specializations: string[];
  classes: Array<{
    id: string;
    name: string;
    students: number;
    schedule: string;
  }>;
  stats: {
    totalStudents: number;
    activeClasses: number;
    assignmentsCreated: number;
    averageClassRating: number;
    totalSessionsHours: number;
  };
  performance: {
    studentSatisfaction: number;
    classEngagement: number;
    assignmentCompletion: number;
    responseTime: number;
  };
  contact: {
    phone?: string;
    officeHours: string;
    preferredContact: 'email' | 'phone' | 'teams';
  };
  qualifications: Array<{
    type: 'certification' | 'degree' | 'training';
    title: string;
    institution: string;
    year: string;
  }>;
}

export function TeacherDashboard({ schoolData }: TeacherDashboardProps) {
  const [selectedView, setSelectedView] = useState<'grid' | 'list'>('grid');
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'inactive' | 'on_leave'>('all');
  const [selectedTeacher, setSelectedTeacher] = useState<string | null>(null);
  const [showAddTeacher, setShowAddTeacher] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const teachers: Teacher[] = [
    {
      id: 'teacher_001',
      name: 'Mrs. Sarah Anderson',
      email: 'sarah.anderson@school.edu',
      avatar: '',
      department: 'Elementary Education',
      position: 'Chess Instructor',
      joinDate: '2020-08-15',
      status: 'active',
      specializations: ['Beginner Chess', 'Tactical Training', 'Youth Development'],
      classes: [
        { id: 'class_001', name: 'Chess Beginners 5A', students: 24, schedule: 'MWF 10:00-11:00' },
        { id: 'class_003', name: 'Chess Club 4B', students: 20, schedule: 'MW 15:30-16:30' },
      ],
      stats: {
        totalStudents: 44,
        activeClasses: 2,
        assignmentsCreated: 15,
        averageClassRating: 4.7,
        totalSessionsHours: 156,
      },
      performance: {
        studentSatisfaction: 92,
        classEngagement: 89,
        assignmentCompletion: 85,
        responseTime: 2.3,
      },
      contact: {
        phone: '+1 (555) 123-4567',
        officeHours: 'Mon-Wed 14:00-16:00',
        preferredContact: 'email',
      },
      qualifications: [
        { type: 'certification', title: 'Chess Teaching Certification', institution: 'US Chess Federation', year: '2019' },
        { type: 'degree', title: 'Bachelor of Education', institution: 'State University', year: '2018' },
        { type: 'training', title: 'Youth Chess Development Program', institution: 'Chess.com Academy', year: '2020' },
      ],
    },
    {
      id: 'teacher_002',
      name: 'Mr. David Thompson',
      email: 'david.thompson@school.edu',
      avatar: '',
      department: 'Advanced Programs',
      position: 'Senior Chess Instructor',
      joinDate: '2018-01-10',
      status: 'active',
      specializations: ['Advanced Strategy', 'Tournament Preparation', 'Game Analysis'],
      classes: [
        { id: 'class_002', name: 'Advanced Chess 6C', students: 23, schedule: 'TTh 14:00-15:30' },
      ],
      stats: {
        totalStudents: 23,
        activeClasses: 1,
        assignmentsCreated: 32,
        averageClassRating: 4.9,
        totalSessionsHours: 234,
      },
      performance: {
        studentSatisfaction: 96,
        classEngagement: 94,
        assignmentCompletion: 91,
        responseTime: 1.8,
      },
      contact: {
        phone: '+1 (555) 234-5678',
        officeHours: 'Tue-Thu 13:00-15:00',
        preferredContact: 'email',
      },
      qualifications: [
        { type: 'certification', title: 'FIDE Chess Instructor', institution: 'FIDE', year: '2017' },
        { type: 'degree', title: 'Master of Sports Science', institution: 'Regional University', year: '2016' },
        { type: 'certification', title: 'National Master Title', institution: 'US Chess Federation', year: '2015' },
      ],
    },
    {
      id: 'teacher_003',
      name: 'Ms. Jennifer Rodriguez',
      email: 'jennifer.rodriguez@school.edu',
      avatar: '',
      department: 'After School Programs',
      position: 'Chess Club Coordinator',
      joinDate: '2021-09-01',
      status: 'active',
      specializations: ['Chess Club Management', 'Event Organization', 'Parent Communication'],
      classes: [
        { id: 'class_004', name: 'After School Chess', students: 18, schedule: 'Daily 15:00-16:00' },
      ],
      stats: {
        totalStudents: 18,
        activeClasses: 1,
        assignmentsCreated: 8,
        averageClassRating: 4.5,
        totalSessionsHours: 98,
      },
      performance: {
        studentSatisfaction: 88,
        classEngagement: 86,
        assignmentCompletion: 79,
        responseTime: 3.1,
      },
      contact: {
        officeHours: 'Mon-Fri 14:00-15:00',
        preferredContact: 'email',
      },
      qualifications: [
        { type: 'certification', title: 'Youth Program Management', institution: 'Education Alliance', year: '2021' },
        { type: 'degree', title: 'Bachelor of Recreation', institution: 'Community College', year: '2020' },
      ],
    },
    {
      id: 'teacher_004',
      name: 'Dr. Michael Foster',
      email: 'michael.foster@school.edu',
      avatar: '',
      department: 'Research & Development',
      position: 'Chess Curriculum Developer',
      joinDate: '2019-03-20',
      status: 'on_leave',
      specializations: ['Curriculum Design', 'Educational Research', 'Assessment Development'],
      classes: [],
      stats: {
        totalStudents: 0,
        activeClasses: 0,
        assignmentsCreated: 45,
        averageClassRating: 4.8,
        totalSessionsHours: 189,
      },
      performance: {
        studentSatisfaction: 94,
        classEngagement: 92,
        assignmentCompletion: 88,
        responseTime: 2.1,
      },
      contact: {
        officeHours: 'Currently on sabbatical',
        preferredContact: 'email',
      },
      qualifications: [
        { type: 'degree', title: 'PhD in Educational Psychology', institution: 'Research University', year: '2018' },
        { type: 'certification', title: 'International Chess Arbiter', institution: 'FIDE', year: '2016' },
        { type: 'certification', title: 'Curriculum Development Specialist', institution: 'Education Institute', year: '2019' },
      ],
    },
  ];

  const filteredTeachers = teachers.filter(teacher => {
    const matchesStatus = filterStatus === 'all' || teacher.status === filterStatus;
    const matchesSearch = teacher.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         teacher.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         teacher.department.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  const getStatusColor = (status: Teacher['status']) => {
    const colors = {
      active: 'bg-green-100 text-green-800',
      inactive: 'bg-red-100 text-red-800',
      on_leave: 'bg-yellow-100 text-yellow-800',
    };
    return colors[status];
  };

  const getPerformanceColor = (score: number) => {
    if (score >= 90) return 'text-green-600';
    if (score >= 80) return 'text-yellow-600';
    if (score >= 70) return 'text-orange-600';
    return 'text-red-600';
  };

  const getRatingStars = (rating: number) => {
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 >= 0.5;
    const emptyStars = 5 - fullStars - (hasHalfStar ? 1 : 0);

    return (
      <div className="flex items-center">
        {[...Array(fullStars)].map((_, i) => (
          <span key={i} className="text-yellow-400">★</span>
        ))}
        {hasHalfStar && <span className="text-yellow-400">☆</span>}
        {[...Array(emptyStars)].map((_, i) => (
          <span key={i} className="text-gray-300">★</span>
        ))}
        <span className="ml-1 text-sm text-gray-600">({rating.toFixed(1)})</span>
      </div>
    );
  };

  const formatJoinDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      year: 'numeric'
    });
  };

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
        <div>
          <h2 className="text-xl font-semibold text-gray-900">Teacher Management</h2>
          <p className="text-gray-600">Manage faculty and track teaching performance</p>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center space-y-3 sm:space-y-0 sm:space-x-3">
          <input
            type="text"
            placeholder="Search teachers..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-1 focus:ring-blue-500 focus:border-blue-500 w-64"
          />

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as any)}
            className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="on_leave">On Leave</option>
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

          {(schoolData.userRole === 'admin' || schoolData.userRole === 'super_admin') && (
            <button
              onClick={() => setShowAddTeacher(true)}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors whitespace-nowrap"
            >
              + Add Teacher
            </button>
          )}
        </div>
      </div>

      {/* Teacher Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg shadow-sm border p-4">
          <div className="flex items-center">
            <div className="p-2 bg-blue-100 rounded-lg mr-3">
              <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            <div>
              <p className="text-sm text-gray-600">Total Teachers</p>
              <p className="text-xl font-bold text-gray-900">{teachers.length}</p>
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
              <p className="text-sm text-gray-600">Active</p>
              <p className="text-xl font-bold text-gray-900">{teachers.filter(t => t.status === 'active').length}</p>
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
              <p className="text-sm text-gray-600">Avg. Satisfaction</p>
              <p className="text-xl font-bold text-gray-900">
                {Math.round(teachers.reduce((acc, t) => acc + t.performance.studentSatisfaction, 0) / teachers.length)}%
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border p-4">
          <div className="flex items-center">
            <div className="p-2 bg-orange-100 rounded-lg mr-3">
              <svg className="w-5 h-5 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <p className="text-sm text-gray-600">Total Hours</p>
              <p className="text-xl font-bold text-gray-900">
                {teachers.reduce((acc, t) => acc + t.stats.totalSessionsHours, 0)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Teachers Display */}
      {selectedView === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTeachers.map((teacher) => (
            <div
              key={teacher.id}
              className="bg-white rounded-lg shadow-sm border hover:shadow-md transition-shadow cursor-pointer"
              onClick={() => setSelectedTeacher(teacher.id)}
            >
              <div className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center">
                    <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center mr-3">
                      <span className="text-lg font-bold text-blue-600">
                        {teacher.name.split(' ').map(n => n[0]).join('')}
                      </span>
                    </div>
                    <div>
                      <h3 className="text-lg font-medium text-gray-900">{teacher.name}</h3>
                      <p className="text-sm text-gray-600">{teacher.position}</p>
                    </div>
                  </div>
                  <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(teacher.status)}`}>
                    {teacher.status.replace('_', ' ')}
                  </span>
                </div>

                <div className="space-y-3">
                  <div>
                    <p className="text-sm text-gray-600">{teacher.department}</p>
                    <p className="text-xs text-gray-500">Joined {formatJoinDate(teacher.joinDate)}</p>
                  </div>

                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Classes:</span>
                    <span className="font-medium">{teacher.stats.activeClasses}</span>
                  </div>

                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Students:</span>
                    <span className="font-medium">{teacher.stats.totalStudents}</span>
                  </div>

                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Rating:</span>
                    <div className="flex items-center">
                      {getRatingStars(teacher.stats.averageClassRating)}
                    </div>
                  </div>

                  <div className="pt-3 border-t">
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="text-center">
                        <p className={`font-medium ${getPerformanceColor(teacher.performance.studentSatisfaction)}`}>
                          {teacher.performance.studentSatisfaction}%
                        </p>
                        <p className="text-gray-500">Satisfaction</p>
                      </div>
                      <div className="text-center">
                        <p className={`font-medium ${getPerformanceColor(teacher.performance.classEngagement)}`}>
                          {teacher.performance.classEngagement}%
                        </p>
                        <p className="text-gray-500">Engagement</p>
                      </div>
                    </div>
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
              <div className="col-span-3">Teacher</div>
              <div className="col-span-2">Department</div>
              <div className="col-span-2">Classes</div>
              <div className="col-span-2">Students</div>
              <div className="col-span-2">Performance</div>
              <div className="col-span-1">Status</div>
            </div>
          </div>

          <div className="divide-y">
            {filteredTeachers.map((teacher) => (
              <div
                key={teacher.id}
                className="px-6 py-4 hover:bg-gray-50 cursor-pointer transition-colors"
                onClick={() => setSelectedTeacher(teacher.id)}
              >
                <div className="grid grid-cols-12 gap-4 items-center">
                  <div className="col-span-3">
                    <div className="flex items-center">
                      <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center mr-3">
                        <span className="text-sm font-bold text-blue-600">
                          {teacher.name.split(' ').map(n => n[0]).join('')}
                        </span>
                      </div>
                      <div>
                        <h4 className="font-medium text-gray-900">{teacher.name}</h4>
                        <p className="text-sm text-gray-600">{teacher.position}</p>
                      </div>
                    </div>
                  </div>
                  <div className="col-span-2">
                    <p className="text-sm text-gray-900">{teacher.department}</p>
                    <p className="text-xs text-gray-500">Since {formatJoinDate(teacher.joinDate)}</p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-sm font-medium">{teacher.stats.activeClasses} active</p>
                    <p className="text-xs text-gray-600">{teacher.stats.assignmentsCreated} assignments</p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-sm font-medium">{teacher.stats.totalStudents}</p>
                    <p className="text-xs text-gray-600">{teacher.stats.totalSessionsHours}h taught</p>
                  </div>
                  <div className="col-span-2">
                    <div className="text-sm">
                      {getRatingStars(teacher.stats.averageClassRating)}
                    </div>
                    <p className="text-xs text-gray-600">
                      {teacher.performance.studentSatisfaction}% satisfaction
                    </p>
                  </div>
                  <div className="col-span-1">
                    <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(teacher.status)}`}>
                      {teacher.status.replace('_', ' ')}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {filteredTeachers.length === 0 && (
        <div className="bg-white rounded-lg shadow-sm border p-8 text-center">
          <div className="text-4xl mb-4">👨‍🏫</div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No teachers found</h3>
          <p className="text-gray-600 mb-4">
            {searchQuery ? 'Try adjusting your search criteria.' : 'Get started by adding your first teacher.'}
          </p>
          {!searchQuery && (schoolData.userRole === 'admin' || schoolData.userRole === 'super_admin') && (
            <button
              onClick={() => setShowAddTeacher(true)}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
            >
              Add Teacher
            </button>
          )}
        </div>
      )}

      {/* Teacher Details Modal */}
      {selectedTeacher && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-semibold text-gray-900">
                  Teacher Profile
                </h3>
                <button
                  onClick={() => setSelectedTeacher(null)}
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
                Detailed teacher profile with performance analytics, class history, student feedback, and management tools would be implemented here.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Add Teacher Modal */}
      {showAddTeacher && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-semibold text-gray-900">Add New Teacher</h3>
                <button
                  onClick={() => setShowAddTeacher(false)}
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
                Teacher registration form with personal information, qualifications, specializations, and role assignment would be implemented here.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}