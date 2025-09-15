import {
  LearningState,
  LearningEvent,
  LearningEventType,
  StudentModel,
  LearningGoal,
  ReviewSchedule
} from '../types'
import { prisma } from '@chessmind/database'
import { EventEmitter } from 'events'

interface StateUpdate {
  userId: string
  timestamp: Date
  changes: {
    skills?: Partial<StudentModel['skills']>
    goals?: LearningGoal[]
    schedule?: ReviewSchedule
    performance?: any
  }
  reason: string
}

interface QueryPattern {
  frequency: number
  fields: string[]
  userId?: string
  timeRange?: { start: Date; end: Date }
}

export class LearningStateManager extends EventEmitter {
  private stateCache = new Map<string, LearningState>()
  private eventQueue: LearningEvent[] = []
  private readonly CACHE_TTL = 30 * 60 * 1000 // 30 minutes
  private readonly BATCH_SIZE = 100
  private readonly FLUSH_INTERVAL = 5000 // 5 seconds
  
  constructor() {
    super()
    this.startEventProcessing()
    this.startStateSync()
  }
  
  /**
   * Process learning events in real-time with conflict resolution
   */
  async processLearningEvent(
    event: LearningEvent,
    currentState: LearningState
  ): Promise<StateUpdate> {
    // Add event to queue for batch processing
    this.eventQueue.push(event)
    
    // Process event immediately for real-time updates
    const stateChanges = await this.applyEventToState(event, currentState)
    
    // Create state update
    const update: StateUpdate = {
      userId: event.userId,
      timestamp: event.timestamp,
      changes: stateChanges,
      reason: `Event: ${event.type}`
    }
    
    // Update cache
    await this.updateStateCache(event.userId, update)
    
    // Emit update for subscribers
    this.emit('stateUpdate', update)
    
    return update
  }
  
  /**
   * Get current learning state with caching
   */
  async getLearningState(userId: string): Promise<LearningState> {
    // Check cache first
    const cachedState = this.stateCache.get(userId)
    if (cachedState && this.isCacheValid(cachedState, userId)) {
      return cachedState
    }
    
    // Load from database
    const state = await this.loadStateFromDatabase(userId)
    
    // Update cache
    this.stateCache.set(userId, {
      ...state,
      _cacheTimestamp: Date.now()
    } as any)
    
    return state
  }
  
  /**
   * Update learning state with optimistic updates and rollback capability
   */
  async updateLearningState(
    userId: string,
    update: Partial<LearningState>,
    options: {
      optimistic?: boolean
      validate?: boolean
      merge?: boolean
    } = {}
  ): Promise<{ success: boolean; rollbackFn?: () => Promise<void> }> {
    const currentState = await this.getLearningState(userId)
    const previousState = { ...currentState }
    
    try {
      // Validate update if requested
      if (options.validate) {
        const validation = await this.validateStateUpdate(currentState, update)
        if (!validation.valid) {
          throw new Error(validation.errors.join(', '))
        }
      }
      
      // Apply update
      const newState = options.merge ? 
        this.mergeState(currentState, update) :
        { ...currentState, ...update }
      
      // Update cache optimistically
      if (options.optimistic) {
        this.stateCache.set(userId, newState)
      }
      
      // Persist to database
      await this.persistStateToDatabase(userId, newState)
      
      // Update cache with persisted state
      this.stateCache.set(userId, {
        ...newState,
        _cacheTimestamp: Date.now()
      } as any)
      
      // Create rollback function
      const rollbackFn = async () => {
        await this.persistStateToDatabase(userId, previousState)
        this.stateCache.set(userId, previousState)
      }
      
      return { success: true, rollbackFn }
      
    } catch (error) {
      // Rollback optimistic update
      if (options.optimistic) {
        this.stateCache.set(userId, previousState)
      }
      
      throw error
    }
  }
  
