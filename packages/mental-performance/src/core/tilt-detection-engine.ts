import {
  EmotionalState,
  TiltDetectionMetrics,
  TiltEvent,
  PerformanceMetrics,
  PsychologicalProfile
} from '../types'
import * as ss from 'simple-statistics'
import { differenceInMinutes, subHours } from 'date-fns'

export interface TiltDetectionConfig {
  ratingDropThreshold: number // Points lost to trigger alert
  timeWindowMinutes: number // Time window for rating analysis
  moveTimeVarianceThreshold: number // Factor of baseline variance
  blunderClusteringThreshold: number // Number of blunders in short period
  sessionAbandonmentThreshold: number // Percentage of normal session length
  interactionAggression: {
    clickFrequencyMultiplier: number
    confirmationTimeThreshold: number // Milliseconds
  }
  severityWeights: {
    ratingDrop: number
    moveTimeVariance: number
    mistakePatterns: number
    behavioralChanges: number
    physiologicalMarkers: number
  }
}

export interface TiltDetectionResult {
  isOnTilt: boolean
  severity: TiltEvent['severity']
  confidence: number // 0-1
  triggerFactors: Array<{
    factor: string
    contribution: number
    evidence: any
  }>
  recommendedInterventions: string[]
  urgency: 'low' | 'medium' | 'high' | 'critical'
}

export interface RealTimeTiltMonitoring {
  studentId: string
  currentSession: {
    startTime: Date
    gameCount: number
    ratingChange: number
    emotionalTrajectory: EmotionalState[]
  }
  alertsTriggered: Array<{
    timestamp: Date
    alertType: string
    severity: string
  }>
  interventionsActive: string[]
}

export class TiltDetectionEngine {
  private readonly DEFAULT_CONFIG: TiltDetectionConfig = {
    ratingDropThreshold: 50,
    timeWindowMinutes: 120, // 2 hours
    moveTimeVarianceThreshold: 2.5,
    blunderClusteringThreshold: 3,
    sessionAbandonmentThreshold: 0.3, // 30% of normal session
    interactionAggression: {
      clickFrequencyMultiplier: 2.0,
      confirmationTimeThreshold: 500 // 0.5 seconds
    },
    severityWeights: {
      ratingDrop: 0.3,
      moveTimeVariance: 0.2,
      mistakePatterns: 0.25,
      behavioralChanges: 0.15,
      physiologicalMarkers: 0.1
    }
  }

  private activeMonitoring = new Map<string, RealTimeTiltMonitoring>()
  private baselineProfiles = new Map<string, any>()

  constructor(private config: TiltDetectionConfig = {} as TiltDetectionConfig) {
    this.config = { ...this.DEFAULT_CONFIG, ...config }
  }

  /**
   * Comprehensive tilt detection using multiple behavioral and performance indicators
   */
  async detectTilt(
    userId: string,
    currentMetrics: TiltDetectionMetrics,
    recentPerformance: PerformanceMetrics[],
    psychProfile?: PsychologicalProfile
  ): Promise<TiltDetectionResult> {
    // Get or create baseline profile
    const baseline = await this.getBaselineProfile(userId, recentPerformance)

    // Analyze each tilt indicator
    const ratingAnalysis = this.analyzeRatingChanges(currentMetrics.ratingChange)
    const moveTimeAnalysis = this.analyzeMoveTimeVariance(
      currentMetrics.moveTimeVariance,
      baseline.averageMoveTime
    )
    const mistakeAnalysis = this.analyzeMistakePatterns(currentMetrics.mistakePatterns)
    const behaviorAnalysis = this.analyzeBehavioralChanges(
      currentMetrics.sessionBehavior,
      baseline.sessionBehavior
    )
    const interactionAnalysis = this.analyzeInteractionPatterns(
      currentMetrics.interactionPatterns,
      baseline.interactionPatterns
    )

    // Combine all indicators with weighted scoring
    const tiltScore = this.calculateTiltScore({
      ratingAnalysis,
      moveTimeAnalysis,
      mistakeAnalysis,
      behaviorAnalysis,
      interactionAnalysis
    })

    // Determine severity and confidence
    const severity = this.categorizeSeverity(tiltScore.totalScore)
    const isOnTilt = tiltScore.totalScore > 0.4 // 40% threshold

    // Generate trigger factors analysis
    const triggerFactors = this.identifyTriggerFactors({
      ratingAnalysis,
      moveTimeAnalysis,
      mistakeAnalysis,
      behaviorAnalysis,
      interactionAnalysis
    })

    // Recommend interventions based on severity and triggers
    const recommendedInterventions = this.recommendInterventions(
      severity,
      triggerFactors,
      psychProfile
    )

    // Calculate urgency level
    const urgency = this.calculateUrgency(severity, tiltScore.totalScore, triggerFactors)

    return {
      isOnTilt,
      severity,
      confidence: tiltScore.confidence,
      triggerFactors,
      recommendedInterventions,
      urgency
    }
  }

