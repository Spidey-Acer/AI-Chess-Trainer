import {
  StudentModel,
  ChessProblem,
  LearningSession,
  DifficultyMetrics,
  PerformancePattern,
  FlowStateIndicator
} from '../types'
import { BayesianSkillTracker } from './bayesian-skill-tracker'
import * as ss from 'simple-statistics'

export interface DifficultyAdjustmentConfig {
  targetSuccessRate: number
  flowStateRange: { min: number; max: number }
  adaptationSpeed: number
  confidenceThreshold: number
  minimumSessionsForAdjustment: number
  maxDifficultyChange: number
}

export interface RealTimeDifficultyContext {
  currentProblem: ChessProblem
  sessionProgress: number
  recentPerformance: Array<{
    problemId: string
    success: boolean
    timeSpent: number
    hintsUsed: number
  }>
  currentFlowState: FlowStateIndicator
  cognitiveLoad: number
}

export interface DifficultyRecommendation {
  suggestedDifficulty: number
  confidence: number
  reasoning: {
    performanceTrend: 'improving' | 'declining' | 'stable'
    flowStateAlignment: number
    cognitiveLoadFactor: number
    skillProgression: number
  }
  adjustmentType: 'immediate' | 'next_problem' | 'next_session'
}

export class DynamicDifficultyAdjustmentEngine {
  private bayesianTracker: BayesianSkillTracker
  private performanceHistory = new Map<string, PerformancePattern[]>()

  private readonly DEFAULT_CONFIG: DifficultyAdjustmentConfig = {
    targetSuccessRate: 0.75,
    flowStateRange: { min: 0.6, max: 0.85 },
    adaptationSpeed: 0.2,
    confidenceThreshold: 0.7,
    minimumSessionsForAdjustment: 3,
    maxDifficultyChange: 0.3
  }

  constructor(
    private config: DifficultyAdjustmentConfig = {} as DifficultyAdjustmentConfig
  ) {
    this.config = { ...this.DEFAULT_CONFIG, ...config }
    this.bayesianTracker = new BayesianSkillTracker()
  }

  /**
   * Real-time difficulty adjustment during active learning session
   */
  async adjustDifficultyRealTime(
    studentModel: StudentModel,
    context: RealTimeDifficultyContext
  ): Promise<DifficultyRecommendation> {
    const currentDifficulty = context.currentProblem.difficulty.overall

    // Analyze recent performance pattern
    const performanceTrend = this.analyzePerformanceTrend(context.recentPerformance)

    // Calculate optimal difficulty based on multiple factors
    const optimalDifficulty = await this.calculateOptimalDifficulty(
      studentModel,
      context
    )

    // Determine adjustment confidence
    const confidence = this.calculateAdjustmentConfidence(
      studentModel,
      context,
      performanceTrend
    )

    // Calculate flow state alignment
    const flowAlignment = this.calculateFlowStateAlignment(
      context.currentFlowState,
      currentDifficulty
    )

    // Determine if immediate adjustment is needed
    const adjustmentType = this.determineAdjustmentTiming(
      context,
      performanceTrend,
      confidence
    )

    const suggestedDifficulty = this.applyAdjustmentConstraints(
      currentDifficulty,
      optimalDifficulty,
      adjustmentType
    )

    return {
      suggestedDifficulty,
      confidence,
      reasoning: {
        performanceTrend,
        flowStateAlignment: flowAlignment,
        cognitiveLoadFactor: this.calculateCognitiveLoadFactor(context.cognitiveLoad),
        skillProgression: this.calculateSkillProgression(studentModel, context.currentProblem)
      },
      adjustmentType
    }
  }

  /**
   * Session-level difficulty calibration
   */
  async calibrateSessionDifficulty(
    studentModel: StudentModel,
    plannedProblems: ChessProblem[],
    sessionGoals: { targetSkills: string[]; timeLimit: number }
  ): Promise<ChessProblem[]> {
    const calibratedProblems: ChessProblem[] = []

    // Calculate session difficulty curve
    const difficultyProgression = this.calculateSessionDifficultyProgression(
      studentModel,
      plannedProblems.length,
      sessionGoals
    )

    for (let i = 0; i < plannedProblems.length; i++) {
      const problem = plannedProblems[i]
      const targetDifficulty = difficultyProgression[i]

      // Adjust problem difficulty while maintaining its core characteristics
      const calibratedProblem = await this.calibrateProblemDifficulty(
        problem,
        targetDifficulty,
        studentModel
      )

      calibratedProblems.push(calibratedProblem)
    }

    return calibratedProblems
  }

