import {
  StudentModel,
  LearningSession,
  PerformanceMetrics,
  ChessProblem
} from '../types'
import * as ss from 'simple-statistics'

export interface ABTestExperiment {
  experimentId: string
  name: string
  description: string
  hypothesis: string
  status: 'draft' | 'active' | 'paused' | 'completed' | 'cancelled'
  startDate: Date
  endDate?: Date
  targetSampleSize: number
  actualSampleSize: number
  variants: ABTestVariant[]
  primaryMetric: string
  secondaryMetrics: string[]
  segmentationCriteria?: {
    skillLevel?: { min: number; max: number }
    learningStyle?: string[]
    previousExperience?: string[]
  }
  statisticalPower: number
  minDetectableEffect: number
  confidenceLevel: number
}

export interface ABTestVariant {
  variantId: string
  name: string
  description: string
  weight: number // Traffic allocation (0-1)
  configuration: {
    algorithmType?: string
    parameters?: Record<string, any>
    contentStrategy?: string
    difficultyAdjustment?: number
    spacingMultiplier?: number
    [key: string]: any
  }
  metrics: {
    participantCount: number
    conversionRate: number
    engagementMetrics: Record<string, number>
    learningOutcomes: Record<string, number>
  }
}

export interface ABTestResult {
  experimentId: string
  significantResults: Array<{
    metric: string
    winner: string
    confidenceLevel: number
    effect: number
    pValue: number
  }>
  detailedAnalysis: {
    variantComparisons: Array<{
      variantA: string
      variantB: string
      metrics: Record<string, {
        meanA: number
        meanB: number
        difference: number
        standardError: number
        tStatistic: number
        pValue: number
        confidenceInterval: { lower: number; upper: number }
      }>
    }>
    segmentAnalysis: Record<string, any>
    timeSeriesAnalysis: Array<{
      date: Date
      variantMetrics: Record<string, number>
    }>
  }
  recommendations: string[]
  nextSteps: string[]
}

export interface ExperimentConfig {
  autoStop: boolean // Stop when significance is reached
  earlyStoppingChecks: boolean // Perform interim analysis
  minimumRuntime: number // days
  maximumRuntime: number // days
  guardRails: Array<{
    metric: string
    threshold: number
    action: 'alert' | 'pause' | 'stop'
  }>
  trafficRamping: {
    enabled: boolean
    initialPercentage: number
    rampUpDays: number
  }
}

export interface LearningOptimizationTest extends ABTestExperiment {
  learningContext: {
    targetSkills: string[]
    difficultyRange: { min: number; max: number }
    sessionTypes: string[]
    expectedLearningGains: Record<string, number>
  }
  educationalMetrics: {
    learningEfficiency: string // time to mastery
    retentionRate: string // knowledge retention
    transferability: string // skill transfer to new contexts
    engagement: string // student engagement metrics
  }
}

export class ABTestingFramework {
  private activeExperiments = new Map<string, ABTestExperiment>()
  private participantAssignments = new Map<string, Map<string, string>>()
  private experimentResults = new Map<string, any[]>()

  constructor() {
    // Initialize framework
  }