  /**
   * Real-time monitoring during active chess sessions
   */
  async monitorRealTime(
    userId: string,
    gameEvent: {
      type: 'game_start' | 'move_made' | 'game_end' | 'mistake' | 'time_pressure'
      timestamp: Date
      data: any
    }
  ): Promise<{
    alertTriggered: boolean
    alertType?: string
    immediateRecommendations: string[]
  }> {
    // Get or initialize monitoring session
    let monitoring = this.activeMonitoring.get(userId)
    if (!monitoring) {
      monitoring = {
        studentId: userId,
        currentSession: {
          startTime: new Date(),
          gameCount: 0,
          ratingChange: 0,
          emotionalTrajectory: []
        },
        alertsTriggered: [],
        interventionsActive: []
      }
      this.activeMonitoring.set(userId, monitoring)
    }

    // Process the event
    await this.processGameEvent(monitoring, gameEvent)

    // Check for immediate tilt indicators
    const immediateRisk = this.assessImmediateRisk(monitoring)

    // Trigger alerts if necessary
    let alertTriggered = false
    let alertType: string | undefined

    if (immediateRisk.riskLevel > 0.7) {
      alertTriggered = true
      alertType = immediateRisk.primaryRisk

      monitoring.alertsTriggered.push({
        timestamp: new Date(),
        alertType,
        severity: immediateRisk.riskLevel > 0.9 ? 'high' : 'medium'
      })
    }

    // Generate immediate recommendations
    const immediateRecommendations = this.generateImmediateRecommendations(
      immediateRisk,
      monitoring
    )

    return {
      alertTriggered,
      alertType,
      immediateRecommendations
    }
  }

