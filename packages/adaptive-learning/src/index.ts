// Core adaptive learning components
export * from './types'
export * from './core/student-model'
export * from './core/bayesian-skill-tracker'
export * from './core/content-recommendation-engine'
export * from './core/difficulty-adjustment'
export * from './core/spaced-repetition'
export * from './core/weakness-analysis'

// Analytics and insights
export * from './analytics/learning-analytics'

// A/B testing and experimentation
export * from './experiments/ab-testing'

// Real-time state management
export * from './state/learning-state-manager'

// Main adaptive learning service that orchestrates all components
export class AdaptiveLearningService {
  private studentModelManager: import('./core/student-model').StudentModelManager
  private bayesianTracker: import('./core/bayesian-skill-tracker').BayesianSkillTracker
  private contentEngine: import('./core/content-recommendation-engine').AdaptiveContentEngine
  private difficultyEngine: import('./core/difficulty-adjustment').ChessDifficultyEngine
  private spacedRepetition: import('./core/spaced-repetition').ChessSpacedRepetition
  private weaknessAnalysis: import('./core/weakness-analysis').WeaknessAnalysisEngine
  private learningAnalytics: import('./analytics/learning-analytics').LearningAnalyticsEngine
  private experimentFramework: import('./experiments/ab-testing').LearningExperimentFramework
  private stateManager: import('./state/learning-state-manager').LearningStateManager
  
  constructor() {
    // Initialize all components
    this.studentModelManager = new (require('./core/student-model').StudentModelManager)()
    this.bayesianTracker = new (require('./core/bayesian-skill-tracker').BayesianSkillTracker)()
    this.contentEngine = new (require('./core/content-recommendation-engine').AdaptiveContentEngine)()
    this.difficultyEngine = new (require('./core/difficulty-adjustment').ChessDifficultyEngine)()
    this.spacedRepetition = new (require('./core/spaced-repetition').ChessSpacedRepetition)()
    this.weaknessAnalysis = new (require('./core/weakness-analysis').WeaknessAnalysisEngine)()
    this.learningAnalytics = new (require('./analytics/learning-analytics').LearningAnalyticsEngine)()
    this.experimentFramework = new (require('./experiments/ab-testing').LearningExperimentFramework)()
    this.stateManager = new (require('./state/learning-state-manager').LearningStateManager)()
    
    this.setupEventHandlers()
  }
  
  /**
   * Get personalized content recommendations for a user
   */
  async getPersonalizedRecommendations(
    userId: string,
    availableContent: import('./types').ChessProblem[],
    options: {
      count?: number
      focusAreas?: string[]
      includeReview?: boolean
    } = {}
  ): Promise<import('./types').ContentRecommendation[]> {
    // Get current learning state
    const learningState = await this.stateManager.getLearningState(userId)
    
    // Get spaced repetition items if review is requested
    let spacedRepetitionDue: import('./types').SpacedRepetitionItem[] = []
    if (options.includeReview) {
      // This would query from database in real implementation
      spacedRepetitionDue = []
    }
    
    // Get recommendations from content engine
    const recommendations = await this.contentEngine.selectNextContent(
      learningState.studentModel,
      availableContent,
      learningState.activeGoals,
      spacedRepetitionDue
    )
    
    return recommendations.slice(0, options.count || 10)
  }
  
