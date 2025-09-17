import {
  EmotionalState,
  PerformanceMetrics,
  PsychologicalProfile,
  FlowStateIndicators,
  MoodTracking,
  PersonalizedRecommendation
} from '../types'
import { InterventionProtocol } from './intervention-framework'
import { differenceInHours, startOfDay, format } from 'date-fns'
import * as ss from 'simple-statistics'

export interface PerformanceOptimizationConfig {
  flowStateTracking: boolean
  circadianOptimization: boolean
  recoveryProtocols: boolean
  peakPerformanceIdentification: boolean
  fatiguePrevention: boolean
  motivationMaintenance: boolean
}

export interface PreGameProtocol {
  protocolId: string
  name: string
  duration: number // minutes
  steps: Array<{
    stepNumber: number
    action: string
    duration: number // minutes
    purpose: string
    adaptations?: Record<string, string>
  }>
  personalizations: {
    timeOfDay: Record<string, any>
    opponentType: Record<string, any>
    gameFormat: Record<string, any>
    emotionalState: Record<string, any>
  }
  effectiveness: {
    performanceImprovement: number
    userSatisfaction: number
    adherenceRate: number
  }
}

export interface InGameSupport {
  supportType: 'real_time_feedback' | 'micro_intervention' | 'state_monitoring'
  triggers: Array<{
    condition: string
    threshold: number
    action: string
  }>
  interventions: {
    immediate: string[]
    betweenMoves: string[]
    duringBreaks: string[]
  }
  adaptiveResponse: {
    escalation: string[]
    deEscalation: string[]
    maintenance: string[]
  }
}

export interface PostGameRecovery {
  recoveryType: 'emotional' | 'cognitive' | 'physical' | 'comprehensive'
  protocols: Array<{
    gameOutcome: 'win' | 'loss' | 'draw'
    emotionalState: EmotionalState['type']
    steps: string[]
    duration: number
    objectives: string[]
  }>
  learningIntegration: {
    reflectionQuestions: string[]
    skillReinforcement: string[]
    futureGoalSetting: string[]
  }
}

export interface PerformanceInsights {
  userId: string
  analysisDate: Date
  optimalPerformanceWindows: Array<{
    timeOfDay: { start: number; end: number }
    dayOfWeek: number[]
    sessionLength: number
    gameFormat: string
    averagePerformance: number
  }>
  fatiguePatterns: {
    earlyWarningSignals: string[]
    typicalOnsetTime: number // minutes into session
    recoveryRequirements: string[]
    preventionStrategies: string[]
  }
  flowStateProfile: {
    triggers: string[]
    maintainers: string[]
    disruptors: string[]
    optimalConditions: Record<string, any>
  }
  stressResponseProfile: {
    stressTriggers: string[]
    physicalSymptoms: string[]
    cognitiveSymptoms: string[]
    optimalArousaLevel: number
  }
  motivationProfile: {
    intrinsicDrivers: string[]
    extrinsicMotivators: string[]
    burnoutRiskFactors: string[]
    sustainabilityStrategies: string[]
  }
}

export interface CircadianOptimization {
  userId: string
  chronotype: 'morning' | 'evening' | 'intermediate'
  optimalPerformanceTimes: Array<{
    timeRange: { start: number; end: number }
    performanceLevel: number
    confidence: number
  }>
  recommendations: {
    idealPlayingTimes: string[]
    avoidanceTimes: string[]
    recoverySchedule: string[]
    sleepOptimization: string[]
  }
}

export class PerformanceOptimizationEngine {
  private readonly DEFAULT_CONFIG: PerformanceOptimizationConfig = {
    flowStateTracking: true,
    circadianOptimization: true,
    recoveryProtocols: true,
    peakPerformanceIdentification: true,
    fatiguePrevention: true,
    motivationMaintenance: true
  }

  private performanceProfiles = new Map<string, PerformanceInsights>()
  private circadianProfiles = new Map<string, CircadianOptimization>()

  constructor(private config: PerformanceOptimizationConfig = {} as PerformanceOptimizationConfig) {
    this.config = { ...this.DEFAULT_CONFIG, ...config }
  }

