import {
  StudentModel,
  LearningSession,
  PerformanceMetrics,
  ChessProblem
} from '../types'
import * as ss from 'simple-statistics'
import { differenceInDays, addDays, subDays } from 'date-fns'

interface PerformancePrediction {
  expectedSkillLevel: number
  confidenceInterval: [number, number]
  timeToMastery: number // days
  plateauRisk: number // 0-1
  recommendedActions: string[]
}

interface TrainingPlan {
  duration: number // weeks
  sessionsPerWeek: number
  focus: string[]
  expectedOutcomes: {
    skillImprovement: Record<string, number>
    masteryAchievement: string[]
  }
}

export class LearningAnalyticsEngine {
  private readonly MASTERY_THRESHOLD = 85 // Skill level indicating mastery
  private readonly PLATEAU_DETECTION_WINDOW = 14 // Days to look for plateaus
  private readonly MIN_SESSIONS_FOR_PREDICTION = 10
  
  /**
   * Predict future performance using machine learning models
   */
  predictFuturePerformance(
    currentSkillState: {
      skills: Record<string, { level: number; trend: string }>
      learningRate: number
      retentionRate: number
      consistencyScore: number
    },
    proposedTraining: TrainingPlan,
    timeHorizon: number // days
  ): Record<string, PerformancePrediction> {
    const predictions: Record<string, PerformancePrediction> = {}
    
    for (const [skillName, skillData] of Object.entries(currentSkillState.skills)) {
      // Base prediction using exponential growth model
      const prediction = this.predictSkillGrowth(
        skillData,
        currentSkillState,
        proposedTraining,
        timeHorizon
      )
      
      predictions[skillName] = prediction
    }
    
    return predictions
  }
  
  /**
   * Design optimal practice session
   */
  designOptimalSession(
    studentState: {
      currentSkills: Record<string, number>
      recentPerformance: PerformanceMetrics[]
      energyLevel: 'high' | 'medium' | 'low'
      availableTime: number // minutes
      goals: string[]
    },
    sessionObjectives: {
      primarySkill?: string
      secondarySkills?: string[]
      reviewRatio: number // 0-1, portion dedicated to review
      challengeLevel: 'comfortable' | 'optimal' | 'stretch'
    }
  ): {
    structure: SessionStructure
    problems: ChessProblem[]
    estimatedOutcomes: SessionOutcomes
  } {
    // Calculate optimal session structure based on cognitive load theory
    const structure = this.calculateOptimalStructure(
      studentState.availableTime,
      studentState.energyLevel,
      sessionObjectives
    )
    
    // Select problems that align with structure
    const problems = this.selectSessionProblems(
      structure,
      studentState.currentSkills,
      sessionObjectives
    )
    
    // Estimate session outcomes
    const estimatedOutcomes = this.estimateSessionOutcomes(
      problems,
      studentState,
      structure
    )
    
    return {
      structure,
      problems,
      estimatedOutcomes
    }
  }
  
  /**
   * Detect learning plateaus and suggest interventions
   */
  detectPlateauAndIntervention(
    performanceHistory: PerformanceMetrics[],
    sessionHistory: LearningSession[]
  ): {
    isPlateauing: boolean
    plateauDuration: number // days
    interventions: PlateauIntervention[]
    confidenceLevel: number
  } {
    // Sort by date
    const sortedPerformance = performanceHistory.sort((a, b) => 
      new Date(a.period).getTime() - new Date(b.period).getTime()
    )
    
    // Analyze recent trend
    const recentData = sortedPerformance.slice(-this.PLATEAU_DETECTION_WINDOW)
    if (recentData.length < 5) {
      return {
        isPlateauing: false,
        plateauDuration: 0,
        interventions: [],
        confidenceLevel: 0
      }
    }
    
    // Calculate slope of performance over time
    const timePoints = recentData.map((_, index) => index)
    const skillValues = recentData.map(data => 
      Object.values(data.metrics.skillGrowth || {}).reduce((sum, growth) => sum + growth, 0)
    )
    
    const slope = this.calculateSlope(timePoints, skillValues)
    const variance = ss.variance(skillValues)
    
    // Plateau detection criteria
    const isPlateauing = Math.abs(slope) < 0.1 && variance < 0.5
    const plateauDuration = isPlateauing ? recentData.length : 0
    
    // Generate interventions if plateauing
    const interventions = isPlateauing ? 
      this.generatePlateauInterventions(recentData, sessionHistory) : []
    
    // Confidence based on data quality and quantity
    const confidenceLevel = Math.min(1, recentData.length / this.PLATEAU_DETECTION_WINDOW)
    
    return {
      isPlateauing,
      plateauDuration,
      interventions,
      confidenceLevel
    }
  }
  