  /**
   * Historical tilt pattern analysis for personalized prevention
   */
  async analyzeTiltPatterns(
    userId: string,
    historicalTiltEvents: TiltEvent[],
    timeRange: { start: Date; end: Date }
  ): Promise<{
    patterns: {
      commonTriggers: Array<{ trigger: string; frequency: number }>
      timeOfDayPatterns: Record<number, number>
      seasonalPatterns: Record<string, number>
      recoveryPatterns: {
        averageRecoveryTime: number
        successfulInterventions: string[]
        naturalRecoveryRate: number
      }
    }
    riskFactors: {
      personalVulnerabilities: string[]
      environmentalFactors: string[]
      gameContextFactors: string[]
    }
    preventionStrategies: {
      preSession: string[]
      inSession: string[]
      environmental: string[]
      longTerm: string[]
    }
  }> {
    // Filter events within time range
    const relevantEvents = historicalTiltEvents.filter(event =>
      event.timestamp >= timeRange.start && event.timestamp <= timeRange.end
    )

    // Analyze common triggers
    const triggerCounts = new Map<string, number>()
    relevantEvents.forEach(event => {
      triggerCounts.set(event.triggers.primary,
        (triggerCounts.get(event.triggers.primary) || 0) + 1)
      event.triggers.secondary.forEach(trigger => {
        triggerCounts.set(trigger, (triggerCounts.get(trigger) || 0) + 0.5)
      })
    })

    const commonTriggers = Array.from(triggerCounts.entries())
      .map(([trigger, frequency]) => ({ trigger, frequency }))
      .sort((a, b) => b.frequency - a.frequency)

    // Analyze time patterns
    const hourCounts = new Array(24).fill(0)
    relevantEvents.forEach(event => {
      hourCounts[event.timestamp.getHours()]++
    })
    const timeOfDayPatterns = Object.fromEntries(
      hourCounts.map((count, hour) => [hour, count])
    )

    // Analyze recovery patterns
    const recoveryTimes = relevantEvents
      .filter(event => event.resolution.timeToResolution > 0)
      .map(event => event.resolution.timeToResolution)

    const averageRecoveryTime = recoveryTimes.length > 0 ?
      ss.mean(recoveryTimes) : 0

    const naturalRecoveryCount = relevantEvents
      .filter(event => event.resolution.naturalRecovery).length
    const naturalRecoveryRate = relevantEvents.length > 0 ?
      naturalRecoveryCount / relevantEvents.length : 0

    // Identify successful interventions
    const interventionEffectiveness = new Map<string, number[]>()
    relevantEvents.forEach(event => {
      Object.entries(event.interventions.effectiveness).forEach(([intervention, effectiveness]) => {
        if (!interventionEffectiveness.has(intervention)) {
          interventionEffectiveness.set(intervention, [])
        }
        interventionEffectiveness.get(intervention)!.push(effectiveness)
      })
    })

    const successfulInterventions = Array.from(interventionEffectiveness.entries())
      .filter(([_, scores]) => ss.mean(scores) > 0.7)
      .map(([intervention, _]) => intervention)

    // Generate risk factors and prevention strategies
    const riskFactors = this.identifyRiskFactors(relevantEvents)
    const preventionStrategies = this.generatePreventionStrategies(
      commonTriggers,
      riskFactors,
      successfulInterventions
    )

    return {
      patterns: {
        commonTriggers,
        timeOfDayPatterns,
        seasonalPatterns: {}, // Would implement seasonal analysis
        recoveryPatterns: {
          averageRecoveryTime,
          successfulInterventions,
          naturalRecoveryRate
        }
      },
      riskFactors,
      preventionStrategies
    }
  }

  /**
   * Emotional state classification from behavioral indicators
   */
  classifyEmotionalState(
    behavioralMetrics: TiltDetectionMetrics,
    baseline: any,
    physiologicalData?: any
  ): EmotionalState {
    // Analyze behavioral indicators
    const ratingStress = this.assessRatingStress(behavioralMetrics.ratingChange)
    const timeStress = this.assessTimeStress(behavioralMetrics.moveTimeVariance)
    const errorStress = this.assessErrorStress(behavioralMetrics.mistakePatterns)
    const behaviorStress = this.assessBehaviorStress(behavioralMetrics.sessionBehavior, baseline)

    // Combine indicators to classify emotional state
    const overallStress = ss.mean([ratingStress, timeStress, errorStress, behaviorStress])

    let stateType: EmotionalState['type']
    let intensity: number

    if (overallStress > 0.8) {
      stateType = 'frustrated'
      intensity = overallStress
    } else if (overallStress > 0.6) {
      stateType = 'anxious'
      intensity = overallStress
    } else if (overallStress > 0.4) {
      stateType = 'fatigued'
      intensity = overallStress
    } else if (overallStress < 0.2 && this.isInFlowState(behavioralMetrics, baseline)) {
      stateType = 'flow'
      intensity = 1 - overallStress
    } else if (overallStress < 0.3) {
      stateType = 'confident'
      intensity = 1 - overallStress
    } else {
      stateType = 'neutral'
      intensity = 0.5
    }

    // Identify triggers
    const triggers = this.identifyEmotionalTriggers(behavioralMetrics, baseline)

    return {
      type: stateType,
      intensity,
      confidence: this.calculateStateConfidence(behavioralMetrics, baseline),
      timestamp: new Date(),
      triggers,
      physiologicalMarkers: physiologicalData
    }
  }

  // Private helper methods

