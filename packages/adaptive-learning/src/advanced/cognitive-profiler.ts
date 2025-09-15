import {
  StudentModel,
  LearningSession,
  PerformanceEvidence
} from '../types'
import * as ss from 'simple-statistics'
import { Matrix } from 'ml-matrix'

interface CognitiveProfile {
  workingMemoryCapacity: number // 0-100
  processingSpeed: number // 0-100
  visualSpatialAbility: number // 0-100
  executiveFunctioning: number // 0-100
  metacognition: number // 0-100
  attentionControl: number // 0-100
  
  // Chess-specific cognitive traits
  patternRecognitionSpeed: number
  calculationAccuracy: number
  planningDepth: number
  intuitionReliability: number
  stressResilience: number
  
  // Learning style preferences
  visualLearner: number // 0-1
  analyticalLearner: number // 0-1
  kinestheticLearner: number // 0-1
  auditoryLearner: number // 0-1
  
  // Motivational profile
  intrinsicMotivation: number // 0-1
  competitiveMotivation: number // 0-1
  masteryOrientation: number // 0-1
  performanceOrientation: number // 0-1
  
  // Emotional regulation
  frustrationTolerance: number // 0-1
  confidenceStability: number // 0-1
  recoverySpeed: number // minutes to recover from setbacks
}

interface LearningStyleProfile {
  primaryModality: 'visual' | 'analytical' | 'kinesthetic' | 'auditory' | 'multimodal'
  secondaryModality?: 'visual' | 'analytical' | 'kinesthetic' | 'auditory'
  adaptabilityScore: number // How well they adapt to different teaching styles
  
  preferences: {
    explanationLength: 'brief' | 'detailed' | 'comprehensive'
    exampleTypes: ('visual' | 'algebraic' | 'narrative' | 'analogical')[]
    feedbackTiming: 'immediate' | 'delayed' | 'summary'
    difficultyProgression: 'gradual' | 'stepped' | 'adaptive'
    socialLearning: 'individual' | 'collaborative' | 'competitive'
  }
}

interface MotivationalProfile {
  primaryDriver: 'mastery' | 'competition' | 'social' | 'achievement' | 'curiosity'
  secondaryDrivers: string[]
  
  rewardSensitivity: {
    points: number // 0-1
    badges: number // 0-1
    progress: number // 0-1
    social: number // 0-1
    knowledge: number // 0-1
  }
  
  goalOrientation: {
    shortTerm: number // 0-1 preference for short-term goals
    longTerm: number // 0-1 preference for long-term goals
    process: number // 0-1 focus on process vs outcomes
    challenge: number // 0-1 preference for challenging goals
  }
  
  persistenceFactors: {
    baseline: number // Base persistence level
    afterSuccess: number // Persistence boost after success
    afterFailure: number // Persistence change after failure
    withSupport: number // Persistence with encouragement
  }
}

export class AdvancedCognitiveProfiler {
  private readonly ASSESSMENT_WINDOW = 20 // Number of sessions to analyze
  private readonly CONFIDENCE_THRESHOLD = 0.7 // Minimum confidence for profile
  
