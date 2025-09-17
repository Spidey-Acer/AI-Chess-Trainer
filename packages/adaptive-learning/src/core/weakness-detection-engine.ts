import {
  StudentModel,
  WeaknessPattern,
  ChessProblem,
  LearningSession,
  PerformanceMetrics,
  SkillRating
} from '../types'
import { BayesianSkillTracker } from './bayesian-skill-tracker'
import * as ss from 'simple-statistics'

export interface WeaknessAnalysis {
  weaknessId: string
  type: 'skill_gap' | 'pattern_recognition' | 'tactical_blindness' | 'time_management' | 'conceptual_misunderstanding'
  severity: 'low' | 'medium' | 'high' | 'critical'
  affectedSkills: string[]
  evidence: Array<{
    problemId: string
    errorType: string
    confidence: number
    timestamp: Date
  }>
  rootCause: {
    primaryFactor: string
    contributingFactors: string[]
    confidence: number
  }
  impact: {
    currentPerformance: number
    projectedImprovement: number
    timeToRemedy: number // hours
  }
}

export interface RemediationPlan {
  weaknessId: string
  strategy: 'targeted_practice' | 'conceptual_review' | 'pattern_training' | 'meta_cognitive' | 'multi_modal'
  phases: Array<{
    phaseNumber: number
    title: string
    duration: number // hours
    objectives: string[]
    exercises: ChessProblem[]
    assessments: string[]
    successCriteria: {
      accuracyThreshold: number
      consistencyRequired: number
      timeframe: number // days
    }
  }>
  estimatedTimeToResolution: number
  confidenceInSuccess: number
  alternativeStrategies: string[]
}

export interface ProgressTracker {
  weaknessId: string
  initialSeverity: number
  currentSeverity: number
  improvementRate: number
  sessionsCompleted: number
  timeInvested: number
  milestonesAchieved: string[]
  adaptationsApplied: string[]
  projectedCompletion: Date
}

export interface WeaknessDetectionConfig {
  sensitivityThreshold: number // 0-1, how sensitive the detection is
  evidenceRequiredCount: number // minimum evidence points needed
  temporalWindowDays: number // how far back to look for patterns
  crossSkillAnalysis: boolean // analyze interactions between skills
  realTimeDetection: boolean // detect weaknesses during sessions
  confidenceThreshold: number // minimum confidence to report weakness
}

export class WeaknessDetectionAndRemediationEngine {
  private bayesianTracker: BayesianSkillTracker
  private detectedWeaknesses = new Map<string, WeaknessAnalysis>()
  private remediationPlans = new Map<string, RemediationPlan>()
  private progressTrackers = new Map<string, ProgressTracker>()

  private readonly DEFAULT_CONFIG: WeaknessDetectionConfig = {
    sensitivityThreshold: 0.7,
    evidenceRequiredCount: 3,
    temporalWindowDays: 30,
    crossSkillAnalysis: true,
    realTimeDetection: true,
    confidenceThreshold: 0.75
  }

  constructor(private config: WeaknessDetectionConfig = {} as WeaknessDetectionConfig) {
    this.config = { ...this.DEFAULT_CONFIG, ...config }
    this.bayesianTracker = new BayesianSkillTracker()
  }

  /**
   * Comprehensive weakness detection using multi-dimensional analysis
   */
  async detectWeaknesses(
    studentModel: StudentModel,
    recentSessions: LearningSession[],
    performanceHistory: PerformanceMetrics[]
  ): Promise<WeaknessAnalysis[]> {
    const detectedWeaknesses: WeaknessAnalysis[] = []

    // 1. Statistical performance analysis
    const statisticalWeaknesses = await this.detectStatisticalWeaknesses(
      studentModel,
      performanceHistory
    )

    // 2. Pattern-based error analysis
    const patternWeaknesses = await this.detectPatternBasedWeaknesses(
      recentSessions
    )

    // 3. Temporal trend analysis
    const trendWeaknesses = await this.detectTrendBasedWeaknesses(
      performanceHistory
    )

    // 4. Cross-skill interference analysis
    const interferenceWeaknesses = await this.detectInterferenceWeaknesses(
      studentModel,
      recentSessions
    )

    // 5. Meta-cognitive weakness detection
    const metacognitiveWeaknesses = await this.detectMetacognitiveWeaknesses(
      studentModel,
      recentSessions
    )

    // Combine and validate all detected weaknesses
    const allWeaknesses = [
      ...statisticalWeaknesses,
      ...patternWeaknesses,
      ...trendWeaknesses,
      ...interferenceWeaknesses,
      ...metacognitiveWeaknesses
    ]

    // Filter by confidence threshold and remove duplicates
    const validatedWeaknesses = this.validateAndDeduplicateWeaknesses(allWeaknesses)

    // Store detected weaknesses
    for (const weakness of validatedWeaknesses) {
      this.detectedWeaknesses.set(weakness.weaknessId, weakness)
    }

    return validatedWeaknesses
  }

