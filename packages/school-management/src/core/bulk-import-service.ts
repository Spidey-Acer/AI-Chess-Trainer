import {
  BulkImportRequest,
  ImportError,
  StudentProfile,
  TeacherProfile,
  ParentProfile,
  ClassRoom
} from '../types';
import { parse } from 'csv-parse';
import { stringify } from 'csv-stringify';
import * as validator from 'validator';

export interface CSVImportTemplate {
  type: 'students' | 'teachers' | 'parents' | 'classes';
  requiredFields: string[];
  optionalFields: string[];
  fieldValidations: Record<string, (value: any) => boolean>;
  sampleData: Record<string, any>[];
  instructions: string[];
}

export interface ImportValidationResult {
  isValid: boolean;
  errors: ImportError[];
  warnings: string[];
  duplicates: Array<{
    row: number;
    field: string;
    existingId: string;
  }>;
  summary: {
    totalRows: number;
    validRows: number;
    invalidRows: number;
    duplicateRows: number;
  };
}

export class BulkImportService {
  private readonly databaseService: any;
  private readonly authService: any;
  private readonly notificationService: any;
  private readonly fileStorageService: any;
  private readonly maxFileSize = 10 * 1024 * 1024; // 10MB
  private readonly maxRecords = 1000;

  constructor(
    databaseService: any,
    authService: any,
    notificationService: any,
    fileStorageService: any
  ) {
    this.databaseService = databaseService;
    this.authService = authService;
    this.notificationService = notificationService;
    this.fileStorageService = fileStorageService;
  }

  async validateCSVFile(
    organizationId: string,
    csvData: string,
    importType: 'students' | 'teachers' | 'parents' | 'classes'
  ): Promise<ImportValidationResult> {
    const errors: ImportError[] = [];
    const warnings: string[] = [];
    const duplicates: Array<{ row: number; field: string; existingId: string }> = [];

    try {
      // Parse CSV data
      const records = await this.parseCSVData(csvData);

      if (records.length === 0) {
        errors.push({
          row: 0,
          error: 'CSV file is empty or contains no valid data',
          data: {}
        });

        return this.createValidationResult(false, errors, warnings, duplicates, records);
      }

      if (records.length > this.maxRecords) {
        errors.push({
          row: 0,
          error: `CSV file contains ${records.length} records. Maximum allowed is ${this.maxRecords}`,
          data: {}
        });

        return this.createValidationResult(false, errors, warnings, duplicates, records);
      }

      // Get validation template
      const template = this.getImportTemplate(importType);

      // Validate headers
      const headerValidation = this.validateHeaders(records[0], template);
      if (!headerValidation.isValid) {
        errors.push(...headerValidation.errors);
        return this.createValidationResult(false, errors, warnings, duplicates, records);
      }

      // Validate each record
      for (let i = 0; i < records.length; i++) {
        const record = records[i];
        const rowNumber = i + 1;

        // Validate required fields
        const requiredFieldValidation = this.validateRequiredFields(record, template, rowNumber);
        errors.push(...requiredFieldValidation);

        // Validate field formats
        const formatValidation = this.validateFieldFormats(record, template, rowNumber);
        errors.push(...formatValidation);

        // Check for duplicates within file
        const internalDuplicates = this.checkInternalDuplicates(record, records, i, rowNumber);
        duplicates.push(...internalDuplicates);

        // Check for duplicates in database
        const dbDuplicates = await this.checkDatabaseDuplicates(
          organizationId,
          record,
          importType,
          rowNumber
        );
        duplicates.push(...dbDuplicates);

        // Type-specific validations
        const typeValidation = await this.validateRecordByType(
          organizationId,
          record,
          importType,
          rowNumber
        );
        errors.push(...typeValidation.errors);
        warnings.push(...typeValidation.warnings);
      }

      const isValid = errors.length === 0;
      return this.createValidationResult(isValid, errors, warnings, duplicates, records);

    } catch (error) {
      errors.push({
        row: 0,
        error: `Failed to parse CSV file: ${error.message}`,
        data: {}
      });

      return this.createValidationResult(false, errors, warnings, duplicates, []);
    }
  }