  /**
   * Subscribe to real-time state changes
   */
  subscribeToStateChanges(
    userId: string,
    callback: (update: StateUpdate) => void,
    filter?: {
      eventTypes?: LearningEventType[]
      fields?: string[]
    }
  ): () => void {
    const eventHandler = (update: StateUpdate) => {
      if (update.userId !== userId) return
      
      // Apply filters if specified
      if (filter?.fields) {
        const filteredUpdate = this.filterStateUpdate(update, filter.fields)
        if (Object.keys(filteredUpdate.changes).length === 0) return
        callback(filteredUpdate)
      } else {
        callback(update)
      }
    }
    
    this.on('stateUpdate', eventHandler)
    
    // Return unsubscribe function
    return () => {
      this.off('stateUpdate', eventHandler)
    }
  }
  
  /**
   * Batch state updates for multiple users
   */
  async batchUpdateStates(
    updates: Array<{
      userId: string
      update: Partial<LearningState>
      priority?: 'high' | 'normal' | 'low'
    }>
  ): Promise<Array<{ userId: string; success: boolean; error?: string }>> {
    // Sort by priority
    const sortedUpdates = updates.sort((a, b) => {
      const priorities = { high: 3, normal: 2, low: 1 }
      return (priorities[b.priority || 'normal'] - priorities[a.priority || 'normal'])
    })
    
    const results = []
    const batches = this.chunkArray(sortedUpdates, this.BATCH_SIZE)
    
    for (const batch of batches) {
      const batchPromises = batch.map(async ({ userId, update }) => {
        try {
          await this.updateLearningState(userId, update)
          return { userId, success: true }
        } catch (error) {
          return {
            userId,
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error'
          }
        }
      })
      
      const batchResults = await Promise.allSettled(batchPromises)
      results.push(...batchResults.map(r => 
        r.status === 'fulfilled' ? r.value : 
        { userId: 'unknown', success: false, error: 'Promise rejected' }
      ))
    }
    
    return results
  }
  
  /**
   * Query optimization for common access patterns
   */
  optimizeQueryPerformance(
    patterns: QueryPattern[]
  ): {
    recommendations: string[]
    cacheStrategy: string[]
    indexSuggestions: string[]
  } {
    const recommendations = []
    const cacheStrategy = []
    const indexSuggestions = []
    
    // Analyze query patterns
    const frequentFields = this.analyzeFrequentFields(patterns)
    const userSpecificQueries = patterns.filter(p => p.userId)
    const timeRangeQueries = patterns.filter(p => p.timeRange)
    
    // Generate recommendations
    if (frequentFields.length > 0) {
      cacheStrategy.push(`Cache frequently accessed fields: ${frequentFields.join(', ')}`)
    }
    
    if (userSpecificQueries.length > patterns.length * 0.8) {
      recommendations.push('Consider user-based sharding for better performance')
      indexSuggestions.push('Add compound index on (userId, timestamp)')
    }
    
    if (timeRangeQueries.length > patterns.length * 0.5) {
      recommendations.push('Implement time-based partitioning')
      indexSuggestions.push('Add index on timestamp field')
    }
    
    return {
      recommendations,
      cacheStrategy,
      indexSuggestions
    }
  }
  
  /**
   * State conflict resolution for concurrent updates
   */
  async resolveStateConflict(
    userId: string,
    conflictingUpdates: StateUpdate[]
  ): Promise<LearningState> {
    const currentState = await this.getLearningState(userId)
    
    // Sort updates by timestamp
    const sortedUpdates = conflictingUpdates.sort(
      (a, b) => a.timestamp.getTime() - b.timestamp.getTime()
    )
    
    let resolvedState = { ...currentState }
    
    for (const update of sortedUpdates) {
      resolvedState = await this.mergeStateUpdate(resolvedState, update)
    }
    
    // Persist resolved state
    await this.persistStateToDatabase(userId, resolvedState)
    this.stateCache.set(userId, resolvedState)
    
    return resolvedState
  }
  
  // Private helper methods
  