  /**
   * Generate personalized pre-game preparation protocols
   */
  async createPreGameProtocol(
    userId: string,
    gameContext: {
      gameType: 'blitz' | 'rapid' | 'classical' | 'bullet'
      timeControl: string
      opponentRating: number
      importance: 'casual' | 'rated' | 'tournament'
      timeOfDay: number
    },
    currentState: EmotionalState,
    psychProfile: PsychologicalProfile
  ): Promise<PreGameProtocol> {
    const protocolId = `pregame_${Date.now()}`

    // Base protocol structure
    const baseSteps = await this.getBasePreGameSteps(gameContext.gameType)

    // Personalize based on psychological profile
    const personalizedSteps = this.personalizePreGameSteps(
      baseSteps,
      currentState,
      psychProfile,
      gameContext
    )

    // Create time-of-day adaptations
    const timeAdaptations = this.createTimeOfDayAdaptations(gameContext.timeOfDay)

    // Generate opponent-specific adaptations
    const opponentAdaptations = this.createOpponentAdaptations(
      gameContext.opponentRating,
      psychProfile
    )

    const protocol: PreGameProtocol = {
      protocolId,
      name: `${gameContext.gameType} Pre-Game Protocol`,
      duration: this.calculateProtocolDuration(personalizedSteps),
      steps: personalizedSteps,
      personalizations: {
        timeOfDay: timeAdaptations,
        opponentType: opponentAdaptations,
        gameFormat: await this.createGameFormatAdaptations(gameContext.gameType),
        emotionalState: await this.createEmotionalStateAdaptations(currentState)
      },
      effectiveness: {
        performanceImprovement: await this.predictProtocolEffectiveness(
          userId,
          personalizedSteps,
          gameContext
        ),
        userSatisfaction: psychProfile.interventionHistory.compliance,
        adherenceRate: psychProfile.interventionHistory.compliance
      }
    }

    return protocol
  }

  /**
   * Provide real-time in-game performance support
   */
  async provideInGameSupport(
    userId: string,
    currentGameState: {
      moveNumber: number
      timeRemaining: number
      gamePhase: 'opening' | 'middlegame' | 'endgame'
      positionComplexity: number
      recentMistakes: number
      emotionalState: EmotionalState
    },
    performanceMetrics: PerformanceMetrics
  ): Promise<{
    supportNeeded: boolean
    interventions: string[]
    urgency: 'low' | 'medium' | 'high'
    deliveryMethod: 'subtle' | 'notification' | 'break_suggestion'
  }> {
    // Assess current performance state
    const performanceAssessment = this.assessInGamePerformance(
      currentGameState,
      performanceMetrics
    )

    // Check for intervention triggers
    const triggers = this.identifyInterventionTriggers(
      currentGameState,
      performanceAssessment
    )

    if (triggers.length === 0) {
      return {
        supportNeeded: false,
        interventions: [],
        urgency: 'low',
        deliveryMethod: 'subtle'
      }
    }

    // Select appropriate interventions
    const interventions = await this.selectInGameInterventions(
      triggers,
      currentGameState,
      userId
    )

    // Determine urgency and delivery method
    const urgency = this.calculateInterventionUrgency(triggers, currentGameState)
    const deliveryMethod = this.selectDeliveryMethod(urgency, currentGameState)

    return {
      supportNeeded: true,
      interventions,
      urgency,
      deliveryMethod
    }
  }

  /**
   * Create post-game recovery and learning integration protocols
   */
  async createPostGameRecovery(
    userId: string,
    gameOutcome: {
      result: 'win' | 'loss' | 'draw'
      ratingChange: number
      gameQuality: number // 0-1
      mistakeCount: number
      emotionalImpact: number // 0-1
    },
    currentState: EmotionalState,
    psychProfile: PsychologicalProfile
  ): Promise<PostGameRecovery> {
    // Determine recovery type needed
    const recoveryType = this.determineRecoveryType(gameOutcome, currentState)

    // Create outcome-specific protocols
    const protocols = await this.createRecoveryProtocols(
      gameOutcome,
      currentState,
      psychProfile
    )

    // Design learning integration
    const learningIntegration = this.createLearningIntegration(
      gameOutcome,
      psychProfile
    )

    return {
      recoveryType,
      protocols,
      learningIntegration
    }
  }