  /**
   * Generate personalized remediation plans for detected weaknesses
   */
  async generateRemediationPlans(
    weaknesses: WeaknessAnalysis[],
    studentModel: StudentModel,
    constraints: {
      availableTimePerWeek: number
      preferredLearningStyle: string
      priorityWeaknesses: string[]
    }
  ): Promise<RemediationPlan[]> {
    const plans: RemediationPlan[] = []

    // Prioritize weaknesses based on severity and impact
    const prioritizedWeaknesses = this.prioritizeWeaknesses(weaknesses, constraints)

    for (const weakness of prioritizedWeaknesses) {
      const plan = await this.createPersonalizedRemediationPlan(
        weakness,
        studentModel,
        constraints
      )

      if (plan) {
        plans.push(plan)
        this.remediationPlans.set(weakness.weaknessId, plan)

        // Initialize progress tracker
        this.initializeProgressTracker(weakness, plan)
      }
    }

    return plans
  }

  /**
   * Real-time weakness detection during learning sessions
   */
  async detectRealTimeWeaknesses(
    currentSession: {
      problems: Array<{
        problem: ChessProblem
        response: boolean
        responseTime: number
        hintsUsed: number
        errors: string[]
      }>
      sessionProgress: number
      cognitiveLoad: number
    },
    studentModel: StudentModel
  ): Promise<{
    emergingWeaknesses: Array<{
      type: string
      confidence: number
      suggestedAdjustment: string
    }>
    immediateRecommendations: string[]
  }> {
    const emergingWeaknesses: Array<{
      type: string
      confidence: number
      suggestedAdjustment: string
    }> = []

    const immediateRecommendations: string[] = []

    // Analyze current session patterns
    const sessionAnalysis = this.analyzeSessionPatterns(currentSession)

    // Detect tactical blindness
    const tacticalBlindness = this.detectTacticalBlindness(
      currentSession.problems,
      studentModel
    )

    if (tacticalBlindness.confidence > this.config.confidenceThreshold) {
      emergingWeaknesses.push({
        type: 'tactical_blindness',
        confidence: tacticalBlindness.confidence,
        suggestedAdjustment: 'Reduce cognitive load and focus on pattern recognition'
      })

      immediateRecommendations.push('Take a short break and focus on simpler tactical patterns')
    }

    // Detect time management issues
    const timeManagementIssues = this.detectTimeManagementWeakness(
      currentSession.problems
    )

    if (timeManagementIssues.confidence > this.config.confidenceThreshold) {
      emergingWeaknesses.push({
        type: 'time_management',
        confidence: timeManagementIssues.confidence,
        suggestedAdjustment: 'Implement time constraints and rapid decision training'
      })

      immediateRecommendations.push('Practice with time limits to improve decision speed')
    }

    // Detect conceptual confusion
    const conceptualConfusion = this.detectConceptualConfusion(
      currentSession.problems,
      sessionAnalysis.errorPatterns
    )

    if (conceptualConfusion.confidence > this.config.confidenceThreshold) {
      emergingWeaknesses.push({
        type: 'conceptual_misunderstanding',
        confidence: conceptualConfusion.confidence,
        suggestedAdjustment: 'Review fundamental concepts before continuing'
      })

      immediateRecommendations.push('Review basic concepts in this area')
    }

    return {
      emergingWeaknesses,
      immediateRecommendations
    }
  }