  /**
   * Long-term difficulty adaptation based on learning trajectory
   */
  async adaptLongTermDifficulty(
    studentModel: StudentModel,
    learningHistory: LearningSession[],
    futureGoals: { skill: string; targetLevel: number; timeframe: number }[]
  ): Promise<{
    recommendedDifficultyRange: { min: number; max: number }
    adaptationStrategy: 'gradual' | 'aggressive' | 'plateau_breaking'
    projectedTimeline: { skill: string; estimatedDaysToTarget: number }[]
  }> {
    // Analyze learning velocity for each skill
    const learningVelocities = this.calculateLearningVelocities(
      studentModel,
      learningHistory
    )

    // Identify plateau patterns
    const plateauAnalysis = this.detectPlateauPatterns(learningHistory)

    // Calculate optimal difficulty progression
    const difficultyProgression = this.calculateLongTermProgression(
      studentModel,
      learningVelocities,
      futureGoals
    )

    // Determine adaptation strategy
    const strategy = this.selectAdaptationStrategy(
      plateauAnalysis,
      learningVelocities,
      futureGoals
    )

    // Project timeline for goal achievement
    const timeline = this.projectGoalTimeline(
      studentModel,
      learningVelocities,
      futureGoals,
      strategy
    )

    return {
      recommendedDifficultyRange: difficultyProgression,
      adaptationStrategy: strategy,
      projectedTimeline: timeline
    }
  }

  /**
   * Adaptive testing for precise skill assessment
   */
  async conductAdaptiveTesting(
    studentModel: StudentModel,
    testDomain: string,
    availableProblems: ChessProblem[],
    targetPrecision: number = 0.1
  ): Promise<{
    estimatedSkillLevel: number
    confidence: number
    problemsUsed: ChessProblem[]
    testingPath: Array<{
      problem: ChessProblem
      response: boolean
      updatedEstimate: number
      informationGain: number
    }>
  }> {
    const testingPath: Array<{
      problem: ChessProblem
      response: boolean
      updatedEstimate: number
      informationGain: number
    }> = []

    let currentEstimate = this.getInitialSkillEstimate(studentModel, testDomain)
    let confidence = 0.3 // Start with low confidence

    // Filter problems relevant to test domain
    const relevantProblems = availableProblems.filter(p =>
      this.problemRelatesToDomain(p, testDomain)
    )

    while (confidence < targetPrecision && testingPath.length < 15) {
      // Select most informative problem
      const nextProblem = this.selectMostInformativeProblem(
        relevantProblems,
        currentEstimate,
        testingPath.map(t => t.problem)
      )

      if (!nextProblem) break

      // Simulate or get actual response
      const response = await this.simulateStudentResponse(
        nextProblem,
        currentEstimate
      )

      // Update skill estimate using IRT
      const { newEstimate, informationGain } = this.updateSkillEstimateIRT(
        currentEstimate,
        nextProblem,
        response
      )

      // Update confidence based on information gained
      confidence = this.updateConfidence(confidence, informationGain)

      testingPath.push({
        problem: nextProblem,
        response,
        updatedEstimate: newEstimate,
        informationGain
      })

      currentEstimate = newEstimate
    }

    return {
      estimatedSkillLevel: currentEstimate,
      confidence,
      problemsUsed: testingPath.map(t => t.problem),
      testingPath
    }
  }

  // Private helper methods

  private analyzePerformanceTrend(
    recentPerformance: Array<{
      problemId: string
      success: boolean
      timeSpent: number
      hintsUsed: number
    }>
  ): 'improving' | 'declining' | 'stable' {
    if (recentPerformance.length < 3) return 'stable'

    const successRates = this.calculateRollingSuccessRates(recentPerformance, 3)
    const trend = ss.linearRegression(
      successRates.map((rate, index) => [index, rate])
    )

    if (trend.m > 0.05) return 'improving'
    if (trend.m < -0.05) return 'declining'
    return 'stable'
  }

