import {
  StudentModel,
  WeaknessPattern,
  LearningSession,
  ChessProblem
} from '../types'
import { prisma } from '@chessmind/database'
import * as ss from 'simple-statistics'
import { differenceInDays, subDays } from 'date-fns'

interface Game {
  id: string
  pgn: string
  result: string
  userColor: string
  accuracy?: number
  blunders?: number
  mistakes?: number
  inaccuracies?: number
  createdAt: Date
}

interface PracticeResult {
  problemId: string
  success: boolean
  timeSpent: number
  hintsUsed: number
  themes: string[]
  difficulty: number
  timestamp: Date
}

interface TimeMetrics {
  activityType: string
  duration: number
  timestamp: Date
  performance: number
}

export class WeaknessAnalysisEngine {
  private readonly MIN_PATTERN_FREQUENCY = 3 // Minimum occurrences to identify pattern
  private readonly PATTERN_LOOKBACK_DAYS = 30 // Days to look back for patterns
  private readonly WEAKNESS_THRESHOLD = 0.6 // Success rate below this indicates weakness
  
  /**
   * Identify learning patterns from user data
   */
  async identifyLearningPatterns(
    userId: string,
    gameHistory: Game[],
    practiceResults: PracticeResult[],
    timeOnTask: TimeMetrics[]
  ): Promise<{
    tacticalWeaknesses: WeaknessPattern[]
    strategicWeaknesses: WeaknessPattern[]
    timeManagementIssues: WeaknessPattern[]
    learningTrends: {
      improvementRate: number
      consistencyScore: number
      optimalStudyTime: number
      fatigueTriggers: string[]
    }
  }> {
    // Analyze tactical patterns from practice results
    const tacticalWeaknesses = await this.analyzeTacticalWeaknesses(
      practiceResults,
      userId
    )
    
    // Analyze strategic patterns from game history
    const strategicWeaknesses = await this.analyzeStrategicWeaknesses(
      gameHistory,
      userId
    )
    
    // Analyze time management issues
    const timeManagementIssues = await this.analyzeTimeManagement(
      gameHistory,
      timeOnTask,
      userId
    )
    
    // Calculate learning trends
    const learningTrends = this.calculateLearningTrends(
      practiceResults,
      timeOnTask
    )
    
    return {
      tacticalWeaknesses,
      strategicWeaknesses,
      timeManagementIssues,
      learningTrends
    }
  }
  
  /**
   * Generate personalized remediation strategies
   */
  generateRemediationPlan(
    weaknesses: WeaknessPattern[],
    learningStyle: {
      preferredModality: 'visual' | 'analytical' | 'kinesthetic' | 'mixed'
      attentionSpan: number // minutes
      difficultyPreference: 'gradual' | 'challenging' | 'mixed'
      feedbackPreference: 'immediate' | 'delayed' | 'summary'
    },
    motivation: {
      primaryDriver: 'mastery' | 'competition' | 'social' | 'achievement'
      rewardSensitivity: number // 0-1
      challengeAcceptance: number // 0-1
      persistenceLevel: number // 0-1
    }
  ): {
    strategies: RemediationStrategy[]
    timeline: RemediationTimeline
    successMetrics: SuccessMetric[]
  } {
    const strategies: RemediationStrategy[] = []
    
    // Sort weaknesses by severity and impact
    const prioritizedWeaknesses = weaknesses
      .sort((a, b) => b.severity * b.frequency - a.severity * a.frequency)
      .slice(0, 5) // Focus on top 5 weaknesses
    
    for (const weakness of prioritizedWeaknesses) {
      const strategy = this.createRemediationStrategy(
        weakness,
        learningStyle,
        motivation
      )
      strategies.push(strategy)
    }
    
    // Create implementation timeline
    const timeline = this.createRemediationTimeline(strategies, learningStyle)
    
    // Define success metrics
    const successMetrics = this.defineSuccessMetrics(weaknesses)
    
    return {
      strategies,
      timeline,
      successMetrics
    }
  }
  
