import {
  StudentModel,
  SpacedRepetitionItem,
  ChessProblem,
  LearningSession,
  PerformanceMetrics
} from '../types'
import { BayesianSkillTracker } from './bayesian-skill-tracker'
import * as ss from 'simple-statistics'

export interface MemoryModel {
  conceptId: string
  strength: number // 0-1, current retention strength
  difficulty: number // 0-1, intrinsic difficulty of the concept
  stability: number // days until 90% retention probability
  retrievability: number // current ease of recall (0-1)
  lastReviewDate: Date
  nextOptimalReview: Date
  reviewHistory: Array<{
    date: Date
    success: boolean
    responseTime: number
    confidence: number
    context: string
  }>
}

export interface ReviewSession {
  sessionId: string
  items: SpacedRepetitionItem[]
  scheduledDuration: number // minutes
  actualDuration?: number
  completionRate: number
  averageAccuracy: number
  adaptations: string[]
  nextRecommendedReview: Date
}

export interface AdaptiveSchedulingConfig {
  targetRetentionRate: number // 0.9 = 90% retention target
  forgettingCurveModel: 'exponential' | 'power' | 'hybrid'
  difficultyAdjustmentRate: number
  confidenceWeight: number
  spacingAlgorithm: 'sm2' | 'fsrs' | 'adaptive'
  maxInterval: number // days
  minInterval: number // days
  lapseThreshold: number // accuracy below which item is considered lapsed
}

export interface InterferenceAnalysis {
  conceptId: string
  interferingConcepts: Array<{
    conceptId: string
    interferenceStrength: number
    resolution: 'spacing' | 'discrimination' | 'interleaving'
  }>
  confusionMatrix: Map<string, number>
}

export class AdvancedSpacedRepetitionSystem {
  private memoryModels = new Map<string, MemoryModel>()
  private bayesianTracker: BayesianSkillTracker
  private interferenceMap = new Map<string, InterferenceAnalysis>()

  private readonly DEFAULT_CONFIG: AdaptiveSchedulingConfig = {
    targetRetentionRate: 0.9,
    forgettingCurveModel: 'hybrid',
    difficultyAdjustmentRate: 0.1,
    confidenceWeight: 0.3,
    spacingAlgorithm: 'adaptive',
    maxInterval: 365,
    minInterval: 1,
    lapseThreshold: 0.6
  }

  constructor(private config: AdaptiveSchedulingConfig = {} as AdaptiveSchedulingConfig) {
    this.config = { ...this.DEFAULT_CONFIG, ...config }
    this.bayesianTracker = new BayesianSkillTracker()
  }

  /**
   * Advanced scheduling using memory science and interference modeling
   */
  async scheduleOptimalReviews(
    studentModel: StudentModel,
    availableConcepts: SpacedRepetitionItem[],
    timeConstraints: {
      availableTime: number // minutes
      sessionType: 'focused' | 'mixed' | 'maintenance'
      cognitiveLoad: number // current mental fatigue (0-1)
    }
  ): Promise<ReviewSession> {
    // Update memory models based on recent performance
    await this.updateMemoryModels(studentModel, availableConcepts)

    // Calculate optimal review items considering interference
    const prioritizedItems = await this.prioritizeReviewItems(
      availableConcepts,
      timeConstraints
    )

    // Apply spacing and interleaving strategies
    const scheduledItems = this.applySpacingStrategies(
      prioritizedItems,
      timeConstraints
    )

    // Optimize for memory consolidation
    const optimizedSession = this.optimizeForConsolidation(
      scheduledItems,
      timeConstraints
    )

    // Generate session metadata
    const sessionMetadata = this.generateSessionMetadata(
      optimizedSession,
      timeConstraints
    )

    return {
      sessionId: `review-${Date.now()}`,
      items: optimizedSession,
      scheduledDuration: timeConstraints.availableTime,
      completionRate: 0,
      averageAccuracy: 0,
      adaptations: sessionMetadata.adaptations,
      nextRecommendedReview: sessionMetadata.nextReview
    }
  }