  /**
   * Calculate breakthrough timing predictions
   */
  predictBreakthrough(
    studentModel: StudentModel,
    targetSkill: string,
    currentTraining: TrainingPlan
  ): {
    expectedBreakthroughDate: Date
    probability: number
    requiredConditions: string[]
    alternativeStrategies: string[]
  } {
    const skill = (studentModel.skills as any)[targetSkill]
    if (!skill) {
      throw new Error(`Skill ${targetSkill} not found`)
    }
    
    // Base breakthrough prediction on current trajectory
    const currentLevel = skill.level
    const learningRate = studentModel.learningProfile.learningRate
    const trend = skill.trend
    
    // Calculate time to next skill threshold
    const nextThreshold = Math.ceil(currentLevel / 10) * 10 // Next 10-point milestone
    const skillGap = nextThreshold - currentLevel
    
    // Estimate time based on learning rate and current trend
    let baseTimeEstimate = skillGap / (learningRate * 7) // weeks
    
    // Adjust for trend
    if (trend === 'improving') {
      baseTimeEstimate *= 0.8
    } else if (trend === 'declining') {
      baseTimeEstimate *= 1.5
    }
    
    // Add variability based on confidence
    const confidence = skill.confidence
    const uncertainty = (1 - confidence) * 0.3
    
    const expectedDays = Math.round(baseTimeEstimate * 7 * (1 + Math.random() * uncertainty))
    const expectedDate = addDays(new Date(), expectedDays)
    
    // Calculate breakthrough probability
    const probability = this.calculateBreakthroughProbability(
      currentLevel,
      learningRate,
      confidence,
      trend
    )
    
    // Identify required conditions
    const requiredConditions = this.identifyBreakthroughConditions(
      studentModel,
      targetSkill
    )
    
    // Suggest alternative strategies
    const alternativeStrategies = this.suggestAlternativeStrategies(
      studentModel,
      targetSkill,
      currentTraining
    )
    
    return {
      expectedBreakthroughDate: expectedDate,
      probability,
      requiredConditions,
      alternativeStrategies
    }
  }
  
  /**
   * Analyze transfer learning effects between chess skills
   */
  analyzeTransferLearning(
    skillHistory: Record<string, Array<{ date: Date; level: number }>>,
    trainingHistory: LearningSession[]
  ): {
    transferMatrix: number[][] // Skill correlation matrix
    strongConnections: Array<{ from: string; to: string; strength: number }>
    recommendations: string[]
  } {
    const skills = Object.keys(skillHistory)
    const transferMatrix = this.calculateTransferMatrix(skillHistory)
    
    // Find strong transfer connections (correlation > 0.6)
    const strongConnections = []
    for (let i = 0; i < skills.length; i++) {
      for (let j = i + 1; j < skills.length; j++) {
        const correlation = transferMatrix[i][j]
        if (correlation > 0.6) {
          strongConnections.push({
            from: skills[i],
            to: skills[j],
            strength: correlation
          })
        }
      }
    }
    
    // Generate recommendations based on transfer learning
    const recommendations = this.generateTransferRecommendations(
      strongConnections,
      skillHistory
    )
    
    return {
      transferMatrix,
      strongConnections,
      recommendations
    }
  }
  
  // Private helper methods
  