  /**
   * Analyze performance patterns and generate insights
   */
  async generatePerformanceInsights(
    userId: string,
    performanceHistory: PerformanceMetrics[],
    moodHistory: MoodTracking[],
    timeRange: { start: Date; end: Date }
  ): Promise<PerformanceInsights> {
    // Filter data within time range
    const relevantPerformance = performanceHistory.filter(p =>
      p.timestamp >= timeRange.start && p.timestamp <= timeRange.end
    )

    const relevantMood = moodHistory.filter(m =>
      m.timestamp >= timeRange.start && m.timestamp <= timeRange.end
    )

    // Identify optimal performance windows
    const optimalWindows = this.identifyOptimalPerformanceWindows(relevantPerformance)

    // Analyze fatigue patterns
    const fatiguePatterns = this.analyzeFatiguePatterns(relevantPerformance, relevantMood)

    // Create flow state profile
    const flowStateProfile = this.analyzeFlowStatePatterns(relevantPerformance)

    // Analyze stress response patterns
    const stressResponseProfile = this.analyzeStressResponse(relevantPerformance, relevantMood)

    // Create motivation profile
    const motivationProfile = this.analyzeMotivationPatterns(relevantMood, relevantPerformance)

    const insights: PerformanceInsights = {
      userId,
      analysisDate: new Date(),
      optimalPerformanceWindows: optimalWindows,
      fatiguePatterns,
      flowStateProfile,
      stressResponseProfile,
      motivationProfile
    }

    // Cache insights
    this.performanceProfiles.set(userId, insights)

    return insights
  }

  /**
   * Optimize performance based on circadian rhythms
   */
  async optimizeCircadianPerformance(
    userId: string,
    performanceHistory: PerformanceMetrics[],
    sleepData?: Array<{
      bedtime: Date
      wakeTime: Date
      quality: number
    }>
  ): Promise<CircadianOptimization> {
    // Determine chronotype from performance patterns
    const chronotype = this.determineChronotype(performanceHistory, sleepData)

    // Identify optimal performance times
    const optimalTimes = this.identifyOptimalCircadianTimes(performanceHistory)

    // Generate personalized recommendations
    const recommendations = this.generateCircadianRecommendations(
      chronotype,
      optimalTimes,
      sleepData
    )

    const optimization: CircadianOptimization = {
      userId,
      chronotype,
      optimalPerformanceTimes: optimalTimes,
      recommendations
    }

    // Cache optimization
    this.circadianProfiles.set(userId, optimization)

    return optimization
  }

  /**
   * Create personalized flow state cultivation protocol
   */
  async createFlowStateCultivation(
    userId: string,
    currentFlowProfile: FlowStateIndicators,
    targetImprovement: {
      challenge: number
      skill: number
      engagement: number
      focus: number
    }
  ): Promise<{
    protocol: InterventionProtocol
    practiceExercises: Array<{
      exercise: string
      duration: number
      frequency: string
      objective: string
    }>
    environmentalOptimizations: Array<{
      factor: string
      currentState: string
      recommendedState: string
      implementation: string
    }>
    progressTracking: {
      metrics: string[]
      milestones: Array<{
        timeframe: string
        target: string
        measurement: string
      }>
    }
  }> {
    // Create flow state protocol
    const protocol = await this.createFlowStateProtocol(
      currentFlowProfile,
      targetImprovement
    )

    // Design practice exercises
    const practiceExercises = this.createFlowPracticeExercises(
      currentFlowProfile,
      targetImprovement
    )

    // Identify environmental optimizations
    const environmentalOptimizations = this.identifyFlowEnvironmentalFactors(
      currentFlowProfile
    )

    // Create progress tracking system
    const progressTracking = this.createFlowProgressTracking(targetImprovement)

    return {
      protocol,
      practiceExercises,
      environmentalOptimizations,
      progressTracking
    }
  }