  /**
   * Process review results and update memory models
   */
  async processReviewResults(
    session: ReviewSession,
    results: Array<{
      itemId: string
      success: boolean
      responseTime: number
      confidence: number
      hintsUsed: number
      context: string
    }>
  ): Promise<{
    updatedItems: SpacedRepetitionItem[]
    memoryInsights: {
      strengthGains: Map<string, number>
      interferenceDetected: string[]
      consolidationOpportunities: string[]
    }
    nextOptimalReviews: Date[]
  }> {
    const updatedItems: SpacedRepetitionItem[] = []
    const strengthGains = new Map<string, number>()
    const interferenceDetected: string[] = []
    const consolidationOpportunities: string[] = []

    for (let i = 0; i < session.items.length && i < results.length; i++) {
      const item = session.items[i]
      const result = results[i]

      // Update memory model with new data point
      const memoryUpdate = await this.updateMemoryModel(item, result)

      // Calculate new scheduling parameters
      const updatedItem = await this.calculateNewSchedule(item, memoryUpdate)

      // Detect interference patterns
      const interference = this.detectInterference(item, result, results)
      if (interference.length > 0) {
        interferenceDetected.push(...interference)
      }

      // Identify consolidation opportunities
      if (memoryUpdate.strengthGain > 0.2) {
        consolidationOpportunities.push(item.conceptId)
      }

      strengthGains.set(item.conceptId, memoryUpdate.strengthGain)
      updatedItems.push(updatedItem)
    }

    // Update interference models
    await this.updateInterferenceModels(results)

    // Calculate next optimal review dates
    const nextReviews = updatedItems.map(item => item.nextReviewDate)

    return {
      updatedItems,
      memoryInsights: {
        strengthGains,
        interferenceDetected,
        consolidationOpportunities
      },
      nextOptimalReviews: nextReviews
    }
  }

  /**
   * Implement Free Spaced Repetition Scheduler (FSRS) algorithm
   */
  private calculateFSRSSchedule(
    item: SpacedRepetitionItem,
    performance: { success: boolean; responseTime: number; confidence: number }
  ): {
    newInterval: number
    newEaseFactor: number
    newStability: number
    retrievability: number
  } {
    const memoryModel = this.memoryModels.get(item.conceptId)
    if (!memoryModel) {
      return this.initializeFSRSParameters(item, performance)
    }

    // Calculate retrievability using forgetting curve
    const daysSinceReview = this.calculateDaysSince(memoryModel.lastReviewDate)
    const retrievability = this.calculateRetrievability(
      memoryModel.stability,
      daysSinceReview
    )

    // Update stability based on performance
    const newStability = this.updateStability(
      memoryModel.stability,
      retrievability,
      performance
    )

    // Calculate new interval
    const newInterval = this.calculateOptimalInterval(
      newStability,
      this.config.targetRetentionRate
    )

    // Update ease factor
    const newEaseFactor = this.updateEaseFactor(
      memoryModel.difficulty,
      performance,
      retrievability
    )

    return {
      newInterval: Math.max(this.config.minInterval,
                   Math.min(this.config.maxInterval, newInterval)),
      newEaseFactor,
      newStability,
      retrievability
    }
  }

  /**
   * Advanced interference detection and resolution
   */
  private detectConceptInterference(
    targetConcept: string,
    recentResults: Array<{
      itemId: string
      success: boolean
      responseTime: number
    }>
  ): InterferenceAnalysis {
    const interferingConcepts: Array<{
      conceptId: string
      interferenceStrength: number
      resolution: 'spacing' | 'discrimination' | 'interleaving'
    }> = []

    // Analyze error patterns between similar concepts
    const confusionMatrix = new Map<string, number>()

    for (const result of recentResults) {
      if (!result.success && result.itemId !== targetConcept) {
        const similarity = this.calculateConceptSimilarity(targetConcept, result.itemId)

        if (similarity > 0.7) { // High similarity indicates potential interference
          const interferenceStrength = this.calculateInterferenceStrength(
            similarity,
            result.responseTime
          )

          interferingConcepts.push({
            conceptId: result.itemId,
            interferenceStrength,
            resolution: this.determineInterferenceResolution(interferenceStrength)
          })

          confusionMatrix.set(result.itemId, interferenceStrength)
        }
      }
    }

    return {
      conceptId: targetConcept,
      interferingConcepts,
      confusionMatrix
    }
  }