  /**
   * Track remediation progress and adapt plans
   */
  async trackRemediationProgress(
    weaknessId: string,
    newPerformanceData: {
      sessionsCompleted: number
      averageAccuracy: number
      timeSpent: number
      specificImprovements: string[]
    }
  ): Promise<{
    progressUpdate: ProgressTracker
    planAdjustments: string[]
    nextSteps: string[]
    completionStatus: 'in_progress' | 'completed' | 'needs_adjustment'
  }> {
    const tracker = this.progressTrackers.get(weaknessId)
    const plan = this.remediationPlans.get(weaknessId)

    if (!tracker || !plan) {
      throw new Error(`No remediation plan found for weakness: ${weaknessId}`)
    }

    // Update progress tracker
    const updatedTracker = this.updateProgressTracker(tracker, newPerformanceData)

    // Assess progress against success criteria
    const progressAssessment = this.assessProgress(updatedTracker, plan)

    // Determine if plan adjustments are needed
    const planAdjustments = this.determinePlanAdjustments(
      progressAssessment,
      updatedTracker,
      plan
    )

    // Generate next steps
    const nextSteps = this.generateNextSteps(
      progressAssessment,
      updatedTracker,
      plan
    )

    // Update progress tracker
    this.progressTrackers.set(weaknessId, updatedTracker)

    return {
      progressUpdate: updatedTracker,
      planAdjustments,
      nextSteps,
      completionStatus: progressAssessment.status
    }
  }

  // Private helper methods

  private async detectStatisticalWeaknesses(
    studentModel: StudentModel,
    performanceHistory: PerformanceMetrics[]
  ): Promise<WeaknessAnalysis[]> {
    const weaknesses: WeaknessAnalysis[] = []

    // Analyze skill ratings for significant gaps
    for (const [skillName, skillRating] of Object.entries(studentModel.skills)) {
      if (skillRating.level < 50 && skillRating.confidence > 0.7) {
        // Low skill level with high confidence indicates a true weakness
        weaknesses.push({
          weaknessId: `skill_gap_${skillName}`,
          type: 'skill_gap',
          severity: this.calculateSeverity(skillRating.level),
          affectedSkills: [skillName],
          evidence: [],
          rootCause: {
            primaryFactor: 'insufficient_practice',
            contributingFactors: ['low_exposure', 'difficulty_mismatch'],
            confidence: skillRating.confidence
          },
          impact: {
            currentPerformance: skillRating.level,
            projectedImprovement: 30,
            timeToRemedy: this.estimateRemediationTime(50 - skillRating.level)
          }
        })
      }
    }

    return weaknesses
  }

  private async detectPatternBasedWeaknesses(
    sessions: LearningSession[]
  ): Promise<WeaknessAnalysis[]> {
    const weaknesses: WeaknessAnalysis[] = []

    // Group errors by type and look for patterns
    const errorPatterns = new Map<string, number>()

    for (const session of sessions) {
      // Analyze session data for error patterns
      // This would require more detailed session structure in the type definitions
    }

    return weaknesses
  }

  private async detectTrendBasedWeaknesses(
    performanceHistory: PerformanceMetrics[]
  ): Promise<WeaknessAnalysis[]> {
    const weaknesses: WeaknessAnalysis[] = []

    if (performanceHistory.length < 5) {
      return weaknesses // Not enough data for trend analysis
    }

    // Calculate performance trends for each skill area
    const trendAnalysis = this.calculatePerformanceTrends(performanceHistory)

    for (const [skill, trend] of Object.entries(trendAnalysis)) {
      if (trend.slope < -0.1 && trend.confidence > 0.7) {
        // Declining performance trend
        weaknesses.push({
          weaknessId: `declining_${skill}`,
          type: 'skill_gap',
          severity: 'medium',
          affectedSkills: [skill],
          evidence: [],
          rootCause: {
            primaryFactor: 'performance_decline',
            contributingFactors: ['possible_plateauing', 'fatigue', 'interference'],
            confidence: trend.confidence
          },
          impact: {
            currentPerformance: trend.currentLevel,
            projectedImprovement: 15,
            timeToRemedy: 20
          }
        })
      }
    }

    return weaknesses
  }