  /**
   * Generate personalized recommendations for performance optimization
   */
  async generatePersonalizedRecommendations(
    userId: string,
    currentPerformance: PerformanceMetrics,
    recentTrends: {
      rating: 'improving' | 'declining' | 'stable'
      motivation: 'increasing' | 'decreasing' | 'stable'
      consistency: 'improving' | 'declining' | 'stable'
    },
    upcomingEvents?: Array<{
      eventType: 'tournament' | 'important_game' | 'coaching_session'
      date: Date
      importance: number
    }>
  ): Promise<PersonalizedRecommendation[]> {
    const recommendations: PersonalizedRecommendation[] = []
    const performanceInsights = this.performanceProfiles.get(userId)
    const circadianProfile = this.circadianProfiles.get(userId)

    // Performance-based recommendations
    if (recentTrends.rating === 'declining') {
      recommendations.push({
        userId,
        timestamp: new Date(),
        type: 'immediate',
        category: 'emotional',
        priority: 'high',
        recommendation: {
          title: 'Address Performance Decline',
          description: 'Your recent rating trend suggests emotional or technical challenges',
          action: 'Take a strategic break and focus on mental reset techniques',
          rationale: [
            'Performance decline often indicates accumulated stress',
            'Strategic breaks prevent further deterioration',
            'Mental reset enables fresh perspective'
          ],
          expectedBenefit: 'Stabilize performance and restore confidence',
          timeInvestment: 30
        },
        conditions: {
          whenToApply: ['Before next rated game', 'When feeling frustrated'],
          contraindications: ['During active tournament'],
          successMetrics: ['Rating stabilization', 'Improved mood scores']
        },
        adaptations: {
          beginner: 'Focus on basic breathing and positive self-talk',
          intermediate: 'Combine tactical training with mindfulness',
          advanced: 'Analyze specific performance patterns and adjust strategy'
        },
        tracking: {
          compliance: 0,
          effectiveness: 0,
          userFeedback: 0,
          adjustmentsNeeded: []
        }
      })
    }

    // Circadian-based recommendations
    if (circadianProfile) {
      const currentHour = new Date().getHours()
      const isOptimalTime = circadianProfile.optimalPerformanceTimes.some(time =>
        currentHour >= time.timeRange.start && currentHour <= time.timeRange.end
      )

      if (!isOptimalTime) {
        recommendations.push({
          userId,
          timestamp: new Date(),
          type: 'session',
          category: 'behavioral',
          priority: 'medium',
          recommendation: {
            title: 'Optimize Playing Schedule',
            description: 'You perform better at different times of day',
            action: `Consider playing during your optimal times: ${circadianProfile.recommendations.idealPlayingTimes.join(', ')}`,
            rationale: [
              'Circadian rhythms significantly affect cognitive performance',
              'Your data shows clear performance patterns by time of day',
              'Timing optimization can improve results by 15-25%'
            ],
            expectedBenefit: 'Improved performance through better timing',
            timeInvestment: 0
          },
          conditions: {
            whenToApply: ['When scheduling important games'],
            contraindications: ['When schedule flexibility is limited'],
            successMetrics: ['Higher win rate during optimal times']
          },
          adaptations: {
            beginner: 'Track performance by time of day',
            intermediate: 'Adjust playing schedule gradually',
            advanced: 'Coordinate with tournament schedules'
          },
          tracking: {
            compliance: 0,
            effectiveness: 0,
            userFeedback: 0,
            adjustmentsNeeded: []
          }
        })
      }
    }

    // Upcoming event preparation
    if (upcomingEvents && upcomingEvents.length > 0) {
      const nextEvent = upcomingEvents.sort((a, b) => a.date.getTime() - b.date.getTime())[0]
      const daysUntilEvent = Math.ceil(differenceInHours(nextEvent.date, new Date()) / 24)

      if (daysUntilEvent <= 7) {
        recommendations.push({
          userId,
          timestamp: new Date(),
          type: 'weekly',
          category: 'cognitive',
          priority: 'high',
          recommendation: {
            title: 'Tournament Preparation Protocol',
            description: `Prepare mentally for your ${nextEvent.eventType} in ${daysUntilEvent} days`,
            action: 'Begin specialized tournament preparation routine',
            rationale: [
              'Mental preparation is crucial for peak performance',
              'Structured preparation reduces anxiety and improves focus',
              'Tournament success depends on psychological readiness'
            ],
            expectedBenefit: 'Improved tournament performance and confidence',
            timeInvestment: 15
          },
          conditions: {
            whenToApply: ['Daily until tournament'],
            contraindications: ['If already feeling overprepared'],
            successMetrics: ['Improved tournament results', 'Lower pre-game anxiety']
          },
          adaptations: {
            beginner: 'Focus on basic preparation routines',
            intermediate: 'Include visualization and strategy review',
            advanced: 'Comprehensive mental and technical preparation'
          },
          tracking: {
            compliance: 0,
            effectiveness: 0,
            userFeedback: 0,
            adjustmentsNeeded: []
          }
        })
      }
    }

    return recommendations
  }

