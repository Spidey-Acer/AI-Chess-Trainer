export interface Organization {
  id: string;
  name: string;
  type: 'school' | 'district' | 'university' | 'club' | 'enterprise';
  domain?: string;
  contactEmail: string;
  phone?: string;
  address: {
    street: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
  };
  settings: OrganizationSettings;
  subscription: SubscriptionInfo;
  status: 'active' | 'inactive' | 'trial' | 'suspended';
  createdAt: Date;
  updatedAt: Date;
}

export interface OrganizationSettings {
  timezone: string;
  academicYearStart: Date;
  academicYearEnd: Date;
  allowParentAccess: boolean;
  enableGradebook: boolean;
  defaultLanguage: string;
  customBranding: {
    logoUrl?: string;
    primaryColor?: string;
    secondaryColor?: string;
    customDomain?: string;
  };
  privacySettings: {
    ferpaCompliant: boolean;
    coppaCompliant: boolean;
    dataRetentionDays: number;
    allowDataExport: boolean;
  };
  gamificationSettings: {
    enableAchievements: boolean;
    enableLeaderboards: boolean;
    enableTournaments: boolean;
    achievementVisibility: 'public' | 'class' | 'private';
  };
}

export interface SubscriptionInfo {
  plan: 'trial' | 'basic' | 'premium' | 'enterprise';
  seats: number;
  usedSeats: number;
  billingCycle: 'monthly' | 'annual';
  nextBillingDate: Date;
  features: string[];
  customLimits: Record<string, number>;
}

export interface ClassRoom {
  id: string;
  organizationId: string;
  name: string;
  description?: string;
  grade?: string;
  subject: string;
  teacherIds: string[];
  studentIds: string[];
  parentIds: string[];
  schedule: ClassSchedule[];
  settings: ClassroomSettings;
  academicYear: string;
  status: 'active' | 'archived' | 'draft';
  createdAt: Date;
  updatedAt: Date;
}

export interface ClassSchedule {
  dayOfWeek: number; // 0-6 (Sunday = 0)
  startTime: string; // HH:MM format
  endTime: string; // HH:MM format
  room?: string;
  recurring: boolean;
  exceptions: Date[]; // Dates when class doesn't occur
}

export interface ClassroomSettings {
  skillLevel: 'beginner' | 'intermediate' | 'advanced' | 'mixed';
  curriculum: string[];
  assessmentFrequency: 'daily' | 'weekly' | 'monthly';
  allowPeerLearning: boolean;
  enableDiscussion: boolean;
  homeworkEnabled: boolean;
  parentNotifications: boolean;
  gradingScale: 'points' | 'percentage' | 'letter' | 'mastery';
}

export interface StudentProfile {
  id: string;
  userId: string;
  organizationId: string;
  classroomIds: string[];
  studentId: string; // School-specific ID
  grade: string;
  dateOfBirth?: Date;
  parentIds: string[];
  academicInfo: {
    enrollmentDate: Date;
    graduationDate?: Date;
    specialNeeds?: string[];
    accommodations?: string[];
  };
  chessProfile: {
    skillLevel: 'beginner' | 'novice' | 'intermediate' | 'advanced' | 'expert';
    rating: number;
    preferredTimeControl: string;
    learningStyle: 'visual' | 'auditory' | 'kinesthetic' | 'mixed';
    strengths: string[];
    improvements: string[];
  };
  progress: StudentProgress;
  status: 'active' | 'inactive' | 'graduated' | 'transferred';
}

export interface StudentProgress {
  overallProgress: number; // 0-100
  skillProgress: Record<string, number>; // skill -> progress percentage
  lessonsCompleted: number;
  lessonsTotal: number;
  averageScore: number;
  timeSpent: number; // minutes
  achievementsEarned: string[];
  currentStreak: number;
  lastActivity: Date;
  weeklyGoals: {
    lessonsTarget: number;
    lessonsCompleted: number;
    practiceTimeTarget: number; // minutes
    practiceTimeCompleted: number;
  };
}

