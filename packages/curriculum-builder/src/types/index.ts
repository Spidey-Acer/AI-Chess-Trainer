export interface CurriculumTemplate {
  id: string;
  name: string;
  description: string;
  targetAudience: {
    minAge: number;
    maxAge: number;
    gradeRange: string[];
    skillLevel: 'beginner' | 'intermediate' | 'advanced' | 'mixed';
    prerequisites: string[];
  };
  duration: {
    totalWeeks: number;
    sessionsPerWeek: number;
    sessionDuration: number; // minutes
    totalSessions: number;
  };
  learningObjectives: LearningObjective[];
  units: CurriculumUnit[];
  assessmentStrategy: AssessmentStrategy;
  standardsAlignment: StandardsAlignment[];
  differentiation: DifferentiationStrategy[];
  resources: CurriculumResource[];
  metadata: {
    version: string;
    lastUpdated: Date;
    createdBy: string;
    approvedBy?: string;
    usage: {
      timesUsed: number;
      averageRating: number;
      feedback: string[];
    };
  };
  customizable: boolean;
  tags: string[];
  status: 'draft' | 'review' | 'approved' | 'published' | 'archived';
}

export interface LearningObjective {
  id: string;
  description: string;
  level: 'knowledge' | 'comprehension' | 'application' | 'analysis' | 'synthesis' | 'evaluation'; // Bloom's Taxonomy
  category: 'chess_rules' | 'tactics' | 'strategy' | 'endgame' | 'opening' | 'psychology' | 'sportsmanship';
  measurable: boolean;
  assessmentCriteria: string[];
  bloomsLevel: number; // 1-6
  prerequisiteObjectives: string[];
  estimatedMasteryTime: number; // minutes
}

export interface CurriculumUnit {
  id: string;
  title: string;
  description: string;
  sequenceNumber: number;
  duration: {
    weeks: number;
    sessions: number;
  };
  objectives: string[]; // References to LearningObjective IDs
  lessons: Lesson[];
  assessment: UnitAssessment;
  vocabulary: VocabularyTerm[];
  practiceActivities: PracticeActivity[];
  prerequisites: string[];
  learningOutcomes: string[];
}

export interface Lesson {
  id: string;
  title: string;
  description: string;
  sequenceNumber: number;
  duration: number; // minutes
  objectives: string[];
  structure: LessonStructure;
  content: LessonContent;
  activities: LessonActivity[];
  assessment: LessonAssessment;
  differentiation: LessonDifferentiation;
  resources: LessonResource[];
  homework?: HomeworkAssignment;
  notes: string[];
}

export interface LessonStructure {
  warmUp: {
    duration: number;
    activities: string[];
    purpose: string;
  };
  introduction: {
    duration: number;
    hookActivity: string;
    objectives: string[];
    prerequisiteReview: string[];
  };
  instruction: {
    duration: number;
    teachingMethods: string[];
    demonstrationBoard: boolean;
    interactiveElements: string[];
    checkpoints: string[];
  };
  guidedPractice: {
    duration: number;
    activities: string[];
    scaffolding: string[];
    grouping: 'individual' | 'pairs' | 'small_groups' | 'whole_class';
  };
  independentPractice: {
    duration: number;
    activities: string[];
    expectations: string[];
    support: string[];
  };
  closure: {
    duration: number;
    summary: string[];
    reflection: string[];
    preview: string;
  };
}

export interface LessonContent {
  concepts: ConceptExplanation[];
  examples: ChessExample[];
  demonstrations: Demonstration[];
  interactiveElements: InteractiveElement[];
  multimedia: MultimediaContent[];
}

export interface ConceptExplanation {
  concept: string;
  explanation: string;
  difficulty: 'basic' | 'intermediate' | 'advanced';
  keywords: string[];
  commonMisconceptions: string[];
  clarifications: string[];
}

export interface ChessExample {
  id: string;
  title: string;
  fen: string; // Chess position
  pgn?: string; // Game notation
  explanation: string;
  keyPoints: string[];
  variations?: Array<{
    moves: string;
    explanation: string;
  }>;
  difficulty: 'easy' | 'medium' | 'hard';
}

export interface Demonstration {
  title: string;
  type: 'board_demo' | 'video' | 'interactive' | 'simulation';
  content: string;
  duration: number;
  materials: string[];
  instructions: string[];
}

export interface InteractiveElement {
  type: 'puzzle' | 'quiz' | 'game' | 'discussion' | 'exercise';
  title: string;
  description: string;
  duration: number;
  instructions: string[];
  expectedOutcomes: string[];
  materials: string[];
}

export interface MultimediaContent {
  type: 'video' | 'audio' | 'image' | 'animation' | 'interactive_board';
  title: string;
  url: string;
  duration?: number;
  description: string;
  purpose: string;
  accessibility: {
    captions: boolean;
    transcript: boolean;
    audioDescription: boolean;
  };
}