  private async calculateOptimalDifficulty(
    studentModel: StudentModel,
    context: RealTimeDifficultyContext
  ): Promise<number> {
    const skillLevel = this.getRelevantSkillLevel(
      studentModel,
      context.currentProblem
    )

    // Base difficulty on Zone of Proximal Development
    const zpdOptimal = (skillLevel / 100) + 0.15

    // Adjust for flow state
    const flowAdjustment = this.calculateFlowStateAdjustment(
      context.currentFlowState
    )

    // Adjust for cognitive load
    const cognitiveLoadAdjustment = this.calculateCognitiveLoadAdjustment(
      context.cognitiveLoad
    )

    // Adjust for session progress (easier at start/end, harder in middle)
    const sessionProgressAdjustment = this.calculateSessionProgressAdjustment(
      context.sessionProgress
    )

    return Math.max(0.1, Math.min(1.0,
      zpdOptimal + flowAdjustment + cognitiveLoadAdjustment + sessionProgressAdjustment
    ))
  }

  private calculateAdjustmentConfidence(
    studentModel: StudentModel,
    context: RealTimeDifficultyContext,
    trend: 'improving' | 'declining' | 'stable'
  ): number {
    let confidence = 0.5

    // Higher confidence with more data
    confidence += Math.min(0.3, context.recentPerformance.length * 0.05)

    // Higher confidence with consistent trends
    if (trend !== 'stable') {
      confidence += 0.2
    }

    // Lower confidence if student model is uncertain
    const skillConfidence = this.getAverageSkillConfidence(studentModel)
    confidence *= skillConfidence

    return Math.max(0.1, Math.min(1.0, confidence))
  }

  private calculateFlowStateAlignment(
    flowState: FlowStateIndicator,
    currentDifficulty: number
  ): number {
    const optimalChallenge = flowState.challenge
    const currentSkill = flowState.skill

    // Calculate how well current difficulty aligns with flow state
    const idealDifficulty = optimalChallenge / currentSkill
    const alignment = 1 - Math.abs(currentDifficulty - idealDifficulty)

    return Math.max(0, alignment)
  }

  private determineAdjustmentTiming(
    context: RealTimeDifficultyContext,
    trend: 'improving' | 'declining' | 'stable',
    confidence: number
  ): 'immediate' | 'next_problem' | 'next_session' {
    // Immediate adjustment for clear declining performance
    if (trend === 'declining' && confidence > 0.7) {
      return 'immediate'
    }

    // High cognitive load or poor flow state
    if (context.cognitiveLoad > 0.8 || context.currentFlowState.engagement < 0.4) {
      return 'immediate'
    }

    // Adjustment for next problem if trend is clear
    if (confidence > 0.6) {
      return 'next_problem'
    }

    return 'next_session'
  }

  private applyAdjustmentConstraints(
    currentDifficulty: number,
    optimalDifficulty: number,
    timing: 'immediate' | 'next_problem' | 'next_session'
  ): number {
    const maxChange = timing === 'immediate' ? this.config.maxDifficultyChange * 0.5 :
                     timing === 'next_problem' ? this.config.maxDifficultyChange :
                     this.config.maxDifficultyChange * 1.5

    const change = optimalDifficulty - currentDifficulty
    const constrainedChange = Math.max(-maxChange, Math.min(maxChange, change))

    return Math.max(0.1, Math.min(1.0, currentDifficulty + constrainedChange))
  }

  private calculateSessionDifficultyProgression(
    studentModel: StudentModel,
    problemCount: number,
    goals: { targetSkills: string[]; timeLimit: number }
  ): number[] {
    const progression: number[] = []
    const baseLevel = this.getAverageSkillLevel(studentModel, goals.targetSkills)

    for (let i = 0; i < problemCount; i++) {
      const sessionProgress = i / (problemCount - 1)

      // U-shaped difficulty curve: easier at start/end, harder in middle
      const difficultyMultiplier = 0.8 + 0.4 * (1 - Math.abs(0.5 - sessionProgress) * 2)

      const targetDifficulty = (baseLevel / 100) * difficultyMultiplier
      progression.push(Math.max(0.1, Math.min(1.0, targetDifficulty)))
    }

    return progression
  }

