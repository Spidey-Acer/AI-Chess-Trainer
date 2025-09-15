import {
  SpacedRepetitionItem,
  ReviewSchedule,
  StudentModel
} from '../types'
import { addDays, differenceInDays, isAfter } from 'date-fns'

export class ChessSpacedRepetition {
  // SM-2 algorithm constants
  private readonly MIN_EASE_FACTOR = 1.3
  private readonly MAX_EASE_FACTOR = 2.5
  private readonly INITIAL_EASE_FACTOR = 2.5
  private readonly EASE_FACTOR_ADJUSTMENT = 0.1
  
  // Chess-specific constants
  private readonly CONCEPT_RETENTION_BONUS = 0.15 // Concepts are remembered longer
  private readonly PATTERN_RETENTION_PENALTY = 0.1 // Patterns need more frequent review
  private readonly POSITION_INTERFERENCE_FACTOR = 0.05 // Similar positions interfere
  
  /**
   * Model forgetting curve for chess concepts
   */
  modelForgettingCurve(
    concept: {
      type: 'concept' | 'pattern' | 'position' | 'opening_line'
      difficulty: number // 0-1
      similarity: string[] // Related concepts for interference
    },
    practiceHistory: Array<{
      date: Date
      accuracy: number
      responseTime: number
      hintsUsed: number
    }>,
    studentProfile: {
      baseRetentionRate: number // 0-1
      conceptualStrength: number // How well they remember concepts vs patterns
      interferenceResistance: number // Resistance to forgetting due to similar items
    }
  ): {
    forgettingRate: number // k constant in exponential decay
    retentionAfterDays: (days: number) => number
    optimalReviewInterval: number
  } {
    // Base forgetting rate from student profile
    let forgettingRate = -Math.log(studentProfile.baseRetentionRate)
    
    // Adjust based on concept type
    switch (concept.type) {
      case 'concept':
        forgettingRate *= (1 - this.CONCEPT_RETENTION_BONUS)
        break
      case 'pattern':
        forgettingRate *= (1 + this.PATTERN_RETENTION_PENALTY)
        break
      case 'position':
        // Positions have variable retention based on uniqueness
        forgettingRate *= (1 + concept.difficulty * 0.2)
        break
      case 'opening_line':
        // Opening lines benefit from sequence memory
        forgettingRate *= 0.9
        break
    }
    
    // Adjust for concept difficulty
    forgettingRate *= (1 + concept.difficulty * 0.3)
    
    // Account for interference from similar concepts
    const interferenceCount = concept.similarity.length
    const interferencePenalty = interferenceCount * this.POSITION_INTERFERENCE_FACTOR
    forgettingRate *= (1 + interferencePenalty * (1 - studentProfile.interferenceResistance))
    
    // Adjust based on practice history quality
    if (practiceHistory.length > 0) {
      const avgAccuracy = practiceHistory.reduce((sum, p) => sum + p.accuracy, 0) / practiceHistory.length
      const avgResponseTime = practiceHistory.reduce((sum, p) => sum + p.responseTime, 0) / practiceHistory.length
      const avgHintsUsed = practiceHistory.reduce((sum, p) => sum + p.hintsUsed, 0) / practiceHistory.length
      
      // High accuracy and fast response = better retention
      const qualityFactor = avgAccuracy * (1 - Math.min(0.3, avgResponseTime / 10000)) * (1 - avgHintsUsed * 0.1)
      forgettingRate *= (1 - qualityFactor * 0.2)
    }
    
    // Calculate optimal review interval (when retention drops to 85%)
    const targetRetention = 0.85
    const optimalInterval = Math.log(targetRetention) / (-forgettingRate)
    
    return {
      forgettingRate,
      retentionAfterDays: (days: number) => Math.exp(-forgettingRate * days),
      optimalReviewInterval: Math.max(1, Math.round(optimalInterval))
    }
  }
  