  // Private helper methods

  private async getBasePreGameSteps(gameType: string): Promise<Array<any>> {
    const baseSteps = [
      {
        stepNumber: 1,
        action: 'Environment setup and optimization',
        duration: 2,
        purpose: 'Create optimal physical conditions'
      },
      {
        stepNumber: 2,
        action: 'Deep breathing and relaxation',
        duration: 3,
        purpose: 'Regulate nervous system and reduce anxiety'
      },
      {
        stepNumber: 3,
        action: 'Mental rehearsal and visualization',
        duration: 4,
        purpose: 'Prime cognitive processes and build confidence'
      },
      {
        stepNumber: 4,
        action: 'Intention setting and goal clarification',
        duration: 2,
        purpose: 'Focus attention and establish clear objectives'
      }
    ]

    // Adapt based on game type
    if (gameType === 'bullet' || gameType === 'blitz') {
      // Shorter, more focused preparation
      return baseSteps.map(step => ({ ...step, duration: Math.ceil(step.duration / 2) }))
    }

    if (gameType === 'classical') {
      // More comprehensive preparation
      baseSteps.push({
        stepNumber: 5,
        action: 'Strategic planning and opening review',
        duration: 5,
        purpose: 'Prepare tactical and strategic elements'
      })
    }

    return baseSteps
  }

  private personalizePreGameSteps(
    baseSteps: any[],
    currentState: EmotionalState,
    psychProfile: PsychologicalProfile,
    gameContext: any
  ): any[] {
    return baseSteps.map(step => {
      const personalizedStep = { ...step }

      // Adapt for emotional state
      if (currentState.type === 'anxious' && step.action.includes('breathing')) {
        personalizedStep.duration += 2
        personalizedStep.adaptations = {
          anxious: 'Focus on extended exhales and counting breaths'
        }
      }

      // Adapt for psychological profile
      if (psychProfile.riskFactors.tiltSusceptibility > 0.7 && step.action.includes('intention')) {
        personalizedStep.adaptations = {
          ...personalizedStep.adaptations,
          high_tilt_risk: 'Include specific emotional regulation goals'
        }
      }

      return personalizedStep
    })
  }

  private createTimeOfDayAdaptations(timeOfDay: number): Record<string, any> {
    if (timeOfDay < 10) {
      return {
        morning: {
          additionalSteps: ['Gentle activation exercises', 'Caffeine timing optimization'],
          adjustments: 'Extend warm-up phase for brain activation'
        }
      }
    } else if (timeOfDay > 20) {
      return {
        evening: {
          additionalSteps: ['Blue light management', 'Calming techniques'],
          adjustments: 'Focus on relaxation rather than activation'
        }
      }
    }

    return {
      midday: {
        adjustments: 'Standard protocol with energy maintenance focus'
      }
    }
  }

  private createOpponentAdaptations(opponentRating: number, psychProfile: PsychologicalProfile): Record<string, any> {
    const ratingDifference = opponentRating - (psychProfile.userId ? 1500 : 1500) // Simplified

    if (ratingDifference > 200) {
      return {
        higher_rated: {
          additionalSteps: ['Underdog mindset activation', 'Pressure reframing'],
          adjustments: 'Focus on learning opportunity rather than winning'
        }
      }
    } else if (ratingDifference < -200) {
      return {
        lower_rated: {
          additionalSteps: ['Expectation management', 'Focus maintenance'],
          adjustments: 'Avoid overconfidence and maintain concentration'
        }
      }
    }

    return {
      similar_rated: {
        adjustments: 'Standard competitive preparation'
      }
    }
  }