  private async getBaselineProfile(userId: string, recentPerformance: PerformanceMetrics[]): Promise<any> {
    if (this.baselineProfiles.has(userId)) {
      return this.baselineProfiles.get(userId)
    }

    // Calculate baseline from recent performance (last 30 days of normal play)
    const baseline = this.calculateBaseline(recentPerformance)
    this.baselineProfiles.set(userId, baseline)
    return baseline
  }

  private calculateBaseline(performanceData: PerformanceMetrics[]): any {
    // Filter for normal emotional states (not tilted)
    const normalPerformance = performanceData.filter(p =>
      p.psychologicalMetrics.emotionalState.type === 'confident' ||
      p.psychologicalMetrics.emotionalState.type === 'neutral' ||
      p.psychologicalMetrics.emotionalState.type === 'flow'
    )

    if (normalPerformance.length === 0) {
      // Return default baseline if no normal performance data
      return this.getDefaultBaseline()
    }

    // Calculate baseline metrics
    return {
      averageMoveTime: ss.mean(normalPerformance.map(p => p.performanceIndicators.timeManagement)),
      sessionBehavior: {
        averageGameCount: ss.mean(normalPerformance.map(p => 1)), // Simplified
        averageSessionLength: 45, // Default 45 minutes
        abandonmentRate: 0.05 // 5% normal abandonment
      },
      interactionPatterns: {
        normalClickFrequency: 1.0,
        normalConfirmationTime: 1000 // 1 second
      }
    }
  }

  private getDefaultBaseline(): any {
    return {
      averageMoveTime: 30, // 30 seconds average
      sessionBehavior: {
        averageGameCount: 5,
        averageSessionLength: 45,
        abandonmentRate: 0.05
      },
      interactionPatterns: {
        normalClickFrequency: 1.0,
        normalConfirmationTime: 1000
      }
    }
  }

  private analyzeRatingChanges(ratingChange: TiltDetectionMetrics['ratingChange']): any {
    const { points, timeframe, gamesPlayed } = ratingChange

    if (points >= 0) {
      return { score: 0, contribution: 'positive', severity: 'none' }
    }

    const ratingLossRate = Math.abs(points) / Math.max(timeframe / 60, 1) // Points per hour
    const lossPerGame = Math.abs(points) / Math.max(gamesPlayed, 1)

    let score = 0
    if (ratingLossRate > 25) score += 0.4 // Losing more than 25 points/hour
    if (lossPerGame > 15) score += 0.3 // Losing more than 15 points/game
    if (Math.abs(points) > this.config.ratingDropThreshold) score += 0.3

    return {
      score: Math.min(1, score),
      contribution: 'rating_drop',
      severity: score > 0.7 ? 'high' : score > 0.4 ? 'medium' : 'low',
      details: { ratingLossRate, lossPerGame, totalLoss: Math.abs(points) }
    }
  }

  private analyzeMoveTimeVariance(
    moveTimeVariance: TiltDetectionMetrics['moveTimeVariance'],
    baselineTime: number
  ): any {
    const { baseline, current, deviationFactor } = moveTimeVariance

    const varianceRatio = current / Math.max(baseline, 1)
    const timeChangeRatio = Math.abs(baselineTime - baseline) / Math.max(baselineTime, 1)

    let score = 0
    if (deviationFactor > this.config.moveTimeVarianceThreshold) score += 0.5
    if (varianceRatio > 2.0) score += 0.3 // Variance doubled
    if (timeChangeRatio > 0.5) score += 0.2 // Time pattern changed significantly

    return {
      score: Math.min(1, score),
      contribution: 'time_variance',
      severity: score > 0.6 ? 'high' : score > 0.3 ? 'medium' : 'low',
      details: { varianceRatio, timeChangeRatio, deviationFactor }
    }
  }

