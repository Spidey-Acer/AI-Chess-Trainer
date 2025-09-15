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

interface BulkOperationsProps {
  schoolData: SchoolData;
}

interface BulkOperation {
  id: string;
  type: 'import' | 'export' | 'update' | 'delete' | 'assign';
  title: string;
  description: string;
  target: 'students' | 'teachers' | 'classes' | 'assignments' | 'grades';
  status: 'pending' | 'processing' | 'completed' | 'failed';
  progress: number;
  recordsProcessed: number;
  totalRecords: number;
  errors: Array<{
    row: number;
    field: string;
    message: string;
  }>;
  createdAt: string;
  completedAt?: string;
  createdBy: string;
}

export function BulkOperations({ schoolData }: BulkOperationsProps) {
  const [activeOperation, setActiveOperation] = useState<string | null>(null);
  const [showImportModal, setShowImportModal] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [importType, setImportType] = useState<'students' | 'teachers' | 'classes'>('students');
  const [validateOnly, setValidateOnly] = useState(false);

  const operations: BulkOperation[] = [
    {
      id: 'op_001',
      type: 'import',
      title: 'Student Data Import - Grade 5',
      description: 'Import 45 new students from CSV file with parent contact information',
      target: 'students',
      status: 'completed',
      progress: 100,
      recordsProcessed: 45,
      totalRecords: 45,
      errors: [],
      createdAt: '2024-01-15T10:30:00Z',
      completedAt: '2024-01-15T10:32:15Z',
      createdBy: 'Mrs. Sarah Anderson',
    },
    {
      id: 'op_002',
      type: 'export',
      title: 'Monthly Progress Report Export',
      description: 'Export all student progress data for monthly reporting to district',
      target: 'students',
      status: 'completed',
      progress: 100,
      recordsProcessed: 245,
      totalRecords: 245,
      errors: [],
      createdAt: '2024-01-20T14:15:00Z',
      completedAt: '2024-01-20T14:18:30Z',
      createdBy: 'Mr. David Thompson',
    },
    {
      id: 'op_003',
      type: 'update',
      title: 'Class Assignment Updates',
      description: 'Bulk update student class assignments for spring semester',
      target: 'students',
      status: 'processing',
      progress: 67,
      recordsProcessed: 164,
      totalRecords: 245,
      errors: [
        { row: 23, field: 'class_id', message: 'Class ID does not exist' },
        { row: 45, field: 'student_id', message: 'Student not found' },
      ],
      createdAt: '2024-01-25T09:00:00Z',
      createdBy: 'Admin System',
    },
    {
      id: 'op_004',
      type: 'import',
      title: 'Teacher Certification Import',
      description: 'Import teacher certification data from state database',
      target: 'teachers',
      status: 'failed',
      progress: 15,
      recordsProcessed: 3,
      totalRecords: 18,
      errors: [
        { row: 1, field: 'certification_id', message: 'Invalid certification format' },
        { row: 4, field: 'expiry_date', message: 'Date format incorrect' },
        { row: 7, field: 'teacher_id', message: 'Teacher not found in system' },
      ],
      createdAt: '2024-01-22T16:45:00Z',
      createdBy: 'Dr. Michael Foster',
    },
    {
      id: 'op_005',
      type: 'assign',
      title: 'Tactical Puzzle Assignment',
      description: 'Assign chess puzzle sets to all beginner level classes',
      target: 'assignments',
      status: 'pending',
      progress: 0,
      recordsProcessed: 0,
      totalRecords: 120,
      errors: [],
      createdAt: '2024-01-26T11:20:00Z',
      createdBy: 'Mrs. Sarah Anderson',
    },
  ];

  const getStatusColor = (status: BulkOperation['status']) => {
    const colors = {
      pending: 'bg-yellow-100 text-yellow-800',
      processing: 'bg-blue-100 text-blue-800',
      completed: 'bg-green-100 text-green-800',
      failed: 'bg-red-100 text-red-800',
    };
    return colors[status];
  };

  const getOperationIcon = (type: BulkOperation['type']) => {
    const icons = {
      import: '📥',
      export: '📤',
      update: '✏️',
      delete: '🗑️',
      assign: '📋',
    };
    return icons[type];
  };

  const getTargetIcon = (target: BulkOperation['target']) => {
    const icons = {
      students: '👥',
      teachers: '👨‍🏫',
      classes: '🏫',
      assignments: '📚',
      grades: '📊',
    };
    return icons[target];
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getProgressColor = (progress: number, status: BulkOperation['status']) => {
    if (status === 'failed') return 'bg-red-500';
    if (status === 'completed') return 'bg-green-500';
    if (progress < 30) return 'bg-red-400';
    if (progress < 70) return 'bg-yellow-400';
    return 'bg-blue-500';
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && (file.type === 'text/csv' || file.name.endsWith('.csv'))) {
      setSelectedFile(file);
    } else {
      alert('Please select a valid CSV file.');
    }
  };

  const sampleTemplates = {
    students: {
      name: 'Student Import Template',
      headers: ['first_name', 'last_name', 'email', 'grade', 'parent_email', 'parent_phone', 'emergency_contact'],
      description: 'Import student data with parent information and emergency contacts',
    },
    teachers: {
      name: 'Teacher Import Template',
      headers: ['first_name', 'last_name', 'email', 'department', 'position', 'specializations', 'phone'],
      description: 'Import teacher data with department assignments and specializations',
    },
    classes: {
      name: 'Class Import Template',
      headers: ['class_name', 'description', 'teacher_email', 'max_students', 'schedule_days', 'start_time', 'end_time'],
      description: 'Import class data with schedule and capacity information',
    },
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
        <div>
          <h2 className="text-xl font-semibold text-gray-900">Bulk Operations</h2>
          <p className="text-gray-600">Manage large-scale data operations and imports</p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={() => setShowImportModal(true)}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
          >
            📥 Import Data
          </button>
          <button className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors">
            📤 Export Data
          </button>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg shadow-sm border p-4 hover:shadow-md transition-shadow cursor-pointer">
          <div className="flex items-center mb-3">
            <div className="p-2 bg-blue-100 rounded-lg mr-3">
              <span className="text-xl">👥</span>
            </div>
            <div>
              <h3 className="font-medium text-gray-900">Import Students</h3>
              <p className="text-sm text-gray-600">Bulk add new students</p>
            </div>
          </div>
          <button
            onClick={() => {
              setImportType('students');
              setShowImportModal(true);
            }}
            className="w-full px-3 py-2 text-sm bg-blue-50 text-blue-700 rounded hover:bg-blue-100 transition-colors"
          >
            Start Import
          </button>
        </div>

        <div className="bg-white rounded-lg shadow-sm border p-4 hover:shadow-md transition-shadow cursor-pointer">
          <div className="flex items-center mb-3">
            <div className="p-2 bg-green-100 rounded-lg mr-3">
              <span className="text-xl">👨‍🏫</span>
            </div>
            <div>
              <h3 className="font-medium text-gray-900">Import Teachers</h3>
              <p className="text-sm text-gray-600">Add teaching staff</p>
            </div>
          </div>
          <button
            onClick={() => {
              setImportType('teachers');
              setShowImportModal(true);
            }}
            className="w-full px-3 py-2 text-sm bg-green-50 text-green-700 rounded hover:bg-green-100 transition-colors"
          >
            Start Import
          </button>
        </div>

        <div className="bg-white rounded-lg shadow-sm border p-4 hover:shadow-md transition-shadow cursor-pointer">
          <div className="flex items-center mb-3">
            <div className="p-2 bg-purple-100 rounded-lg mr-3">
              <span className="text-xl">🏫</span>
            </div>
            <div>
              <h3 className="font-medium text-gray-900">Import Classes</h3>
              <p className="text-sm text-gray-600">Create class schedules</p>
            </div>
          </div>
          <button
            onClick={() => {
              setImportType('classes');
              setShowImportModal(true);
            }}
            className="w-full px-3 py-2 text-sm bg-purple-50 text-purple-700 rounded hover:bg-purple-100 transition-colors"
          >
            Start Import
          </button>
        </div>

        <div className="bg-white rounded-lg shadow-sm border p-4 hover:shadow-md transition-shadow cursor-pointer">
          <div className="flex items-center mb-3">
            <div className="p-2 bg-orange-100 rounded-lg mr-3">
              <span className="text-xl">📊</span>
            </div>
            <div>
              <h3 className="font-medium text-gray-900">Export Reports</h3>
              <p className="text-sm text-gray-600">Generate data exports</p>
            </div>
          </div>
          <button className="w-full px-3 py-2 text-sm bg-orange-50 text-orange-700 rounded hover:bg-orange-100 transition-colors">
            Export Data
          </button>
        </div>
      </div>

      {/* Operation Status Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg shadow-sm border p-4">
          <div className="flex items-center">
            <div className="p-2 bg-yellow-100 rounded-lg mr-3">
              <svg className="w-5 h-5 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <p className="text-sm text-gray-600">Pending</p>
              <p className="text-xl font-bold text-gray-900">
                {operations.filter(op => op.status === 'pending').length}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border p-4">
          <div className="flex items-center">
            <div className="p-2 bg-blue-100 rounded-lg mr-3">
              <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </div>
            <div>
              <p className="text-sm text-gray-600">Processing</p>
              <p className="text-xl font-bold text-gray-900">
                {operations.filter(op => op.status === 'processing').length}
              </p>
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
              <p className="text-sm text-gray-600">Completed</p>
              <p className="text-xl font-bold text-gray-900">
                {operations.filter(op => op.status === 'completed').length}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border p-4">
          <div className="flex items-center">
            <div className="p-2 bg-red-100 rounded-lg mr-3">
              <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.268 15.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
            </div>
            <div>
              <p className="text-sm text-gray-600">Failed</p>
              <p className="text-xl font-bold text-gray-900">
                {operations.filter(op => op.status === 'failed').length}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Operations List */}
      <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
        <div className="px-6 py-4 border-b bg-gray-50">
          <h3 className="text-lg font-medium text-gray-900">Recent Operations</h3>
        </div>

        <div className="divide-y">
          {operations.map((operation) => (
            <div key={operation.id} className="p-6">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-2">
                    <span className="text-2xl">{getOperationIcon(operation.type)}</span>
                    <span className="text-xl">{getTargetIcon(operation.target)}</span>
                    <h4 className="text-lg font-medium text-gray-900">{operation.title}</h4>
                    <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(operation.status)}`}>
                      {operation.status}
                    </span>
                  </div>

                  <p className="text-gray-600 mb-3">{operation.description}</p>

                  <div className="flex items-center space-x-6 text-sm text-gray-500 mb-3">
                    <span>👤 {operation.createdBy}</span>
                    <span>📅 {formatDate(operation.createdAt)}</span>
                    <span>📊 {operation.recordsProcessed}/{operation.totalRecords} records</span>
                    {operation.errors.length > 0 && (
                      <span className="text-red-600">❌ {operation.errors.length} errors</span>
                    )}
                  </div>

                  {/* Progress Bar */}
                  <div className="mb-3">
                    <div className="flex items-center justify-between text-sm mb-1">
                      <span className="text-gray-600">Progress</span>
                      <span className="font-medium">{operation.progress}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full ${getProgressColor(operation.progress, operation.status)}`}
                        style={{ width: `${operation.progress}%` }}
                      ></div>
                    </div>
                  </div>

                  {/* Error Summary */}
                  {operation.errors.length > 0 && (
                    <div className="bg-red-50 border border-red-200 rounded p-3">
                      <h5 className="font-medium text-red-800 mb-2">Errors ({operation.errors.length})</h5>
                      <div className="space-y-1">
                        {operation.errors.slice(0, 3).map((error, index) => (
                          <p key={index} className="text-sm text-red-700">
                            Row {error.row}, {error.field}: {error.message}
                          </p>
                        ))}
                        {operation.errors.length > 3 && (
                          <p className="text-sm text-red-600">
                            ... and {operation.errors.length - 3} more errors
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex flex-col space-y-2 ml-4">
                  <button
                    onClick={() => setActiveOperation(operation.id)}
                    className="px-3 py-1 text-xs bg-blue-100 text-blue-700 rounded hover:bg-blue-200 transition-colors"
                  >
                    View Details
                  </button>
                  {operation.status === 'failed' && (
                    <button className="px-3 py-1 text-xs bg-orange-100 text-orange-700 rounded hover:bg-orange-200 transition-colors">
                      Retry
                    </button>
                  )}
                  {operation.status === 'processing' && (
                    <button className="px-3 py-1 text-xs bg-red-100 text-red-700 rounded hover:bg-red-200 transition-colors">
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Import Modal */}
      {showImportModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-semibold text-gray-900">
                  Import {importType.charAt(0).toUpperCase() + importType.slice(1)}
                </h3>
                <button
                  onClick={() => {
                    setShowImportModal(false);
                    setSelectedFile(null);
                  }}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            <div className="p-6 space-y-6">
              {/* Import Type Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Import Type</label>
                <select
                  value={importType}
                  onChange={(e) => setImportType(e.target.value as any)}
                  className="border border-gray-300 rounded-md px-3 py-2 w-full focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="students">Students</option>
                  <option value="teachers">Teachers</option>
                  <option value="classes">Classes</option>
                </select>
              </div>

              {/* Template Download */}
              <div className="bg-blue-50 border border-blue-200 rounded p-4">
                <h4 className="font-medium text-blue-900 mb-2">
                  📥 {sampleTemplates[importType].name}
                </h4>
                <p className="text-sm text-blue-800 mb-3">
                  {sampleTemplates[importType].description}
                </p>
                <div className="flex flex-wrap gap-2 mb-3">
                  {sampleTemplates[importType].headers.map((header) => (
                    <span key={header} className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded">
                      {header}
                    </span>
                  ))}
                </div>
                <button className="px-3 py-2 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 transition-colors">
                  Download Template
                </button>
              </div>

              {/* File Upload */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Select CSV File</label>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                  <input
                    type="file"
                    accept=".csv"
                    onChange={handleFileSelect}
                    className="hidden"
                    id="file-upload"
                  />
                  <label htmlFor="file-upload" className="cursor-pointer">
                    <div className="text-4xl mb-2">📁</div>
                    <p className="text-gray-600">Click to select a CSV file</p>
                    <p className="text-sm text-gray-500">Or drag and drop</p>
                  </label>
                  {selectedFile && (
                    <div className="mt-3 p-2 bg-green-50 border border-green-200 rounded">
                      <p className="text-sm text-green-800">✅ {selectedFile.name}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Options */}
              <div className="space-y-3">
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="validate-only"
                    checked={validateOnly}
                    onChange={(e) => setValidateOnly(e.target.checked)}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <label htmlFor="validate-only" className="ml-2 text-sm text-gray-700">
                    Validate only (don't import data)
                  </label>
                </div>
              </div>

              {/* Actions */}
              <div className="flex justify-end space-x-3 pt-4 border-t">
                <button
                  onClick={() => {
                    setShowImportModal(false);
                    setSelectedFile(null);
                  }}
                  className="px-4 py-2 text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  disabled={!selectedFile}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {validateOnly ? 'Validate File' : 'Start Import'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Operation Details Modal */}
      {activeOperation && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-semibold text-gray-900">Operation Details</h3>
                <button
                  onClick={() => setActiveOperation(null)}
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
                Detailed operation view with logs, error details, retry options, and download results would be implemented here.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}