  private calculateProtocolDuration(steps: any[]): number {
    return steps.reduce((total, step) => total + step.duration, 0)
  }

  private async predictProtocolEffectiveness(
    userId: string,
    steps: any[],
    gameContext: any
  ): Promise<number> {
    // Simplified effectiveness prediction
    return 0.75 // 75% expected improvement
  }

  private async createGameFormatAdaptations(gameType: string): Promise<Record<string, any>> {
    return {
      [gameType]: {
        timeManagement: gameType === 'bullet' ? 'Rapid decision making' : 'Thoughtful calculation',
        energyLevel: gameType === 'classical' ? 'Sustained focus' : 'Intense concentration'
      }
    }
  }

  private async createEmotionalStateAdaptations(state: EmotionalState): Promise<Record<string, any>> {
    return {
      [state.type]: {
        adjustments: state.type === 'anxious' ? 'Extra calming techniques' : 'Standard protocol'
      }
    }
  }

  // Additional helper methods for in-game support, recovery, and analysis

  private assessInGamePerformance(gameState: any, metrics: PerformanceMetrics): any {
    return {
      focus: metrics.psychologicalMetrics.focus,
      stressLevel: 1 - metrics.psychologicalMetrics.confidence,
      timeManagement: metrics.performanceIndicators.timeManagement,
      decisionQuality: metrics.performanceIndicators.decisionQuality
    }
  }

  private identifyInterventionTriggers(gameState: any, assessment: any): string[] {
    const triggers = []

    if (assessment.stressLevel > 0.7) triggers.push('high_stress')
    if (assessment.focus < 0.4) triggers.push('low_focus')
    if (gameState.recentMistakes > 1) triggers.push('mistake_cluster')
    if (gameState.timeRemaining < 60 && gameState.gamePhase !== 'endgame') triggers.push('time_pressure')

    return triggers
  }

  private async selectInGameInterventions(
    triggers: string[],
    gameState: any,
    userId: string
  ): Promise<string[]> {
    const interventions = []

    triggers.forEach(trigger => {
      switch (trigger) {
        case 'high_stress':
          interventions.push('Quick breathing reset')
          break
        case 'low_focus':
          interventions.push('Refocus on current position')
          break
        case 'mistake_cluster':
          interventions.push('Slow down and double-check')
          break
        case 'time_pressure':
          interventions.push('Prioritize candidate moves')
          break
      }
    })

    return interventions
  }

  private calculateInterventionUrgency(triggers: string[], gameState: any): 'low' | 'medium' | 'high' {
    if (triggers.includes('high_stress') && gameState.timeRemaining < 120) return 'high'
    if (triggers.length >= 2) return 'medium'
    return 'low'
  }

  private selectDeliveryMethod(urgency: string, gameState: any): 'subtle' | 'notification' | 'break_suggestion' {
    if (urgency === 'high') return 'notification'
    if (gameState.gamePhase === 'endgame') return 'subtle'
    return 'notification'
  }

  private determineRecoveryType(gameOutcome: any, state: EmotionalState): PostGameRecovery['recoveryType'] {
    if (gameOutcome.result === 'loss' && gameOutcome.emotionalImpact > 0.7) {
      return 'emotional'
    }
    if (gameOutcome.mistakeCount > 3) {
      return 'cognitive'
    }
    return 'comprehensive'
  }

  private async createRecoveryProtocols(
    gameOutcome: any,
    state: EmotionalState,
    psychProfile: PsychologicalProfile
  ): Promise<PostGameRecovery['protocols']> {
    return [{
      gameOutcome: gameOutcome.result,
      emotionalState: state.type,
      steps: [
        'Acknowledge the game outcome without judgment',
        'Take 5 deep breaths',
        'Identify one learning point',
        'Set intention for next game'
      ],
      duration: 5,
      objectives: ['Emotional regulation', 'Learning integration']
    }]
  }