  /**
   * Optimize review sequence for memory consolidation
   */
  private optimizeForConsolidation(
    items: SpacedRepetitionItem[],
    constraints: { availableTime: number; cognitiveLoad: number }
  ): SpacedRepetitionItem[] {
    // Apply principles of memory consolidation

    // 1. Distribute practice (spacing effect)
    const spacedItems = this.applySpacingEffect(items)

    // 2. Interleave similar concepts to reduce interference
    const interleavedItems = this.applyInterleaving(spacedItems)

    // 3. Order by optimal difficulty progression
    const progressiveItems = this.applyProgressiveDifficulty(interleavedItems)

    // 4. Adjust for current cognitive load
    const adaptedItems = this.adjustForCognitiveLoad(progressiveItems, constraints.cognitiveLoad)

    // 5. Ensure time constraints are met
    return this.fitToTimeConstraints(adaptedItems, constraints.availableTime)
  }

  /**
   * Personalized forgetting curve modeling
   */
  private modelPersonalizedForgettingCurve(
    studentModel: StudentModel,
    conceptHistory: Array<{
      date: Date
      retention: number
      interval: number
    }>
  ): {
    personalizedCurve: (days: number) => number
    parameters: {
      forgettingRate: number
      initialStrength: number
      stabilityFactor: number
    }
  } {
    if (conceptHistory.length < 3) {
      // Use default curve if insufficient data
      return this.getDefaultForgettingCurve()
    }

    // Fit curve to personal data using regression
    const dataPoints = conceptHistory.map(point => [
      this.calculateDaysSince(point.date),
      point.retention
    ])

    // Fit exponential decay model: R(t) = R0 * e^(-t/τ)
    const regression = this.fitExponentialDecay(dataPoints)

    return {
      personalizedCurve: (days: number) =>
        regression.initialStrength * Math.exp(-days / regression.timeConstant),
      parameters: {
        forgettingRate: 1 / regression.timeConstant,
        initialStrength: regression.initialStrength,
        stabilityFactor: regression.stability
      }
    }
  }

  // Helper methods

  private async updateMemoryModels(
    studentModel: StudentModel,
    items: SpacedRepetitionItem[]
  ): Promise<void> {
    for (const item of items) {
      if (!this.memoryModels.has(item.conceptId)) {
        // Initialize new memory model
        this.memoryModels.set(item.conceptId, {
          conceptId: item.conceptId,
          strength: 0.5,
          difficulty: item.difficulty || 0.5,
          stability: 1,
          retrievability: 0.9,
          lastReviewDate: item.lastReviewDate,
          nextOptimalReview: item.nextReviewDate,
          reviewHistory: []
        })
      }
    }
  }

  private async prioritizeReviewItems(
    items: SpacedRepetitionItem[],
    constraints: any
  ): Promise<SpacedRepetitionItem[]> {
    // Score items based on urgency, importance, and memory state
    const scoredItems = items.map(item => {
      const memoryModel = this.memoryModels.get(item.conceptId)
      const urgencyScore = this.calculateUrgencyScore(item, memoryModel)
      const importanceScore = this.calculateImportanceScore(item)
      const memoryScore = this.calculateMemoryScore(memoryModel)

      return {
        item,
        totalScore: urgencyScore * 0.4 + importanceScore * 0.3 + memoryScore * 0.3
      }
    })

    return scoredItems
      .sort((a, b) => b.totalScore - a.totalScore)
      .map(scored => scored.item)
  }