  /**
   * Create and configure a new A/B test experiment
   */
  async createExperiment(
    experimentConfig: {
      name: string
      description: string
      hypothesis: string
      variants: Omit<ABTestVariant, 'metrics'>[]
      primaryMetric: string
      secondaryMetrics: string[]
      targetSampleSize: number
      segmentationCriteria?: any
      guardRails?: ExperimentConfig['guardRails']
    }
  ): Promise<ABTestExperiment> {
    const experimentId = `exp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`

    // Validate experiment configuration
    this.validateExperimentConfig(experimentConfig)

    // Calculate statistical requirements
    const statisticalParams = this.calculateStatisticalRequirements(
      experimentConfig.targetSampleSize,
      0.05, // alpha
      0.8,  // power
      0.05  // minimum detectable effect
    )

    const experiment: ABTestExperiment = {
      experimentId,
      name: experimentConfig.name,
      description: experimentConfig.description,
      hypothesis: experimentConfig.hypothesis,
      status: 'draft',
      startDate: new Date(),
      targetSampleSize: experimentConfig.targetSampleSize,
      actualSampleSize: 0,
      variants: experimentConfig.variants.map(variant => ({
        ...variant,
        metrics: {
          participantCount: 0,
          conversionRate: 0,
          engagementMetrics: {},
          learningOutcomes: {}
        }
      })),
      primaryMetric: experimentConfig.primaryMetric,
      secondaryMetrics: experimentConfig.secondaryMetrics,
      segmentationCriteria: experimentConfig.segmentationCriteria,
      statisticalPower: statisticalParams.power,
      minDetectableEffect: statisticalParams.minDetectableEffect,
      confidenceLevel: 0.95
    }

    // Store experiment
    this.activeExperiments.set(experimentId, experiment)

    return experiment
  }

  /**
   * Assign participants to experiment variants
   */
  async assignParticipant(
    studentModel: StudentModel,
    experimentId: string
  ): Promise<{
    assigned: boolean
    variantId?: string
    experimentConfig?: Record<string, any>
  }> {
    const experiment = this.activeExperiments.get(experimentId)

    if (!experiment || experiment.status !== 'active') {
      return { assigned: false }
    }

    // Check if participant meets segmentation criteria
    if (!this.meetsSegmentationCriteria(studentModel, experiment.segmentationCriteria)) {
      return { assigned: false }
    }

    // Check if already assigned
    const existingAssignment = this.participantAssignments.get(studentModel.userId)?.get(experimentId)
    if (existingAssignment) {
      const variant = experiment.variants.find(v => v.variantId === existingAssignment)
      return {
        assigned: true,
        variantId: existingAssignment,
        experimentConfig: variant?.configuration
      }
    }

    // Assign to variant using deterministic hashing
    const assignedVariant = this.assignToVariant(studentModel.userId, experiment)

    // Store assignment
    if (!this.participantAssignments.has(studentModel.userId)) {
      this.participantAssignments.set(studentModel.userId, new Map())
    }
    this.participantAssignments.get(studentModel.userId)!.set(experimentId, assignedVariant.variantId)

    // Update experiment metrics
    assignedVariant.metrics.participantCount++
    experiment.actualSampleSize++

    return {
      assigned: true,
      variantId: assignedVariant.variantId,
      experimentConfig: assignedVariant.configuration
    }
  }

  /**
   * Track experiment events and metrics
   */
  async trackEvent(
    participantId: string,
    experimentId: string,
    eventType: string,
    eventData: {
      metric: string
      value: number
      timestamp?: Date
      context?: Record<string, any>
    }
  ): Promise<void> {
    const experiment = this.activeExperiments.get(experimentId)
    const variantAssignment = this.participantAssignments.get(participantId)?.get(experimentId)

    if (!experiment || !variantAssignment) {
      return
    }

    // Store event data
    if (!this.experimentResults.has(experimentId)) {
      this.experimentResults.set(experimentId, [])
    }

    this.experimentResults.get(experimentId)!.push({
      participantId,
      variantId: variantAssignment,
      eventType,
      metric: eventData.metric,
      value: eventData.value,
      timestamp: eventData.timestamp || new Date(),
      context: eventData.context
    })

    // Update real-time metrics
    this.updateVariantMetrics(experiment, variantAssignment, eventData)

    // Check for early stopping conditions
    if (experiment.actualSampleSize > 100) { // Minimum sample size for analysis
      await this.checkEarlyStoppingConditions(experimentId)
    }
  }