  private predictSkillGrowth(
    skillData: { level: number; trend: string },
    learningContext: any,
    trainingPlan: TrainingPlan,
    timeHorizon: number
  ): PerformancePrediction {
    const currentLevel = skillData.level
    const learningRate = learningContext.learningRate
    
    // Base growth using logistic curve (skill acquisition follows S-curve)
    const k = 0.1 // Growth rate parameter
    const L = 100 // Maximum skill level
    
    // Current position on S-curve
    const t0 = -Math.log((L / currentLevel) - 1) / k
    
    // Future position
    const futureTime = t0 + (timeHorizon / 30) * learningRate // Scale time by learning rate
    const expectedLevel = L / (1 + Math.exp(-k * futureTime))
    
    // Calculate confidence interval
    const uncertainty = (1 - learningContext.consistencyScore) * 10
    const confidenceInterval: [number, number] = [
      Math.max(0, expectedLevel - uncertainty),
      Math.min(100, expectedLevel + uncertainty)
    ]
    
    // Calculate time to mastery
    const masteryTime = this.calculateTimeToMastery(
      currentLevel,
      this.MASTERY_THRESHOLD,
      learningRate
    )
    
    // Assess plateau risk
    const plateauRisk = this.assessPlateauRisk(
      currentLevel,
      skillData.trend,
      learningRate
    )
    
    // Generate recommendations
    const recommendedActions = this.generateRecommendedActions(
      expectedLevel,
      plateauRisk,
      masteryTime
    )
    
    return {
      expectedSkillLevel: expectedLevel,
      confidenceInterval,
      timeToMastery: masteryTime,
      plateauRisk,
      recommendedActions
    }
  }
  
  private calculateOptimalStructure(
    availableTime: number,
    energyLevel: string,
    objectives: any
  ): SessionStructure {
    // Base structure using cognitive load theory
    const baseStructure = {
      warmup: Math.min(5, availableTime * 0.15),
      core: availableTime * 0.7,
      review: availableTime * 0.1,
      cooldown: Math.min(5, availableTime * 0.05)
    }
    
    // Adjust based on energy level
    if (energyLevel === 'low') {
      baseStructure.warmup *= 1.5
      baseStructure.core *= 0.8
      baseStructure.review *= 1.3
    } else if (energyLevel === 'high') {
      baseStructure.core *= 1.1
      baseStructure.review *= 0.9
    }
    
    // Adjust for review ratio
    const reviewRatio = objectives.reviewRatio || 0.2
    baseStructure.review = availableTime * reviewRatio
    baseStructure.core = availableTime - baseStructure.warmup - baseStructure.review - baseStructure.cooldown
    
    return {
      phases: [
        { name: 'warmup', duration: baseStructure.warmup, focus: 'activation' },
        { name: 'core', duration: baseStructure.core, focus: 'learning' },
        { name: 'review', duration: baseStructure.review, focus: 'consolidation' },
        { name: 'cooldown', duration: baseStructure.cooldown, focus: 'reflection' }
      ],
      totalDuration: availableTime,
      cognitiveLoadProfile: this.calculateCognitiveLoadProfile(baseStructure, energyLevel)
    }
  }
  
  private calculateSlope(x: number[], y: number[]): number {
    if (x.length !== y.length || x.length < 2) return 0
    
    const n = x.length
    const sumX = x.reduce((a, b) => a + b, 0)
    const sumY = y.reduce((a, b) => a + b, 0)
    const sumXY = x.reduce((sum, xi, i) => sum + xi * y[i], 0)
    const sumXX = x.reduce((sum, xi) => sum + xi * xi, 0)
    
    return (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX)
  }
  