  /**
   * Generate comprehensive cognitive profile from learning data
   */
  async generateCognitiveProfile(
    userId: string,
    sessionHistory: LearningSession[],
    performanceData: PerformanceEvidence[],
    demographicData?: {
      age?: number
      chessExperience?: number // years
      educationLevel?: string
      cognitiveAssessments?: Record<string, number>
    }
  ): Promise<{
    profile: CognitiveProfile
    confidence: number
    recommendations: string[]
    updateFrequency: number // days
  }> {
    const recentSessions = sessionHistory.slice(-this.ASSESSMENT_WINDOW)
    const recentPerformance = performanceData.slice(-200) // Last 200 problems
    
    // Analyze cognitive abilities from performance patterns
    const cognitiveAbilities = await this.assessCognitiveAbilities(
      recentSessions,
      recentPerformance
    )
    
    // Determine chess-specific cognitive traits
    const chessTraits = await this.assessChessSpecificTraits(
      recentPerformance,
      recentSessions
    )
    
    // Analyze learning style preferences
    const learningStyles = await this.analyzeLearningStylePreferences(
      recentSessions,
      recentPerformance
    )
    
    // Assess motivational profile
    const motivationalTraits = await this.assessMotivationalProfile(
      recentSessions,
      userId
    )
    
    // Analyze emotional regulation patterns
    const emotionalProfile = await this.analyzeEmotionalRegulation(
      recentSessions,
      recentPerformance
    )
    
    const profile: CognitiveProfile = {
      ...cognitiveAbilities,
      ...chessTraits,
      ...learningStyles,
      ...motivationalTraits,
      ...emotionalProfile
    }
    
    // Calculate confidence in profile assessment
    const confidence = this.calculateProfileConfidence(
      recentSessions.length,
      recentPerformance.length,
      profile
    )
    
    // Generate personalized recommendations
    const recommendations = this.generateCognitiveRecommendations(profile)
    
    // Determine optimal update frequency
    const updateFrequency = this.calculateUpdateFrequency(profile, confidence)
    
    return {
      profile,
      confidence,
      recommendations,
      updateFrequency
    }
  }
  
  /**
   * Generate detailed learning style profile
   */
  async generateLearningStyleProfile(
    cognitiveProfile: CognitiveProfile,
    performanceByModality: Map<string, number[]>
  ): Promise<LearningStyleProfile> {
    // Analyze performance across different learning modalities
    const modalityScores = new Map<string, number>()
    
    for (const [modality, performances] of performanceByModality) {
      if (performances.length > 5) {
        modalityScores.set(modality, ss.mean(performances))
      }
    }
    
    // Determine primary and secondary modalities
    const sortedModalities = Array.from(modalityScores.entries())
      .sort(([, a], [, b]) => b - a)
    
    const primaryModality = this.mapToPrimaryModality(
      sortedModalities[0]?.[0] || 'analytical',
      cognitiveProfile
    )
    
    const secondaryModality = sortedModalities.length > 1 ?
      this.mapToSecondaryModality(sortedModalities[1][0]) : undefined
    
    // Calculate adaptability score
    const adaptabilityScore = this.calculateAdaptabilityScore(
      modalityScores,
      cognitiveProfile
    )
    
    // Generate learning preferences
    const preferences = this.generateLearningPreferences(
      cognitiveProfile,
      primaryModality
    )
    
    return {
      primaryModality,
      secondaryModality,
      adaptabilityScore,
      preferences
    }
  }
  
  /**
   * Generate comprehensive motivational profile
   */
  async generateMotivationalProfile(
    cognitiveProfile: CognitiveProfile,
    behaviorData: {
      sessionFrequency: number[]
      sessionDurations: number[]
      quitRates: number[]
      challengeAcceptance: number[]
      helpSeekingBehavior: number[]
    }
  ): Promise<MotivationalProfile> {
    // Analyze behavioral patterns for motivation indicators
    const motivationalIndicators = this.analyzeBehavioralPatterns(behaviorData)
    
    // Determine primary motivational driver
    const primaryDriver = this.identifyPrimaryDriver(
      motivationalIndicators,
      cognitiveProfile
    )
    
    // Identify secondary drivers
    const secondaryDrivers = this.identifySecondaryDrivers(
      motivationalIndicators,
      primaryDriver
    )
    
    // Assess reward sensitivity
    const rewardSensitivity = this.assessRewardSensitivity(
      behaviorData,
      cognitiveProfile
    )
    
    // Analyze goal orientation
    const goalOrientation = this.analyzeGoalOrientation(
      behaviorData,
      motivationalIndicators
    )
    
    // Calculate persistence factors
    const persistenceFactors = this.calculatePersistenceFactors(
      behaviorData,
      cognitiveProfile
    )
    
    return {
      primaryDriver,
      secondaryDrivers,
      rewardSensitivity,
      goalOrientation,
      persistenceFactors
    }
  }
  