  /**
   * Detect mistake patterns using clustering analysis
   */
  private async analyzeTacticalWeaknesses(
    practiceResults: PracticeResult[],
    userId: string
  ): Promise<WeaknessPattern[]> {
    const weaknesses: WeaknessPattern[] = []
    
    // Group results by theme
    const themeGroups = new Map<string, PracticeResult[]>()
    
    for (const result of practiceResults) {
      for (const theme of result.themes) {
        if (!themeGroups.has(theme)) {
          themeGroups.set(theme, [])
        }
        themeGroups.get(theme)!.push(result)
      }
    }
    
    // Analyze each theme for weakness patterns
    for (const [theme, results] of themeGroups) {
      if (results.length < this.MIN_PATTERN_FREQUENCY) continue
      
      const successRate = results.filter(r => r.success).length / results.length
      const avgTimeSpent = ss.mean(results.map(r => r.timeSpent))
      const avgHintsUsed = ss.mean(results.map(r => r.hintsUsed))
      
      // Identify weakness if success rate is below threshold
      if (successRate < this.WEAKNESS_THRESHOLD) {
        const severity = 1 - successRate
        const frequency = results.length / practiceResults.length
        
        // Calculate improvement rate
        const chronologicalResults = results.sort((a, b) => 
          a.timestamp.getTime() - b.timestamp.getTime()
        )
        const improvementRate = this.calculateImprovementRate(chronologicalResults)
        
        weaknesses.push({
          type: `tactical_${theme}`,
          severity,
          frequency,
          lastOccurred: new Date(Math.max(...results.map(r => r.timestamp.getTime()))),
          improvementRate,
          relatedConcepts: this.getRelatedTacticalConcepts(theme)
        })
      }
    }
    
    // Detect time pressure issues
    const timeOrganizedResults = practiceResults
      .filter(r => r.timeSpent > 0)
      .sort((a, b) => a.timeSpent - b.timeSpent)
    
    if (timeOrganizedResults.length > 10) {
      const slowestQuartile = timeOrganizedResults.slice(-Math.floor(timeOrganizedResults.length / 4))
      const fastestQuartile = timeOrganizedResults.slice(0, Math.floor(timeOrganizedResults.length / 4))
      
      const slowSuccess = slowestQuartile.filter(r => r.success).length / slowestQuartile.length
      const fastSuccess = fastestQuartile.filter(r => r.success).length / fastestQuartile.length
      
      if (slowSuccess < fastSuccess * 0.7) {
        weaknesses.push({
          type: 'time_pressure_vulnerability',
          severity: (fastSuccess - slowSuccess) / fastSuccess,
          frequency: 0.8,
          lastOccurred: new Date(),
          improvementRate: 0,
          relatedConcepts: ['time_management', 'decision_making', 'pattern_recognition']
        })
      }
    }
    
    return weaknesses
  }
  
  /**
   * Analyze strategic weaknesses from game data
   */
  private async analyzeStrategicWeaknesses(
    gameHistory: Game[],
    userId: string
  ): Promise<WeaknessPattern[]> {
    const weaknesses: WeaknessPattern[] = []
    
    if (gameHistory.length < 10) return weaknesses // Need sufficient data
    
    // Analyze opening phase issues
    const openingResults = await this.analyzeOpeningPerformance(gameHistory)
    if (openingResults.averageAccuracy < 0.7) {
      weaknesses.push({
        type: 'opening_preparation',
        severity: 0.7 - openingResults.averageAccuracy,
        frequency: 1.0,
        lastOccurred: new Date(),
        improvementRate: 0,
        relatedConcepts: ['opening_theory', 'development', 'center_control']
      })
    }
    
    // Analyze middlegame strategic understanding
    const middlegameResults = await this.analyzeMiddlegamePerformance(gameHistory)
    if (middlegameResults.planningScore < 0.6) {
      weaknesses.push({
        type: 'strategic_planning',
        severity: 0.6 - middlegameResults.planningScore,
        frequency: 0.9,
        lastOccurred: new Date(),
        improvementRate: 0,
        relatedConcepts: ['pawn_structure', 'piece_coordination', 'positional_play']
      })
    }
    
    // Analyze endgame technique
    const endgameResults = await this.analyzeEndgamePerformance(gameHistory)
    if (endgameResults.conversionRate < 0.5) {
      weaknesses.push({
        type: 'endgame_technique',
        severity: 0.5 - endgameResults.conversionRate,
        frequency: endgameResults.frequency,
        lastOccurred: new Date(),
        improvementRate: 0,
        relatedConcepts: ['endgame_theory', 'technique', 'calculation']
      })
    }
    
    return weaknesses
  }
  