export interface LessonActivity {
  id: string;
  name: string;
  type: 'individual' | 'pair' | 'group' | 'class';
  duration: number;
  instructions: string;
  materials: string[];
  differentiation: {
    struggling: string[];
    advanced: string[];
    english_learners: string[];
    special_needs: string[];
  };
  assessment: {
    formative: string[];
    summative: string[];
    rubric?: AssessmentRubric;
  };
}

export interface LessonAssessment {
  formative: FormativeAssessment[];
  summative?: SummativeAssessment;
  exitTicket?: ExitTicket;
  observationChecklist: string[];
}

export interface FormativeAssessment {
  type: 'observation' | 'questioning' | 'quick_check' | 'peer_assessment' | 'self_assessment';
  description: string;
  timing: 'beginning' | 'middle' | 'end' | 'throughout';
  criteria: string[];
  feedback: string;
}

export interface SummativeAssessment {
  type: 'quiz' | 'project' | 'performance' | 'portfolio' | 'test';
  description: string;
  points: number;
  rubric: AssessmentRubric;
  accommodations: string[];
}

export interface ExitTicket {
  questions: string[];
  format: 'written' | 'verbal' | 'digital';
  purpose: string;
}

export interface AssessmentRubric {
  criteria: RubricCriterion[];
  performanceLevels: PerformanceLevel[];
  totalPoints: number;
  passingScore: number;
}

export interface RubricCriterion {
  name: string;
  description: string;
  weight: number;
  indicators: string[];
}

export interface PerformanceLevel {
  name: string;
  description: string;
  pointValue: number;
  color: string;
}

export interface LessonDifferentiation {
  content: {
    struggling: string[];
    advanced: string[];
    englishLearners: string[];
    specialNeeds: string[];
  };
  process: {
    struggling: string[];
    advanced: string[];
    englishLearners: string[];
    specialNeeds: string[];
  };
  product: {
    struggling: string[];
    advanced: string[];
    englishLearners: string[];
    specialNeeds: string[];
  };
  environment: {
    seating: string[];
    materials: string[];
    technology: string[];
  };
}

export interface LessonResource {
  type: 'handout' | 'worksheet' | 'reference' | 'equipment' | 'digital' | 'book';
  name: string;
  description: string;
  url?: string;
  required: boolean;
  quantity?: number;
  notes: string;
}

export interface HomeworkAssignment {
  title: string;
  description: string;
  instructions: string[];
  estimatedTime: number;
  dueDate?: string; // Relative like "next class" or "in 3 days"
  materials: string[];
  parentInformation: string;
  differentiation: {
    struggling: string[];
    advanced: string[];
  };
}

export interface UnitAssessment {
  preAssessment?: PreAssessment;
  formativeAssessments: FormativeAssessment[];
  summativeAssessment: SummativeAssessment;
  performanceTask?: PerformanceTask;
  rubrics: AssessmentRubric[];
}

export interface PreAssessment {
  purpose: string;
  type: 'survey' | 'quiz' | 'observation' | 'discussion';
  questions: string[];
  timing: string;
}

export interface PerformanceTask {
  title: string;
  description: string;
  scenario: string;
  requirements: string[];
  timeframe: string;
  resources: string[];
  rubric: AssessmentRubric;
}

export interface VocabularyTerm {
  term: string;
  definition: string;
  pronunciation?: string;
  etymology?: string;
  examples: string[];
  visualAids: string[];
  translations?: Record<string, string>; // Language code -> translation
}

export interface PracticeActivity {
  id: string;
  name: string;
  type: 'drill' | 'game' | 'puzzle' | 'simulation' | 'project';
  description: string;
  objectives: string[];
  duration: number;
  materials: string[];
  instructions: string[];
  variations: ActivityVariation[];
  assessment: string[];
}

export interface ActivityVariation {
  name: string;
  description: string;
  modifications: string[];
  targetGroup: 'struggling' | 'advanced' | 'english_learners' | 'special_needs' | 'all';
}

export interface AssessmentStrategy {
  philosophy: string;
  types: string[];
  frequency: {
    formative: string;
    summative: string;
  };
  gradingPolicy: {
    scale: string;
    weights: Record<string, number>;
    retakePolicy: string;
    latePolicy: string;
  };
  accommodation: string[];
  parentCommunication: string[];
}

export interface StandardsAlignment {
  framework: string; // e.g., "Common Core", "CCSS", "State Standards"
  grade: string;
  subject: string;
  standardId: string;
  standardText: string;
  alignmentStrength: 'direct' | 'partial' | 'supportive';
  evidenceOfAlignment: string[];
}

export interface DifferentiationStrategy {
  category: 'content' | 'process' | 'product' | 'learning_environment';
  targetGroup: 'struggling' | 'advanced' | 'english_learners' | 'special_needs' | 'gifted' | 'all';
  strategies: string[];
  rationale: string;
  implementation: string[];
  assessment: string[];
}