export interface TeacherProfile {
  id: string;
  userId: string;
  organizationId: string;
  employeeId?: string;
  department: string;
  classroomIds: string[];
  subjects: string[];
  certifications: string[];
  experience: {
    totalYears: number;
    chessYears: number;
    educationLevel: string;
    specializations: string[];
  };
  preferences: {
    gradingStyle: string;
    communicationPreference: 'email' | 'sms' | 'app' | 'all';
    notificationSettings: Record<string, boolean>;
  };
  permissions: TeacherPermissions;
  status: 'active' | 'inactive' | 'substitute';
}

export interface TeacherPermissions {
  canCreateClasses: boolean;
  canEditCurriculum: boolean;
  canViewAllStudents: boolean;
  canExportData: boolean;
  canManageAssignments: boolean;
  canAccessAnalytics: boolean;
  canCommunicateParents: boolean;
  canOrganizeTournaments: boolean;
}

export interface ParentProfile {
  id: string;
  userId: string;
  organizationId: string;
  studentIds: string[];
  relationship: 'parent' | 'guardian' | 'emergency_contact';
  contactPreferences: {
    progressReports: boolean;
    assignments: boolean;
    achievements: boolean;
    tournaments: boolean;
    emergencyAlerts: boolean;
  };
  accessLevel: 'full' | 'limited' | 'view_only';
  status: 'active' | 'inactive';
}

export interface Assignment {
  id: string;
  organizationId: string;
  classroomId: string;
  teacherId: string;
  title: string;
  description: string;
  type: 'lesson' | 'practice' | 'quiz' | 'tournament' | 'project';
  content: AssignmentContent;
  dueDate?: Date;
  publishDate: Date;
  estimatedTime: number; // minutes
  difficulty: 'easy' | 'medium' | 'hard';
  points: number;
  requirements: AssignmentRequirements;
  submissions: AssignmentSubmission[];
  status: 'draft' | 'published' | 'closed' | 'graded';
  createdAt: Date;
  updatedAt: Date;
}

export interface AssignmentContent {
  objectives: string[];
  instructions: string;
  resources: AssignmentResource[];
  puzzles?: string[]; // Puzzle IDs
  games?: string[]; // Game analysis IDs
  readings?: string[]; // Reading material URLs
  videos?: string[]; // Video lesson URLs
}

export interface AssignmentResource {
  type: 'link' | 'file' | 'video' | 'document';
  title: string;
  url: string;
  description?: string;
  required: boolean;
}

export interface AssignmentRequirements {
  minTimeSpent?: number; // minutes
  minAccuracy?: number; // percentage
  skillsRequired?: string[];
  prerequisiteAssignments?: string[];
  allowLateSubmission: boolean;
  latePenalty?: number; // percentage
  attemptsAllowed: number;
}

export interface AssignmentSubmission {
  id: string;
  assignmentId: string;
  studentId: string;
  submittedAt: Date;
  timeSpent: number; // minutes
  answers: Record<string, any>;
  score?: number;
  feedback?: string;
  attempts: number;
  status: 'submitted' | 'graded' | 'late' | 'missing';
  autoGraded: boolean;
  teacherComments?: string;
}

export interface GradeEntry {
  id: string;
  studentId: string;
  assignmentId?: string;
  teacherId: string;
  category: 'assignment' | 'quiz' | 'participation' | 'project' | 'exam';
  score: number;
  maxScore: number;
  weight: number;
  date: Date;
  comments?: string;
  rubric?: GradingRubric;
  published: boolean;
}

export interface GradingRubric {
  criteria: RubricCriterion[];
  totalPoints: number;
  passingScore: number;
}

export interface RubricCriterion {
  name: string;
  description: string;
  levels: RubricLevel[];
  weight: number;
}

export interface RubricLevel {
  name: string;
  description: string;
  points: number;
}

export interface ProgressReport {
  id: string;
  studentId: string;
  teacherId: string;
  organizationId: string;
  reportType: 'weekly' | 'monthly' | 'quarterly' | 'semester' | 'annual';
  period: {
    startDate: Date;
    endDate: Date;
  };
  subjects: SubjectProgress[];
  overallGrade: string;
  attendance: AttendanceRecord;
  behaviorNotes?: string;
  achievements: string[];
  recommendations: string[];
  parentComments?: string;
  teacherComments: string;
  generatedAt: Date;
  status: 'draft' | 'published' | 'sent';
}