  /**
   * Adaptive profile updates based on new evidence
   */
  async updateProfileWithNewEvidence(
    currentProfile: CognitiveProfile,
    newEvidence: {
      sessions: LearningSession[]
      performance: PerformanceEvidence[]
      interactions: any[]
    },
    updateWeight: number = 0.1 // How much to weight new evidence
  ): Promise<{
    updatedProfile: CognitiveProfile
    significantChanges: Array<{
      trait: string
      oldValue: number
      newValue: number
      confidence: number
    }>
  }> {
    const significantChanges = []
    const updatedProfile = { ...currentProfile }
    
    // Analyze new evidence for each cognitive trait
    const newAssessments = await this.assessCognitiveAbilities(
      newEvidence.sessions,
      newEvidence.performance
    )
    
    // Update each trait with weighted average
    for (const [trait, newValue] of Object.entries(newAssessments)) {
      const currentValue = (currentProfile as any)[trait] || 50
      const updatedValue = currentValue * (1 - updateWeight) + newValue * updateWeight
      
      // Check if change is significant
      if (Math.abs(updatedValue - currentValue) > 10) {
        significantChanges.push({
          trait,
          oldValue: currentValue,
          newValue: updatedValue,
          confidence: this.calculateTraitConfidence(trait, newEvidence)
        })
      }
      
      (updatedProfile as any)[trait] = updatedValue
    }
    
    return {
      updatedProfile,
      significantChanges
    }
  }
  
  // Private assessment methods
  
  private async assessCognitiveAbilities(
    sessions: LearningSession[],
    performance: PerformanceEvidence[]
  ): Promise<Partial<CognitiveProfile>> {
    if (sessions.length === 0 || performance.length === 0) {
      return this.getDefaultCognitiveAbilities()
    }
    
    // Working memory capacity - based on ability to handle complex positions
    const workingMemoryCapacity = this.assessWorkingMemory(performance)
    
    // Processing speed - based on response times
    const processingSpeed = this.assessProcessingSpeed(performance)
    
    // Visual-spatial ability - based on board visualization tasks
    const visualSpatialAbility = this.assessVisualSpatialAbility(performance)
    
    // Executive functioning - based on planning and decision making
    const executiveFunctioning = this.assessExecutiveFunctioning(sessions, performance)
    
    // Metacognition - based on self-monitoring and strategy adjustment
    const metacognition = this.assessMetacognition(sessions)
    
    // Attention control - based on consistency and focus measures
    const attentionControl = this.assessAttentionControl(sessions, performance)
    
    return {
      workingMemoryCapacity,
      processingSpeed,
      visualSpatialAbility,
      executiveFunctioning,
      metacognition,
      attentionControl
    }
  }
  
  private async assessChessSpecificTraits(
    performance: PerformanceEvidence[],
    sessions: LearningSession[]
  ): Promise<Partial<CognitiveProfile>> {
    // Pattern recognition speed - time to recognize tactical patterns
    const patternRecognitionSpeed = this.assessPatternRecognition(performance)
    
    // Calculation accuracy - accuracy in tactical calculations
    const calculationAccuracy = this.assessCalculationAccuracy(performance)
    
    // Planning depth - ability to plan ahead
    const planningDepth = this.assessPlanningDepth(performance, sessions)
    
    // Intuition reliability - success rate of intuitive decisions
    const intuitionReliability = this.assessIntuitionReliability(performance)
    
    // Stress resilience - performance under time pressure
    const stressResilience = this.assessStressResilience(performance, sessions)
    
    return {
      patternRecognitionSpeed,
      calculationAccuracy,
      planningDepth,
      intuitionReliability,
      stressResilience
    }
  }
  
  private async analyzeLearningStylePreferences(
    sessions: LearningSession[],
    performance: PerformanceEvidence[]
  ): Promise<Partial<CognitiveProfile>> {
    // Analyze performance across different presentation styles
    const visualPerformance = this.getPerformanceByStyle(performance, 'visual')
    const analyticalPerformance = this.getPerformanceByStyle(performance, 'analytical')
    const kinestheticPerformance = this.getPerformanceByStyle(performance, 'kinesthetic')
    const auditoryPerformance = this.getPerformanceByStyle(performance, 'auditory')
    
    // Normalize scores to 0-1 range
    const total = visualPerformance + analyticalPerformance + kinestheticPerformance + auditoryPerformance
    
    return {
      visualLearner: total > 0 ? visualPerformance / total : 0.25,
      analyticalLearner: total > 0 ? analyticalPerformance / total : 0.25,
      kinestheticLearner: total > 0 ? kinestheticPerformance / total : 0.25,
      auditoryLearner: total > 0 ? auditoryPerformance / total : 0.25
    }
  }
  