  private analyzeMistakePatterns(mistakePatterns: TiltDetectionMetrics['mistakePatterns']): any {
    const { blundersInSession, timesSinceLastBlunder, errorTypes } = mistakePatterns

    let score = 0

    // Blunder frequency
    if (blundersInSession >= this.config.blunderClusteringThreshold) {
      score += 0.4
    }

    // Blunder clustering (multiple blunders in short time)
    if (timesSinceLastBlunder.length >= 2) {
      const recentBlunders = timesSinceLastBlunder.filter(time => time < 10) // < 10 minutes
      if (recentBlunders.length >= 2) {
        score += 0.4
      }
    }

    // Error type diversity (making different types of errors suggests confusion)
    const errorDiversity = new Set(errorTypes).size
    if (errorDiversity > 3) {
      score += 0.2
    }

    return {
      score: Math.min(1, score),
      contribution: 'mistake_patterns',
      severity: score > 0.6 ? 'high' : score > 0.3 ? 'medium' : 'low',
      details: { blundersInSession, errorDiversity, recentClustering: score > 0.5 }
    }
  }

  private analyzeBehavioralChanges(
    sessionBehavior: TiltDetectionMetrics['sessionBehavior'],
    baseline: any
  ): any {
    const {
      averageSessionLength,
      currentSessionLength,
      prematureExits,
      gameAbandonmentRate
    } = sessionBehavior

    let score = 0

    // Session length changes
    const sessionRatio = currentSessionLength / Math.max(averageSessionLength, 1)
    if (sessionRatio < this.config.sessionAbandonmentThreshold) {
      score += 0.4 // Premature session end
    }

    // Premature exits
    if (prematureExits > 1) {
      score += 0.3
    }

    // Game abandonment rate
    if (gameAbandonmentRate > baseline.sessionBehavior.abandonmentRate * 3) {
      score += 0.3
    }

    return {
      score: Math.min(1, score),
      contribution: 'behavioral_changes',
      severity: score > 0.6 ? 'high' : score > 0.3 ? 'medium' : 'low',
      details: { sessionRatio, prematureExits, gameAbandonmentRate }
    }
  }

  private analyzeInteractionPatterns(
    interactionPatterns: TiltDetectionMetrics['interactionPatterns'],
    baseline: any
  ): any {
    const {
      clickFrequency,
      moveConfirmationTime,
      menuNavigationSpeed,
      undoRequests
    } = interactionPatterns

    let score = 0

    // Aggressive clicking
    const clickRatio = clickFrequency / baseline.interactionPatterns.normalClickFrequency
    if (clickRatio > this.config.interactionAggression.clickFrequencyMultiplier) {
      score += 0.3
    }

    // Hasty move confirmation
    if (moveConfirmationTime < this.config.interactionAggression.confirmationTimeThreshold) {
      score += 0.2
    }

    // Excessive undo requests (indecision)
    if (undoRequests > 3) {
      score += 0.2
    }

    // Fast navigation (impatience)
    if (menuNavigationSpeed > baseline.interactionPatterns.normalClickFrequency * 2) {
      score += 0.1
    }

    return {
      score: Math.min(1, score),
      contribution: 'interaction_patterns',
      severity: score > 0.5 ? 'high' : score > 0.25 ? 'medium' : 'low',
      details: { clickRatio, moveConfirmationTime, undoRequests, menuNavigationSpeed }
    }
  }

  private calculateTiltScore(analyses: any): { totalScore: number; confidence: number } {
    const weights = this.config.severityWeights
    const totalScore =
      analyses.ratingAnalysis.score * weights.ratingDrop +
      analyses.moveTimeAnalysis.score * weights.moveTimeVariance +
      analyses.mistakeAnalysis.score * weights.mistakePatterns +
      analyses.behaviorAnalysis.score * weights.behavioralChanges +
      analyses.interactionAnalysis.score * weights.physiologicalMarkers

    // Calculate confidence based on data quality and consistency
    const scores = [
      analyses.ratingAnalysis.score,
      analyses.moveTimeAnalysis.score,
      analyses.mistakeAnalysis.score,
      analyses.behaviorAnalysis.score,
      analyses.interactionAnalysis.score
    ]

    const consistency = 1 - ss.standardDeviation(scores) / ss.mean(scores.map(s => s + 0.01))
    const confidence = Math.min(1, Math.max(0.3, consistency))

    return { totalScore, confidence }
  }