  private async calibrateProblemDifficulty(
    problem: ChessProblem,
    targetDifficulty: number,
    studentModel: StudentModel
  ): Promise<ChessProblem> {
    // Create adjusted version without modifying original
    const calibratedProblem: ChessProblem = {
      ...problem,
      difficulty: {
        ...problem.difficulty,
        overall: targetDifficulty
      }
    }

    // Adjust specific difficulty components proportionally
    const difficultyRatio = targetDifficulty / problem.difficulty.overall
    calibratedProblem.difficulty.tactical *= difficultyRatio
    calibratedProblem.difficulty.positional *= difficultyRatio
    calibratedProblem.difficulty.calculation *= difficultyRatio

    return calibratedProblem
  }

  private calculateLearningVelocities(
    studentModel: StudentModel,
    history: LearningSession[]
  ): Map<string, number> {
    const velocities = new Map<string, number>()

    // Group sessions by skill focus
    const skillSessions = new Map<string, LearningSession[]>()

    for (const session of history) {
      const primarySkill = this.identifyPrimarySkill(session)
      if (!skillSessions.has(primarySkill)) {
        skillSessions.set(primarySkill, [])
      }
      skillSessions.get(primarySkill)!.push(session)
    }

    // Calculate velocity for each skill
    for (const [skill, sessions] of skillSessions) {
      if (sessions.length < 3) {
        velocities.set(skill, 0)
        continue
      }

      // Calculate improvement rate over time
      const improvements = sessions.map((session, index) => {
        if (index === 0) return 0
        return this.calculateSessionImprovement(sessions[index - 1], session)
      }).slice(1)

      const avgImprovement = ss.mean(improvements)
      velocities.set(skill, avgImprovement)
    }

    return velocities
  }

  // Additional utility methods...

  private calculateRollingSuccessRates(
    performance: Array<{ success: boolean }>,
    windowSize: number
  ): number[] {
    const rates: number[] = []

    for (let i = windowSize - 1; i < performance.length; i++) {
      const window = performance.slice(i - windowSize + 1, i + 1)
      const successRate = window.filter(p => p.success).length / window.length
      rates.push(successRate)
    }

    return rates
  }

  private getRelevantSkillLevel(
    studentModel: StudentModel,
    problem: ChessProblem
  ): number {
    const skillMap: Record<string, keyof StudentModel['skills']> = {
      'tactical_puzzle': 'tactical',
      'positional_evaluation': 'positionalPlay',
      'endgame_technique': 'endgame',
      'opening_theory': 'opening'
    }

    const skillKey = skillMap[problem.type] || 'tactical'
    return (studentModel.skills as any)[skillKey]?.level || 50
  }

  private getAverageSkillLevel(
    studentModel: StudentModel,
    skills: string[]
  ): number {
    const levels = skills.map(skill =>
      (studentModel.skills as any)[skill]?.level || 50
    )
    return ss.mean(levels)
  }

  private getAverageSkillConfidence(studentModel: StudentModel): number {
    const confidences = Object.values(studentModel.skills).map(skill => skill.confidence)
    return ss.mean(confidences)
  }

  private calculateFlowStateAdjustment(flowState: FlowStateIndicator): number {
    // Adjust difficulty based on flow state indicators
    if (flowState.engagement < 0.4) return -0.1 // Make easier
    if (flowState.engagement > 0.8 && flowState.challenge < 0.6) return 0.1 // Make harder
    return 0
  }

  private calculateCognitiveLoadAdjustment(cognitiveLoad: number): number {
    // Reduce difficulty if cognitive load is too high
    if (cognitiveLoad > 0.8) return -0.15
    if (cognitiveLoad < 0.4) return 0.05
    return 0
  }

  private calculateSessionProgressAdjustment(progress: number): number {
    // U-shaped curve for session progress
    return -0.1 * Math.abs(0.5 - progress) * 2
  }

  private calculateCognitiveLoadFactor(cognitiveLoad: number): number {
    return Math.max(0, 1 - cognitiveLoad)
  }

  private calculateSkillProgression(
    studentModel: StudentModel,
    problem: ChessProblem
  ): number {
    const skillLevel = this.getRelevantSkillLevel(studentModel, problem)
    const problemDifficulty = problem.difficulty.overall * 100
    return Math.max(0, (problemDifficulty - skillLevel) / 100)
  }

  private detectPlateauPatterns(history: LearningSession[]): {
    hasPlateaus: boolean
    plateauSkills: string[]
    plateauDuration: number
  } {
    // Simplified plateau detection
    return {
      hasPlateaus: false,
      plateauSkills: [],
      plateauDuration: 0
    }
  }