  /**
   * Analyze time management patterns
   */
  private async analyzeTimeManagement(
    gameHistory: Game[],
    timeMetrics: TimeMetrics[],
    userId: string
  ): Promise<WeaknessPattern[]> {
    const weaknesses: WeaknessPattern[] = []
    
    // Analyze session length vs performance correlation
    const performanceByDuration = this.groupPerformanceByDuration(timeMetrics)
    const optimalDuration = this.findOptimalStudyDuration(performanceByDuration)
    
    // Check for fatigue patterns
    const fatiguePatterns = this.detectFatiguePatterns(timeMetrics)
    if (fatiguePatterns.severity > 0.3) {
      weaknesses.push({
        type: 'study_fatigue',
        severity: fatiguePatterns.severity,
        frequency: fatiguePatterns.frequency,
        lastOccurred: new Date(),
        improvementRate: 0,
        relatedConcepts: ['session_management', 'attention', 'breaks']
      })
    }
    
    // Analyze time-of-day performance patterns
    const timeOfDayPatterns = this.analyzeTimeOfDayPatterns(timeMetrics)
    const consistencyScore = this.calculateTimeConsistency(timeOfDayPatterns)
    
    if (consistencyScore < 0.6) {
      weaknesses.push({
        type: 'inconsistent_performance',
        severity: 0.6 - consistencyScore,
        frequency: 1.0,
        lastOccurred: new Date(),
        improvementRate: 0,
        relatedConcepts: ['circadian_rhythm', 'consistency', 'scheduling']
      })
    }
    
    return weaknesses
  }
  
  // Helper methods for remediation strategy creation
  
  private createRemediationStrategy(
    weakness: WeaknessPattern,
    learningStyle: any,
    motivation: any
  ): RemediationStrategy {
    const strategy: RemediationStrategy = {
      weaknessType: weakness.type,
      approach: this.selectApproach(weakness, learningStyle),
      exercises: this.generateExercises(weakness, learningStyle),
      timeline: this.calculateTimeline(weakness.severity),
      motivationalElements: this.addMotivationalElements(motivation),
      progressMilestones: this.createProgressMilestones(weakness)
    }
    
    return strategy
  }
  
  private selectApproach(
    weakness: WeaknessPattern,
    learningStyle: any
  ): 'drill_practice' | 'conceptual_learning' | 'guided_discovery' | 'mixed' {
    // Match approach to learning style and weakness type
    if (weakness.type.includes('tactical')) {
      return learningStyle.preferredModality === 'kinesthetic' ? 'drill_practice' : 'mixed'
    }
    
    if (weakness.type.includes('strategic')) {
      return learningStyle.preferredModality === 'analytical' ? 'conceptual_learning' : 'guided_discovery'
    }
    
    return 'mixed'
  }
  
  private generateExercises(weakness: WeaknessPattern, learningStyle: any): Exercise[] {
    // Generate targeted exercises based on weakness type
    const exercises: Exercise[] = []
    
    switch (weakness.type) {
      case 'time_pressure_vulnerability':
        exercises.push(
          {
            type: 'timed_puzzles',
            description: 'Solve tactical puzzles under time pressure',
            duration: 15,
            frequency: 'daily',
            difficulty: 'adaptive'
          },
          {
            type: 'blitz_games',
            description: 'Play rapid games focusing on quick decisions',
            duration: 20,
            frequency: 'every_other_day',
            difficulty: 'current_level'
          }
        )
        break
        
      case 'opening_preparation':
        exercises.push(
          {
            type: 'opening_study',
            description: 'Study and practice opening repertoire',
            duration: 20,
            frequency: 'daily',
            difficulty: 'gradual'
          },
          {
            type: 'opening_quiz',
            description: 'Test knowledge of opening principles',
            duration: 10,
            frequency: 'every_other_day',
            difficulty: 'adaptive'
          }
        )
        break
        
      default:
        exercises.push({
          type: 'mixed_practice',
          description: 'General practice targeting identified weakness',
          duration: 15,
          frequency: 'daily',
          difficulty: 'adaptive'
        })
    }
    
    return exercises
  }
  
  // Additional helper methods
  
  private calculateImprovementRate(results: PracticeResult[]): number {
    if (results.length < 5) return 0
    
    const firstHalf = results.slice(0, Math.floor(results.length / 2))
    const secondHalf = results.slice(Math.floor(results.length / 2))
    
    const firstHalfSuccess = firstHalf.filter(r => r.success).length / firstHalf.length
    const secondHalfSuccess = secondHalf.filter(r => r.success).length / secondHalf.length
    
    return secondHalfSuccess - firstHalfSuccess
  }
  