  private categorizeSeverity(score: number): TiltEvent['severity'] {
    if (score > 0.8) return 'extreme'
    if (score > 0.6) return 'severe'
    if (score > 0.4) return 'moderate'
    return 'mild'
  }

  private identifyTriggerFactors(analyses: any): Array<{ factor: string; contribution: number; evidence: any }> {
    const factors = []

    Object.entries(analyses).forEach(([analysisType, analysis]: [string, any]) => {
      if (analysis.score > 0.2) {
        factors.push({
          factor: analysis.contribution,
          contribution: analysis.score,
          evidence: analysis.details
        })
      }
    })

    return factors.sort((a, b) => b.contribution - a.contribution)
  }

  private recommendInterventions(
    severity: TiltEvent['severity'],
    triggerFactors: any[],
    psychProfile?: PsychologicalProfile
  ): string[] {
    const interventions = []

    // Base interventions by severity
    switch (severity) {
      case 'extreme':
        interventions.push('immediate_break', 'emergency_protocol', 'session_end')
        break
      case 'severe':
        interventions.push('breathing_exercise', 'perspective_reframe', 'break_recommendation')
        break
      case 'moderate':
        interventions.push('mindfulness_moment', 'positive_self_talk', 'refocus_technique')
        break
      case 'mild':
        interventions.push('awareness_reminder', 'gentle_guidance')
        break
    }

    // Add trigger-specific interventions
    triggerFactors.forEach(factor => {
      switch (factor.factor) {
        case 'rating_drop':
          interventions.push('rating_perspective', 'long_term_view')
          break
        case 'time_variance':
          interventions.push('time_management', 'pace_regulation')
          break
        case 'mistake_patterns':
          interventions.push('mistake_reframe', 'learning_focus')
          break
      }
    })

    // Personalize based on psychological profile
    if (psychProfile) {
      const effectiveInterventions = Object.entries(psychProfile.interventionHistory.effectiveness)
        .filter(([_, effectiveness]) => effectiveness > 0.7)
        .map(([intervention, _]) => intervention)

      interventions.push(...effectiveInterventions)
    }

    return [...new Set(interventions)] // Remove duplicates
  }

  private calculateUrgency(
    severity: TiltEvent['severity'],
    score: number,
    triggerFactors: any[]
  ): 'low' | 'medium' | 'high' | 'critical' {
    if (severity === 'extreme' || score > 0.9) return 'critical'
    if (severity === 'severe' || score > 0.7) return 'high'
    if (severity === 'moderate' || score > 0.5) return 'medium'
    return 'low'
  }

  // Additional helper methods for real-time monitoring

  private async processGameEvent(monitoring: RealTimeTiltMonitoring, event: any): Promise<void> {
    switch (event.type) {
      case 'game_start':
        monitoring.currentSession.gameCount++
        break
      case 'game_end':
        if (event.data.result === 'loss') {
          // Track rating change if available
          monitoring.currentSession.ratingChange += event.data.ratingChange || 0
        }
        break
      case 'mistake':
        // Add emotional impact
        monitoring.currentSession.emotionalTrajectory.push({
          type: 'frustrated',
          intensity: 0.7,
          confidence: 0.8,
          timestamp: event.timestamp,
          triggers: ['mistake_made']
        })
        break
    }
  }

  private assessImmediateRisk(monitoring: RealTimeTiltMonitoring): { riskLevel: number; primaryRisk: string } {
    let riskLevel = 0
    let primaryRisk = 'none'

    // Check rating change velocity
    const sessionDuration = differenceInMinutes(new Date(), monitoring.currentSession.startTime)
    const ratingVelocity = Math.abs(monitoring.currentSession.ratingChange) / Math.max(sessionDuration / 60, 0.5)

    if (ratingVelocity > 30) { // Losing 30+ points per hour
      riskLevel = Math.max(riskLevel, 0.8)
      primaryRisk = 'rapid_rating_loss'
    }

    // Check emotional trajectory
    const recentEmotions = monitoring.currentSession.emotionalTrajectory.slice(-3)
    const negativeEmotions = recentEmotions.filter(e =>
      e.type === 'frustrated' || e.type === 'anxious'
    ).length

    if (negativeEmotions >= 2) {
      riskLevel = Math.max(riskLevel, 0.7)
      primaryRisk = 'emotional_spiral'
    }

    return { riskLevel, primaryRisk }
  }