export interface SubjectProgress {
  subject: string;
  grade: string;
  percentage: number;
  skillAreas: SkillAreaProgress[];
  improvements: string[];
  strengths: string[];
}

export interface SkillAreaProgress {
  skill: string;
  level: 'beginning' | 'developing' | 'proficient' | 'advanced';
  score: number;
  benchmark: number;
}

export interface AttendanceRecord {
  totalDays: number;
  presentDays: number;
  absentDays: number;
  tardyDays: number;
  attendanceRate: number;
}

export interface Tournament {
  id: string;
  organizationId: string;
  name: string;
  description: string;
  type: 'round_robin' | 'swiss' | 'elimination' | 'ladder';
  format: 'individual' | 'team';
  timeControl: string;
  registrationStart: Date;
  registrationEnd: Date;
  startDate: Date;
  endDate: Date;
  participants: TournamentParticipant[];
  rounds: TournamentRound[];
  prizes?: TournamentPrize[];
  rules: string[];
  status: 'upcoming' | 'registration' | 'in_progress' | 'completed' | 'cancelled';
  createdBy: string;
  supervisors: string[];
}

export interface TournamentParticipant {
  id: string;
  userId: string;
  rating: number;
  seed?: number;
  classroomId?: string;
  registeredAt: Date;
  status: 'registered' | 'checked_in' | 'playing' | 'eliminated' | 'withdrawn';
}

export interface TournamentRound {
  roundNumber: number;
  pairings: TournamentPairing[];
  startTime: Date;
  status: 'scheduled' | 'in_progress' | 'completed';
}

export interface TournamentPairing {
  white: string; // participant ID
  black: string; // participant ID
  result?: '1-0' | '0-1' | '1/2-1/2' | 'forfeit';
  gameId?: string;
  board?: number;
}

export interface TournamentPrize {
  place: number;
  description: string;
  type: 'trophy' | 'medal' | 'certificate' | 'points' | 'other';
  value?: string;
}

export interface BulkImportRequest {
  id: string;
  organizationId: string;
  type: 'students' | 'teachers' | 'parents' | 'classes';
  fileName: string;
  totalRecords: number;
  processedRecords: number;
  successCount: number;
  errorCount: number;
  errors: ImportError[];
  status: 'pending' | 'processing' | 'completed' | 'failed';
  requestedBy: string;
  createdAt: Date;
  completedAt?: Date;
}

export interface ImportError {
  row: number;
  field?: string;
  error: string;
  data: Record<string, any>;
}

export interface NotificationTemplate {
  id: string;
  organizationId: string;
  name: string;
  type: 'email' | 'sms' | 'push' | 'in_app';
  trigger: string;
  subject: string;
  content: string;
  variables: string[];
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CommunicationLog {
  id: string;
  organizationId: string;
  senderId: string;
  recipientIds: string[];
  type: 'email' | 'sms' | 'push' | 'announcement';
  subject?: string;
  content: string;
  templateId?: string;
  deliveryStatus: Record<string, 'sent' | 'delivered' | 'failed' | 'bounced'>;
  sentAt: Date;
  metadata: Record<string, any>;
}

export interface SystemAlert {
  id: string;
  organizationId?: string;
  type: 'system' | 'security' | 'performance' | 'maintenance';
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  message: string;
  affectedUsers?: string[];
  resolvedAt?: Date;
  createdAt: Date;
  acknowledgedBy: string[];
}

export interface APIKey {
  id: string;
  organizationId: string;
  name: string;
  keyHash: string;
  permissions: string[];
  lastUsed?: Date;
  expiresAt?: Date;
  active: boolean;
  createdBy: string;
  createdAt: Date;
}

export interface IntegrationConfig {
  id: string;
  organizationId: string;
  platform: 'google_classroom' | 'canvas' | 'blackboard' | 'moodle' | 'schoology' | 'custom';
  enabled: boolean;
  settings: Record<string, any>;
  syncSchedule: string; // cron expression
  lastSync?: Date;
  syncStatus: 'success' | 'error' | 'pending';
  errorLog?: string[];
  createdAt: Date;
  updatedAt: Date;
}