  private applySpacingStrategies(
    items: SpacedRepetitionItem[],
    constraints: any
  ): SpacedRepetitionItem[] {
    // Apply various spacing strategies based on current session type
    switch (constraints.sessionType) {
      case 'focused':
        return this.applyFocusedSpacing(items)
      case 'mixed':
        return this.applyMixedSpacing(items)
      case 'maintenance':
        return this.applyMaintenanceSpacing(items)
      default:
        return items
    }
  }

  private generateSessionMetadata(
    items: SpacedRepetitionItem[],
    constraints: any
  ): { adaptations: string[]; nextReview: Date } {
    const adaptations: string[] = []

    if (constraints.cognitiveLoad > 0.7) {
      adaptations.push('Reduced session intensity due to high cognitive load')
    }

    if (items.length < 5) {
      adaptations.push('Limited review items - focusing on high-priority concepts')
    }

    const nextReview = new Date()
    nextReview.setDate(nextReview.getDate() + 1) // Default to next day

    return { adaptations, nextReview }
  }

  private async updateMemoryModel(
    item: SpacedRepetitionItem,
    result: any
  ): Promise<{ strengthGain: number; newStability: number }> {
    const fsrsUpdate = this.calculateFSRSSchedule(item, result)

    // Update the memory model
    const memoryModel = this.memoryModels.get(item.conceptId)
    if (memoryModel) {
      const oldStrength = memoryModel.strength
      memoryModel.strength = Math.max(0, Math.min(1,
        memoryModel.strength + (result.success ? 0.1 : -0.2)))
      memoryModel.stability = fsrsUpdate.newStability
      memoryModel.retrievability = fsrsUpdate.retrievability
      memoryModel.lastReviewDate = new Date()

      return {
        strengthGain: memoryModel.strength - oldStrength,
        newStability: fsrsUpdate.newStability
      }
    }

    return { strengthGain: 0, newStability: 1 }
  }

  private async calculateNewSchedule(
    item: SpacedRepetitionItem,
    memoryUpdate: any
  ): Promise<SpacedRepetitionItem> {
    const fsrsParams = this.calculateFSRSSchedule(item, {
      success: memoryUpdate.strengthGain > 0,
      responseTime: 5000, // Default
      confidence: 0.8 // Default
    })

    const nextReviewDate = new Date()
    nextReviewDate.setDate(nextReviewDate.getDate() + fsrsParams.newInterval)

    return {
      ...item,
      currentInterval: fsrsParams.newInterval,
      easeFactor: fsrsParams.newEaseFactor,
      nextReviewDate,
      lastReviewDate: new Date()
    }
  }

  private detectInterference(
    item: SpacedRepetitionItem,
    result: any,
    allResults: any[]
  ): string[] {
    // Simplified interference detection
    const interference: string[] = []

    if (!result.success && result.responseTime > 10000) {
      interference.push('slow_response_interference')
    }

    return interference
  }

  private async updateInterferenceModels(results: any[]): Promise<void> {
    // Update interference patterns based on session results
    // This would analyze patterns across all results to update the interference map
  }

  // Additional helper methods for FSRS implementation

  private initializeFSRSParameters(item: SpacedRepetitionItem, performance: any) {
    return {
      newInterval: 1,
      newEaseFactor: 2.5,
      newStability: 1,
      retrievability: 0.9
    }
  }

  private calculateDaysSince(date: Date): number {
    return Math.floor((Date.now() - date.getTime()) / (1000 * 60 * 60 * 24))
  }

  private calculateRetrievability(stability: number, daysSince: number): number {
    return Math.exp(-daysSince / stability)
  }

  private updateStability(oldStability: number, retrievability: number, performance: any): number {
    const stabilityIncrease = performance.success ? 1.2 : 0.8
    return oldStability * stabilityIncrease * (1 + retrievability * 0.1)
  }

  private calculateOptimalInterval(stability: number, targetRetention: number): number {
    return Math.round(stability * Math.log(targetRetention) / Math.log(0.9))
  }