  private async assessMotivationalProfile(
    sessions: LearningSession[],
    userId: string
  ): Promise<Partial<CognitiveProfile>> {
    // Analyze session patterns for motivation indicators
    const sessionConsistency = this.calculateSessionConsistency(sessions)
    const challengeEngagement = this.assessChallengeEngagement(sessions)
    const persistenceAfterFailure = this.assessPersistenceAfterFailure(sessions)
    
    // Intrinsic motivation - engagement without external rewards
    const intrinsicMotivation = (sessionConsistency + challengeEngagement) / 2
    
    // Competitive motivation - performance in competitive contexts
    const competitiveMotivation = this.assessCompetitiveMotivation(sessions)
    
    // Mastery orientation - focus on learning vs performance
    const masteryOrientation = this.assessMasteryOrientation(sessions)
    
    // Performance orientation - focus on outcomes vs process
    const performanceOrientation = 1 - masteryOrientation
    
    return {
      intrinsicMotivation,
      competitiveMotivation,
      masteryOrientation,
      performanceOrientation
    }
  }
  
  private async analyzeEmotionalRegulation(
    sessions: LearningSession[],
    performance: PerformanceEvidence[]
  ): Promise<Partial<CognitiveProfile>> {
    // Frustration tolerance - continued engagement after mistakes
    const frustrationTolerance = this.assessFrustrationTolerance(sessions, performance)
    
    // Confidence stability - consistency of self-assessment
    const confidenceStability = this.assessConfidenceStability(sessions)
    
    // Recovery speed - time to recover from setbacks
    const recoverySpeed = this.assessRecoverySpeed(sessions, performance)
    
    return {
      frustrationTolerance,
      confidenceStability,
      recoverySpeed
    }
  }
  
  // Assessment helper methods (simplified implementations)
  
  private assessWorkingMemory(performance: PerformanceEvidence[]): number {
    // Analyze performance on complex positions requiring multiple piece tracking
    const complexProblems = performance.filter(p => p.hintsUsed === 0 && p.timeSpent > 30000)
    if (complexProblems.length < 5) return 50
    
    const successRate = complexProblems.filter(p => p.success).length / complexProblems.length
    return Math.min(100, 20 + successRate * 80)
  }
  
  private assessProcessingSpeed(performance: PerformanceEvidence[]): number {
    const responseTimes = performance.map(p => p.timeSpent).filter(t => t > 0)
    if (responseTimes.length === 0) return 50
    
    const medianTime = ss.median(responseTimes)
    // Faster response times indicate higher processing speed
    return Math.max(10, Math.min(100, 100 - (medianTime / 60000) * 20))
  }
  
  private assessVisualSpatialAbility(performance: PerformanceEvidence[]): number {
    // This would analyze performance on visualization-heavy problems
    // For now, return average performance
    const successRate = performance.filter(p => p.success).length / performance.length
    return Math.min(100, 20 + successRate * 80)
  }
  
  private assessExecutiveFunctioning(
    sessions: LearningSession[],
    performance: PerformanceEvidence[]
  ): number {
    // Analyze planning, flexibility, and inhibitory control
    const consistencyScore = this.calculatePerformanceConsistency(performance)
    const adaptabilityScore = this.assessAdaptability(sessions)
    
    return (consistencyScore + adaptabilityScore) / 2
  }
  
  private assessMetacognition(sessions: LearningSession[]): number {
    // Analyze self-monitoring and strategy adjustment behaviors
    if (sessions.length === 0) return 50
    
    // Look for patterns of strategy adjustment and self-correction
    const improvementTrend = this.calculateImprovementTrend(sessions)
    return Math.min(100, 30 + improvementTrend * 70)
  }
  
  private assessAttentionControl(
    sessions: LearningSession[],
    performance: PerformanceEvidence[]
  ): number {
    // Analyze sustained attention and resistance to distraction
    const focusScore = sessions.length > 0 ? 
      ss.mean(sessions.map(s => s.focusScore)) : 0.7
    
    return Math.min(100, focusScore * 100)
  }
  