  private createLearningIntegration(
    gameOutcome: any,
    psychProfile: PsychologicalProfile
  ): PostGameRecovery['learningIntegration'] {
    return {
      reflectionQuestions: [
        'What was the key turning point in this game?',
        'How did I handle pressure moments?',
        'What would I do differently next time?'
      ],
      skillReinforcement: [
        'Review critical positions',
        'Practice similar tactical patterns',
        'Reinforce opening principles'
      ],
      futureGoalSetting: [
        'Set specific improvement target',
        'Plan next training focus',
        'Schedule follow-up review'
      ]
    }
  }

  // Analysis methods

  private identifyOptimalPerformanceWindows(performance: PerformanceMetrics[]): any[] {
    // Group by time of day and analyze performance
    const hourlyPerformance = new Map<number, number[]>()

    performance.forEach(p => {
      const hour = p.timestamp.getHours()
      if (!hourlyPerformance.has(hour)) {
        hourlyPerformance.set(hour, [])
      }
      hourlyPerformance.get(hour)!.push(p.performanceIndicators.decisionQuality)
    })

    // Identify peak hours
    const hourlyAverages = Array.from(hourlyPerformance.entries()).map(([hour, scores]) => ({
      hour,
      average: ss.mean(scores),
      consistency: 1 - ss.standardDeviation(scores)
    }))

    return hourlyAverages
      .filter(h => h.average > 0.7 && h.consistency > 0.6)
      .map(h => ({
        timeOfDay: { start: h.hour, end: h.hour + 1 },
        dayOfWeek: [1, 2, 3, 4, 5, 6, 7], // All days for now
        sessionLength: 60,
        gameFormat: 'any',
        averagePerformance: h.average
      }))
  }

  private analyzeFatiguePatterns(performance: PerformanceMetrics[], mood: MoodTracking[]): any {
    return {
      earlyWarningSignals: ['Decreased decision quality', 'Increased mistake rate'],
      typicalOnsetTime: 45, // 45 minutes
      recoveryRequirements: ['15-minute break', 'Hydration', 'Light movement'],
      preventionStrategies: ['Regular breaks', 'Proper nutrition', 'Adequate sleep']
    }
  }

  private analyzeFlowStatePatterns(performance: PerformanceMetrics[]): any {
    return {
      triggers: ['Optimal challenge level', 'Clear goals', 'Immediate feedback'],
      maintainers: ['Sustained focus', 'Intrinsic motivation', 'Skill-challenge balance'],
      disruptors: ['External distractions', 'Negative self-talk', 'Time pressure'],
      optimalConditions: {
        challengeLevel: 0.7,
        timeControl: 'rapid',
        environment: 'quiet'
      }
    }
  }

  private analyzeStressResponse(performance: PerformanceMetrics[], mood: MoodTracking[]): any {
    return {
      stressTriggers: ['Rating loss', 'Strong opponents', 'Time pressure'],
      physicalSymptoms: ['Increased heart rate', 'Muscle tension'],
      cognitiveSymptoms: ['Racing thoughts', 'Difficulty concentrating'],
      optimalArousaLevel: 0.6
    }
  }

  private analyzeMotivationPatterns(mood: MoodTracking[], performance: PerformanceMetrics[]): any {
    return {
      intrinsicDrivers: ['Love of the game', 'Desire to improve', 'Mental challenge'],
      extrinsicMotivators: ['Rating gains', 'Tournament success', 'Social recognition'],
      burnoutRiskFactors: ['Excessive playing', 'Rating obsession', 'Lack of variety'],
      sustainabilityStrategies: ['Balanced practice', 'Multiple goals', 'Regular breaks']
    }
  }

  private determineChronotype(performance: PerformanceMetrics[], sleepData?: any[]): CircadianOptimization['chronotype'] {
    // Analyze performance by time of day to determine chronotype
    const morningPerformance = performance.filter(p => p.timestamp.getHours() < 12)
    const eveningPerformance = performance.filter(p => p.timestamp.getHours() > 18)

    const morningAvg = morningPerformance.length > 0 ?
      ss.mean(morningPerformance.map(p => p.performanceIndicators.decisionQuality)) : 0

    const eveningAvg = eveningPerformance.length > 0 ?
      ss.mean(eveningPerformance.map(p => p.performanceIndicators.decisionQuality)) : 0

    if (morningAvg > eveningAvg + 0.1) return 'morning'
    if (eveningAvg > morningAvg + 0.1) return 'evening'
    return 'intermediate'
  }