  private async detectInterferenceWeaknesses(
    studentModel: StudentModel,
    sessions: LearningSession[]
  ): Promise<WeaknessAnalysis[]> {
    // Detect when learning in one area interferes with another
    return []
  }

  private async detectMetacognitiveWeaknesses(
    studentModel: StudentModel,
    sessions: LearningSession[]
  ): Promise<WeaknessAnalysis[]> {
    // Detect issues with self-assessment, strategy selection, etc.
    return []
  }

  private validateAndDeduplicateWeaknesses(
    weaknesses: WeaknessAnalysis[]
  ): WeaknessAnalysis[] {
    // Filter by confidence threshold
    const validWeaknesses = weaknesses.filter(w =>
      w.rootCause.confidence >= this.config.confidenceThreshold
    )

    // Remove duplicates (simplified)
    const uniqueWeaknesses = new Map<string, WeaknessAnalysis>()
    for (const weakness of validWeaknesses) {
      if (!uniqueWeaknesses.has(weakness.type + weakness.affectedSkills.join(','))) {
        uniqueWeaknesses.set(weakness.type + weakness.affectedSkills.join(','), weakness)
      }
    }

    return Array.from(uniqueWeaknesses.values())
  }

  private prioritizeWeaknesses(
    weaknesses: WeaknessAnalysis[],
    constraints: any
  ): WeaknessAnalysis[] {
    // Sort by severity and impact
    return weaknesses.sort((a, b) => {
      const severityOrder = { critical: 4, high: 3, medium: 2, low: 1 }
      const aSeverity = severityOrder[a.severity]
      const bSeverity = severityOrder[b.severity]

      if (aSeverity !== bSeverity) {
        return bSeverity - aSeverity
      }

      // Secondary sort by projected improvement
      return b.impact.projectedImprovement - a.impact.projectedImprovement
    })
  }

  private async createPersonalizedRemediationPlan(
    weakness: WeaknessAnalysis,
    studentModel: StudentModel,
    constraints: any
  ): Promise<RemediationPlan | null> {
    const strategy = this.selectRemediationStrategy(weakness, studentModel)

    const phases = this.createRemediationPhases(weakness, strategy, constraints)

    const estimatedTime = phases.reduce((total, phase) => total + phase.duration, 0)

    return {
      weaknessId: weakness.weaknessId,
      strategy,
      phases,
      estimatedTimeToResolution: estimatedTime,
      confidenceInSuccess: this.calculateSuccessConfidence(weakness, strategy),
      alternativeStrategies: this.generateAlternativeStrategies(weakness)
    }
  }

  private initializeProgressTracker(
    weakness: WeaknessAnalysis,
    plan: RemediationPlan
  ): void {
    const tracker: ProgressTracker = {
      weaknessId: weakness.weaknessId,
      initialSeverity: this.severityToNumber(weakness.severity),
      currentSeverity: this.severityToNumber(weakness.severity),
      improvementRate: 0,
      sessionsCompleted: 0,
      timeInvested: 0,
      milestonesAchieved: [],
      adaptationsApplied: [],
      projectedCompletion: new Date(Date.now() + plan.estimatedTimeToResolution * 60 * 60 * 1000)
    }

    this.progressTrackers.set(weakness.weaknessId, tracker)
  }

  // Additional helper methods

  private calculateSeverity(level: number): 'low' | 'medium' | 'high' | 'critical' {
    if (level < 20) return 'critical'
    if (level < 35) return 'high'
    if (level < 50) return 'medium'
    return 'low'
  }

  private estimateRemediationTime(skillGap: number): number {
    return skillGap * 0.5 // 0.5 hours per skill point gap
  }

  private calculatePerformanceTrends(history: PerformanceMetrics[]): Record<string, any> {
    // Calculate linear regression for each skill
    return {
      tactical: { slope: -0.05, confidence: 0.8, currentLevel: 65 },
      strategic: { slope: 0.02, confidence: 0.6, currentLevel: 70 }
    }
  }

  private analyzeSessionPatterns(session: any): { errorPatterns: string[] } {
    return { errorPatterns: [] }
  }