  /**
   * Analyze experiment results and determine statistical significance
   */
  async analyzeExperiment(experimentId: string): Promise<ABTestResult> {
    const experiment = this.activeExperiments.get(experimentId)
    const results = this.experimentResults.get(experimentId)

    if (!experiment || !results) {
      throw new Error(`Experiment ${experimentId} not found`)
    }

    // Perform statistical analysis
    const significantResults = await this.performStatisticalAnalysis(
      experiment,
      results
    )

    // Generate detailed analysis
    const detailedAnalysis = await this.generateDetailedAnalysis(
      experiment,
      results
    )

    // Generate recommendations
    const recommendations = this.generateRecommendations(
      experiment,
      significantResults,
      detailedAnalysis
    )

    return {
      experimentId,
      significantResults,
      detailedAnalysis,
      recommendations,
      nextSteps: this.generateNextSteps(significantResults, recommendations)
    }
  }

  /**
   * Create learning-specific A/B tests
   */
  async createLearningOptimizationTest(
    testConfig: {
      name: string
      targetSkills: string[]
      hypotheses: {
        control: string // Current approach
        variant: string // New approach
      }
      algorithmVariants: Array<{
        name: string
        algorithmType: 'difficulty_adjustment' | 'content_selection' | 'spacing_algorithm'
        parameters: Record<string, any>
      }>
      expectedImpact: {
        learningSpeed: number // expected % improvement
        retention: number
        engagement: number
      }
    }
  ): Promise<LearningOptimizationTest> {
    // Create variants for learning algorithm testing
    const variants = testConfig.algorithmVariants.map((variant, index) => ({
      variantId: `variant_${index}`,
      name: variant.name,
      description: `Algorithm: ${variant.algorithmType}`,
      weight: 1 / testConfig.algorithmVariants.length,
      configuration: {
        algorithmType: variant.algorithmType,
        parameters: variant.parameters
      }
    }))

    // Create base experiment
    const baseExperiment = await this.createExperiment({
      name: testConfig.name,
      description: `Learning optimization test for ${testConfig.targetSkills.join(', ')}`,
      hypothesis: `${testConfig.hypotheses.variant} will outperform ${testConfig.hypotheses.control}`,
      variants,
      primaryMetric: 'learning_efficiency',
      secondaryMetrics: ['retention_rate', 'engagement_score', 'time_to_mastery'],
      targetSampleSize: this.calculateOptimalSampleSize(testConfig.expectedImpact.learningSpeed)
    })

    // Extend with learning-specific properties
    const learningTest: LearningOptimizationTest = {
      ...baseExperiment,
      learningContext: {
        targetSkills: testConfig.targetSkills,
        difficultyRange: { min: 0.3, max: 0.8 },
        sessionTypes: ['practice', 'assessment', 'review'],
        expectedLearningGains: testConfig.expectedImpact
      },
      educationalMetrics: {
        learningEfficiency: 'problems_solved_per_hour',
        retentionRate: 'knowledge_retention_after_week',
        transferability: 'performance_on_new_problems',
        engagement: 'session_completion_rate'
      }
    }

    return learningTest
  }

  /**
   * Multi-armed bandit optimization for real-time learning
   */
  async optimizeWithBandit(
    experimentId: string,
    contextualFeatures: {
      studentSkillLevel: number
      sessionType: string
      timeOfDay: number
      recentPerformance: number[]
    }
  ): Promise<{
    selectedVariant: string
    confidence: number
    expectedReward: number
  }> {
    const experiment = this.activeExperiments.get(experimentId)
    if (!experiment) {
      throw new Error(`Experiment ${experimentId} not found`)
    }

    // Use Thompson Sampling for variant selection
    const variantScores = this.calculateThompsonSamplingScores(
      experiment,
      contextualFeatures
    )

    // Select variant with highest score
    const selectedVariantId = Object.keys(variantScores).reduce((a, b) =>
      variantScores[a] > variantScores[b] ? a : b
    )

    return {
      selectedVariant: selectedVariantId,
      confidence: this.calculateConfidence(variantScores[selectedVariantId]),
      expectedReward: variantScores[selectedVariantId]
    }
  }

  // Private helper methods

  private validateExperimentConfig(config: any): void {
    // Validate traffic allocation sums to 1
    const totalWeight = config.variants.reduce((sum: number, v: any) => sum + v.weight, 0)
    if (Math.abs(totalWeight - 1) > 0.01) {
      throw new Error('Variant weights must sum to 1')
    }

    // Validate sample size
    if (config.targetSampleSize < 100) {
      throw new Error('Target sample size must be at least 100')
    }
  }