  private async applyEventToState(
    event: LearningEvent,
    currentState: LearningState
  ): Promise<Partial<LearningState>> {
    const changes: Partial<LearningState> = {}
    
    switch (event.type) {
      case 'problem_attempted':
      case 'problem_solved':
        // Update student model based on problem performance
        const performanceUpdate = await this.processPerformanceEvent(event, currentState)
        if (performanceUpdate.skills) {
          changes.studentModel = {
            ...currentState.studentModel,
            skills: {
              ...currentState.studentModel.skills,
              ...performanceUpdate.skills
            }
          }
        }
        break
        
      case 'session_started':
        changes.currentSession = {
          sessionId: event.data.sessionId as string,
          startTime: event.timestamp,
          endTime: event.timestamp, // Will be updated when session ends
          problemsSolved: 0,
          accuracy: 0,
          focusScore: 1,
          skillsTargeted: event.data.skillsTargeted as string[] || [],
          performanceRating: 0
        }
        break
        
      case 'session_ended':
        if (currentState.currentSession) {
          changes.currentSession = undefined
          // Update recent performance metrics
          const sessionMetrics = this.calculateSessionMetrics(event.data)
          changes.recentPerformance = sessionMetrics
        }
        break
        
      case 'goal_updated':
        changes.activeGoals = this.updateGoals(
          currentState.activeGoals,
          event.data as Partial<LearningGoal>
        )
        break
        
      case 'milestone_achieved':
        // Update goals with milestone progress
        changes.activeGoals = this.updateMilestoneProgress(
          currentState.activeGoals,
          event.data.milestoneId as string
        )
        break
    }
    
    return changes
  }
  
  private async updateStateCache(userId: string, update: StateUpdate): Promise<void> {
    const currentState = this.stateCache.get(userId)
    if (!currentState) return
    
    const updatedState = {
      ...currentState,
      ...update.changes,
      _cacheTimestamp: Date.now()
    } as any
    
    this.stateCache.set(userId, updatedState)
  }
  
  private isCacheValid(state: any, userId: string): boolean {
    const cacheAge = Date.now() - (state._cacheTimestamp || 0)
    return cacheAge < this.CACHE_TTL
  }
  
