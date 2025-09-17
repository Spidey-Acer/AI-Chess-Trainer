import {
  InterventionProtocol,
  EmotionalState,
  PsychologicalProfile,
  MentalTrainingSession,
  PersonalizedRecommendation
} from '../types'
import { differenceInMinutes } from 'date-fns'

export interface InterventionConfig {
  deliveryMethods: {
    immediate: boolean
    scheduled: boolean
    adaptive: boolean
  }
  personalization: {
    usePersonalityType: boolean
    adaptToHistory: boolean
    considerContext: boolean
  }
  evidenceThreshold: number // Minimum research evidence score
  complianceTracking: boolean
  effectivenessMonitoring: boolean
}

export interface InterventionLibrary {
  cognitive: InterventionProtocol[]
  physiological: InterventionProtocol[]
  mindfulness: InterventionProtocol[]
  behavioral: InterventionProtocol[]
  environmental: InterventionProtocol[]
}

export interface InterventionDelivery {
  interventionId: string
  userId: string
  deliveredAt: Date
  method: 'popup' | 'notification' | 'audio' | 'guided' | 'scheduled'
  context: {
    triggerEvent: string
    emotionalState: EmotionalState
    gameContext?: any
  }
  completion: {
    started: boolean
    completed: boolean
    duration?: number // seconds
    effectiveness?: number // 1-5 rating
    feedback?: string
  }
}

export interface InterventionOutcome {
  interventionId: string
  userId: string
  timestamp: Date
  preState: EmotionalState
  postState: EmotionalState
  stateImprovement: number // -1 to 1
  complianceRate: number // 0-1
  userSatisfaction: number // 1-5
  longTermEffectiveness: number // 0-1
}

export class PsychologicalInterventionFramework {
  private interventionLibrary: InterventionLibrary
  private activeInterventions = new Map<string, InterventionDelivery[]>()
  private interventionHistory = new Map<string, InterventionOutcome[]>()

  private readonly DEFAULT_CONFIG: InterventionConfig = {
    deliveryMethods: {
      immediate: true,
      scheduled: true,
      adaptive: true
    },
    personalization: {
      usePersonalityType: true,
      adaptToHistory: true,
      considerContext: true
    },
    evidenceThreshold: 0.7,
    complianceTracking: true,
    effectivenessMonitoring: true
  }

  constructor(private config: InterventionConfig = {} as InterventionConfig) {
    this.config = { ...this.DEFAULT_CONFIG, ...config }
    this.interventionLibrary = this.initializeInterventionLibrary()
  }

  /**
   * Select and deliver personalized interventions based on current state
   */
  async deliverInterventions(
    userId: string,
    currentState: EmotionalState,
    psychProfile: PsychologicalProfile,
    context: {
      triggerEvent: string
      urgency: 'low' | 'medium' | 'high' | 'critical'
      gameContext?: any
      timeConstraints?: number // minutes available
    }
  ): Promise<{
    selectedInterventions: InterventionProtocol[]
    deliveryPlan: InterventionDelivery[]
    personalizedInstructions: string[]
  }> {
    // Select appropriate interventions
    const selectedInterventions = await this.selectInterventions(
      currentState,
      psychProfile,
      context
    )

    // Create delivery plan
    const deliveryPlan = this.createDeliveryPlan(
      selectedInterventions,
      userId,
      currentState,
      context
    )

    // Personalize instructions
    const personalizedInstructions = this.personalizeInstructions(
      selectedInterventions,
      psychProfile,
      context
    )

    // Store active interventions
    this.activeInterventions.set(userId, deliveryPlan)

    return {
      selectedInterventions,
      deliveryPlan,
      personalizedInstructions
    }
  }

