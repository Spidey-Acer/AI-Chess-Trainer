'use client';

import React, { useState } from 'react';
import { ClassManagement } from './components/class-management';
import { StudentManagement } from './components/student-management';
import { TeacherDashboard } from './components/teacher-dashboard';
import { SchoolSettings } from './components/school-settings';
import { AssignmentCenter } from './components/assignment-center';
import { ProgressOverview } from './components/progress-overview';
import { BulkOperations } from './components/bulk-operations';

type SchoolTab = 'overview' | 'classes' | 'students' | 'assignments' | 'teachers' | 'settings' | 'bulk';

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

export default function SchoolManagementPage() {
  const [activeTab, setActiveTab] = useState<SchoolTab>('overview');

  // Mock school data - in production this would come from your database
  const schoolData: SchoolData = {
    organization: {
      id: 'school_001',
      name: 'Lincoln Elementary School',
      type: 'school',
      students: 245,
      teachers: 18,
      classes: 12,
    },
    userRole: 'admin',
    permissions: ['manage_classes', 'manage_students', 'view_analytics', 'manage_assignments'],
  };

  const tabs = [
    { id: 'overview', label: 'Overview', icon: '📊', permission: 'view_analytics' },
    { id: 'classes', label: 'Classes', icon: '🏫', permission: 'manage_classes' },
    { id: 'students', label: 'Students', icon: '👥', permission: 'manage_students' },
    { id: 'assignments', label: 'Assignments', icon: '📚', permission: 'manage_assignments' },
    { id: 'teachers', label: 'Teachers', icon: '👨‍🏫', permission: 'manage_teachers' },
    { id: 'bulk', label: 'Bulk Operations', icon: '⚡', permission: 'bulk_operations' },
    { id: 'settings', label: 'Settings', icon: '⚙️', permission: 'manage_settings' },
  ];

  const visibleTabs = tabs.filter(tab =>
    !tab.permission || schoolData.permissions.includes(tab.permission)
  );

  const getTabColor = (tabId: string) => {
    const colors = {
      overview: 'text-blue-600 bg-blue-50 border-blue-500',
      classes: 'text-green-600 bg-green-50 border-green-500',
      students: 'text-purple-600 bg-purple-50 border-purple-500',
      assignments: 'text-orange-600 bg-orange-50 border-orange-500',
      teachers: 'text-teal-600 bg-teal-50 border-teal-500',
      bulk: 'text-red-600 bg-red-50 border-red-500',
      settings: 'text-gray-600 bg-gray-50 border-gray-500',
    };
    return colors[tabId as keyof typeof colors] || 'text-gray-600 bg-gray-50 border-gray-500';
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{schoolData.organization.name}</h1>
              <div className="flex items-center space-x-4 text-sm text-gray-600 mt-1">
                <span>🏫 {schoolData.organization.type.charAt(0).toUpperCase() + schoolData.organization.type.slice(1)}</span>
                <span>👥 {schoolData.organization.students} Students</span>
                <span>👨‍🏫 {schoolData.organization.teachers} Teachers</span>
                <span>📚 {schoolData.organization.classes} Classes</span>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <div className={`px-3 py-1 rounded-full text-sm font-medium ${
                schoolData.userRole === 'super_admin' ? 'bg-red-100 text-red-800' :
                schoolData.userRole === 'admin' ? 'bg-blue-100 text-blue-800' :
                'bg-green-100 text-green-800'
              }`}>
                {schoolData.userRole === 'super_admin' ? '🔑 Super Admin' :
                 schoolData.userRole === 'admin' ? '👑 Admin' : '👨‍🏫 Teacher'}
              </div>
              <button className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors">
                Quick Actions
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex space-x-1 overflow-x-auto">
            {visibleTabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as SchoolTab)}
                className={`flex items-center space-x-2 px-4 py-3 border-b-2 font-medium text-sm transition-colors whitespace-nowrap ${
                  activeTab === tab.id
                    ? getTabColor(tab.id)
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
        {activeTab === 'overview' && (
          <ProgressOverview schoolData={schoolData} />
        )}

        {activeTab === 'classes' && (
          <ClassManagement schoolData={schoolData} />
        )}

        {activeTab === 'students' && (
          <StudentManagement schoolData={schoolData} />
        )}

        {activeTab === 'assignments' && (
          <AssignmentCenter schoolData={schoolData} />
        )}

        {activeTab === 'teachers' && (
          <TeacherDashboard schoolData={schoolData} />
        )}

        {activeTab === 'bulk' && (
          <BulkOperations schoolData={schoolData} />
        )}

        {activeTab === 'settings' && (
          <SchoolSettings schoolData={schoolData} />
        )}
      </div>
    </div>
  );
}