  /**
   * Schedule optimal review using modified SM-2 algorithm
   */
  scheduleOptimalReview(
    items: SpacedRepetitionItem[],
    studyTime: {
      dailyMinutes: number
      availableDays: number[]
      priority: 'retention' | 'coverage' | 'balanced'
    },
    retentionTargets: {
      minRetention: number // Minimum acceptable retention (e.g., 0.8)
      targetRetention: number // Target retention (e.g., 0.85)
      criticalConcepts: string[] // Concepts that must maintain high retention
    }
  ): ReviewSchedule[] {
    const schedules: ReviewSchedule[] = []
    const today = new Date()
    
    // Calculate urgency for each item
    const itemUrgencies = items.map(item => ({
      item,
      urgency: this.calculateReviewUrgency(item, today, retentionTargets),
      estimatedTime: this.estimateReviewTime(item)
    }))
    
    // Sort by urgency
    itemUrgencies.sort((a, b) => b.urgency - a.urgency)
    
    // Distribute items across available days
    const dailySchedules = new Map<string, SpacedRepetitionItem[]>()
    
    for (const day of studyTime.availableDays) {
      const date = new Date(today)
      date.setDate(today.getDate() + day)
      dailySchedules.set(date.toDateString(), [])
    }
    
    // Allocate items to days based on urgency and constraints
    let remainingMinutes = studyTime.dailyMinutes * studyTime.availableDays.length
    
    for (const { item, urgency, estimatedTime } of itemUrgencies) {
      if (remainingMinutes <= 0) break
      
      // Find best day for this review
      const bestDay = this.findBestReviewDay(
        item,
        studyTime.availableDays,
        today,
        retentionTargets
      )
      
      const dayKey = bestDay.toDateString()
      const daySchedule = dailySchedules.get(dayKey) || []
      
      // Check if we have capacity for this day
      const dayTimeUsed = daySchedule.reduce((sum, schedItem) => 
        sum + this.estimateReviewTime(schedItem), 0
      )
      
      if (dayTimeUsed + estimatedTime <= studyTime.dailyMinutes) {
        daySchedule.push(item)
        dailySchedules.set(dayKey, daySchedule)
        remainingMinutes -= estimatedTime
      }
    }
    
    // Convert to ReviewSchedule objects
    for (const [dateStr, items] of dailySchedules) {
      if (items.length > 0) {
        const date = new Date(dateStr)
        const totalTime = items.reduce((sum, item) => 
          sum + this.estimateReviewTime(item), 0
        )
        
        // Determine priority based on urgency of items
        const avgUrgency = items.reduce((sum, item) => 
          sum + this.calculateReviewUrgency(item, today, retentionTargets), 0
        ) / items.length
        
        const priority = avgUrgency > 0.8 ? 'urgent' : avgUrgency > 0.5 ? 'normal' : 'optional'
        
        schedules.push({
          userId: items[0].userId, // Assuming all items are for same user
          date,
          items,
          estimatedDuration: totalTime,
          priority
        })
      }
    }
    
    return schedules.sort((a, b) => a.date.getTime() - b.date.getTime())
  }
  