export interface CurriculumResource {
  type: 'textbook' | 'website' | 'video' | 'software' | 'equipment' | 'manipulative' | 'game';
  name: string;
  description: string;
  publisher?: string;
  isbn?: string;
  url?: string;
  cost?: number;
  required: boolean;
  alternatives: string[];
  notes: string;
}

export interface SkillProgressionFramework {
  id: string;
  name: string;
  description: string;
  skillAreas: SkillArea[];
  progressionPath: ProgressionLevel[];
  assessmentMethods: string[];
  milestones: SkillMilestone[];
  prerequisites: string[];
}

export interface SkillArea {
  id: string;
  name: string;
  description: string;
  category: 'cognitive' | 'technical' | 'tactical' | 'strategic' | 'psychological' | 'social';
  subSkills: SubSkill[];
  masteryIndicators: string[];
  commonChallenges: string[];
}

export interface SubSkill {
  id: string;
  name: string;
  description: string;
  prerequisites: string[];
  practiceActivities: string[];
  assessmentCriteria: string[];
}

export interface ProgressionLevel {
  level: number;
  name: string;
  description: string;
  characteristics: string[];
  typicalTimeframe: string;
  requiredSkills: string[];
  capstoneActivities: string[];
  transitionCriteria: string[];
}

export interface SkillMilestone {
  id: string;
  name: string;
  description: string;
  level: number;
  skillArea: string;
  indicators: string[];
  assessmentMethod: string;
  celebration: string;
}

export interface CurriculumGeneration {
  prompt: string;
  parameters: GenerationParameters;
  constraints: GenerationConstraints;
  preferences: TeacherPreferences;
  output: GeneratedCurriculum;
  feedback: CurriculumFeedback[];
  iterations: number;
  approved: boolean;
}

export interface GenerationParameters {
  grade: string;
  skillLevel: string;
  duration: {
    weeks: number;
    sessionsPerWeek: number;
    sessionDuration: number;
  };
  focusAreas: string[];
  standards: string[];
  classSize: number;
  resources: string[];
  constraints: string[];
}

export interface GenerationConstraints {
  timeConstraints: string[];
  resourceConstraints: string[];
  standardsRequirements: string[];
  accessibilityRequirements: string[];
  technologyLimitations: string[];
  budgetConstraints: string[];
}

export interface TeacherPreferences {
  teachingStyle: 'direct' | 'inquiry' | 'collaborative' | 'project_based' | 'mixed';
  assessmentPreference: string[];
  technologyComfort: 'low' | 'medium' | 'high';
  differentiationPriority: string[];
  classroomManagement: string[];
  communicationStyle: string[];
}

export interface GeneratedCurriculum {
  template: CurriculumTemplate;
  rationale: string;
  adaptations: CurriculumAdaptation[];
  alternatives: AlternativeApproach[];
  implementation: ImplementationGuidance;
  quality: QualityMetrics;
}

export interface CurriculumAdaptation {
  reason: string;
  originalElement: string;
  adaptedElement: string;
  impact: string;
  approval: boolean;
}

export interface AlternativeApproach {
  scenario: string;
  description: string;
  modifications: string[];
  rationale: string;
}

export interface ImplementationGuidance {
  preparation: string[];
  timeline: ImplementationTimeline[];
  support: string[];
  monitoring: string[];
  troubleshooting: TroubleshootingGuide[];
}

export interface ImplementationTimeline {
  phase: string;
  duration: string;
  tasks: string[];
  deliverables: string[];
  checkpoints: string[];
}

export interface TroubleshootingGuide {
  issue: string;
  symptoms: string[];
  causes: string[];
  solutions: string[];
  prevention: string[];
}

export interface QualityMetrics {
  pedagogicalSoundness: number;
  standardsAlignment: number;
  ageAppropriateness: number;
  inclusivity: number;
  engagement: number;
  practicalImplementation: number;
  overallScore: number;
  recommendations: string[];
}

export interface CurriculumFeedback {
  id: string;
  userId: string;
  curriculumId: string;
  timestamp: Date;
  rating: number;
  category: 'content' | 'structure' | 'assessment' | 'resources' | 'implementation';
  comments: string;
  suggestions: string[];
  wouldRecommend: boolean;
  implementation: {
    attempted: boolean;
    success: boolean;
    challenges: string[];
    modifications: string[];
  };
}

export interface CertificateTemplate {
  id: string;
  name: string;
  description: string;
  design: {
    layout: string;
    colors: string[];
    fonts: string[];
    logo?: string;
    background?: string;
  };
  content: {
    title: string;
    subtitle?: string;
    bodyText: string;
    achievement: string;
    date: boolean;
    signature: boolean;
    seal: boolean;
  };
  criteria: {
    completionRate: number;
    minimumScore: number;
    timeRequirement?: number;
    skillRequirements: string[];
  };
  customizable: boolean;
  organizationBranding: boolean;
}