  private async loadStateFromDatabase(userId: string): Promise<LearningState> {
    // Load user data with related information
    const userData = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        userStatistics: true,
        userPreferences: true,
        learningGoals: {
          where: { status: 'ACTIVE' }
        }
      }
    })
    
    if (!userData) {
      throw new Error(`User ${userId} not found`)
    }
    
    // Initialize student model (simplified)
    const studentModel: StudentModel = {
      userId,
      skills: {
        tactical: { level: 50, confidence: 0.3, lastAssessed: new Date(), assessmentCount: 0, trend: 'stable' },
        strategic: { level: 50, confidence: 0.3, lastAssessed: new Date(), assessmentCount: 0, trend: 'stable' },
        endgame: { level: 50, confidence: 0.3, lastAssessed: new Date(), assessmentCount: 0, trend: 'stable' },
        opening: { level: 50, confidence: 0.3, lastAssessed: new Date(), assessmentCount: 0, trend: 'stable' },
        calculation: { level: 50, confidence: 0.3, lastAssessed: new Date(), assessmentCount: 0, trend: 'stable' },
        timeManagement: { level: 50, confidence: 0.3, lastAssessed: new Date(), assessmentCount: 0, trend: 'stable' },
        patternRecognition: { level: 50, confidence: 0.3, lastAssessed: new Date(), assessmentCount: 0, trend: 'stable' },
        positionalPlay: { level: 50, confidence: 0.3, lastAssessed: new Date(), assessmentCount: 0, trend: 'stable' }
      },
      learningProfile: {
        learningRate: 0.5,
        retentionRate: 0.7,
        optimalDifficulty: 0.75,
        optimalSessionLength: 30,
        preferredLearningStyle: 'mixed',
        motivationType: 'mixed'
      },
      performancePatterns: {
        timeOfDayPerformance: new Map(),
        fatigueCurve: [],
        streakBonus: 1.0,
        tiltSusceptibility: 0.3
      },
      weaknesses: [],
      recentSessions: [],
      totalTrainingTime: 0,
      lastActiveDate: new Date()
    }
    
    // Convert learning goals
    const activeGoals = userData.learningGoals.map(goal => ({
      id: goal.id,
      userId: goal.userId,
      title: goal.title,
      targetSkill: goal.targetSkill || 'tactical',
      targetLevel: goal.targetValue,
      currentLevel: goal.currentValue,
      deadline: goal.deadline,
      priority: (goal.priority as 'high' | 'medium' | 'low') || 'medium',
      status: goal.status as 'active' | 'completed' | 'paused',
      milestones: [] // Would load from database
    }))
    
    return {
      userId,
      currentSession: undefined,
      studentModel,
      activeGoals,
      reviewSchedule: {
        userId,
        date: new Date(),
        items: [],
        estimatedDuration: 0,
        priority: 'normal'
      },
      recentPerformance: {
        userId,
        period: 'weekly',
        metrics: {
          problemsSolved: 0,
          accuracy: 0,
          averageDifficulty: 0.5,
          timeSpent: 0,
          skillGrowth: new Map(),
          streakDays: 0,
          consistencyScore: 0
        }
      },
      experimentAssignments: new Map()
    }
  }
  
  private async persistStateToDatabase(userId: string, state: LearningState): Promise<void> {
    // In a real implementation, this would efficiently update only changed fields
    // For now, this is a simplified version
    
    try {
      await prisma.$transaction(async (tx) => {
        // Update user preferences based on learning profile
        await tx.user.update({
          where: { id: userId },
          data: {
            lastActiveAt: new Date()
          }
        })
        
        // Update learning goals
        for (const goal of state.activeGoals) {
          await tx.learningGoal.upsert({
            where: { id: goal.id },
            update: {
              currentValue: goal.currentLevel,
              status: goal.status.toUpperCase() as any
            },
            create: {
              id: goal.id,
              userId: goal.userId,
              title: goal.title,
              targetSkill: goal.targetSkill,
              targetValue: goal.targetLevel,
              currentValue: goal.currentLevel,
              deadline: goal.deadline,
              priority: goal.priority.toUpperCase() as any,
              status: goal.status.toUpperCase() as any
            }
          })
        }
      })
    } catch (error) {
      console.error('Failed to persist state:', error)
      throw error
    }
  }
  
  private async validateStateUpdate(
    currentState: LearningState,
    update: Partial<LearningState>
  ): Promise<{ valid: boolean; errors: string[] }> {
    const errors = []
    
    // Validate skill levels are within bounds
    if (update.studentModel?.skills) {
      for (const [skillName, skill] of Object.entries(update.studentModel.skills)) {
        if (skill.level < 0 || skill.level > 100) {
          errors.push(`Skill ${skillName} level must be between 0 and 100`)
        }
        if (skill.confidence < 0 || skill.confidence > 1) {
          errors.push(`Skill ${skillName} confidence must be between 0 and 1`)
        }
      }
    }
    
    // Validate goals
    if (update.activeGoals) {
      for (const goal of update.activeGoals) {
        if (goal.targetLevel < 0 || goal.targetLevel > 100) {
          errors.push(`Goal ${goal.title} target level must be between 0 and 100`)
        }
        if (goal.currentLevel < 0 || goal.currentLevel > 100) {
          errors.push(`Goal ${goal.title} current level must be between 0 and 100`)
        }
      }
    }
    
    return { valid: errors.length === 0, errors }
  }
  
  private mergeState(current: LearningState, update: Partial<LearningState>): LearningState {
    const merged = { ...current }
    
    // Deep merge student model
    if (update.studentModel) {
      merged.studentModel = {
        ...current.studentModel,
        ...update.studentModel,
        skills: {
          ...current.studentModel.skills,
          ...update.studentModel.skills
        }
      }
    }
    
    // Merge other fields
    Object.assign(merged, update)
    
    return merged
  }
  
  private filterStateUpdate(update: StateUpdate, fields: string[]): StateUpdate {
    const filteredChanges: any = {}
    
    for (const field of fields) {
      if (update.changes.hasOwnProperty(field)) {
        filteredChanges[field] = (update.changes as any)[field]
      }
    }
    
    return {
      ...update,
      changes: filteredChanges
    }
  }
  
  private chunkArray<T>(array: T[], size: number): T[][] {
    const chunks = []
    for (let i = 0; i < array.length; i += size) {
      chunks.push(array.slice(i, i + size))
    }
    return chunks
  }
  
  private analyzeFrequentFields(patterns: QueryPattern[]): string[] {
    const fieldCounts = new Map<string, number>()
    
    for (const pattern of patterns) {
      for (const field of pattern.fields) {
        fieldCounts.set(field, (fieldCounts.get(field) || 0) + pattern.frequency)
      }
    }
    
    return Array.from(fieldCounts.entries())
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([field]) => field)
  }
  
  private async mergeStateUpdate(state: LearningState, update: StateUpdate): Promise<LearningState> {
    // Apply conflict resolution logic
    const merged = { ...state }
    
    // Skills: take the most recent update
    if (update.changes.skills) {
      merged.studentModel.skills = {
        ...merged.studentModel.skills,
        ...update.changes.skills
      }
    }
    
    // Goals: merge arrays without duplicates
    if (update.changes.goals) {
      const existingGoalIds = new Set(merged.activeGoals.map(g => g.id))
      const newGoals = update.changes.goals.filter(g => !existingGoalIds.has(g.id))
      merged.activeGoals = [...merged.activeGoals, ...newGoals]
    }
    
    return merged
  }
  
  private async processPerformanceEvent(
    event: LearningEvent,
    state: LearningState
  ): Promise<{ skills?: Partial<StudentModel['skills']> }> {
    // This would integrate with the Bayesian skill tracker
    // For now, return empty update
    return {}
  }
  
  private calculateSessionMetrics(sessionData: any): any {
    // Calculate session performance metrics
    return {
      userId: sessionData.userId,
      period: 'session',
      metrics: {
        problemsSolved: sessionData.problemsSolved || 0,
        accuracy: sessionData.accuracy || 0,
        averageDifficulty: sessionData.averageDifficulty || 0.5,
        timeSpent: sessionData.duration || 0,
        skillGrowth: new Map(),
        streakDays: 0,
        consistencyScore: 1
      }
    }
  }
  
  private updateGoals(
    currentGoals: LearningGoal[],
    goalUpdate: Partial<LearningGoal>
  ): LearningGoal[] {
    if (!goalUpdate.id) return currentGoals
    
    return currentGoals.map(goal => 
      goal.id === goalUpdate.id ? { ...goal, ...goalUpdate } : goal
    )
  }
  
  private updateMilestoneProgress(
    currentGoals: LearningGoal[],
    milestoneId: string
  ): LearningGoal[] {
    return currentGoals.map(goal => ({
      ...goal,
      milestones: goal.milestones.map(milestone => 
        milestone.description === milestoneId ? 
        { ...milestone, completed: true, completedAt: new Date() } : 
        milestone
      )
    }))
  }
  
  private startEventProcessing(): void {
    setInterval(async () => {
      if (this.eventQueue.length === 0) return
      
      const batch = this.eventQueue.splice(0, this.BATCH_SIZE)
      await this.processBatchEvents(batch)
    }, this.FLUSH_INTERVAL)
  }
  
  private async processBatchEvents(events: LearningEvent[]): Promise<void> {
    // Group events by user for batch processing
    const userEvents = new Map<string, LearningEvent[]>()
    
    for (const event of events) {
      if (!userEvents.has(event.userId)) {
        userEvents.set(event.userId, [])
      }
      userEvents.get(event.userId)!.push(event)
    }
    
    // Process each user's events
    for (const [userId, userEventList] of userEvents) {
      try {
        await this.processUserEventBatch(userId, userEventList)
      } catch (error) {
        console.error(`Failed to process events for user ${userId}:`, error)
      }
    }
  }
  
  private async processUserEventBatch(userId: string, events: LearningEvent[]): Promise<void> {
    // This would implement efficient batch processing logic
    // For now, just log the events
    console.log(`Processing ${events.length} events for user ${userId}`)
  }
  
  private startStateSync(): void {
    // Periodic cache cleanup and database sync
    setInterval(() => {
      this.cleanupExpiredCache()
    }, this.CACHE_TTL)
  }
  
  private cleanupExpiredCache(): void {
    const now = Date.now()
    
    for (const [userId, state] of this.stateCache.entries()) {
      const cacheAge = now - ((state as any)._cacheTimestamp || 0)
      if (cacheAge > this.CACHE_TTL) {
        this.stateCache.delete(userId)
      }
    }
  }
}