  /**
   * Update spaced repetition item after review
   */
  updateItemAfterReview(
    item: SpacedRepetitionItem,
    reviewResult: {
      success: boolean
      accuracy: number // 0-1
      responseTime: number // milliseconds
      difficulty: number // 0-5 (user reported difficulty)
      hintsUsed: number
    }
  ): SpacedRepetitionItem {
    const today = new Date()
    
    // Calculate quality of response (0-5 scale for SM-2)
    const quality = this.calculateResponseQuality(reviewResult)
    
    // Update ease factor based on quality
    let newEaseFactor = item.easeFactor
    if (quality >= 3) {
      // Successful review
      newEaseFactor = item.easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))
    } else {
      // Failed review - reduce ease factor more significantly
      newEaseFactor = item.easeFactor - 0.2
    }
    
    // Clamp ease factor to valid range
    newEaseFactor = Math.max(
      this.MIN_EASE_FACTOR,
      Math.min(this.MAX_EASE_FACTOR, newEaseFactor)
    )
    
    // Calculate new interval
    let newInterval: number
    let newRepetitions: number
    
    if (quality < 3) {
      // Failed review - restart interval sequence
      newInterval = 1
      newRepetitions = 0
    } else {
      // Successful review - calculate next interval
      newRepetitions = item.repetitions + 1
      
      if (newRepetitions === 1) {
        newInterval = 1
      } else if (newRepetitions === 2) {
        newInterval = 6
      } else {
        newInterval = Math.round(item.currentInterval * newEaseFactor)
      }
      
      // Apply chess-specific adjustments
      newInterval = this.applyChessSpecificAdjustments(
        newInterval,
        item.type,
        reviewResult
      )
    }
    
    // Update recall rate
    const newRecallRate = (item.averageRecallRate * item.repetitions + reviewResult.accuracy) / 
                         (item.repetitions + 1)
    
    // Calculate next review date
    const nextReviewDate = addDays(today, newInterval)
    
    return {
      ...item,
      currentInterval: newInterval,
      easeFactor: newEaseFactor,
      repetitions: newRepetitions,
      lastReviewDate: today,
      nextReviewDate,
      averageRecallRate: newRecallRate
    }
  }
  
  /**
   * Optimize review session composition for maximum effectiveness
   */
  optimizeReviewSession(
    availableItems: SpacedRepetitionItem[],
    sessionConstraints: {
      maxDuration: number // minutes
      focusSpan: number // minutes before concentration drops
      energyLevel: 'high' | 'medium' | 'low'
    },
    learningObjectives: {
      primarySkill?: string
      weaknessTargeting: boolean
      varietyPreference: number // 0-1, higher = more variety
    }
  ): {
    items: SpacedRepetitionItem[]
    sessionPlan: Array<{
      phase: 'warmup' | 'core' | 'cool-down'
      items: SpacedRepetitionItem[]
      duration: number
    }>
    estimatedEffectiveness: number
  } {
    const sessionItems: SpacedRepetitionItem[] = []
    const today = new Date()
    
    // Filter items that are due or overdue
    const dueItems = availableItems.filter(item => 
      item.nextReviewDate <= today || 
      differenceInDays(today, item.nextReviewDate) <= 1
    )
    
    // Categorize items by difficulty and type
    const easyItems = dueItems.filter(item => item.easeFactor > 2.0)
    const mediumItems = dueItems.filter(item => item.easeFactor >= 1.8 && item.easeFactor <= 2.0)
    const hardItems = dueItems.filter(item => item.easeFactor < 1.8)
    
    // Plan session phases
    const sessionPlan = []
    let remainingTime = sessionConstraints.maxDuration
    
    // Phase 1: Warm-up with easy items (20% of session)
    const warmupTime = Math.min(remainingTime * 0.2, 10)
    const warmupItems = this.selectItemsForPhase(
      easyItems,
      warmupTime,
      'warmup',
      sessionConstraints.energyLevel
    )
    sessionPlan.push({
      phase: 'warmup' as const,
      items: warmupItems,
      duration: warmupTime
    })
    sessionItems.push(...warmupItems)
    remainingTime -= warmupTime
    
    // Phase 2: Core learning with medium/hard items (70% of session)
    const coreTime = Math.min(remainingTime * 0.8, sessionConstraints.focusSpan)
    const coreItemPool = [...mediumItems, ...hardItems]
    const coreItems = this.selectItemsForPhase(
      coreItemPool,
      coreTime,
      'core',
      sessionConstraints.energyLevel
    )
    sessionPlan.push({
      phase: 'core' as const,
      items: coreItems,
      duration: coreTime
    })
    sessionItems.push(...coreItems)
    remainingTime -= coreTime
    
    // Phase 3: Cool-down with mixed review (remaining time)
    if (remainingTime > 5) {
      const cooldownItems = this.selectItemsForPhase(
        [...easyItems, ...mediumItems].filter(item => !sessionItems.includes(item)),
        remainingTime,
        'cool-down',
        sessionConstraints.energyLevel
      )
      sessionPlan.push({
        phase: 'cool-down' as const,
        items: cooldownItems,
        duration: remainingTime
      })
      sessionItems.push(...cooldownItems)
    }
    
    // Calculate estimated effectiveness
    const effectiveness = this.calculateSessionEffectiveness(
      sessionItems,
      sessionConstraints,
      learningObjectives
    )
    
    return {
      items: sessionItems,
      sessionPlan,
      estimatedEffectiveness: effectiveness
    }
  }
  
  // Private helper methods
  
  private calculateReviewUrgency(
    item: SpacedRepetitionItem,
    today: Date,
    targets: { minRetention: number; targetRetention: number; criticalConcepts: string[] }
  ): number {
    const daysSinceReview = differenceInDays(today, item.lastReviewDate)
    const daysOverdue = Math.max(0, differenceInDays(today, item.nextReviewDate))
    
    // Base urgency from being overdue
    let urgency = Math.min(1.0, daysOverdue / 7) // Max urgency after 1 week overdue
    
    // Increase urgency for items with low ease factor (difficult items)
    urgency += (this.MAX_EASE_FACTOR - item.easeFactor) / this.MAX_EASE_FACTOR * 0.3
    
    // Increase urgency for critical concepts
    if (targets.criticalConcepts.some(concept => 
        item.content && typeof item.content === 'object' && item.content.concept === concept
    )) {
      urgency += 0.4
    }
    
    // Increase urgency for items with low historical recall rate
    if (item.averageRecallRate < targets.minRetention) {
      urgency += 0.3
    }
    
    return Math.min(1.0, urgency)
  }
  
  private estimateReviewTime(item: SpacedRepetitionItem): number {
    // Base time by item type
    const baseTime = {
      'concept': 2, // minutes
      'pattern': 1.5,
      'position': 3,
      'opening_line': 2.5
    }[item.type] || 2
    
    // Adjust based on difficulty (ease factor)
    const difficultyMultiplier = (this.MAX_EASE_FACTOR - item.easeFactor + 0.5) / 2
    
    return Math.round(baseTime * difficultyMultiplier)
  }
  
  private findBestReviewDay(
    item: SpacedRepetitionItem,
    availableDays: number[],
    today: Date,
    targets: any
  ): Date {
    // Prefer to review on the scheduled day if available
    const scheduledDay = differenceInDays(item.nextReviewDate, today)
    
    if (availableDays.includes(scheduledDay)) {
      return addDays(today, scheduledDay)
    }
    
    // Otherwise, find closest available day
    const closestDay = availableDays.reduce((closest, day) => 
      Math.abs(day - scheduledDay) < Math.abs(closest - scheduledDay) ? day : closest
    )
    
    return addDays(today, closestDay)
  }
  
  private calculateResponseQuality(result: {
    success: boolean
    accuracy: number
    responseTime: number
    difficulty: number
    hintsUsed: number
  }): number {
    // Start with accuracy-based quality
    let quality = result.accuracy * 5 // Scale to 0-5
    
    // Adjust for response time (faster = higher quality for successful responses)
    if (result.success && result.responseTime < 30000) { // Less than 30 seconds
      quality += 0.5
    } else if (result.responseTime > 120000) { // More than 2 minutes
      quality -= 0.5
    }
    
    // Penalize for hints used
    quality -= result.hintsUsed * 0.3
    
    // Adjust for reported difficulty
    if (result.difficulty > 3) {
      quality -= (result.difficulty - 3) * 0.2
    }
    
    return Math.max(0, Math.min(5, quality))
  }
  
  private applyChessSpecificAdjustments(
    interval: number,
    itemType: string,
    result: any
  ): number {
    let adjustedInterval = interval
    
    // Patterns need more frequent review
    if (itemType === 'pattern') {
      adjustedInterval = Math.round(interval * 0.8)
    }
    
    // Opening lines benefit from sequence learning
    if (itemType === 'opening_line') {
      adjustedInterval = Math.round(interval * 1.2)
    }
    
    // Very slow responses indicate weak memory - review sooner
    if (result.responseTime > 60000) {
      adjustedInterval = Math.round(adjustedInterval * 0.7)
    }
    
    return Math.max(1, adjustedInterval)
  }
  
  private selectItemsForPhase(
    items: SpacedRepetitionItem[],
    timeLimit: number,
    phase: 'warmup' | 'core' | 'cool-down',
    energyLevel: 'high' | 'medium' | 'low'
  ): SpacedRepetitionItem[] {
    const selected: SpacedRepetitionItem[] = []
    let remainingTime = timeLimit
    
    // Sort items based on phase requirements
    let sortedItems: SpacedRepetitionItem[]
    
    switch (phase) {
      case 'warmup':
        // Easy items first
        sortedItems = items.sort((a, b) => b.easeFactor - a.easeFactor)
        break
      case 'core':
        // Most urgent/difficult items first
        sortedItems = items.sort((a, b) => a.easeFactor - b.easeFactor)
        break
      case 'cool-down':
        // Mixed, prefer variety
        sortedItems = items.sort(() => Math.random() - 0.5)
        break
    }
    
    for (const item of sortedItems) {
      const estimatedTime = this.estimateReviewTime(item)
      if (estimatedTime <= remainingTime) {
        selected.push(item)
        remainingTime -= estimatedTime
      }
      
      if (remainingTime < 1) break
    }
    
    return selected
  }
  
  private calculateSessionEffectiveness(
    items: SpacedRepetitionItem[],
    constraints: any,
    objectives: any
  ): number {
    if (items.length === 0) return 0
    
    let effectiveness = 0
    
    // Base effectiveness from reviewing due items
    const today = new Date()
    const dueItems = items.filter(item => item.nextReviewDate <= today)
    effectiveness += dueItems.length / items.length * 0.4
    
    // Bonus for variety (helps with transfer learning)
    const types = new Set(items.map(item => item.type))
    effectiveness += Math.min(0.3, types.size * 0.1)
    
    // Bonus for targeting weak areas
    const weakItems = items.filter(item => item.easeFactor < 2.0)
    effectiveness += weakItems.length / items.length * 0.3
    
    return Math.min(1.0, effectiveness)
  }
}