  private calculateStatisticalRequirements(
    sampleSize: number,
    alpha: number,
    power: number,
    effect: number
  ): { power: number; minDetectableEffect: number } {
    // Simplified statistical power calculation
    return {
      power,
      minDetectableEffect: effect
    }
  }

  private meetsSegmentationCriteria(
    studentModel: StudentModel,
    criteria?: any
  ): boolean {
    if (!criteria) return true

    // Check skill level criteria
    if (criteria.skillLevel) {
      const avgSkillLevel = this.calculateAverageSkillLevel(studentModel)
      if (avgSkillLevel < criteria.skillLevel.min || avgSkillLevel > criteria.skillLevel.max) {
        return false
      }
    }

    // Check learning style criteria
    if (criteria.learningStyle) {
      if (!criteria.learningStyle.includes(studentModel.learningProfile.preferredLearningStyle)) {
        return false
      }
    }

    return true
  }

  private assignToVariant(participantId: string, experiment: ABTestExperiment): ABTestVariant {
    // Use deterministic hashing for consistent assignment
    const hash = this.hashString(participantId + experiment.experimentId)
    const normalizedHash = hash / Math.pow(2, 32) // Normalize to 0-1

    let cumulativeWeight = 0
    for (const variant of experiment.variants) {
      cumulativeWeight += variant.weight
      if (normalizedHash < cumulativeWeight) {
        return variant
      }
    }

    // Fallback to last variant
    return experiment.variants[experiment.variants.length - 1]
  }