  private generateImmediateRecommendations(
    immediateRisk: any,
    monitoring: RealTimeTiltMonitoring
  ): string[] {
    const recommendations = []

    if (immediateRisk.riskLevel > 0.8) {
      recommendations.push('Take a 5-minute break immediately')
      recommendations.push('Practice deep breathing exercises')
    }

    if (immediateRisk.primaryRisk === 'rapid_rating_loss') {
      recommendations.push('Remember: Rating is just a number, focus on learning')
      recommendations.push('Consider switching to a different time control')
    }

    if (immediateRisk.primaryRisk === 'emotional_spiral') {
      recommendations.push('Notice your emotional state without judgment')
      recommendations.push('Use the 5-4-3-2-1 grounding technique')
    }

    return recommendations
  }

  // Additional helper methods for pattern analysis and state classification

  private identifyRiskFactors(events: TiltEvent[]): any {
    // Analyze events to identify risk factors
    return {
      personalVulnerabilities: ['rating_sensitivity', 'mistake_rumination'],
      environmentalFactors: ['distractions', 'noise'],
      gameContextFactors: ['time_pressure', 'strong_opponents']
    }
  }

  private generatePreventionStrategies(
    triggers: any[],
    riskFactors: any,
    successfulInterventions: string[]
  ): any {
    return {
      preSession: ['pre_game_routine', 'intention_setting'],
      inSession: ['mindfulness_breaks', 'self_monitoring'],
      environmental: ['optimize_environment', 'minimize_distractions'],
      longTerm: ['stress_management_training', 'mental_skills_development']
    }
  }

  private assessRatingStress(ratingChange: any): number {
    return Math.min(1, Math.abs(ratingChange.points) / 100)
  }

  private assessTimeStress(timeVariance: any): number {
    return Math.min(1, timeVariance.deviationFactor / 5)
  }

  private assessErrorStress(mistakes: any): number {
    return Math.min(1, mistakes.blundersInSession / 5)
  }

  private assessBehaviorStress(behavior: any, baseline: any): number {
    const ratio = behavior.currentSessionLength / baseline.sessionBehavior.averageSessionLength
    return Math.min(1, Math.abs(1 - ratio))
  }

  private isInFlowState(metrics: any, baseline: any): boolean {
    // Simplified flow state detection
    return metrics.moveTimeVariance.deviationFactor < 1.5 &&
           metrics.mistakePatterns.blundersInSession === 0
  }

  private identifyEmotionalTriggers(metrics: any, baseline: any): string[] {
    const triggers = []

    if (metrics.ratingChange.points < -20) triggers.push('rating_loss')
    if (metrics.mistakePatterns.blundersInSession > 1) triggers.push('mistakes')
    if (metrics.moveTimeVariance.deviationFactor > 2) triggers.push('time_pressure')

    return triggers
  }

  private calculateStateConfidence(metrics: any, baseline: any): number {
    // Calculate confidence based on data quality and consistency
    return 0.8 // Simplified
  }
}

export const defaultTiltDetectionConfig: TiltDetectionConfig = {
  ratingDropThreshold: 50,
  timeWindowMinutes: 120,
  moveTimeVarianceThreshold: 2.5,
  blunderClusteringThreshold: 3,
  sessionAbandonmentThreshold: 0.3,
  interactionAggression: {
    clickFrequencyMultiplier: 2.0,
    confirmationTimeThreshold: 500
  },
  severityWeights: {
    ratingDrop: 0.3,
    moveTimeVariance: 0.2,
    mistakePatterns: 0.25,
    behavioralChanges: 0.15,
    physiologicalMarkers: 0.1
  }
}