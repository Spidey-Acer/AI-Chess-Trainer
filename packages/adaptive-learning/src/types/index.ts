import { z } from 'zod'

// Skill Ratings and Assessment Types
export interface SkillRating {
  level: number // 0-100 scale
  confidence: number // Confidence interval (0-1)
  lastAssessed: Date
  assessmentCount: number
  trend: 'improving' | 'stable' | 'declining'
}

export interface StudentModel {
  userId: string
  
  // Core chess skills
  skills: {
    tactical: SkillRating
    strategic: SkillRating
    endgame: SkillRating
    opening: SkillRating
    calculation: SkillRating
    timeManagement: SkillRating
    patternRecognition: SkillRating
    positionalPlay: SkillRating
  }
  
  // Learning characteristics
  learningProfile: {
    learningRate: number // How quickly they acquire new skills (0-1)
    retentionRate: number // How well they retain knowledge (0-1)
    optimalDifficulty: number // Preferred challenge level (0-1)
    optimalSessionLength: number // Minutes
    preferredLearningStyle: 'visual' | 'analytical' | 'practical' | 'mixed'
    motivationType: 'intrinsic' | 'extrinsic' | 'mixed'
  }
  
  // Performance patterns
  performancePatterns: {
    timeOfDayPerformance: Map<number, number> // Hour (0-23) -> performance multiplier
    fatigueCurve: number[] // Performance degradation over session time
    streakBonus: number // Performance boost from winning streaks
    tiltSusceptibility: number // How much losses affect performance (0-1)
  }
  
  // Weakness tracking
  weaknesses: WeaknessPattern[]
  
  // Learning history
  recentSessions: LearningSession[]
  totalTrainingTime: number
  lastActiveDate: Date
}

export interface WeaknessPattern {
  type: string // e.g., 'back_rank_mate', 'pawn_endgames', 'time_pressure'
  severity: number // 0-1 scale
  frequency: number // How often this weakness appears
  lastOccurred: Date
  improvementRate: number // Rate of improvement (-1 to 1)
  relatedConcepts: string[]
}

export interface LearningSession {
  sessionId: string
  startTime: Date
  endTime: Date
  problemsSolved: number
  accuracy: number
  focusScore: number // Measure of concentration/engagement
  skillsTargeted: string[]
  performanceRating: number
}

// Bayesian Skill Tracking
export interface SkillProbability {
  mean: number
  variance: number
  samples: number
  priorWeight: number
}

export interface PerformanceEvidence {
  problemId: string
  success: boolean
  timeSpent: number
  hintsUsed: number
  attemptNumber: number
  timestamp: Date
}

export interface DifficultyRating {
  overall: number // 0-1 scale
  components: {
    tactical: number
    positional: number
    calculation: number
    timeConstraint: number
    conceptual: number
  }
}

// Content and Problem Types
export interface ChessProblem {
  id: string
  fen: string
  solution: string[] // Array of moves in UCI notation
  type: ProblemType
  difficulty: DifficultyRating
  themes: string[]
  averageSolveTime: number
  successRate: number
  explanation?: string
  hints?: string[]
  relatedConcepts: string[]
}

export type ProblemType = 
  | 'tactical_puzzle'
  | 'positional_evaluation'
  | 'endgame_technique'
  | 'opening_theory'
  | 'calculation_exercise'
  | 'pattern_recognition'
  | 'strategic_planning'
  | 'time_management'

// Learning Goals and Objectives
export interface LearningGoal {
  id: string
  userId: string
  title: string
  targetSkill: string
  targetLevel: number
  currentLevel: number
  deadline?: Date
  priority: 'high' | 'medium' | 'low'
  status: 'active' | 'completed' | 'paused'
  milestones: Milestone[]
}

export interface Milestone {
  description: string
  targetValue: number
  currentValue: number
  completed: boolean
  completedAt?: Date
}

// Spaced Repetition
export interface SpacedRepetitionItem {
  itemId: string
  userId: string
  type: 'concept' | 'pattern' | 'position' | 'opening_line'
  content: any
  currentInterval: number // Days until next review
  easeFactor: number // Difficulty modifier (1.3 - 2.5)
  repetitions: number
  lastReviewDate: Date
  nextReviewDate: Date
  averageRecallRate: number
}