  private getDefaultCognitiveAbilities(): Partial<CognitiveProfile> {
    return {
      workingMemoryCapacity: 50,
      processingSpeed: 50,
      visualSpatialAbility: 50,
      executiveFunctioning: 50,
      metacognition: 50,
      attentionControl: 50
    }
  }
  
  // Additional helper methods would be implemented here...
  // For brevity, I'm including simplified versions
  
  private assessPatternRecognition(performance: PerformanceEvidence[]): number {
    const tacticalProblems = performance.filter(p => p.timeSpent < 10000) // Quick recognition
    const successRate = tacticalProblems.filter(p => p.success).length / Math.max(1, tacticalProblems.length)
    return Math.min(100, 20 + successRate * 80)
  }
  
  private assessCalculationAccuracy(performance: PerformanceEvidence[]): number {
    const calculationProblems = performance.filter(p => p.timeSpent > 30000) // Deep calculation
    const successRate = calculationProblems.filter(p => p.success).length / Math.max(1, calculationProblems.length)
    return Math.min(100, 20 + successRate * 80)
  }
  
  private assessPlanningDepth(
    performance: PerformanceEvidence[],
    sessions: LearningSession[]
  ): number {
    // Analyze ability to solve multi-step problems
    return 50 // Simplified
  }
  
  private assessIntuitionReliability(performance: PerformanceEvidence[]): number {
    const quickDecisions = performance.filter(p => p.timeSpent < 5000 && p.hintsUsed === 0)
    const successRate = quickDecisions.filter(p => p.success).length / Math.max(1, quickDecisions.length)
    return Math.min(100, 20 + successRate * 80)
  }
  
  private assessStressResilience(
    performance: PerformanceEvidence[],
    sessions: LearningSession[]
  ): number {
    // Analyze performance under time pressure or after failures
    const stressfulSessions = sessions.filter(s => s.performanceRating < 0.6)
    if (stressfulSessions.length === 0) return 70
    
    const avgRecovery = ss.mean(stressfulSessions.map(s => s.performanceRating))
    return Math.min(100, 30 + avgRecovery * 70)
  }
  
  private getPerformanceByStyle(performance: PerformanceEvidence[], style: string): number {
    // This would filter performance by presentation style if we tracked it
    // For now, return random distribution
    return Math.random() * 100
  }
  
  private calculateSessionConsistency(sessions: LearningSession[]): number {
    if (sessions.length < 3) return 0.5
    
    const performances = sessions.map(s => s.performanceRating)
    const consistency = 1 - (ss.standardDeviation(performances) / ss.mean(performances))
    return Math.max(0, Math.min(1, consistency))
  }
  
  private assessChallengeEngagement(sessions: LearningSession[]): number {
    // Analyze willingness to engage with difficult content
    return 0.7 // Simplified
  }
  
  private assessPersistenceAfterFailure(sessions: LearningSession[]): number {
    // Analyze continued engagement after poor performance
    return 0.6 // Simplified
  }
  
  private assessCompetitiveMotivation(sessions: LearningSession[]): number {
    // Analyze performance in competitive contexts
    return 0.5 // Simplified
  }
  
  private assessMasteryOrientation(sessions: LearningSession[]): number {
    // Analyze focus on learning vs winning
    return 0.7 // Simplified
  }
  
  private assessFrustrationTolerance(
    sessions: LearningSession[],
    performance: PerformanceEvidence[]
  ): number {
    // Analyze continued engagement after mistakes
    return 0.6 // Simplified
  }
  
  private assessConfidenceStability(sessions: LearningSession[]): number {
    // Analyze consistency of confidence levels
    return 0.7 // Simplified
  }
  
  private assessRecoverySpeed(
    sessions: LearningSession[],
    performance: PerformanceEvidence[]
  ): number {
    // Calculate time to recover from setbacks
    return 15 // minutes
  }
  