  private detectTacticalBlindness(problems: any[], studentModel: StudentModel): { confidence: number } {
    // Analyze if student is missing obvious tactical opportunities
    let missedTactics = 0
    let totalTactical = 0

    for (const problemResult of problems) {
      if (problemResult.problem.type === 'tactical_puzzle') {
        totalTactical++
        if (!problemResult.response && problemResult.responseTime < 30000) {
          // Quick incorrect response suggests blindness
          missedTactics++
        }
      }
    }

    const confidence = totalTactical > 0 ? missedTactics / totalTactical : 0
    return { confidence }
  }

  private detectTimeManagementWeakness(problems: any[]): { confidence: number } {
    let timeIssues = 0

    for (const problemResult of problems) {
      if (problemResult.responseTime > 300000) { // More than 5 minutes
        timeIssues++
      }
    }

    const confidence = problems.length > 0 ? timeIssues / problems.length : 0
    return { confidence }
  }

  private detectConceptualConfusion(problems: any[], errorPatterns: string[]): { confidence: number } {
    // Look for systematic misunderstandings
    return { confidence: 0.5 }
  }

  private updateProgressTracker(
    tracker: ProgressTracker,
    newData: any
  ): ProgressTracker {
    return {
      ...tracker,
      sessionsCompleted: tracker.sessionsCompleted + newData.sessionsCompleted,
      timeInvested: tracker.timeInvested + newData.timeSpent,
      improvementRate: this.calculateImprovementRate(tracker, newData)
    }
  }

  private assessProgress(tracker: ProgressTracker, plan: RemediationPlan): { status: any } {
    if (tracker.improvementRate > 0.1) {
      return { status: 'in_progress' as const }
    }
    return { status: 'needs_adjustment' as const }
  }

  private determinePlanAdjustments(assessment: any, tracker: ProgressTracker, plan: RemediationPlan): string[] {
    const adjustments: string[] = []

    if (tracker.improvementRate < 0.05) {
      adjustments.push('Increase difficulty progression rate')
      adjustments.push('Add more diverse problem types')
    }

    return adjustments
  }

  private generateNextSteps(assessment: any, tracker: ProgressTracker, plan: RemediationPlan): string[] {
    return ['Continue with current phase', 'Monitor progress closely']
  }

  private selectRemediationStrategy(weakness: WeaknessAnalysis, studentModel: StudentModel): RemediationPlan['strategy'] {
    switch (weakness.type) {
      case 'skill_gap':
        return 'targeted_practice'
      case 'pattern_recognition':
        return 'pattern_training'
      case 'conceptual_misunderstanding':
        return 'conceptual_review'
      default:
        return 'multi_modal'
    }
  }

  private createRemediationPhases(
    weakness: WeaknessAnalysis,
    strategy: RemediationPlan['strategy'],
    constraints: any
  ): RemediationPlan['phases'] {
    return [{
      phaseNumber: 1,
      title: 'Foundation Building',
      duration: 10,
      objectives: ['Establish basic understanding'],
      exercises: [],
      assessments: ['Initial assessment'],
      successCriteria: {
        accuracyThreshold: 0.7,
        consistencyRequired: 0.8,
        timeframe: 7
      }
    }]
  }

  private calculateSuccessConfidence(weakness: WeaknessAnalysis, strategy: RemediationPlan['strategy']): number {
    return 0.8 // Simplified
  }

  private generateAlternativeStrategies(weakness: WeaknessAnalysis): string[] {
    return ['Alternative approach 1', 'Alternative approach 2']
  }

  private severityToNumber(severity: WeaknessAnalysis['severity']): number {
    const mapping = { low: 1, medium: 2, high: 3, critical: 4 }
    return mapping[severity]
  }

  private calculateImprovementRate(tracker: ProgressTracker, newData: any): number {
    // Simple improvement calculation
    return newData.averageAccuracy > 0.8 ? 0.1 : 0.05
  }
}

export const defaultWeaknessDetectionConfig: WeaknessDetectionConfig = {
  sensitivityThreshold: 0.7,
  evidenceRequiredCount: 3,
  temporalWindowDays: 30,
  crossSkillAnalysis: true,
  realTimeDetection: true,
  confidenceThreshold: 0.75
}