  private getRelatedTacticalConcepts(theme: string): string[] {
    const conceptMap: Record<string, string[]> = {
      'pin': ['skewer', 'immobilization', 'piece_coordination'],
      'fork': ['double_attack', 'piece_activity', 'tactical_vision'],
      'skewer': ['pin', 'x_ray', 'piece_alignment'],
      'discovered_attack': ['piece_coordination', 'tempo', 'initiative'],
      'deflection': ['overloading', 'piece_coordination', 'tactical_themes'],
      'decoy': ['deflection', 'piece_coordination', 'tactical_vision']
    }
    
    return conceptMap[theme] || ['tactical_awareness', 'pattern_recognition']
  }
  
  private calculateLearningTrends(
    practiceResults: PracticeResult[],
    timeMetrics: TimeMetrics[]
  ): {
    improvementRate: number
    consistencyScore: number
    optimalStudyTime: number
    fatigueTriggers: string[]
  } {
    // Calculate overall improvement rate
    const improvementRate = this.calculateOverallImprovement(practiceResults)
    
    // Calculate consistency in performance
    const consistencyScore = this.calculateConsistencyScore(practiceResults)
    
    // Find optimal study time
    const optimalStudyTime = this.findOptimalStudyDuration(
      this.groupPerformanceByDuration(timeMetrics)
    )
    
    // Identify fatigue triggers
    const fatigueTriggers = this.identifyFatigueTriggers(timeMetrics)
    
    return {
      improvementRate,
      consistencyScore,
      optimalStudyTime,
      fatigueTriggers
    }
  }
  
  // Placeholder implementations for complex analysis methods
  // These would be implemented with actual chess analysis logic
  
  private async analyzeOpeningPerformance(games: Game[]): Promise<{ averageAccuracy: number }> {
    // Simplified - would analyze actual opening moves
    return { averageAccuracy: 0.65 }
  }
  
  private async analyzeMiddlegamePerformance(games: Game[]): Promise<{ planningScore: number }> {
    // Simplified - would analyze strategic decisions
    return { planningScore: 0.55 }
  }
  
  private async analyzeEndgamePerformance(games: Game[]): Promise<{ conversionRate: number; frequency: number }> {
    // Simplified - would analyze endgame conversion
    return { conversionRate: 0.45, frequency: 0.3 }
  }
  
  private groupPerformanceByDuration(metrics: TimeMetrics[]): Map<number, number[]> {
    const groups = new Map<number, number[]>()
    // Group by 15-minute intervals
    for (const metric of metrics) {
      const bucket = Math.floor(metric.duration / 15) * 15
      if (!groups.has(bucket)) {
        groups.set(bucket, [])
      }
      groups.get(bucket)!.push(metric.performance)
    }
    return groups
  }
  
  private findOptimalStudyDuration(performanceByDuration: Map<number, number[]>): number {
    let bestDuration = 30 // default
    let bestPerformance = 0
    
    for (const [duration, performances] of performanceByDuration) {
      const avgPerformance = ss.mean(performances)
      if (avgPerformance > bestPerformance) {
        bestPerformance = avgPerformance
        bestDuration = duration
      }
    }
    
    return bestDuration
  }
  
  private detectFatiguePatterns(metrics: TimeMetrics[]): { severity: number; frequency: number } {
    // Simplified fatigue detection
    return { severity: 0.2, frequency: 0.3 }
  }
  
  private analyzeTimeOfDayPatterns(metrics: TimeMetrics[]): Map<number, number[]> {
    const patterns = new Map<number, number[]>()
    for (const metric of metrics) {
      const hour = metric.timestamp.getHours()
      if (!patterns.has(hour)) {
        patterns.set(hour, [])
      }
      patterns.get(hour)!.push(metric.performance)
    }
    return patterns
  }
  
  private calculateTimeConsistency(patterns: Map<number, number[]>): number {
    // Calculate coefficient of variation across time periods
    const hourlyAvgs = Array.from(patterns.values()).map(perfs => ss.mean(perfs))
    if (hourlyAvgs.length < 2) return 1
    
    const mean = ss.mean(hourlyAvgs)
    const stdDev = ss.standardDeviation(hourlyAvgs)
    
    return 1 - (stdDev / mean) // Higher values = more consistent
  }
  