  private calculateLongTermProgression(
    studentModel: StudentModel,
    velocities: Map<string, number>,
    goals: Array<{ skill: string; targetLevel: number; timeframe: number }>
  ): { min: number; max: number } {
    // Calculate recommended difficulty range for long-term growth
    return { min: 0.4, max: 0.8 }
  }

  private selectAdaptationStrategy(
    plateauAnalysis: any,
    velocities: Map<string, number>,
    goals: any[]
  ): 'gradual' | 'aggressive' | 'plateau_breaking' {
    return 'gradual'
  }

  private projectGoalTimeline(
    studentModel: StudentModel,
    velocities: Map<string, number>,
    goals: Array<{ skill: string; targetLevel: number; timeframe: number }>,
    strategy: string
  ): Array<{ skill: string; estimatedDaysToTarget: number }> {
    return goals.map(goal => ({
      skill: goal.skill,
      estimatedDaysToTarget: Math.max(30, goal.timeframe * 30) // Simplified
    }))
  }

  private getInitialSkillEstimate(studentModel: StudentModel, domain: string): number {
    return (studentModel.skills as any)[domain]?.level || 50
  }

  private problemRelatesToDomain(problem: ChessProblem, domain: string): boolean {
    const domainMap: Record<string, string[]> = {
      tactical: ['tactical_puzzle', 'pattern_recognition'],
      positional: ['positional_evaluation', 'strategic_planning'],
      endgame: ['endgame_technique']
    }

    return domainMap[domain]?.includes(problem.type) || false
  }

  private selectMostInformativeProblem(
    problems: ChessProblem[],
    currentEstimate: number,
    usedProblems: ChessProblem[]
  ): ChessProblem | null {
    // Select problem with difficulty closest to current skill estimate
    const unusedProblems = problems.filter(p =>
      !usedProblems.some(used => used.id === p.id)
    )

    if (unusedProblems.length === 0) return null

    return unusedProblems.reduce((best, problem) => {
      const distanceToCurrent = Math.abs(problem.difficulty.overall - currentEstimate / 100)
      const distanceToBest = Math.abs(best.difficulty.overall - currentEstimate / 100)
      return distanceToCurrent < distanceToBest ? problem : best
    })
  }

  private async simulateStudentResponse(
    problem: ChessProblem,
    skillLevel: number
  ): Promise<boolean> {
    // Simulate student response based on IRT model
    const difficulty = problem.difficulty.overall * 100
    const successProbability = 1 / (1 + Math.exp(-(skillLevel - difficulty) / 15))
    return Math.random() < successProbability
  }

  private updateSkillEstimateIRT(
    currentEstimate: number,
    problem: ChessProblem,
    response: boolean
  ): { newEstimate: number; informationGain: number } {
    const difficulty = problem.difficulty.overall * 100
    const discrimination = 1.0 // Simplified

    // Update using IRT maximum likelihood
    const expectedSuccess = 1 / (1 + Math.exp(-discrimination * (currentEstimate - difficulty)))
    const error = response ? (1 - expectedSuccess) : -expectedSuccess

    const informationGain = Math.abs(error)
    const learningRate = 0.3
    const newEstimate = currentEstimate + learningRate * error * 10

    return {
      newEstimate: Math.max(0, Math.min(100, newEstimate)),
      informationGain
    }
  }

  private updateConfidence(currentConfidence: number, informationGain: number): number {
    return Math.min(1.0, currentConfidence + informationGain * 0.1)
  }

  private identifyPrimarySkill(session: LearningSession): string {
    // Simplified - identify the most practiced skill in session
    return 'tactical' // Default
  }

  private calculateSessionImprovement(
    previousSession: LearningSession,
    currentSession: LearningSession
  ): number {
    // Calculate improvement between sessions
    return Math.random() * 0.1 // Simplified
  }
}

export const defaultDDAConfig: DifficultyAdjustmentConfig = {
  targetSuccessRate: 0.75,
  flowStateRange: { min: 0.6, max: 0.85 },
  adaptationSpeed: 0.2,
  confidenceThreshold: 0.7,
  minimumSessionsForAdjustment: 3,
  maxDifficultyChange: 0.3
}