  /**
   * Process a learning event and update user's adaptive learning state
   */
  async processLearningEvent(
    userId: string,
    eventType: import('./types').LearningEventType,
    eventData: Record<string, any>
  ): Promise<void> {
    const event: import('./types').LearningEvent = {
      eventId: `evt_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      userId,
      timestamp: new Date(),
      type: eventType,
      data: eventData
    }
    
    // Get current state
    const currentState = await this.stateManager.getLearningState(userId)
    
    // Process the event
    await this.stateManager.processLearningEvent(event, currentState)
    
    // If it's a performance event, update skill assessments
    if (eventType === 'problem_attempted' || eventType === 'problem_solved') {
      await this.updateSkillAssessment(userId, eventData)
    }
    
    // Check for milestone achievements
    if (eventType === 'problem_solved') {
      await this.checkMilestoneAchievements(userId)
    }
  }
  
  /**
   * Get adaptive difficulty recommendation for next problem
   */
  async getOptimalDifficulty(
    userId: string,
    skillType: string,
    sessionContext: {
      sessionLength: number
      problemsAttempted: number
      recentAccuracy: number
    }
  ): Promise<{
    difficulty: number
    reasoning: string
    adjustment: import('./types').DifficultyAdjustment
  }> {
    const learningState = await this.stateManager.getLearningState(userId)
    const studentModel = learningState.studentModel
    
    // Get optimal difficulty for the skill
    const optimalDifficulty = this.difficultyEngine.calculateOptimalDifficulty(
      studentModel,
      skillType as keyof import('./types').StudentModel['skills']
    )
    
    // Get current performance metrics for adjustment
    const recentPerformance = learningState.recentPerformance
    
    // Calculate adjustment based on recent performance
    const adjustment = this.difficultyEngine.adjustDifficulty(
      recentPerformance,
      0.75, // Target success rate
      studentModel.skills[skillType as keyof import('./types').StudentModel['skills']].trend,
      {
        sessionLength: sessionContext.sessionLength,
        timeOfDay: new Date().getHours(),
        problemsAttempted: sessionContext.problemsAttempted,
        streakCount: this.calculateCurrentStreak(userId)
      }
    )
    
    return {
      difficulty: optimalDifficulty.difficulty + adjustment.adjustment,
      reasoning: `${optimalDifficulty.reasoning}. ${adjustment.reason}`,
      adjustment
    }
  }
  
  /**
   * Generate comprehensive learning analytics for a user
   */
  async generateLearningInsights(
    userId: string,
    timeRange: { start: Date; end: Date }
  ): Promise<{
    performanceTrends: any
    skillProgression: any
    weaknessAnalysis: any
    predictions: any
    recommendations: string[]
  }> {
    const learningState = await this.stateManager.getLearningState(userId)
    
    // Analyze weaknesses and learning patterns
    const weaknessAnalysis = await this.weaknessAnalysis.identifyLearningPatterns(
      userId,
      [], // Would load game history from database
      [], // Would load practice results from database
      []  // Would load time metrics from database
    )
    
    // Generate performance predictions
    const predictions = this.learningAnalytics.predictFuturePerformance(
      {
        skills: Object.fromEntries(
          Object.entries(learningState.studentModel.skills).map(
            ([skill, data]) => [skill, { level: data.level, trend: data.trend }]
          )
        ),
        learningRate: learningState.studentModel.learningProfile.learningRate,
        retentionRate: learningState.studentModel.learningProfile.retentionRate,
        consistencyScore: learningState.recentPerformance.metrics.consistencyScore
      },
      {
        duration: 4, // weeks
        sessionsPerWeek: 5,
        focus: learningState.activeGoals.map(g => g.targetSkill),
        expectedOutcomes: {
          skillImprovement: {},
          masteryAchievement: []
        }
      },
      30 // 30 day horizon
    )
    
    // Generate recommendations
    const recommendations = this.generatePersonalizedRecommendations(
      learningState,
      weaknessAnalysis,
      predictions
    )
    
    return {
      performanceTrends: learningState.recentPerformance,
      skillProgression: learningState.studentModel.skills,
      weaknessAnalysis,
      predictions,
      recommendations
    }
  }
  
  /**
   * Create and manage A/B experiments for learning optimization
   */
  async createLearningExperiment(
    hypothesis: string,
    targetUsers: string[],
    duration: number // days
  ): Promise<string> {
    // This would integrate with the experiment framework
    const experimentId = `exp_${Date.now()}`
    
    // In real implementation, would set up experiment tracking
    console.log(`Created learning experiment: ${experimentId}`)
    
    return experimentId
  }
  
  // Private helper methods
  
  private async updateSkillAssessment(
    userId: string,
    eventData: Record<string, any>
  ): Promise<void> {
    const learningState = await this.stateManager.getLearningState(userId)
    
    // Create performance evidence
    const evidence: import('./types').PerformanceEvidence = {
      problemId: eventData.problemId as string,
      success: eventData.success as boolean,
      timeSpent: eventData.timeSpent as number || 0,
      hintsUsed: eventData.hintsUsed as number || 0,
      attemptNumber: eventData.attemptNumber as number || 1,
      timestamp: new Date()
    }
    
    // Update relevant skill based on problem type
    const problemType = eventData.problemType as string
    const skillType = this.mapProblemTypeToSkill(problemType)
    
    if (skillType) {
      const updatedModel = await this.studentModelManager.updateSkillFromEvidence(
        learningState.studentModel,
        skillType,
        evidence
      )
      
      // Update the learning state
      await this.stateManager.updateLearningState(userId, {
        studentModel: updatedModel
      })
    }
  }
  
  private async checkMilestoneAchievements(userId: string): Promise<void> {
    const learningState = await this.stateManager.getLearningState(userId)
    
    // Check each active goal for milestone achievements
    for (const goal of learningState.activeGoals) {
      for (const milestone of goal.milestones) {
        if (!milestone.completed && milestone.currentValue >= milestone.targetValue) {
          // Achievement unlocked!
          await this.processLearningEvent(
            userId,
            'milestone_achieved',
            {
              goalId: goal.id,
              milestoneId: milestone.description,
              achievedAt: new Date()
            }
          )
        }
      }
    }
  }
  
  private calculateCurrentStreak(userId: string): number {
    // This would calculate the current success/failure streak
    // For now, return a placeholder
    return 0
  }
  
  private mapProblemTypeToSkill(
    problemType: string
  ): keyof import('./types').StudentModel['skills'] | null {
    const mapping: Record<string, keyof import('./types').StudentModel['skills']> = {
      'tactical_puzzle': 'tactical',
      'positional_evaluation': 'positionalPlay',
      'endgame_technique': 'endgame',
      'opening_theory': 'opening',
      'calculation_exercise': 'calculation',
      'pattern_recognition': 'patternRecognition',
      'strategic_planning': 'strategic',
      'time_management': 'timeManagement'
    }
    
    return mapping[problemType] || null
  }
  
  private generatePersonalizedRecommendations(
    learningState: import('./types').LearningState,
    weaknessAnalysis: any,
    predictions: any
  ): string[] {
    const recommendations = []
    
    // Analyze weaknesses
    if (weaknessAnalysis.tacticalWeaknesses.length > 0) {
      recommendations.push(
        `Focus on tactical training: ${weaknessAnalysis.tacticalWeaknesses[0].type}`
      )
    }
    
    // Check for plateau risks in predictions
    for (const [skill, prediction] of Object.entries(predictions)) {
      const pred = prediction as any
      if (pred.plateauRisk > 0.7) {
        recommendations.push(`Consider advanced ${skill} challenges to overcome plateau`)
      }
    }
    
    // Optimize study timing
    if (weaknessAnalysis.learningTrends.optimalStudyTime !== 30) {
      recommendations.push(
        `Optimize session length to ${weaknessAnalysis.learningTrends.optimalStudyTime} minutes`
      )
    }
    
    return recommendations
  }
  
  private setupEventHandlers(): void {
    // Listen for state updates and trigger additional processing
    this.stateManager.on('stateUpdate', async (update) => {
      // Could trigger additional analytics, notifications, etc.
      console.log(`State updated for user ${update.userId}: ${update.reason}`)
    })
  }
}

// Advanced Components (Session 8b)
export * from './advanced';

// Integration APIs and External Systems
export * from './integration';

// Export a default instance for easy usage
export const adaptiveLearning = new AdaptiveLearningService()