  private generatePlateauInterventions(
    recentData: PerformanceMetrics[],
    sessionHistory: LearningSession[]
  ): PlateauIntervention[] {
    const interventions: PlateauIntervention[] = []
    
    // Strategy 1: Increase difficulty
    interventions.push({
      type: 'difficulty_increase',
      description: 'Gradually increase problem difficulty to challenge current skill level',
      expectedImpact: 0.7,
      timeframe: 7 // days
    })
    
    // Strategy 2: Cross-training
    interventions.push({
      type: 'cross_training',
      description: 'Focus on different but related skills to promote transfer learning',
      expectedImpact: 0.6,
      timeframe: 14
    })
    
    // Strategy 3: Break routine
    interventions.push({
      type: 'routine_change',
      description: 'Change study timing, environment, or approach to break monotony',
      expectedImpact: 0.5,
      timeframe: 3
    })
    
    return interventions
  }
  
  private calculateTimeToMastery(
    currentLevel: number,
    masteryLevel: number,
    learningRate: number
  ): number {
    if (currentLevel >= masteryLevel) return 0
    
    const skillGap = masteryLevel - currentLevel
    const weeksToMastery = skillGap / (learningRate * 3) // Assume 3 points per week
    
    return Math.round(weeksToMastery * 7) // Convert to days
  }
  
  private assessPlateauRisk(
    currentLevel: number,
    trend: string,
    learningRate: number
  ): number {
    let risk = 0
    
    // Higher levels have higher plateau risk
    risk += currentLevel / 100 * 0.5
    
    // Declining or stable trends increase risk
    if (trend === 'declining') risk += 0.4
    if (trend === 'stable') risk += 0.3
    
    // Low learning rate increases risk
    if (learningRate < 0.3) risk += 0.3
    
    return Math.min(1, risk)
  }
  
  private generateRecommendedActions(
    expectedLevel: number,
    plateauRisk: number,
    timeToMastery: number
  ): string[] {
    const actions = []
    
    if (plateauRisk > 0.6) {
      actions.push('Consider plateau intervention strategies')
    }
    
    if (timeToMastery > 90) {
      actions.push('Increase training frequency or intensity')
    }
    
    if (expectedLevel > 80) {
      actions.push('Focus on advanced concepts and competition preparation')
    }
    
    return actions
  }
  
  private calculateTransferMatrix(
    skillHistory: Record<string, Array<{ date: Date; level: number }>>
  ): number[][] {
    const skills = Object.keys(skillHistory)
    const matrix: number[][] = []
    
    for (let i = 0; i < skills.length; i++) {
      matrix[i] = []
      for (let j = 0; j < skills.length; j++) {
        if (i === j) {
          matrix[i][j] = 1.0
        } else {
          matrix[i][j] = this.calculateSkillCorrelation(
            skillHistory[skills[i]],
            skillHistory[skills[j]]
          )
        }
      }
    }
    
    return matrix
  }
  
  private calculateSkillCorrelation(
    skill1History: Array<{ date: Date; level: number }>,
    skill2History: Array<{ date: Date; level: number }>
  ): number {
    // Find overlapping time periods
    const overlap = this.findTemporalOverlap(skill1History, skill2History)
    
    if (overlap.length < 5) return 0 // Need sufficient data
    
    const values1 = overlap.map(point => point.skill1Level)
    const values2 = overlap.map(point => point.skill2Level)
    
    return this.pearsonCorrelation(values1, values2)
  }
  
  private findTemporalOverlap(
    history1: Array<{ date: Date; level: number }>,
    history2: Array<{ date: Date; level: number }>
  ): Array<{ date: Date; skill1Level: number; skill2Level: number }> {
    const overlap = []
    
    // Simple implementation - find dates within 1 day of each other
    for (const point1 of history1) {
      for (const point2 of history2) {
        if (Math.abs(point1.date.getTime() - point2.date.getTime()) < 24 * 60 * 60 * 1000) {
          overlap.push({
            date: point1.date,
            skill1Level: point1.level,
            skill2Level: point2.level
          })
          break
        }
      }
    }
    
    return overlap
  }
  
  private pearsonCorrelation(x: number[], y: number[]): number {
    const n = Math.min(x.length, y.length)
    if (n < 2) return 0
    
    const meanX = ss.mean(x.slice(0, n))
    const meanY = ss.mean(y.slice(0, n))
    
    let numerator = 0
    let denomX = 0
    let denomY = 0
    
    for (let i = 0; i < n; i++) {
      const dx = x[i] - meanX
      const dy = y[i] - meanY
      numerator += dx * dy
      denomX += dx * dx
      denomY += dy * dy
    }
    
    const denominator = Math.sqrt(denomX * denomY)
    return denominator === 0 ? 0 : numerator / denominator
  }
  