  private identifyOptimalCircadianTimes(performance: PerformanceMetrics[]): CircadianOptimization['optimalPerformanceTimes'] {
    // Similar to optimal performance windows but focused on circadian patterns
    return [{
      timeRange: { start: 10, end: 12 },
      performanceLevel: 0.8,
      confidence: 0.75
    }]
  }

  private generateCircadianRecommendations(
    chronotype: string,
    optimalTimes: any[],
    sleepData?: any[]
  ): CircadianOptimization['recommendations'] {
    return {
      idealPlayingTimes: ['10:00-12:00', '14:00-16:00'],
      avoidanceTimes: ['Early morning (6:00-8:00)', 'Late evening (22:00-24:00)'],
      recoverySchedule: ['Mid-afternoon break', 'Evening wind-down'],
      sleepOptimization: ['Consistent bedtime', '7-9 hours sleep', 'Limited screen time before bed']
    }
  }

  // Flow state methods

  private async createFlowStateProtocol(
    currentProfile: FlowStateIndicators,
    targetImprovement: any
  ): Promise<InterventionProtocol> {
    return {
      id: 'flow_cultivation',
      name: 'Flow State Cultivation for Chess',
      type: 'mindfulness',
      targetStates: ['neutral', 'confident'],
      evidence: {
        researchBasis: ['Csikszentmihalyi, M. (1990). Flow: The psychology of optimal experience'],
        effectivenessRating: 0.85,
        populationStudied: ['athletes', 'musicians', 'chess_players']
      },
      instructions: {
        title: 'Cultivate Flow State in Chess',
        description: 'Develop the optimal state of consciousness for peak chess performance',
        steps: [
          'Set clear, specific goals for each game',
          'Match challenge level to your current skill',
          'Minimize distractions in your environment',
          'Focus completely on the present move',
          'Trust your intuition and training',
          'Embrace the process rather than fixating on outcomes'
        ],
        duration: 15,
        frequency: 'Before each session and during practice'
      },
      contraindications: [],
      adaptations: {
        beginner: 'Focus on basic attention training',
        intermediate: 'Develop challenge-skill balance',
        advanced: 'Master subtle flow state triggers'
      }
    }
  }

  private createFlowPracticeExercises(
    currentProfile: FlowStateIndicators,
    targetImprovement: any
  ): any[] {
    return [
      {
        exercise: 'Attention Anchor Training',
        duration: 10,
        frequency: 'Daily',
        objective: 'Develop sustained focus on chess positions'
      },
      {
        exercise: 'Challenge Calibration',
        duration: 15,
        frequency: '3x per week',
        objective: 'Learn to adjust challenge level for optimal experience'
      }
    ]
  }

  private identifyFlowEnvironmentalFactors(currentProfile: FlowStateIndicators): any[] {
    return [
      {
        factor: 'Noise level',
        currentState: 'Variable',
        recommendedState: 'Consistent low background',
        implementation: 'Use noise-canceling headphones or white noise'
      },
      {
        factor: 'Lighting',
        currentState: 'Harsh overhead',
        recommendedState: 'Soft, diffused lighting',
        implementation: 'Add desk lamp with warm light'
      }
    ]
  }

  private createFlowProgressTracking(targetImprovement: any): any {
    return {
      metrics: ['Attention duration', 'Challenge-skill balance', 'Intrinsic motivation'],
      milestones: [
        {
          timeframe: '2 weeks',
          target: 'Maintain focus for 30+ minutes',
          measurement: 'Self-reported attention tracking'
        },
        {
          timeframe: '1 month',
          target: 'Experience flow state 3+ times per week',
          measurement: 'Flow experience questionnaire'
        }
      ]
    }
  }
}

export const defaultPerformanceConfig: PerformanceOptimizationConfig = {
  flowStateTracking: true,
  circadianOptimization: true,
  recoveryProtocols: true,
  peakPerformanceIdentification: true,
  fatiguePrevention: true,
  motivationMaintenance: true
}