  private updateEaseFactor(difficulty: number, performance: any, retrievability: number): number {
    const baseEase = 2.5
    const adjustment = performance.success ? 0.1 : -0.2
    return Math.max(1.3, baseEase + adjustment * retrievability)
  }

  private calculateConceptSimilarity(concept1: string, concept2: string): number {
    // Simplified similarity calculation
    return 0.5 // Would implement actual similarity metric
  }

  private calculateInterferenceStrength(similarity: number, responseTime: number): number {
    return similarity * (responseTime > 10000 ? 1.5 : 1.0)
  }

  private determineInterferenceResolution(strength: number): 'spacing' | 'discrimination' | 'interleaving' {
    if (strength > 0.8) return 'discrimination'
    if (strength > 0.5) return 'interleaving'
    return 'spacing'
  }

  private applySpacingEffect(items: SpacedRepetitionItem[]): SpacedRepetitionItem[] {
    // Apply spacing effect principles
    return items
  }

  private applyInterleaving(items: SpacedRepetitionItem[]): SpacedRepetitionItem[] {
    // Apply interleaving for similar concepts
    return items
  }

  private applyProgressiveDifficulty(items: SpacedRepetitionItem[]): SpacedRepetitionItem[] {
    // Order by progressive difficulty
    return items.sort((a, b) => (a.difficulty || 0.5) - (b.difficulty || 0.5))
  }

  private adjustForCognitiveLoad(items: SpacedRepetitionItem[], cognitiveLoad: number): SpacedRepetitionItem[] {
    // Reduce number of items if cognitive load is high
    const maxItems = Math.max(3, Math.floor(10 * (1 - cognitiveLoad)))
    return items.slice(0, maxItems)
  }

  private fitToTimeConstraints(items: SpacedRepetitionItem[], availableTime: number): SpacedRepetitionItem[] {
    // Estimate 2 minutes per item on average
    const maxItems = Math.floor(availableTime / 2)
    return items.slice(0, maxItems)
  }

  private getDefaultForgettingCurve() {
    return {
      personalizedCurve: (days: number) => 0.9 * Math.exp(-days / 7),
      parameters: {
        forgettingRate: 1/7,
        initialStrength: 0.9,
        stabilityFactor: 1.0
      }
    }
  }

  private fitExponentialDecay(dataPoints: number[][]) {
    // Simplified regression - would use proper curve fitting
    return {
      initialStrength: 0.9,
      timeConstant: 7,
      stability: 1.0
    }
  }

  private calculateUrgencyScore(item: SpacedRepetitionItem, memoryModel?: MemoryModel): number {
    const daysPastDue = Math.max(0, this.calculateDaysSince(item.nextReviewDate))
    return Math.min(1, daysPastDue / 7) // Max urgency after 7 days overdue
  }

  private calculateImportanceScore(item: SpacedRepetitionItem): number {
    // Based on item difficulty and frequency of use
    return (item.difficulty || 0.5) * 0.7 + 0.3
  }

  private calculateMemoryScore(memoryModel?: MemoryModel): number {
    if (!memoryModel) return 0.5
    return 1 - memoryModel.strength // Lower strength = higher priority
  }

  private applyFocusedSpacing(items: SpacedRepetitionItem[]): SpacedRepetitionItem[] {
    // Focus on fewer items with more repetition
    return items.slice(0, 5)
  }

  private applyMixedSpacing(items: SpacedRepetitionItem[]): SpacedRepetitionItem[] {
    // Mix of old and new items
    return items
  }

  private applyMaintenanceSpacing(items: SpacedRepetitionItem[]): SpacedRepetitionItem[] {
    // Quick review of many items
    return items.slice(0, 15)
  }
}

export const defaultSpacedRepetitionConfig: AdaptiveSchedulingConfig = {
  targetRetentionRate: 0.9,
  forgettingCurveModel: 'hybrid',
  difficultyAdjustmentRate: 0.1,
  confidenceWeight: 0.3,
  spacingAlgorithm: 'adaptive',
  maxInterval: 365,
  minInterval: 1,
  lapseThreshold: 0.6
}