  private calculateProfileConfidence(
    sessionCount: number,
    performanceCount: number,
    profile: CognitiveProfile
  ): number {
    const dataQuality = Math.min(1, (sessionCount + performanceCount / 10) / 30)
    const profileConsistency = this.calculateProfileConsistency(profile)
    return (dataQuality + profileConsistency) / 2
  }
  
  private calculateProfileConsistency(profile: CognitiveProfile): number {
    // Check for internal consistency in the profile
    return 0.8 // Simplified
  }
  
  private generateCognitiveRecommendations(profile: CognitiveProfile): string[] {
    const recommendations = []
    
    if (profile.workingMemoryCapacity < 40) {
      recommendations.push('Focus on chunking strategies to improve working memory')
    }
    
    if (profile.processingSpeed < 40) {
      recommendations.push('Practice timed exercises to improve processing speed')
    }
    
    if (profile.frustrationTolerance < 0.5) {
      recommendations.push('Implement stress management techniques during training')
    }
    
    return recommendations
  }
  
  private calculateUpdateFrequency(profile: CognitiveProfile, confidence: number): number {
    // More frequent updates for less confident profiles
    const baseFrequency = 14 // days
    const confidenceAdjustment = (1 - confidence) * 7
    return Math.max(3, baseFrequency + confidenceAdjustment)
  }
  
  // Placeholder implementations for complex methods
  private calculatePerformanceConsistency(performance: PerformanceEvidence[]): number {
    return 50
  }
  
  private assessAdaptability(sessions: LearningSession[]): number {
    return 50
  }
  
  private calculateImprovementTrend(sessions: LearningSession[]): number {
    if (sessions.length < 5) return 0.5
    
    const performances = sessions.map(s => s.performanceRating)
    const firstHalf = performances.slice(0, Math.floor(performances.length / 2))
    const secondHalf = performances.slice(Math.floor(performances.length / 2))
    
    const firstAvg = ss.mean(firstHalf)
    const secondAvg = ss.mean(secondHalf)
    
    return Math.max(0, Math.min(1, (secondAvg - firstAvg) + 0.5))
  }
  
  private mapToPrimaryModality(modality: string, profile: CognitiveProfile): any {
    if (profile.visualSpatialAbility > 70) return 'visual'
    if (profile.executiveFunctioning > 70) return 'analytical'
    return 'multimodal'
  }
  
  private mapToSecondaryModality(modality: string): any {
    return 'analytical' // Simplified
  }
  
  private calculateAdaptabilityScore(
    modalityScores: Map<string, number>,
    profile: CognitiveProfile
  ): number {
    return 0.7 // Simplified
  }
  
  private generateLearningPreferences(
    profile: CognitiveProfile,
    primaryModality: string
  ): any {
    return {
      explanationLength: profile.processingSpeed > 60 ? 'brief' : 'detailed',
      exampleTypes: ['visual', 'analytical'],
      feedbackTiming: 'immediate',
      difficultyProgression: 'adaptive',
      socialLearning: profile.competitiveMotivation > 0.7 ? 'competitive' : 'individual'
    }
  }
  
  // Additional helper methods would be implemented here...
  private analyzeBehavioralPatterns(behaviorData: any): any {
    return {}
  }
  
  private identifyPrimaryDriver(indicators: any, profile: CognitiveProfile): any {
    return 'mastery'
  }
  
  private identifySecondaryDrivers(indicators: any, primary: string): string[] {
    return ['achievement', 'curiosity']
  }
  
  private assessRewardSensitivity(behaviorData: any, profile: CognitiveProfile): any {
    return {
      points: 0.6,
      badges: 0.7,
      progress: 0.8,
      social: 0.5,
      knowledge: 0.9
    }
  }
  
  private analyzeGoalOrientation(behaviorData: any, indicators: any): any {
    return {
      shortTerm: 0.4,
      longTerm: 0.6,
      process: 0.7,
      challenge: 0.8
    }
  }
  
  private calculatePersistenceFactors(behaviorData: any, profile: CognitiveProfile): any {
    return {
      baseline: 0.7,
      afterSuccess: 0.8,
      afterFailure: 0.5,
      withSupport: 0.9
    }
  }
  
  private calculateTraitConfidence(trait: string, evidence: any): number {
    return 0.8
  }
}