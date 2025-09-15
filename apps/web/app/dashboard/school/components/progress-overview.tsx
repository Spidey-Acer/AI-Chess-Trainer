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

interface ProgressOverviewProps {
  schoolData: SchoolData;
}

export function ProgressOverview({ schoolData }: ProgressOverviewProps) {
  const [timeRange, setTimeRange] = useState<'week' | 'month' | 'quarter'>('month');

  // Mock analytics data - in production this would come from your analytics system
  const analyticsData = {
    engagement: {
      activeStudents: Math.floor(schoolData.organization.students * 0.85),
      averageSessionTime: 24,
      dailyLogins: Math.floor(schoolData.organization.students * 0.65),
      weeklyProgress: [
        { day: 'Mon', sessions: 156, avgTime: 22 },
        { day: 'Tue', sessions: 189, avgTime: 26 },
        { day: 'Wed', sessions: 167, avgTime: 24 },
        { day: 'Thu', sessions: 203, avgTime: 28 },
        { day: 'Fri', sessions: 178, avgTime: 23 },
        { day: 'Sat', sessions: 89, avgTime: 31 },
        { day: 'Sun', sessions: 67, avgTime: 29 },
      ],
    },
    performance: {
      averageRating: 1247,
      ratingImprovement: '+87',
      problemsSolved: 15678,
      accuracy: 78.5,
      topPerformers: [
        { name: 'Sarah Johnson', class: '5A', rating: 1456, improvement: '+123' },
        { name: 'Mike Chen', class: '4B', rating: 1398, improvement: '+156' },
        { name: 'Emma Davis', class: '5A', rating: 1342, improvement: '+98' },
        { name: 'Alex Rivera', class: '6C', rating: 1289, improvement: '+134' },
        { name: 'Maya Patel', class: '4A', rating: 1267, improvement: '+89' },
      ],
    },
    classes: [
      { id: '5A', name: 'Class 5A', teacher: 'Mrs. Anderson', students: 24, avgRating: 1289, engagement: 92 },
      { id: '4B', name: 'Class 4B', teacher: 'Mr. Thompson', students: 22, avgRating: 1156, engagement: 88 },
      { id: '6C', name: 'Class 6C', teacher: 'Ms. Rodriguez', students: 26, avgRating: 1345, engagement: 94 },
      { id: '4A', name: 'Class 4A', teacher: 'Mr. Wilson', students: 20, avgRating: 1098, engagement: 85 },
      { id: '5B', name: 'Class 5B', teacher: 'Mrs. Foster', students: 23, avgRating: 1234, engagement: 90 },
    ],
    recent: [
      { type: 'achievement', student: 'Sarah Johnson', description: 'Reached 1400+ rating', time: '2 hours ago' },
      { type: 'milestone', student: 'Mike Chen', description: 'Completed 100 tactical puzzles', time: '4 hours ago' },
      { type: 'improvement', student: 'Emma Davis', description: 'Rating improved by 50 points', time: '6 hours ago' },
      { type: 'assignment', teacher: 'Mrs. Anderson', description: 'Created new assignment: Endgame Basics', time: '1 day ago' },
      { type: 'tournament', student: 'Alex Rivera', description: 'Won school chess tournament', time: '2 days ago' },
    ],
  };

  const getEngagementColor = (engagement: number) => {
    if (engagement >= 90) return 'text-green-600 bg-green-50';
    if (engagement >= 80) return 'text-yellow-600 bg-yellow-50';
    return 'text-red-600 bg-red-50';
  };

  const getActivityIcon = (type: string) => {
    const icons = {
      achievement: '🏆',
      milestone: '🎯',
      improvement: '📈',
      assignment: '📚',
      tournament: '👑',
    };
    return icons[type as keyof typeof icons] || '📝';
  };

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-blue-100 text-blue-600 mr-4">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" />
              </svg>
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{analyticsData.engagement.activeStudents}</p>
              <p className="text-gray-600">Active Students</p>
              <p className="text-sm text-green-600">
                {Math.round((analyticsData.engagement.activeStudents / schoolData.organization.students) * 100)}% of total
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border p-6">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-green-100 text-green-600 mr-4">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
              </svg>
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{analyticsData.performance.averageRating}</p>
              <p className="text-gray-600">Average Rating</p>
              <p className="text-sm text-green-600">{analyticsData.performance.ratingImprovement} this month</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border p-6">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-purple-100 text-purple-600 mr-4">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{analyticsData.engagement.averageSessionTime}m</p>
              <p className="text-gray-600">Avg. Session</p>
              <p className="text-sm text-blue-600">+3m from last month</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border p-6">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-orange-100 text-orange-600 mr-4">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
              </svg>
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{analyticsData.performance.accuracy}%</p>
              <p className="text-gray-600">Accuracy Rate</p>
              <p className="text-sm text-green-600">+2.3% improvement</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Weekly Activity Chart */}
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium text-gray-900">Weekly Activity</h3>
            <select
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value as any)}
              className="border border-gray-300 rounded px-3 py-1 text-sm focus:ring-1 focus:ring-blue-500"
            >
              <option value="week">This Week</option>
              <option value="month">This Month</option>
              <option value="quarter">This Quarter</option>
            </select>
          </div>

          <div className="space-y-3">
            {analyticsData.engagement.weeklyProgress.map((day, index) => (
              <div key={index} className="flex items-center space-x-3">
                <div className="w-12 text-sm text-gray-600">{day.day}</div>
                <div className="flex-1">
                  <div className="flex items-center justify-between text-sm mb-1">
                    <span>{day.sessions} sessions</span>
                    <span className="text-gray-500">{day.avgTime}m avg</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-blue-500 h-2 rounded-full"
                      style={{ width: `${(day.sessions / 250) * 100}%` }}
                    ></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Top Performers */}
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Top Performers</h3>
          <div className="space-y-3">
            {analyticsData.performance.topPerformers.map((student, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center space-x-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                    index === 0 ? 'bg-yellow-100 text-yellow-800' :
                    index === 1 ? 'bg-gray-100 text-gray-800' :
                    index === 2 ? 'bg-orange-100 text-orange-800' :
                    'bg-blue-100 text-blue-800'
                  }`}>
                    {index + 1}
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{student.name}</p>
                    <p className="text-sm text-gray-600">{student.class}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-bold text-gray-900">{student.rating}</p>
                  <p className="text-sm text-green-600">{student.improvement}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Class Performance */}
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Class Performance</h3>
          <div className="space-y-3">
            {analyticsData.classes.map((classData, index) => (
              <div key={index} className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <h4 className="font-medium text-gray-900">{classData.name}</h4>
                    <p className="text-sm text-gray-600">{classData.teacher} • {classData.students} students</p>
                  </div>
                  <div className={`px-2 py-1 rounded text-xs font-medium ${getEngagementColor(classData.engagement)}`}>
                    {classData.engagement}% engaged
                  </div>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Average Rating: <span className="font-medium text-gray-900">{classData.avgRating}</span></span>
                  <div className="w-24 bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-green-500 h-2 rounded-full"
                      style={{ width: `${classData.engagement}%` }}
                    ></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Recent Activity</h3>
          <div className="space-y-3">
            {analyticsData.recent.map((activity, index) => (
              <div key={index} className="flex items-start space-x-3 p-3 hover:bg-gray-50 rounded-lg transition-colors">
                <div className="text-xl">{getActivityIcon(activity.type)}</div>
                <div className="flex-1">
                  <p className="text-sm text-gray-900">
                    <span className="font-medium">{activity.student || activity.teacher}</span>{' '}
                    {activity.description}
                  </p>
                  <p className="text-xs text-gray-500">{activity.time}</p>
                </div>
              </div>
            ))}
          </div>
          <button className="w-full mt-4 px-4 py-2 text-sm text-blue-600 border border-blue-600 rounded hover:bg-blue-50 transition-colors">
            View All Activity
          </button>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Quick Actions</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <button className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors text-left">
            <div className="text-2xl mb-2">📊</div>
            <h4 className="font-medium text-gray-900">Generate Report</h4>
            <p className="text-sm text-gray-600">Create monthly progress report</p>
          </button>
          <button className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors text-left">
            <div className="text-2xl mb-2">📚</div>
            <h4 className="font-medium text-gray-900">New Assignment</h4>
            <p className="text-sm text-gray-600">Create assignment for all classes</p>
          </button>
          <button className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors text-left">
            <div className="text-2xl mb-2">👥</div>
            <h4 className="font-medium text-gray-900">Bulk Import</h4>
            <p className="text-sm text-gray-600">Import students from CSV</p>
          </button>
          <button className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors text-left">
            <div className="text-2xl mb-2">🏆</div>
            <h4 className="font-medium text-gray-900">Tournament</h4>
            <p className="text-sm text-gray-600">Organize school tournament</p>
          </button>
        </div>
      </div>
    </div>
  );
}