  private generateTransferRecommendations(
    connections: Array<{ from: string; to: string; strength: number }>,
    skillHistory: Record<string, Array<{ date: Date; level: number }>>
  ): string[] {
    const recommendations = []
    
    // Find skills that could benefit from transfer learning
    for (const connection of connections) {
      const fromSkill = skillHistory[connection.from]
      const toSkill = skillHistory[connection.to]
      
      if (fromSkill && toSkill) {
        const fromLevel = fromSkill[fromSkill.length - 1]?.level || 0
        const toLevel = toSkill[toSkill.length - 1]?.level || 0
        
        if (fromLevel > toLevel + 10) {
          recommendations.push(
            `Leverage strength in ${connection.from} to improve ${connection.to}`
          )
        }
      }
    }
    
    return recommendations
  }
  
  private selectSessionProblems(
    structure: SessionStructure,
    skills: Record<string, number>,
    objectives: any
  ): ChessProblem[] {
    // This would integrate with the content recommendation engine
    // For now, return empty array as placeholder
    return []
  }
  
  private estimateSessionOutcomes(
    problems: ChessProblem[],
    studentState: any,
    structure: SessionStructure
  ): SessionOutcomes {
    return {
      expectedAccuracy: 0.75,
      skillImprovement: { tactical: 1.2, strategic: 0.8 },
      engagementScore: 0.8,
      fatigueLevel: 0.3
    }
  }
  
  private calculateCognitiveLoadProfile(
    structure: any,
    energyLevel: string
  ): Array<{ phase: string; load: number }> {
    const baseLoad = energyLevel === 'high' ? 0.8 : energyLevel === 'medium' ? 0.6 : 0.4
    
    return [
      { phase: 'warmup', load: baseLoad * 0.3 },
      { phase: 'core', load: baseLoad },
      { phase: 'review', load: baseLoad * 0.6 },
      { phase: 'cooldown', load: baseLoad * 0.2 }
    ]
  }
  
  private calculateBreakthroughProbability(
    currentLevel: number,
    learningRate: number,
    confidence: number,
    trend: string
  ): number {
    let probability = learningRate * confidence
    
    if (trend === 'improving') probability *= 1.3
    else if (trend === 'declining') probability *= 0.7
    
    // Adjust for current level (harder to break through at higher levels)
    probability *= (100 - currentLevel) / 100
    
    return Math.max(0, Math.min(1, probability))
  }
  
  private identifyBreakthroughConditions(
    model: StudentModel,
    targetSkill: string
  ): string[] {
    const conditions = []
    
    const skill = (model.skills as any)[targetSkill]
    if (skill && skill.confidence < 0.7) {
      conditions.push('Increase confidence through consistent practice')
    }
    
    if (model.learningProfile.learningRate < 0.5) {
      conditions.push('Optimize learning approach for faster skill acquisition')
    }
    
    return conditions
  }
  
  private suggestAlternativeStrategies(
    model: StudentModel,
    targetSkill: string,
    currentTraining: TrainingPlan
  ): string[] {
    return [
      'Focus on prerequisite skills first',
      'Use spaced repetition for better retention',
      'Incorporate real game practice',
      'Seek feedback from stronger players'
    ]
  }
}

// Type definitions
interface SessionStructure {
  phases: Array<{
    name: string
    duration: number
    focus: string
  }>
  totalDuration: number
  cognitiveLoadProfile: Array<{ phase: string; load: number }>
}

interface SessionOutcomes {
  expectedAccuracy: number
  skillImprovement: Record<string, number>
  engagementScore: number
  fatigueLevel: number
}

interface PlateauIntervention {
  type: string
  description: string
  expectedImpact: number
  timeframe: number
}