  /**
   * Monitor intervention effectiveness and adapt approach
   */
  async trackInterventionOutcome(
    userId: string,
    interventionId: string,
    outcome: {
      completed: boolean
      duration?: number
      effectiveness: number
      feedback?: string
      postState: EmotionalState
    }
  ): Promise<{
    stateImprovement: number
    recommendations: string[]
    adaptations: string[]
  }> {
    const activeDeliveries = this.activeInterventions.get(userId) || []
    const delivery = activeDeliveries.find(d => d.interventionId === interventionId)

    if (!delivery) {
      throw new Error(`No active intervention found: ${interventionId}`)
    }

    // Update delivery completion
    delivery.completion = {
      started: true,
      completed: outcome.completed,
      duration: outcome.duration,
      effectiveness: outcome.effectiveness,
      feedback: outcome.feedback
    }

    // Calculate state improvement
    const stateImprovement = this.calculateStateImprovement(
      delivery.context.emotionalState,
      outcome.postState
    )

    // Create outcome record
    const outcomeRecord: InterventionOutcome = {
      interventionId,
      userId,
      timestamp: new Date(),
      preState: delivery.context.emotionalState,
      postState: outcome.postState,
      stateImprovement,
      complianceRate: outcome.completed ? 1 : 0.5,
      userSatisfaction: outcome.effectiveness,
      longTermEffectiveness: await this.calculateLongTermEffectiveness(userId, interventionId)
    }

    // Store outcome
    const history = this.interventionHistory.get(userId) || []
    history.push(outcomeRecord)
    this.interventionHistory.set(userId, history)

    // Generate recommendations and adaptations
    const recommendations = this.generateOutcomeRecommendations(outcomeRecord)
    const adaptations = this.generateAdaptations(outcomeRecord, history)

    return {
      stateImprovement,
      recommendations,
      adaptations
    }
  }