  private hashString(str: string): number {
    let hash = 0
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i)
      hash = ((hash << 5) - hash) + char
      hash = hash & hash // Convert to 32-bit integer
    }
    return Math.abs(hash)
  }

  private updateVariantMetrics(
    experiment: ABTestExperiment,
    variantId: string,
    eventData: any
  ): void {
    const variant = experiment.variants.find(v => v.variantId === variantId)
    if (!variant) return

    // Update metrics based on event type
    if (eventData.metric === experiment.primaryMetric) {
      // Update primary metric
      variant.metrics.engagementMetrics[eventData.metric] = eventData.value
    }

    // Update learning outcomes
    if (eventData.metric.startsWith('learning_')) {
      variant.metrics.learningOutcomes[eventData.metric] = eventData.value
    }
  }

  private async checkEarlyStoppingConditions(experimentId: string): Promise<void> {
    const experiment = this.activeExperiments.get(experimentId)
    if (!experiment) return

    // Perform interim analysis
    const interimResults = await this.analyzeExperiment(experimentId)

    // Check for significant results
    const hasSignificantResult = interimResults.significantResults.some(
      result => result.confidenceLevel > 0.95
    )

    if (hasSignificantResult && experiment.actualSampleSize > experiment.targetSampleSize * 0.5) {
      // Stop experiment early
      experiment.status = 'completed'
      experiment.endDate = new Date()
    }
  }

  private async performStatisticalAnalysis(
    experiment: ABTestExperiment,
    results: any[]
  ): Promise<ABTestResult['significantResults']> {
    const significantResults: ABTestResult['significantResults'] = []

    // Group results by variant
    const variantResults = new Map<string, any[]>()
    for (const result of results) {
      if (!variantResults.has(result.variantId)) {
        variantResults.set(result.variantId, [])
      }
      variantResults.get(result.variantId)!.push(result)
    }

    // Perform t-tests between variants
    const variants = Array.from(variantResults.keys())
    for (let i = 0; i < variants.length; i++) {
      for (let j = i + 1; j < variants.length; j++) {
        const variantA = variants[i]
        const variantB = variants[j]

        const resultsA = variantResults.get(variantA)!
        const resultsB = variantResults.get(variantB)!

        // Perform t-test for primary metric
        const tTestResult = this.performTTest(
          resultsA.map(r => r.value),
          resultsB.map(r => r.value)
        )

        if (tTestResult.pValue < 0.05) {
          significantResults.push({
            metric: experiment.primaryMetric,
            winner: tTestResult.meanA > tTestResult.meanB ? variantA : variantB,
            confidenceLevel: 1 - tTestResult.pValue,
            effect: Math.abs(tTestResult.meanA - tTestResult.meanB) /
                   Math.sqrt((tTestResult.varianceA + tTestResult.varianceB) / 2),
            pValue: tTestResult.pValue
          })
        }
      }
    }

    return significantResults
  }

  private performTTest(
    dataA: number[],
    dataB: number[]
  ): {
    meanA: number
    meanB: number
    varianceA: number
    varianceB: number
    tStatistic: number
    pValue: number
  } {
    const meanA = ss.mean(dataA)
    const meanB = ss.mean(dataB)
    const varianceA = ss.variance(dataA)
    const varianceB = ss.variance(dataB)

    const pooledStandardError = Math.sqrt(
      (varianceA / dataA.length) + (varianceB / dataB.length)
    )

    const tStatistic = (meanA - meanB) / pooledStandardError
    const degreesOfFreedom = dataA.length + dataB.length - 2

    // Simplified p-value calculation (would use proper t-distribution)
    const pValue = this.approximatePValue(Math.abs(tStatistic), degreesOfFreedom)

    return {
      meanA,
      meanB,
      varianceA,
      varianceB,
      tStatistic,
      pValue
    }
  }

  private approximatePValue(tStat: number, df: number): number {
    // Very simplified p-value approximation
    if (tStat > 2.0) return 0.05
    if (tStat > 1.96) return 0.05
    return 0.1
  }

  private async generateDetailedAnalysis(
    experiment: ABTestExperiment,
    results: any[]
  ): Promise<ABTestResult['detailedAnalysis']> {
    return {
      variantComparisons: [],
      segmentAnalysis: {},
      timeSeriesAnalysis: []
    }
  }

  private generateRecommendations(
    experiment: ABTestExperiment,
    significantResults: any[],
    detailedAnalysis: any
  ): string[] {
    const recommendations: string[] = []

    if (significantResults.length > 0) {
      const winningVariant = significantResults[0].winner
      recommendations.push(`Implement ${winningVariant} as the new default algorithm`)
      recommendations.push('Monitor performance for any unexpected behaviors')
    } else {
      recommendations.push('Continue testing with larger sample size')
      recommendations.push('Consider testing more extreme variations')
    }

    return recommendations
  }

  private generateNextSteps(
    significantResults: any[],
    recommendations: string[]
  ): string[] {
    return ['Prepare rollout plan', 'Set up monitoring dashboard']
  }

  private calculateAverageSkillLevel(studentModel: StudentModel): number {
    const skillValues = Object.values(studentModel.skills).map(skill => skill.level)
    return ss.mean(skillValues)
  }

  private calculateOptimalSampleSize(expectedEffect: number): number {
    // Simplified sample size calculation
    return Math.max(200, Math.ceil(1000 / expectedEffect))
  }

  private calculateThompsonSamplingScores(
    experiment: ABTestExperiment,
    contextualFeatures: any
  ): Record<string, number> {
    const scores: Record<string, number> = {}

    for (const variant of experiment.variants) {
      // Sample from beta distribution based on variant performance
      const alpha = variant.metrics.participantCount * variant.metrics.conversionRate + 1
      const beta = variant.metrics.participantCount * (1 - variant.metrics.conversionRate) + 1

      // Simplified beta sampling (would use proper beta distribution)
      scores[variant.variantId] = Math.random() * (alpha / (alpha + beta))
    }

    return scores
  }

  private calculateConfidence(score: number): number {
    return Math.min(0.99, Math.max(0.5, score))
  }
}

export const defaultABTestConfig = {
  minSampleSize: 100,
  maxRuntime: 30, // days
  significanceLevel: 0.05,
  statisticalPower: 0.8
}