  private calculateOverallImprovement(results: PracticeResult[]): number {
    if (results.length < 10) return 0
    
    const sortedResults = results.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime())
    const firstQuarter = sortedResults.slice(0, Math.floor(sortedResults.length / 4))
    const lastQuarter = sortedResults.slice(-Math.floor(sortedResults.length / 4))
    
    const firstSuccess = firstQuarter.filter(r => r.success).length / firstQuarter.length
    const lastSuccess = lastQuarter.filter(r => r.success).length / lastQuarter.length
    
    return lastSuccess - firstSuccess
  }
  
  private calculateConsistencyScore(results: PracticeResult[]): number {
    if (results.length < 5) return 1
    
    const successRates = []
    const windowSize = 5
    
    for (let i = 0; i <= results.length - windowSize; i++) {
      const window = results.slice(i, i + windowSize)
      const successRate = window.filter(r => r.success).length / window.length
      successRates.push(successRate)
    }
    
    const mean = ss.mean(successRates)
    const stdDev = ss.standardDeviation(successRates)
    
    return 1 - (stdDev / (mean + 0.01)) // Add small constant to avoid division by zero
  }
  
  private identifyFatigueTriggers(metrics: TimeMetrics[]): string[] {
    const triggers = []
    
    // Check for long session degradation
    const longSessions = metrics.filter(m => m.duration > 60)
    if (longSessions.length > 0) {
      const avgLongPerf = ss.mean(longSessions.map(s => s.performance))
      const avgShortPerf = ss.mean(metrics.filter(m => m.duration <= 30).map(s => s.performance))
      
      if (avgLongPerf < avgShortPerf * 0.8) {
        triggers.push('long_sessions')
      }
    }
    
    // Add other trigger detection logic
    
    return triggers
  }
  
  private createRemediationTimeline(strategies: RemediationStrategy[], learningStyle: any): RemediationTimeline {
    return {
      totalDuration: strategies.length * 2, // 2 weeks per strategy
      phases: strategies.map((strategy, index) => ({
        week: index * 2 + 1,
        focus: strategy.weaknessType,
        activities: strategy.exercises.map(ex => ex.description),
        milestones: strategy.progressMilestones
      }))
    }
  }
  
  private defineSuccessMetrics(weaknesses: WeaknessPattern[]): SuccessMetric[] {
    return weaknesses.map(weakness => ({
      weaknessType: weakness.type,
      targetImprovement: Math.min(0.3, weakness.severity * 0.8), // Target 80% improvement
      timeframe: 4, // weeks
      measurementMethod: 'success_rate_improvement'
    }))
  }
  
  private addMotivationalElements(motivation: any): string[] {
    const elements = []
    
    if (motivation.primaryDriver === 'achievement') {
      elements.push('progress_badges', 'milestone_celebrations')
    }
    
    if (motivation.primaryDriver === 'competition') {
      elements.push('leaderboards', 'challenges')
    }
    
    if (motivation.rewardSensitivity > 0.7) {
      elements.push('frequent_rewards', 'streak_bonuses')
    }
    
    return elements
  }
  
  private createProgressMilestones(weakness: WeaknessPattern): string[] {
    const milestones = [
      `Improve ${weakness.type} success rate by 10%`,
      `Reduce average solve time by 20%`,
      `Achieve 3-day streak of consistent performance`
    ]
    
    if (weakness.severity > 0.7) {
      milestones.unshift('Complete foundational review exercises')
    }
    
    return milestones
  }
  
  private calculateTimeline(severity: number): number {
    // Timeline in weeks based on severity
    return Math.ceil(severity * 8) // 1-8 weeks
  }
}

// Type definitions for remediation planning
interface RemediationStrategy {
  weaknessType: string
  approach: 'drill_practice' | 'conceptual_learning' | 'guided_discovery' | 'mixed'
  exercises: Exercise[]
  timeline: number
  motivationalElements: string[]
  progressMilestones: string[]
}

interface Exercise {
  type: string
  description: string
  duration: number // minutes
  frequency: 'daily' | 'every_other_day' | 'weekly'
  difficulty: 'adaptive' | 'gradual' | 'current_level'
}

interface RemediationTimeline {
  totalDuration: number // weeks
  phases: Array<{
    week: number
    focus: string
    activities: string[]
    milestones: string[]
  }>
}

interface SuccessMetric {
  weaknessType: string
  targetImprovement: number
  timeframe: number // weeks
  measurementMethod: string
}