  async processImport(
    organizationId: string,
    importRequest: BulkImportRequest,
    csvData: string
  ): Promise<{
    successful: number;
    failed: number;
    errors: ImportError[];
    createdIds: string[];
  }> {
    const errors: ImportError[] = [];
    const createdIds: string[] = [];
    let successful = 0;
    let failed = 0;

    try {
      // Update import status to processing
      await this.updateImportStatus(importRequest.id, 'processing');

      // Parse CSV data
      const records = await this.parseCSVData(csvData);

      // Process each record
      for (let i = 0; i < records.length; i++) {
        const record = records[i];
        const rowNumber = i + 1;

        try {
          // Process based on import type
          const createdId = await this.processRecordByType(
            organizationId,
            record,
            importRequest.type,
            rowNumber
          );

          if (createdId) {
            createdIds.push(createdId);
            successful++;
          }

          // Update progress periodically
          if (i % 10 === 0) {
            await this.updateImportProgress(
              importRequest.id,
              i + 1,
              successful,
              failed,
              errors
            );
          }

        } catch (error) {
          failed++;
          errors.push({
            row: rowNumber,
            error: error.message,
            data: record
          });

          // Continue processing other records
          continue;
        }
      }

      // Final status update
      const finalStatus = errors.length === 0 ? 'completed' : 'completed';
      await this.updateImportStatus(importRequest.id, finalStatus, errors);

      // Send completion notification
      await this.sendImportCompletionNotification(
        importRequest,
        successful,
        failed,
        errors.length
      );

      return {
        successful,
        failed,
        errors,
        createdIds
      };

    } catch (error) {
      await this.updateImportStatus(importRequest.id, 'failed', [], error.message);
      throw error;
    }
  }

  async generateImportTemplate(
    importType: 'students' | 'teachers' | 'parents' | 'classes'
  ): Promise<{
    csvContent: string;
    fileName: string;
    instructions: string[];
  }> {
    const template = this.getImportTemplate(importType);

    // Create CSV header
    const headers = [...template.requiredFields, ...template.optionalFields];

    // Create sample data rows
    const sampleRows = template.sampleData.map(sample =>
      headers.map(header => sample[header] || '')
    );

    // Generate CSV content
    const csvContent = await this.generateCSVContent([headers, ...sampleRows]);

    return {
      csvContent,
      fileName: `${importType}_import_template.csv`,
      instructions: template.instructions
    };
  }

  async exportImportResults(
    importRequestId: string,
    format: 'csv' | 'excel'
  ): Promise<{
    downloadUrl: string;
    fileName: string;
  }> {
    // Get import request details
    const importRequest = await this.getImportRequest(importRequestId);

    // Generate results file
    const resultsData = await this.generateImportResultsData(importRequest);

    // Format and store file
    const fileName = `import_results_${importRequestId}.${format}`;
    const fileContent = format === 'csv'
      ? await this.generateCSVContent(resultsData)
      : await this.generateExcelContent(resultsData);

    const downloadUrl = await this.fileStorageService.storeFile(
      fileName,
      fileContent,
      format === 'csv' ? 'text/csv' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );

    return {
      downloadUrl,
      fileName
    };
  }

  // Private helper methods
  private async parseCSVData(csvData: string): Promise<any[]> {
    return new Promise((resolve, reject) => {
      const records: any[] = [];

      parse(csvData, {
        columns: true,
        skip_empty_lines: true,
        trim: true,
        bom: true
      })
        .on('readable', function() {
          let record;
          while (record = this.read()) {
            records.push(record);
          }
        })
        .on('error', reject)
        .on('end', () => resolve(records));
    });
  }

