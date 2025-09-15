import { 
  StudentModel, 
  SkillRating, 
  WeaknessPattern, 
  LearningSession,
  PerformanceEvidence 
} from '../types'
import { prisma } from '@chessmind/database'
import { addDays, differenceInDays, subDays } from 'date-fns'
import * as ss from 'simple-statistics'

export class StudentModelManager {
  private readonly SKILL_DECAY_RATE = 0.95 // Skills decay by 5% per week without practice
  private readonly MIN_CONFIDENCE = 0.1
  private readonly MAX_CONFIDENCE = 0.95
  private readonly INITIAL_SKILL_LEVEL = 30 // Start at 30/100 for beginners
  
  async initializeStudentModel(userId: string): Promise<StudentModel> {
    // Check if user exists
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { 
        userStatistics: true,
        userPreferences: true 
      }
    })
    
    if (!user) {
      throw new Error(`User ${userId} not found`)
    }
    
    // Initialize skill ratings based on user's chess rating if available
    const baseSkillLevel = this.ratingToSkillLevel(user.chessRating || 1200)
    
    const skills = {
      tactical: this.createInitialSkillRating(baseSkillLevel),
      strategic: this.createInitialSkillRating(baseSkillLevel * 0.9),
      endgame: this.createInitialSkillRating(baseSkillLevel * 0.85),
      opening: this.createInitialSkillRating(baseSkillLevel * 0.95),
      calculation: this.createInitialSkillRating(baseSkillLevel),
      timeManagement: this.createInitialSkillRating(baseSkillLevel * 0.9),
      patternRecognition: this.createInitialSkillRating(baseSkillLevel),
      positionalPlay: this.createInitialSkillRating(baseSkillLevel * 0.85)
    }
    
    // Initialize learning profile based on preferences
    const learningProfile = {
      learningRate: 0.5, // Start with average learning rate
      retentionRate: 0.7,
      optimalDifficulty: 0.75, // 75% success rate is optimal for learning
      optimalSessionLength: user.userPreferences?.preferredSessionDuration || 30,
      preferredLearningStyle: this.detectLearningStyle(user),
      motivationType: 'mixed' as const
    }
    
    // Initialize performance patterns
    const performancePatterns = {
      timeOfDayPerformance: new Map<number, number>(),
      fatigueCurve: this.generateDefaultFatigueCurve(),
      streakBonus: 1.0,
      tiltSusceptibility: 0.3
    }
    
    // Initialize default time-of-day performance (all equal initially)
    for (let hour = 0; hour < 24; hour++) {
      performancePatterns.timeOfDayPerformance.set(hour, 1.0)
    }
    
    return {
      userId,
      skills,
      learningProfile,
      performancePatterns,
      weaknesses: [],
      recentSessions: [],
      totalTrainingTime: 0,
      lastActiveDate: new Date()
    }
  }
  
  async updateSkillFromEvidence(
    model: StudentModel,
    skill: keyof StudentModel['skills'],
    evidence: PerformanceEvidence
  ): Promise<StudentModel> {
    const currentSkill = model.skills[skill]
    
    // Apply time decay if skill hasn't been assessed recently
    const daysSinceAssessment = differenceInDays(new Date(), currentSkill.lastAssessed)
    const decayFactor = Math.pow(this.SKILL_DECAY_RATE, daysSinceAssessment / 7)
    
    // Bayesian update of skill level
    const priorMean = currentSkill.level * decayFactor
    const priorVariance = this.calculateVariance(currentSkill.confidence)
    
    // Calculate likelihood based on performance
    const expectedSuccess = this.calculateExpectedSuccess(priorMean, evidence)
    const actualSuccess = evidence.success ? 1 : 0
    const surprisal = Math.abs(expectedSuccess - actualSuccess)
    
    // Update posterior
    const learningRate = model.learningProfile.learningRate
    const posteriorMean = priorMean + learningRate * (actualSuccess - expectedSuccess) * 10
    
    // Update confidence based on consistency
    const newConfidence = this.updateConfidence(
      currentSkill.confidence,
      surprisal,
      currentSkill.assessmentCount
    )
    
    // Determine trend
    const trend = this.calculateTrend(currentSkill.level, posteriorMean, currentSkill.trend)
    
    // Update the skill
    model.skills[skill] = {
      level: Math.max(0, Math.min(100, posteriorMean)),
      confidence: newConfidence,
      lastAssessed: new Date(),
      assessmentCount: currentSkill.assessmentCount + 1,
      trend
    }
    
    return model
  }
  
  async detectWeaknesses(model: StudentModel): Promise<WeaknessPattern[]> {
    const weaknesses: WeaknessPattern[] = []
    
    // Analyze skill imbalances
    const skillValues = Object.values(model.skills).map(s => s.level)
    const meanSkill = ss.mean(skillValues)
    const stdDevSkill = ss.standardDeviation(skillValues)
    
    // Find skills significantly below average
    for (const [skillName, skillRating] of Object.entries(model.skills)) {
      if (skillRating.level < meanSkill - stdDevSkill) {
        weaknesses.push({
          type: `weak_${skillName}`,
          severity: (meanSkill - skillRating.level) / meanSkill,
          frequency: 1.0,
          lastOccurred: new Date(),
          improvementRate: skillRating.trend === 'improving' ? 0.5 : 
                          skillRating.trend === 'declining' ? -0.5 : 0,
          relatedConcepts: this.getRelatedConcepts(skillName)
        })
      }
    }
    
    // Analyze recent performance for specific mistake patterns
    const recentSessions = model.recentSessions.slice(-10)
    if (recentSessions.length > 0) {
      const avgAccuracy = ss.mean(recentSessions.map(s => s.accuracy))
      
      if (avgAccuracy < 0.5) {
        weaknesses.push({
          type: 'low_accuracy',
          severity: 0.5 - avgAccuracy,
          frequency: 1.0,
          lastOccurred: new Date(),
          improvementRate: 0,
          relatedConcepts: ['concentration', 'calculation', 'evaluation']
        })
      }
      
      // Check for time management issues
      const timeManagementSkill = model.skills.timeManagement.level
      if (timeManagementSkill < 40) {
        weaknesses.push({
          type: 'time_pressure',
          severity: (40 - timeManagementSkill) / 40,
          frequency: 0.8,
          lastOccurred: new Date(),
          improvementRate: model.skills.timeManagement.trend === 'improving' ? 0.3 : 0,
          relatedConcepts: ['clock_management', 'decision_making', 'intuition']
        })
      }
    }
    
    return weaknesses
  }
  
  async updateLearningProfile(
    model: StudentModel,
    session: LearningSession
  ): Promise<StudentModel> {
    const sessionDuration = differenceInDays(session.endTime, session.startTime) * 24 * 60
    
    // Update learning rate based on performance improvement
    if (model.recentSessions.length > 0) {
      const previousAccuracy = model.recentSessions[model.recentSessions.length - 1].accuracy
      const improvementRate = session.accuracy - previousAccuracy
      
      // Adjust learning rate based on improvement
      model.learningProfile.learningRate = Math.min(
        1.0,
        Math.max(
          0.1,
          model.learningProfile.learningRate + improvementRate * 0.1
        )
      )
    }
    
    // Update optimal session length based on focus score
    const focusDropoff = this.calculateFocusDropoff(session)
    if (focusDropoff < sessionDuration) {
      model.learningProfile.optimalSessionLength = Math.max(
        15,
        Math.min(90, focusDropoff)
      )
    }
    
    // Update retention rate based on spaced repetition performance
    // This would be calculated from review sessions
    model.learningProfile.retentionRate = this.calculateRetentionRate(model, session)
    
    // Add session to recent sessions (keep last 20)
    model.recentSessions.push(session)
    if (model.recentSessions.length > 20) {
      model.recentSessions.shift()
    }
    
    // Update total training time
    model.totalTrainingTime += sessionDuration
    model.lastActiveDate = new Date()
    
    // Update performance patterns
    const sessionHour = session.startTime.getHours()
    const currentPerformance = model.performancePatterns.timeOfDayPerformance.get(sessionHour) || 1.0
    const newPerformance = currentPerformance * 0.9 + session.performanceRating * 0.1
    model.performancePatterns.timeOfDayPerformance.set(sessionHour, newPerformance)
    
    return model
  }
  
  // Helper methods
  private createInitialSkillRating(level: number): SkillRating {
    return {
      level: Math.max(0, Math.min(100, level)),
      confidence: 0.3, // Low initial confidence
      lastAssessed: new Date(),
      assessmentCount: 0,
      trend: 'stable'
    }
  }
  
  private ratingToSkillLevel(rating: number): number {
    // Convert chess rating (800-2800) to skill level (0-100)
    return Math.max(0, Math.min(100, ((rating - 800) / 2000) * 100))
  }
  
  private detectLearningStyle(user: any): 'visual' | 'analytical' | 'practical' | 'mixed' {
    // This would analyze user preferences and past behavior
    // For now, return mixed as default
    return 'mixed'
  }
  
  private generateDefaultFatigueCurve(): number[] {
    // Performance multiplier over time (every 5 minutes)
    return [
      1.0, 1.0, 0.98, 0.96, 0.94, 0.92, // First 30 minutes
      0.90, 0.87, 0.84, 0.81, 0.78, 0.75, // 30-60 minutes
      0.72, 0.69, 0.66, 0.63, 0.60, 0.57  // 60-90 minutes
    ]
  }
  
  private calculateVariance(confidence: number): number {
    // Convert confidence to variance (inverse relationship)
    return Math.pow(1 - confidence, 2) * 100
  }
  
  private calculateExpectedSuccess(
    skillLevel: number,
    evidence: PerformanceEvidence
  ): number {
    // Simple logistic model for expected success
    // This would be more sophisticated with problem difficulty
    const timeFactor = Math.min(1, evidence.timeSpent / 60000) // Normalize to minutes
    const hintPenalty = evidence.hintsUsed * 0.1
    const attemptPenalty = (evidence.attemptNumber - 1) * 0.15
    
    const adjustedSkill = skillLevel - (hintPenalty + attemptPenalty) * 10
    return 1 / (1 + Math.exp(-(adjustedSkill - 50) / 10))
  }
  
  private updateConfidence(
    currentConfidence: number,
    surprisal: number,
    assessmentCount: number
  ): number {
    // Increase confidence when predictions are accurate
    // Decrease when surprised
    const confidenceAdjustment = (0.5 - surprisal) * 0.1
    const assessmentFactor = Math.min(1, assessmentCount / 100) // More assessments = more stable
    
    const newConfidence = currentConfidence + confidenceAdjustment * (1 - assessmentFactor)
    return Math.max(this.MIN_CONFIDENCE, Math.min(this.MAX_CONFIDENCE, newConfidence))
  }
  
  private calculateTrend(
    oldLevel: number,
    newLevel: number,
    currentTrend: 'improving' | 'stable' | 'declining'
  ): 'improving' | 'stable' | 'declining' {
    const change = newLevel - oldLevel
    
    if (Math.abs(change) < 2) {
      return 'stable'
    } else if (change > 0) {
      return 'improving'
    } else {
      return 'declining'
    }
  }
  
  private getRelatedConcepts(skillName: string): string[] {
    const conceptMap: Record<string, string[]> = {
      tactical: ['pins', 'forks', 'skewers', 'discovered_attacks', 'double_attacks'],
      strategic: ['pawn_structure', 'piece_placement', 'space', 'weak_squares', 'planning'],
      endgame: ['pawn_endings', 'rook_endings', 'opposition', 'triangulation', 'zugzwang'],
      opening: ['development', 'center_control', 'king_safety', 'piece_coordination'],
      calculation: ['visualization', 'candidate_moves', 'forcing_moves', 'evaluation'],
      timeManagement: ['clock_usage', 'decision_making', 'intuition', 'time_allocation'],
      patternRecognition: ['tactical_motifs', 'mating_patterns', 'typical_positions'],
      positionalPlay: ['piece_activity', 'pawn_breaks', 'prophylaxis', 'maneuvering']
    }
    
    return conceptMap[skillName] || []
  }
  
  private calculateFocusDropoff(session: LearningSession): number {
    // Analyze when focus score drops below threshold
    // For now, return a default based on focus score
    if (session.focusScore > 0.8) return 60
    if (session.focusScore > 0.6) return 45
    if (session.focusScore > 0.4) return 30
    return 20
  }
  
  private calculateRetentionRate(
    model: StudentModel,
    session: LearningSession
  ): number {
    // Calculate retention based on review performance
    // This is simplified - would need actual review data
    const baseRetention = model.learningProfile.retentionRate
    const performanceAdjustment = (session.accuracy - 0.7) * 0.2
    
    return Math.max(0.3, Math.min(0.95, baseRetention + performanceAdjustment))
  }
}