  /**
   * Create personalized mental training sessions
   */
  async createMentalTrainingSession(
    userId: string,
    sessionType: MentalTrainingSession['sessionType'],
    objectives: string[],
    duration: number, // minutes
    psychProfile: PsychologicalProfile
  ): Promise<MentalTrainingSession> {
    const sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`

    // Select protocols based on objectives and profile
    const protocols = await this.selectTrainingProtocols(
      sessionType,
      objectives,
      psychProfile,
      duration
    )

    const session: MentalTrainingSession = {
      sessionId,
      userId,
      startTime: new Date(),
      sessionType,
      protocols,
      objectives,
      progress: {
        preSessionState: await this.getCurrentEmotionalState(userId),
        interventionsCompleted: 0,
        interventionsSkipped: 0
      },
      outcomes: {
        stateImprovement: 0,
        skillsLearned: [],
        nextRecommendations: []
      }
    }

    return session
  }

  /**
   * Evidence-based intervention selection using research criteria
   */
  async selectEvidenceBasedInterventions(
    targetState: EmotionalState['type'],
    populationCharacteristics: {
      ageGroup: 'child' | 'adolescent' | 'adult'
      experienceLevel: 'beginner' | 'intermediate' | 'advanced'
      personalityTraits?: string[]
    },
    constraints: {
      timeAvailable: number // minutes
      settingType: 'competitive' | 'training' | 'casual'
      privacyLevel: 'private' | 'semi-private' | 'public'
    }
  ): Promise<{
    primaryInterventions: InterventionProtocol[]
    backupInterventions: InterventionProtocol[]
    researchEvidence: Array<{
      intervention: string
      studyCount: number
      effectSize: number
      populationMatch: number
    }>
  }> {
    // Filter interventions by target state
    const relevantInterventions = this.getInterventionsByTargetState(targetState)

    // Apply evidence threshold
    const evidenceBasedInterventions = relevantInterventions.filter(
      intervention => intervention.evidence.effectivenessRating >= this.config.evidenceThreshold
    )

    // Score interventions based on population match and constraints
    const scoredInterventions = evidenceBasedInterventions.map(intervention => ({
      intervention,
      score: this.scoreInterventionFit(intervention, populationCharacteristics, constraints)
    }))

    // Sort by score and select top interventions
    scoredInterventions.sort((a, b) => b.score - a.score)

    const primaryInterventions = scoredInterventions
      .slice(0, 3)
      .map(item => item.intervention)

    const backupInterventions = scoredInterventions
      .slice(3, 6)
      .map(item => item.intervention)

    // Compile research evidence
    const researchEvidence = this.compileResearchEvidence(primaryInterventions)

    return {
      primaryInterventions,
      backupInterventions,
      researchEvidence
    }
  }

  /**
   * Real-time intervention adaptation based on effectiveness
   */
  async adaptInterventionRealTime(
    userId: string,
    currentInterventionId: string,
    realTimeMetrics: {
      engagementLevel: number // 0-1
      stressLevel: number // 0-1
      completionProgress: number // 0-1
      timeElapsed: number // seconds
    }
  ): Promise<{
    shouldContinue: boolean
    adaptations: string[]
    alternativeInterventions?: InterventionProtocol[]
  }> {
    const activeDelivery = this.getActiveIntervention(userId, currentInterventionId)
    if (!activeDelivery) {
      return { shouldContinue: false, adaptations: ['No active intervention found'] }
    }

    // Assess current effectiveness
    const effectivenessScore = this.assessRealTimeEffectiveness(realTimeMetrics)

    // Determine if adaptation is needed
    if (effectivenessScore < 0.3) {
      // Low effectiveness - suggest alternatives
      const alternatives = await this.suggestAlternativeInterventions(
        activeDelivery,
        realTimeMetrics
      )

      return {
        shouldContinue: false,
        adaptations: [
          'Current intervention showing low effectiveness',
          'Consider switching to alternative approach'
        ],
        alternativeInterventions: alternatives
      }
    } else if (effectivenessScore < 0.6) {
      // Moderate effectiveness - suggest adaptations
      const adaptations = this.suggestInterventionAdaptations(
        activeDelivery,
        realTimeMetrics
      )

      return {
        shouldContinue: true,
        adaptations
      }
    }

    // High effectiveness - continue as planned
    return {
      shouldContinue: true,
      adaptations: ['Intervention proceeding effectively']
    }
  }

  // Private helper methods

  private initializeInterventionLibrary(): InterventionLibrary {
    return {
      cognitive: this.getCognitiveInterventions(),
      physiological: this.getPhysiologicalInterventions(),
      mindfulness: this.getMindfulnessInterventions(),
      behavioral: this.getBehavioralInterventions(),
      environmental: this.getEnvironmentalInterventions()
    }
  }

  private getCognitiveInterventions(): InterventionProtocol[] {
    return [
      {
        id: 'cognitive_reframing',
        name: 'Cognitive Reframing for Chess Mistakes',
        type: 'cognitive',
        targetStates: ['frustrated', 'anxious'],
        evidence: {
          researchBasis: [
            'Beck, A. T. (1976). Cognitive therapy and emotional disorders',
            'Dweck, C. S. (2006). Mindset: The new psychology of success'
          ],
          effectivenessRating: 0.8,
          populationStudied: ['competitive_athletes', 'chess_players', 'students']
        },
        instructions: {
          title: 'Reframe Your Chess Mistakes',
          description: 'Transform negative thoughts about mistakes into learning opportunities',
          steps: [
            'Notice the negative thought about your mistake',
            'Ask: "What can this mistake teach me?"',
            'Identify the specific lesson or pattern to remember',
            'Create a positive statement about growth',
            'Visualize applying this lesson in future games'
          ],
          duration: 3,
          frequency: 'As needed after mistakes'
        },
        contraindications: ['severe_depression', 'trauma_related_triggers'],
        adaptations: {
          beginner: 'Focus on simple mistake categories',
          intermediate: 'Include tactical and positional lessons',
          advanced: 'Connect to opening/endgame theory'
        }
      },
      {
        id: 'thought_stopping',
        name: 'Thought Stopping for Negative Self-Talk',
        type: 'cognitive',
        targetStates: ['frustrated', 'anxious'],
        evidence: {
          researchBasis: [
            'Meichenbaum, D. (1977). Cognitive-behavior modification'
          ],
          effectivenessRating: 0.75,
          populationStudied: ['athletes', 'anxiety_patients']
        },
        instructions: {
          title: 'Stop Negative Chess Thoughts',
          description: 'Interrupt and replace negative thought patterns during games',
          steps: [
            'Notice negative self-talk ("I\'m terrible at chess")',
            'Say "STOP" mentally or visualize a stop sign',
            'Take a deep breath',
            'Replace with neutral observation ("That move didn\'t work")',
            'Refocus on the current position'
          ],
          duration: 1,
          frequency: 'During games as needed'
        },
        contraindications: [],
        adaptations: {
          beginner: 'Use visual cues like imagining a red light',
          intermediate: 'Practice during training games',
          advanced: 'Integrate with time management strategies'
        }
      }
    ]
  }

  private getPhysiologicalInterventions(): InterventionProtocol[] {
    return [
      {
        id: 'box_breathing',
        name: 'Box Breathing for Chess Performance',
        type: 'physiological',
        targetStates: ['anxious', 'frustrated'],
        evidence: {
          researchBasis: [
            'Gerritsen, R. J., & Band, G. P. (2018). Breath of life: The respiratory vagal stimulation model',
            'Ma, X., et al. (2017). The effect of diaphragmatic breathing on attention, negative affect'
          ],
          effectivenessRating: 0.85,
          populationStudied: ['military_personnel', 'athletes', 'anxiety_patients']
        },
        instructions: {
          title: 'Box Breathing for Chess Calm',
          description: 'Regulate your nervous system with controlled breathing',
          steps: [
            'Sit comfortably in your chess position',
            'Inhale for 4 counts through your nose',
            'Hold your breath for 4 counts',
            'Exhale for 4 counts through your mouth',
            'Hold empty for 4 counts',
            'Repeat 4-6 cycles'
          ],
          duration: 2,
          frequency: 'Before games, during breaks, after mistakes'
        },
        contraindications: ['respiratory_conditions', 'panic_disorder'],
        adaptations: {
          beginner: 'Start with 3-count cycles',
          intermediate: 'Use during thinking time',
          advanced: 'Combine with position visualization'
        }
      },
      {
        id: 'progressive_relaxation',
        name: 'Quick Progressive Muscle Relaxation',
        type: 'physiological',
        targetStates: ['anxious', 'fatigued'],
        evidence: {
          researchBasis: [
            'Jacobson, E. (1938). Progressive relaxation',
            'Dolbier, C. L., & Rush, T. E. (2012). Efficacy of abbreviated PMR'
          ],
          effectivenessRating: 0.78,
          populationStudied: ['athletes', 'students', 'anxiety_patients']
        },
        instructions: {
          title: 'Quick Muscle Relaxation for Chess',
          description: 'Release physical tension that affects mental performance',
          steps: [
            'Tense your shoulder muscles for 5 seconds',
            'Release and notice the relaxation',
            'Tense your arm muscles for 5 seconds',
            'Release and feel the difference',
            'Tense your facial muscles for 5 seconds',
            'Release and let go completely',
            'Take three deep breaths'
          ],
          duration: 3,
          frequency: 'Between games, during long sessions'
        },
        contraindications: ['muscle_injuries', 'chronic_pain'],
        adaptations: {
          beginner: 'Focus on shoulders and arms only',
          intermediate: 'Include facial and neck muscles',
          advanced: 'Practice subtle relaxation during games'
        }
      }
    ]
  }

  private getMindfulnessInterventions(): InterventionProtocol[] {
    return [
      {
        id: 'mindful_awareness',
        name: 'Mindful Chess Awareness',
        type: 'mindfulness',
        targetStates: ['anxious', 'frustrated', 'fatigued'],
        evidence: {
          researchBasis: [
            'Kabat-Zinn, J. (1994). Wherever you go, there you are',
            'Goyal, M., et al. (2014). Meditation programs for psychological stress'
          ],
          effectivenessRating: 0.82,
          populationStudied: ['athletes', 'students', 'general_population']
        },
        instructions: {
          title: 'Mindful Chess Awareness',
          description: 'Develop present-moment awareness for better chess focus',
          steps: [
            'Notice your current emotional state without judgment',
            'Observe your physical sensations (tension, posture)',
            'Become aware of your thoughts about the position',
            'Return attention to the chess board',
            'See the position with fresh, curious eyes',
            'Make your next move from this calm awareness'
          ],
          duration: 2,
          frequency: 'During thinking time, between moves'
        },
        contraindications: ['psychosis', 'severe_dissociation'],
        adaptations: {
          beginner: 'Focus on breath and board alternately',
          intermediate: 'Include awareness of opponent',
          advanced: 'Maintain awareness throughout entire game'
        }
      },
      {
        id: 'grounding_technique',
        name: '5-4-3-2-1 Grounding for Chess',
        type: 'mindfulness',
        targetStates: ['anxious', 'frustrated'],
        evidence: {
          researchBasis: [
            'Acker, J., et al. (2017). What is grounding? A systematic review',
            'Najavits, L. M. (2002). Seeking safety'
          ],
          effectivenessRating: 0.77,
          populationStudied: ['trauma_patients', 'anxiety_patients', 'athletes']
        },
        instructions: {
          title: '5-4-3-2-1 Chess Grounding',
          description: 'Ground yourself in the present moment using your senses',
          steps: [
            'Name 5 things you can see on the board',
            'Name 4 things you can touch (pieces, clock, chair)',
            'Name 3 things you can hear (ambient sounds)',
            'Name 2 things you can smell',
            'Name 1 thing you can taste',
            'Return focus to the chess position with calm clarity'
          ],
          duration: 2,
          frequency: 'When feeling overwhelmed or disconnected'
        },
        contraindications: [],
        adaptations: {
          beginner: 'Use chess pieces for tactile grounding',
          intermediate: 'Include strategic elements you see',
          advanced: 'Incorporate pattern recognition'
        }
      }
    ]
  }

  private getBehavioralInterventions(): InterventionProtocol[] {
    return [
      {
        id: 'pre_game_routine',
        name: 'Personalized Pre-Game Routine',
        type: 'behavioral',
        targetStates: ['anxious', 'neutral'],
        evidence: {
          researchBasis: [
            'Cotterill, S. T. (2010). Pre-performance routines in sport',
            'Jackson, R. C., & Baker, J. S. (2001). Routines, rituals, and rugby'
          ],
          effectivenessRating: 0.8,
          populationStudied: ['athletes', 'performers', 'chess_players']
        },
        instructions: {
          title: 'Pre-Game Mental Preparation',
          description: 'Establish optimal mental state before each game',
          steps: [
            'Review your game plan and objectives',
            'Perform 3 minutes of deep breathing',
            'Visualize yourself playing confidently',
            'Set a specific intention for the game',
            'Arrange your physical space optimally',
            'Begin the game with focused attention'
          ],
          duration: 5,
          frequency: 'Before every rated game'
        },
        contraindications: [],
        adaptations: {
          beginner: 'Focus on basic setup and breathing',
          intermediate: 'Include opening preparation review',
          advanced: 'Customize based on opponent research'
        }
      }
    ]
  }

  private getEnvironmentalInterventions(): InterventionProtocol[] {
    return [
      {
        id: 'environment_optimization',
        name: 'Chess Environment Optimization',
        type: 'environmental',
        targetStates: ['fatigued', 'anxious'],
        evidence: {
          researchBasis: [
            'Mehta, R., et al. (2012). Blue or red? Exploring the effect of color on cognitive task performance',
            'Knez, I. (1995). Effects of indoor lighting on mood and cognition'
          ],
          effectivenessRating: 0.65,
          populationStudied: ['students', 'office_workers', 'athletes']
        },
        instructions: {
          title: 'Optimize Your Chess Environment',
          description: 'Create an environment that supports peak mental performance',
          steps: [
            'Ensure adequate lighting without glare',
            'Minimize distracting noises and movements',
            'Set comfortable room temperature (68-72°F)',
            'Position screen/board at optimal viewing angle',
            'Remove unnecessary visual clutter',
            'Have water and healthy snacks available'
          ],
          duration: 10,
          frequency: 'Before each session'
        },
        contraindications: [],
        adaptations: {
          beginner: 'Focus on basic comfort factors',
          intermediate: 'Include personalized preferences',
          advanced: 'Optimize for specific playing styles'
        }
      }
    ]
  }

  private async selectInterventions(
    currentState: EmotionalState,
    psychProfile: PsychologicalProfile,
    context: any
  ): Promise<InterventionProtocol[]> {
    // Get interventions targeting current emotional state
    const relevantInterventions = this.getInterventionsByTargetState(currentState.type)

    // Filter by effectiveness history
    const effectiveInterventions = relevantInterventions.filter(intervention =>
      psychProfile.interventionHistory.effectiveness[intervention.id] > 0.6 ||
      !psychProfile.interventionHistory.effectiveness[intervention.id] // Not tried yet
    )

    // Consider time constraints
    const timeConstrainedInterventions = effectiveInterventions.filter(intervention =>
      !context.timeConstraints || intervention.instructions.duration <= context.timeConstraints
    )

    // Sort by urgency and effectiveness
    const sortedInterventions = timeConstrainedInterventions.sort((a, b) => {
      const aScore = this.calculateInterventionScore(a, psychProfile, context)
      const bScore = this.calculateInterventionScore(b, psychProfile, context)
      return bScore - aScore
    })

    // Select top 3 interventions
    return sortedInterventions.slice(0, 3)
  }

  private createDeliveryPlan(
    interventions: InterventionProtocol[],
    userId: string,
    currentState: EmotionalState,
    context: any
  ): InterventionDelivery[] {
    return interventions.map(intervention => ({
      interventionId: intervention.id,
      userId,
      deliveredAt: new Date(),
      method: this.selectDeliveryMethod(intervention, context),
      context: {
        triggerEvent: context.triggerEvent,
        emotionalState: currentState,
        gameContext: context.gameContext
      },
      completion: {
        started: false,
        completed: false
      }
    }))
  }

  private personalizeInstructions(
    interventions: InterventionProtocol[],
    psychProfile: PsychologicalProfile,
    context: any
  ): string[] {
    return interventions.map(intervention => {
      const baseInstructions = intervention.instructions.description

      // Add personalization based on profile
      let personalized = baseInstructions

      if (psychProfile.riskFactors.anxietyThreshold < 0.3) {
        personalized += ' Take your time and don\'t worry about perfect execution.'
      }

      if (context.urgency === 'high') {
        personalized += ' Focus on the first 2-3 steps for immediate relief.'
      }

      return personalized
    })
  }

  private calculateStateImprovement(preState: EmotionalState, postState: EmotionalState): number {
    // Simple state improvement calculation
    const preValence = this.getEmotionalValence(preState)
    const postValence = this.getEmotionalValence(postState)
    return (postValence - preValence) / 2 // Normalize to -1 to 1 range
  }

  private getEmotionalValence(state: EmotionalState): number {
    const valenceMap = {
      'frustrated': -0.8,
      'anxious': -0.6,
      'fatigued': -0.4,
      'neutral': 0,
      'confident': 0.7,
      'flow': 0.9
    }
    return valenceMap[state.type] * state.intensity
  }

  private async calculateLongTermEffectiveness(userId: string, interventionId: string): Promise<number> {
    const history = this.interventionHistory.get(userId) || []
    const interventionHistory = history.filter(h => h.interventionId === interventionId)

    if (interventionHistory.length === 0) return 0.5 // Default for new interventions

    // Calculate average effectiveness over time with recency weighting
    const scores = interventionHistory.map((h, index) => {
      const recencyWeight = (index + 1) / interventionHistory.length
      return h.stateImprovement * recencyWeight
    })

    return scores.reduce((sum, score) => sum + score, 0) / scores.length
  }

  private generateOutcomeRecommendations(outcome: InterventionOutcome): string[] {
    const recommendations = []

    if (outcome.stateImprovement > 0.5) {
      recommendations.push('Excellent progress! Consider using this intervention proactively.')
    } else if (outcome.stateImprovement > 0.2) {
      recommendations.push('Good improvement. Continue practicing this technique.')
    } else if (outcome.stateImprovement < -0.2) {
      recommendations.push('This intervention may not be suitable. Try alternative approaches.')
    } else {
      recommendations.push('Moderate effectiveness. Consider combining with other techniques.')
    }

    if (outcome.complianceRate < 0.5) {
      recommendations.push('Low completion rate. Consider shorter or more engaging interventions.')
    }

    return recommendations
  }

  private generateAdaptations(outcome: InterventionOutcome, history: InterventionOutcome[]): string[] {
    const adaptations = []

    // Analyze patterns in history
    const recentOutcomes = history.slice(-5)
    const averageImprovement = recentOutcomes.reduce((sum, h) => sum + h.stateImprovement, 0) / recentOutcomes.length

    if (averageImprovement < 0.2) {
      adaptations.push('Consider trying different intervention types')
      adaptations.push('May benefit from longer-term mental skills training')
    }

    if (outcome.userSatisfaction < 3) {
      adaptations.push('Explore more engaging intervention formats')
      adaptations.push('Increase personalization based on preferences')
    }

    return adaptations
  }

  // Additional helper methods

  private getInterventionsByTargetState(state: EmotionalState['type']): InterventionProtocol[] {
    const allInterventions = [
      ...this.interventionLibrary.cognitive,
      ...this.interventionLibrary.physiological,
      ...this.interventionLibrary.mindfulness,
      ...this.interventionLibrary.behavioral,
      ...this.interventionLibrary.environmental
    ]

    return allInterventions.filter(intervention =>
      intervention.targetStates.includes(state)
    )
  }

  private calculateInterventionScore(
    intervention: InterventionProtocol,
    psychProfile: PsychologicalProfile,
    context: any
  ): number {
    let score = intervention.evidence.effectivenessRating * 0.4

    // Historical effectiveness
    const historicalEffectiveness = psychProfile.interventionHistory.effectiveness[intervention.id] || 0.5
    score += historicalEffectiveness * 0.3

    // Urgency match
    if (context.urgency === 'critical' && intervention.instructions.duration <= 2) {
      score += 0.2
    }

    // Time constraint match
    if (context.timeConstraints && intervention.instructions.duration <= context.timeConstraints) {
      score += 0.1
    }

    return score
  }

  private selectDeliveryMethod(
    intervention: InterventionProtocol,
    context: any
  ): InterventionDelivery['method'] {
    if (context.urgency === 'critical') return 'popup'
    if (intervention.instructions.duration > 5) return 'scheduled'
    if (intervention.type === 'physiological') return 'guided'
    return 'notification'
  }

  private async selectTrainingProtocols(
    sessionType: MentalTrainingSession['sessionType'],
    objectives: string[],
    psychProfile: PsychologicalProfile,
    duration: number
  ): Promise<InterventionProtocol[]> {
    // Select protocols based on session type and objectives
    const allInterventions = this.getAllInterventions()

    // Filter by objectives and available time
    const suitableInterventions = allInterventions.filter(intervention => {
      const objectiveMatch = objectives.some(obj =>
        intervention.instructions.title.toLowerCase().includes(obj.toLowerCase())
      )
      const timeMatch = intervention.instructions.duration <= duration / 2 // Allow multiple protocols
      return objectiveMatch && timeMatch
    })

    // Sort by effectiveness and select top protocols
    return suitableInterventions
      .sort((a, b) => b.evidence.effectivenessRating - a.evidence.effectivenessRating)
      .slice(0, Math.floor(duration / 10)) // Roughly one protocol per 10 minutes
  }

  private async getCurrentEmotionalState(userId: string): Promise<EmotionalState> {
    // This would integrate with the tilt detection engine
    return {
      type: 'neutral',
      intensity: 0.5,
      confidence: 0.8,
      timestamp: new Date(),
      triggers: []
    }
  }

  private scoreInterventionFit(
    intervention: InterventionProtocol,
    population: any,
    constraints: any
  ): number {
    let score = intervention.evidence.effectivenessRating * 0.5

    // Population match
    const populationMatch = intervention.evidence.populationStudied.some(pop =>
      pop.includes(population.experienceLevel) || pop.includes(population.ageGroup)
    )
    if (populationMatch) score += 0.2

    // Time constraint match
    if (intervention.instructions.duration <= constraints.timeAvailable) {
      score += 0.1
    }

    // Setting appropriateness
    if (constraints.settingType === 'competitive' && intervention.instructions.duration <= 3) {
      score += 0.1
    }

    // Privacy requirements
    if (constraints.privacyLevel === 'private' || intervention.type !== 'behavioral') {
      score += 0.1
    }

    return score
  }

  private compileResearchEvidence(interventions: InterventionProtocol[]): any[] {
    return interventions.map(intervention => ({
      intervention: intervention.name,
      studyCount: intervention.evidence.researchBasis.length,
      effectSize: intervention.evidence.effectivenessRating,
      populationMatch: intervention.evidence.populationStudied.length / 10 // Normalize
    }))
  }

  private getActiveIntervention(userId: string, interventionId: string): InterventionDelivery | undefined {
    const activeDeliveries = this.activeInterventions.get(userId) || []
    return activeDeliveries.find(d => d.interventionId === interventionId)
  }

  private assessRealTimeEffectiveness(metrics: any): number {
    // Combine engagement, stress reduction, and progress
    return (metrics.engagementLevel + (1 - metrics.stressLevel) + metrics.completionProgress) / 3
  }

  private async suggestAlternativeInterventions(
    currentDelivery: InterventionDelivery,
    metrics: any
  ): Promise<InterventionProtocol[]> {
    // Find interventions targeting the same emotional state but different type
    const currentState = currentDelivery.context.emotionalState.type
    const alternatives = this.getInterventionsByTargetState(currentState)

    // Filter out current intervention and select different types
    return alternatives
      .filter(intervention => intervention.id !== currentDelivery.interventionId)
      .slice(0, 2)
  }

  private suggestInterventionAdaptations(
    delivery: InterventionDelivery,
    metrics: any
  ): string[] {
    const adaptations = []

    if (metrics.engagementLevel < 0.5) {
      adaptations.push('Break the intervention into smaller steps')
      adaptations.push('Add more interactive elements')
    }

    if (metrics.stressLevel > 0.7) {
      adaptations.push('Slow down the pace')
      adaptations.push('Add more reassuring language')
    }

    if (metrics.completionProgress < 0.3) {
      adaptations.push('Simplify the instructions')
      adaptations.push('Provide more guidance')
    }

    return adaptations
  }

  private getAllInterventions(): InterventionProtocol[] {
    return [
      ...this.interventionLibrary.cognitive,
      ...this.interventionLibrary.physiological,
      ...this.interventionLibrary.mindfulness,
      ...this.interventionLibrary.behavioral,
      ...this.interventionLibrary.environmental
    ]
  }
}

export const defaultInterventionConfig: InterventionConfig = {
  deliveryMethods: {
    immediate: true,
    scheduled: true,
    adaptive: true
  },
  personalization: {
    usePersonalityType: true,
    adaptToHistory: true,
    considerContext: true
  },
  evidenceThreshold: 0.7,
  complianceTracking: true,
  effectivenessMonitoring: true
}