  private getImportTemplate(importType: string): CSVImportTemplate {
    const templates = {
      students: {
        type: 'students' as const,
        requiredFields: [
          'firstName',
          'lastName',
          'email',
          'studentId',
          'grade',
          'dateOfBirth'
        ],
        optionalFields: [
          'parentEmail1',
          'parentEmail2',
          'phone',
          'address',
          'specialNeeds',
          'accommodations',
          'notes'
        ],
        fieldValidations: {
          email: (value: string) => validator.isEmail(value),
          phone: (value: string) => !value || validator.isMobilePhone(value),
          dateOfBirth: (value: string) => validator.isDate(value),
          grade: (value: string) => /^(K|[1-9]|1[0-2])$/.test(value)
        },
        sampleData: [
          {
            firstName: 'John',
            lastName: 'Doe',
            email: 'john.doe@email.com',
            studentId: 'STU001',
            grade: '5',
            dateOfBirth: '2010-05-15',
            parentEmail1: 'parent1@email.com',
            parentEmail2: 'parent2@email.com'
          }
        ],
        instructions: [
          'All required fields must be filled',
          'Email addresses must be valid',
          'Student ID must be unique within the organization',
          'Grade should be K, 1-12',
          'Date of birth format: YYYY-MM-DD',
          'Parent emails are optional but recommended'
        ]
      },
      teachers: {
        type: 'teachers' as const,
        requiredFields: [
          'firstName',
          'lastName',
          'email',
          'employeeId',
          'department',
          'subjects'
        ],
        optionalFields: [
          'phone',
          'title',
          'experience',
          'certifications',
          'specializations'
        ],
        fieldValidations: {
          email: (value: string) => validator.isEmail(value),
          phone: (value: string) => !value || validator.isMobilePhone(value),
          experience: (value: string) => !value || validator.isInt(value, { min: 0, max: 50 })
        },
        sampleData: [
          {
            firstName: 'Jane',
            lastName: 'Smith',
            email: 'jane.smith@school.edu',
            employeeId: 'TCH001',
            department: 'Mathematics',
            subjects: 'Chess, Mathematics',
            title: 'Chess Instructor',
            experience: '5'
          }
        ],
        instructions: [
          'All required fields must be filled',
          'Email addresses must be valid and unique',
          'Employee ID must be unique within the organization',
          'Subjects should be comma-separated',
          'Experience should be number of years'
        ]
      },
      parents: {
        type: 'parents' as const,
        requiredFields: [
          'firstName',
          'lastName',
          'email',
          'studentEmails',
          'relationship'
        ],
        optionalFields: [
          'phone',
          'address',
          'emergencyContact',
          'preferredLanguage'
        ],
        fieldValidations: {
          email: (value: string) => validator.isEmail(value),
          phone: (value: string) => !value || validator.isMobilePhone(value),
          relationship: (value: string) => ['parent', 'guardian', 'emergency_contact'].includes(value)
        },
        sampleData: [
          {
            firstName: 'Robert',
            lastName: 'Doe',
            email: 'robert.doe@email.com',
            studentEmails: 'john.doe@email.com',
            relationship: 'parent',
            phone: '+1234567890'
          }
        ],
        instructions: [
          'All required fields must be filled',
          'Student emails should match existing student records',
          'Relationship must be: parent, guardian, or emergency_contact',
          'Multiple student emails can be comma-separated'
        ]
      },
      classes: {
        type: 'classes' as const,
        requiredFields: [
          'name',
          'subject',
          'teacherEmails',
          'grade',
          'academicYear'
        ],
        optionalFields: [
          'description',
          'schedule',
          'room',
          'capacity',
          'skillLevel'
        ],
        fieldValidations: {
          capacity: (value: string) => !value || validator.isInt(value, { min: 1, max: 100 }),
          skillLevel: (value: string) => !value || ['beginner', 'intermediate', 'advanced', 'mixed'].includes(value)
        },
        sampleData: [
          {
            name: 'Advanced Chess Strategy',
            subject: 'Chess',
            teacherEmails: 'jane.smith@school.edu',
            grade: '8',
            academicYear: '2023-2024',
            description: 'Advanced chess strategies and tactics',
            skillLevel: 'advanced'
          }
        ],
        instructions: [
          'All required fields must be filled',
          'Teacher emails should match existing teacher records',
          'Multiple teacher emails can be comma-separated',
          'Grade should be K, 1-12, or mixed',
          'Skill level: beginner, intermediate, advanced, or mixed'
        ]
      }
    };

    return templates[importType];
  }