export interface ReviewSchedule {
  userId: string
  date: Date
  items: SpacedRepetitionItem[]
  estimatedDuration: number // Minutes
  priority: 'urgent' | 'normal' | 'optional'
}

// Content Recommendation
export interface ContentRecommendation {
  problem: ChessProblem
  score: number // Recommendation score (0-1)
  reasoning: {
    skillAlignment: number
    difficultyMatch: number
    novelty: number
    relevanceToGoals: number
    spacedRepetitionDue: boolean
  }
}

export interface LearningPath {
  userId: string
  pathId: string
  title: string
  description: string
  stages: LearningStage[]
  currentStage: number
  progress: number // 0-100
  estimatedCompletion: Date
}

export interface LearningStage {
  stageNumber: number
  title: string
  skills: string[]
  requiredMastery: number // 0-100
  problems: ChessProblem[]
  completed: boolean
  completedAt?: Date
}

// Performance Metrics
export interface PerformanceMetrics {
  userId: string
  period: 'daily' | 'weekly' | 'monthly' | 'all_time'
  metrics: {
    problemsSolved: number
    accuracy: number
    averageDifficulty: number
    timeSpent: number
    skillGrowth: Map<string, number>
    streakDays: number
    consistencyScore: number
  }
}

// Difficulty Adjustment
export interface DifficultyAdjustment {
  currentDifficulty: number
  targetSuccessRate: number
  actualSuccessRate: number
  adjustment: number // Amount to adjust (-1 to 1)
  reason: string
}

// A/B Testing
export interface ExperimentConfig {
  experimentId: string
  name: string
  hypothesis: string
  variants: ExperimentVariant[]
  metrics: string[]
  startDate: Date
  endDate?: Date
  status: 'planning' | 'running' | 'completed' | 'cancelled'
}

export interface ExperimentVariant {
  variantId: string
  name: string
  description: string
  allocation: number // Percentage of users (0-100)
  parameters: Record<string, any>
}

export interface ExperimentResult {
  experimentId: string
  variantId: string
  metrics: Record<string, number>
  sampleSize: number
  statisticalSignificance: number
  winner: boolean
}

// Learning State Management
export interface LearningState {
  userId: string
  currentSession?: LearningSession
  studentModel: StudentModel
  activeGoals: LearningGoal[]
  reviewSchedule: ReviewSchedule
  recentPerformance: PerformanceMetrics
  experimentAssignments: Map<string, string> // experimentId -> variantId
}

export interface LearningEvent {
  eventId: string
  userId: string
  timestamp: Date
  type: LearningEventType
  data: Record<string, any>
}

export type LearningEventType =
  | 'problem_attempted'
  | 'problem_solved'
  | 'hint_requested'
  | 'session_started'
  | 'session_ended'
  | 'skill_assessed'
  | 'goal_updated'
  | 'review_completed'
  | 'milestone_achieved'

// Validation Schemas
export const SkillRatingSchema = z.object({
  level: z.number().min(0).max(100),
  confidence: z.number().min(0).max(1),
  lastAssessed: z.date(),
  assessmentCount: z.number().int().nonnegative(),
  trend: z.enum(['improving', 'stable', 'declining'])
})

export const DifficultyRatingSchema = z.object({
  overall: z.number().min(0).max(1),
  components: z.object({
    tactical: z.number().min(0).max(1),
    positional: z.number().min(0).max(1),
    calculation: z.number().min(0).max(1),
    timeConstraint: z.number().min(0).max(1),
    conceptual: z.number().min(0).max(1)
  })
})

export const ChessProblemSchema = z.object({
  id: z.string(),
  fen: z.string(),
  solution: z.array(z.string()),
  type: z.enum([
    'tactical_puzzle',
    'positional_evaluation',
    'endgame_technique',
    'opening_theory',
    'calculation_exercise',
    'pattern_recognition',
    'strategic_planning',
    'time_management'
  ]),
  difficulty: DifficultyRatingSchema,
  themes: z.array(z.string()),
  averageSolveTime: z.number(),
  successRate: z.number().min(0).max(1),
  explanation: z.string().optional(),
  hints: z.array(z.string()).optional(),
  relatedConcepts: z.array(z.string())
})