  private validateHeaders(record: any, template: CSVImportTemplate): {
    isValid: boolean;
    errors: ImportError[];
  } {
    const errors: ImportError[] = [];
    const recordHeaders = Object.keys(record);

    // Check for missing required fields
    for (const requiredField of template.requiredFields) {
      if (!recordHeaders.includes(requiredField)) {
        errors.push({
          row: 0,
          field: requiredField,
          error: `Missing required column: ${requiredField}`,
          data: { headers: recordHeaders }
        });
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  private validateRequiredFields(record: any, template: CSVImportTemplate, rowNumber: number): ImportError[] {
    const errors: ImportError[] = [];

    for (const requiredField of template.requiredFields) {
      const value = record[requiredField];

      if (!value || (typeof value === 'string' && value.trim() === '')) {
        errors.push({
          row: rowNumber,
          field: requiredField,
          error: `Required field '${requiredField}' is empty`,
          data: record
        });
      }
    }

    return errors;
  }

  private validateFieldFormats(record: any, template: CSVImportTemplate, rowNumber: number): ImportError[] {
    const errors: ImportError[] = [];

    for (const [field, validator] of Object.entries(template.fieldValidations)) {
      const value = record[field];

      if (value && !validator(value)) {
        errors.push({
          row: rowNumber,
          field,
          error: `Invalid format for field '${field}': ${value}`,
          data: record
        });
      }
    }

    return errors;
  }

  private checkInternalDuplicates(
    record: any,
    allRecords: any[],
    currentIndex: number,
    rowNumber: number
  ): Array<{ row: number; field: string; existingId: string }> {
    const duplicates: Array<{ row: number; field: string; existingId: string }> = [];

    // Check for duplicate emails
    if (record.email) {
      for (let i = 0; i < currentIndex; i++) {
        if (allRecords[i].email === record.email) {
          duplicates.push({
            row: rowNumber,
            field: 'email',
            existingId: `row_${i + 1}`
          });
        }
      }
    }

    // Check for duplicate IDs
    const idField = record.studentId || record.employeeId;
    if (idField) {
      for (let i = 0; i < currentIndex; i++) {
        const existingId = allRecords[i].studentId || allRecords[i].employeeId;
        if (existingId === idField) {
          duplicates.push({
            row: rowNumber,
            field: record.studentId ? 'studentId' : 'employeeId',
            existingId: `row_${i + 1}`
          });
        }
      }
    }

    return duplicates;
  }

  private async checkDatabaseDuplicates(
    organizationId: string,
    record: any,
    importType: string,
    rowNumber: number
  ): Promise<Array<{ row: number; field: string; existingId: string }>> {
    const duplicates: Array<{ row: number; field: string; existingId: string }> = [];

    // Check email duplicates
    if (record.email) {
      const existingUser = await this.authService.findUserByEmail(record.email);
      if (existingUser) {
        duplicates.push({
          row: rowNumber,
          field: 'email',
          existingId: existingUser.id
        });
      }
    }

    // Check ID duplicates based on import type
    if (importType === 'students' && record.studentId) {
      const existingStudent = await this.databaseService.studentProfile.findFirst({
        where: { studentId: record.studentId, organizationId }
      });

      if (existingStudent) {
        duplicates.push({
          row: rowNumber,
          field: 'studentId',
          existingId: existingStudent.id
        });
      }
    }

    if (importType === 'teachers' && record.employeeId) {
      const existingTeacher = await this.databaseService.teacherProfile.findFirst({
        where: { employeeId: record.employeeId, organizationId }
      });

      if (existingTeacher) {
        duplicates.push({
          row: rowNumber,
          field: 'employeeId',
          existingId: existingTeacher.id
        });
      }
    }

    return duplicates;
  }

  private async validateRecordByType(
    organizationId: string,
    record: any,
    importType: string,
    rowNumber: number
  ): Promise<{ errors: ImportError[]; warnings: string[] }> {
    const errors: ImportError[] = [];
    const warnings: string[] = [];

    switch (importType) {
      case 'students':
        // Validate parent emails exist if provided
        if (record.parentEmail1) {
          const parent1 = await this.authService.findUserByEmail(record.parentEmail1);
          if (!parent1) {
            warnings.push(`Parent email ${record.parentEmail1} not found in system (row ${rowNumber})`);
          }
        }
        break;

      case 'teachers':
        // Validate department exists
        const validDepartments = await this.getValidDepartments(organizationId);
        if (!validDepartments.includes(record.department)) {
          warnings.push(`Department '${record.department}' may be new (row ${rowNumber})`);
        }
        break;

      case 'classes':
        // Validate teacher emails exist
        const teacherEmails = record.teacherEmails.split(',').map((email: string) => email.trim());
        for (const email of teacherEmails) {
          const teacher = await this.authService.findUserByEmail(email);
          if (!teacher) {
            errors.push({
              row: rowNumber,
              field: 'teacherEmails',
              error: `Teacher email ${email} not found in system`,
              data: record
            });
          }
        }
        break;
    }

    return { errors, warnings };
  }

  private createValidationResult(
    isValid: boolean,
    errors: ImportError[],
    warnings: string[],
    duplicates: Array<{ row: number; field: string; existingId: string }>,
    records: any[]
  ): ImportValidationResult {
    return {
      isValid,
      errors,
      warnings,
      duplicates,
      summary: {
        totalRows: records.length,
        validRows: records.length - errors.length,
        invalidRows: errors.length,
        duplicateRows: duplicates.length
      }
    };
  }

  private async processRecordByType(
    organizationId: string,
    record: any,
    importType: string,
    rowNumber: number
  ): Promise<string | null> {
    switch (importType) {
      case 'students':
        return await this.createStudentFromRecord(organizationId, record);
      case 'teachers':
        return await this.createTeacherFromRecord(organizationId, record);
      case 'parents':
        return await this.createParentFromRecord(organizationId, record);
      case 'classes':
        return await this.createClassFromRecord(organizationId, record);
      default:
        throw new Error(`Unknown import type: ${importType}`);
    }
  }

  private async createStudentFromRecord(organizationId: string, record: any): Promise<string> {
    // Create user account
    const userId = await this.authService.createUser({
      email: record.email,
      firstName: record.firstName,
      lastName: record.lastName,
      role: 'student',
      organizationId,
      password: this.generateTemporaryPassword()
    });

    // Create student profile
    await this.databaseService.studentProfile.create({
      data: {
        id: this.generateProfileId(),
        userId,
        organizationId,
        classroomIds: [],
        studentId: record.studentId,
        grade: record.grade,
        dateOfBirth: new Date(record.dateOfBirth),
        parentIds: [],
        academicInfo: {
          enrollmentDate: new Date(),
          specialNeeds: record.specialNeeds ? record.specialNeeds.split(',') : [],
          accommodations: record.accommodations ? record.accommodations.split(',') : []
        },
        chessProfile: {
          skillLevel: 'beginner',
          rating: 800,
          preferredTimeControl: '10+0',
          learningStyle: 'mixed',
          strengths: [],
          improvements: []
        },
        progress: {
          overallProgress: 0,
          skillProgress: {},
          lessonsCompleted: 0,
          lessonsTotal: 0,
          averageScore: 0,
          timeSpent: 0,
          achievementsEarned: [],
          currentStreak: 0,
          lastActivity: new Date(),
          weeklyGoals: {
            lessonsTarget: 5,
            lessonsCompleted: 0,
            practiceTimeTarget: 120,
            practiceTimeCompleted: 0
          }
        },
        status: 'active'
      }
    });

    return userId;
  }

  private async createTeacherFromRecord(organizationId: string, record: any): Promise<string> {
    // Create user account
    const userId = await this.authService.createUser({
      email: record.email,
      firstName: record.firstName,
      lastName: record.lastName,
      role: 'teacher',
      organizationId,
      password: this.generateTemporaryPassword()
    });

    // Create teacher profile
    await this.databaseService.teacherProfile.create({
      data: {
        id: this.generateProfileId(),
        userId,
        organizationId,
        employeeId: record.employeeId,
        department: record.department,
        classroomIds: [],
        subjects: record.subjects.split(',').map((s: string) => s.trim()),
        certifications: record.certifications ? record.certifications.split(',') : [],
        experience: {
          totalYears: parseInt(record.experience) || 0,
          chessYears: 0,
          educationLevel: record.educationLevel || 'Unknown',
          specializations: record.specializations ? record.specializations.split(',') : []
        },
        preferences: {
          gradingStyle: 'points',
          communicationPreference: 'email',
          notificationSettings: {
            newAssignments: true,
            studentProgress: true,
            parentMessages: true,
            systemUpdates: true
          }
        },
        permissions: {
          canCreateClasses: true,
          canEditCurriculum: false,
          canViewAllStudents: false,
          canExportData: false,
          canManageAssignments: true,
          canAccessAnalytics: true,
          canCommunicateParents: true,
          canOrganizeTournaments: false
        },
        status: 'active'
      }
    });

    return userId;
  }

  private async createParentFromRecord(organizationId: string, record: any): Promise<string> {
    // Create user account
    const userId = await this.authService.createUser({
      email: record.email,
      firstName: record.firstName,
      lastName: record.lastName,
      role: 'parent',
      organizationId,
      password: this.generateTemporaryPassword()
    });

    // Find student IDs from emails
    const studentEmails = record.studentEmails.split(',').map((email: string) => email.trim());
    const studentIds: string[] = [];

    for (const email of studentEmails) {
      const student = await this.authService.findUserByEmail(email);
      if (student) {
        studentIds.push(student.id);
      }
    }

    // Create parent profile
    await this.databaseService.parentProfile.create({
      data: {
        id: this.generateProfileId(),
        userId,
        organizationId,
        studentIds,
        relationship: record.relationship,
        contactPreferences: {
          progressReports: true,
          assignments: true,
          achievements: true,
          tournaments: true,
          emergencyAlerts: true
        },
        accessLevel: 'full',
        status: 'active'
      }
    });

    return userId;
  }

  private async createClassFromRecord(organizationId: string, record: any): Promise<string> {
    // Find teacher IDs from emails
    const teacherEmails = record.teacherEmails.split(',').map((email: string) => email.trim());
    const teacherIds: string[] = [];

    for (const email of teacherEmails) {
      const teacher = await this.authService.findUserByEmail(email);
      if (teacher) {
        teacherIds.push(teacher.id);
      }
    }

    // Create classroom
    const classroomId = await this.databaseService.classroom.create({
      data: {
        id: this.generateClassroomId(),
        organizationId,
        name: record.name,
        description: record.description,
        grade: record.grade,
        subject: record.subject,
        teacherIds,
        studentIds: [],
        parentIds: [],
        schedule: [],
        settings: {
          skillLevel: record.skillLevel || 'mixed',
          curriculum: ['basic_chess'],
          assessmentFrequency: 'weekly',
          allowPeerLearning: true,
          enableDiscussion: true,
          homeworkEnabled: true,
          parentNotifications: true,
          gradingScale: 'points'
        },
        academicYear: record.academicYear,
        status: 'active',
        createdAt: new Date(),
        updatedAt: new Date()
      }
    });

    return classroomId.id;
  }

  // Additional helper methods
  private generateTemporaryPassword(): string {
    return Math.random().toString(36).slice(-8);
  }

  private generateProfileId(): string {
    return `profile_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private generateClassroomId(): string {
    return `classroom_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private async generateCSVContent(data: any[][]): Promise<string> {
    return new Promise((resolve, reject) => {
      stringify(data, (err, output) => {
        if (err) reject(err);
        else resolve(output);
      });
    });
  }

  private async generateExcelContent(data: any[][]): Promise<Buffer> {
    // This would use a library like ExcelJS to generate Excel files
    // For now, returning CSV content as buffer
    const csvContent = await this.generateCSVContent(data);
    return Buffer.from(csvContent);
  }

  // Placeholder methods that would be implemented with actual database/service calls
  private async updateImportStatus(importId: string, status: string, errors?: ImportError[], errorMessage?: string): Promise<void> {}
  private async updateImportProgress(importId: string, processed: number, successful: number, failed: number, errors: ImportError[]): Promise<void> {}
  private async sendImportCompletionNotification(request: BulkImportRequest, successful: number, failed: number, errorCount: number): Promise<void> {}
  private async getImportRequest(importId: string): Promise<BulkImportRequest> { return {} as BulkImportRequest; }
  private async generateImportResultsData(request: BulkImportRequest): Promise<any[][]> { return []; }
  private async getValidDepartments(organizationId: string): Promise<string[]> { return ['Mathematics', 'Chess', 'Physical Education']; }
}

export { CSVImportTemplate, ImportValidationResult };