import {
  StudentModel,
  ChessProblem,
  DifficultyAdjustment,
  PerformanceMetrics
} from '../types'

export class ChessDifficultyEngine {
  // Difficulty adjustment parameters
  private readonly TARGET_SUCCESS_RATE = 0.75 // Optimal challenge level
  private readonly SUCCESS_RATE_TOLERANCE = 0.1 // Acceptable variance
  private readonly MAX_ADJUSTMENT = 0.2 // Maximum single adjustment
  private readonly ADJUSTMENT_SMOOTHING = 0.3 // How much to weight new data
  private readonly MIN_SAMPLES = 5 // Minimum attempts before adjusting
  
  // Flow state parameters
  private readonly OPTIMAL_CHALLENGE_MULTIPLIER = 1.1 // Slightly above current skill
  private readonly BOREDOM_THRESHOLD = 0.85 // Too easy if success rate above this
  private readonly ANXIETY_THRESHOLD = 0.5 // Too hard if success rate below this
  
  /**
   * Adjust difficulty based on recent performance
   */
  adjustDifficulty(
    currentPerformance: PerformanceMetrics,
    targetSuccessRate: number = this.TARGET_SUCCESS_RATE,
    recentTrend: 'improving' | 'stable' | 'declining',
    sessionContext: {
      sessionLength: number // minutes
      timeOfDay: number // hour 0-23
      problemsAttempted: number
      streakCount: number
    }
  ): DifficultyAdjustment {
    const actualSuccessRate = currentPerformance.metrics.accuracy
    
    // Don't adjust if we don't have enough data
    if (currentPerformance.metrics.problemsSolved < this.MIN_SAMPLES) {
      return {
        currentDifficulty: currentPerformance.metrics.averageDifficulty,
        targetSuccessRate,
        actualSuccessRate,
        adjustment: 0,
        reason: 'Insufficient data for adjustment'
      }
    }
    
    // Calculate base adjustment
    const successRateError = actualSuccessRate - targetSuccessRate
    let baseAdjustment = -successRateError // Negative because higher success = easier problems
    
    // Apply contextual modifiers
    baseAdjustment = this.applyContextualModifiers(
      baseAdjustment,
      sessionContext,
      recentTrend
    )
    
    // Apply flow state optimization
    const flowAdjustment = this.optimizeForFlowState(
      baseAdjustment,
      actualSuccessRate,
      sessionContext
    )
    
    // Smooth the adjustment to prevent oscillation
    const smoothedAdjustment = this.smoothAdjustment(
      flowAdjustment,
      currentPerformance.metrics.averageDifficulty
    )
    
    // Generate reason for adjustment
    const reason = this.generateAdjustmentReason(
      actualSuccessRate,
      targetSuccessRate,
      smoothedAdjustment,
      sessionContext
    )
    
    return {
      currentDifficulty: currentPerformance.metrics.averageDifficulty,
      targetSuccessRate,
      actualSuccessRate,
      adjustment: smoothedAdjustment,
      reason
    }
  }
  
  /**
   * Calculate problem difficulty across multiple dimensions
   */
  calculateProblemDifficulty(problem: ChessProblem): {
    overall: number
    components: {
      tacticalComplexity: number
      positionComplexity: number
      calculationRequired: number
      timeRequirement: number
      conceptualDifficulty: number
    }
  } {
    // Base difficulty from problem metadata
    const baseDifficulty = problem.difficulty.overall
    
    // Calculate component difficulties
    const components = {
      tacticalComplexity: this.analyzeTacticalComplexity(problem),
      positionComplexity: this.analyzePositionComplexity(problem),
      calculationRequired: this.estimateCalculationDepth(problem),
      timeRequirement: this.estimateTimeRequirement(problem),
      conceptualDifficulty: this.assessConceptualDifficulty(problem)
    }
    
    // Weighted combination for overall difficulty
    const weights = {
      tactical: 0.3,
      positional: 0.25,
      calculation: 0.25,
      time: 0.1,
      conceptual: 0.1
    }
    
    const calculatedDifficulty = 
      components.tacticalComplexity * weights.tactical +
      components.positionComplexity * weights.positional +
      components.calculationRequired * weights.calculation +
      components.timeRequirement * weights.time +
      components.conceptualDifficulty * weights.conceptual
    
    // Blend with base difficulty (in case metadata is accurate)
    const blendWeight = 0.7
    const overall = blendWeight * calculatedDifficulty + (1 - blendWeight) * baseDifficulty
    
    return {
      overall: Math.max(0, Math.min(1, overall)),
      components
    }
  }
  
  /**
   * Determine optimal difficulty for maintaining flow state
   */
  calculateOptimalDifficulty(
    studentModel: StudentModel,
    skillType: keyof StudentModel['skills']
  ): {
    difficulty: number
    confidenceInterval: [number, number]
    reasoning: string
  } {
    const skill = studentModel.skills[skillType]
    const skillLevel = skill.level / 100 // Normalize to 0-1
    
    // Base optimal difficulty is slightly above current skill
    const baseDifficulty = skillLevel * this.OPTIMAL_CHALLENGE_MULTIPLIER
    
    // Adjust based on learning profile
    const learningProfile = studentModel.learningProfile
    let adjustedDifficulty = baseDifficulty
    
    // Higher learning rate = can handle more challenge
    if (learningProfile.learningRate > 0.7) {
      adjustedDifficulty *= 1.1
    } else if (learningProfile.learningRate < 0.3) {
      adjustedDifficulty *= 0.9
    }
    
    // Adjust for confidence in skill assessment
    const confidenceAdjustment = (skill.confidence - 0.5) * 0.1
    adjustedDifficulty += confidenceAdjustment
    
    // Adjust for recent trend
    if (skill.trend === 'improving') {
      adjustedDifficulty *= 1.05
    } else if (skill.trend === 'declining') {
      adjustedDifficulty *= 0.95
    }
    
    // Calculate confidence interval based on skill confidence
    const uncertainty = (1 - skill.confidence) * 0.15
    const confidenceInterval: [number, number] = [
      Math.max(0, adjustedDifficulty - uncertainty),
      Math.min(1, adjustedDifficulty + uncertainty)
    ]
    
    const reasoning = this.generateDifficultyReasoning(
      adjustedDifficulty,
      skillLevel,
      skill,
      learningProfile
    )
    
    return {
      difficulty: Math.max(0, Math.min(1, adjustedDifficulty)),
      confidenceInterval,
      reasoning
    }
  }
  
  // Private helper methods
  
  private applyContextualModifiers(
    baseAdjustment: number,
    sessionContext: {
      sessionLength: number
      timeOfDay: number
      problemsAttempted: number
      streakCount: number
    },
    trend: 'improving' | 'stable' | 'declining'
  ): number {
    let modifiedAdjustment = baseAdjustment
    
    // Fatigue modifier - reduce difficulty as session gets longer
    if (sessionContext.sessionLength > 45) {
      const fatigueReduction = (sessionContext.sessionLength - 45) / 60 * 0.1
      modifiedAdjustment -= fatigueReduction
    }
    
    // Time of day modifier
    if (sessionContext.timeOfDay < 8 || sessionContext.timeOfDay > 22) {
      modifiedAdjustment -= 0.05 // Reduce difficulty during off-peak hours
    }
    
    // Streak modifier - gradually increase difficulty during winning streaks
    if (sessionContext.streakCount > 5) {
      const streakBonus = Math.min(0.1, sessionContext.streakCount * 0.01)
      modifiedAdjustment += streakBonus
    } else if (sessionContext.streakCount < -3) {
      // Losing streak - reduce difficulty
      const streakReduction = Math.min(0.15, Math.abs(sessionContext.streakCount) * 0.02)
      modifiedAdjustment -= streakReduction
    }
    
    // Trend modifier
    if (trend === 'improving') {
      modifiedAdjustment += 0.03 // Allow higher difficulty for improving students
    } else if (trend === 'declining') {
      modifiedAdjustment -= 0.05 // Reduce difficulty for struggling students
    }
    
    return modifiedAdjustment
  }
  
  private optimizeForFlowState(
    baseAdjustment: number,
    successRate: number,
    sessionContext: any
  ): number {
    // Check if we're in anxiety zone (too hard)
    if (successRate < this.ANXIETY_THRESHOLD) {
      // More aggressive difficulty reduction
      return Math.min(baseAdjustment, -0.1)
    }
    
    // Check if we're in boredom zone (too easy)
    if (successRate > this.BOREDOM_THRESHOLD) {
      // More aggressive difficulty increase
      return Math.max(baseAdjustment, 0.1)
    }
    
    // In the flow zone - make smaller adjustments
    return baseAdjustment * 0.7
  }
  
  private smoothAdjustment(
    rawAdjustment: number,
    currentDifficulty: number
  ): number {
    // Apply exponential smoothing
    const smoothedAdjustment = rawAdjustment * this.ADJUSTMENT_SMOOTHING
    
    // Cap the maximum adjustment
    const cappedAdjustment = Math.max(
      -this.MAX_ADJUSTMENT,
      Math.min(this.MAX_ADJUSTMENT, smoothedAdjustment)
    )
    
    // Ensure we don't go outside valid difficulty range
    const newDifficulty = currentDifficulty + cappedAdjustment
    if (newDifficulty < 0.1) {
      return 0.1 - currentDifficulty
    }
    if (newDifficulty > 0.9) {
      return 0.9 - currentDifficulty
    }
    
    return cappedAdjustment
  }
  
  private generateAdjustmentReason(
    actualRate: number,
    targetRate: number,
    adjustment: number,
    context: any
  ): string {
    if (Math.abs(adjustment) < 0.02) {
      return 'Performance is optimal, maintaining current difficulty'
    }
    
    if (adjustment > 0) {
      if (actualRate > this.BOREDOM_THRESHOLD) {
        return 'Success rate too high - increasing difficulty to maintain engagement'
      }
      return `Success rate (${(actualRate * 100).toFixed(1)}%) above target - increasing difficulty`
    } else {
      if (actualRate < this.ANXIETY_THRESHOLD) {
        return 'Success rate too low - reducing difficulty to prevent frustration'
      }
      return `Success rate (${(actualRate * 100).toFixed(1)}%) below target - reducing difficulty`
    }
  }
  
  // Chess-specific difficulty analysis methods
  
  private analyzeTacticalComplexity(problem: ChessProblem): number {
    // Analyze tactical themes for complexity
    const complexThemes = [
      'deflection', 'decoy', 'interference', 'clearance', 'x_ray',
      'zwischenzug', 'desperado', 'trapped_piece'
    ]
    
    const basicThemes = [
      'fork', 'pin', 'skewer', 'discovered_attack', 'double_attack'
    ]
    
    let complexity = 0.5 // Base complexity
    
    // Count complex themes
    const complexCount = problem.themes.filter(theme => 
      complexThemes.includes(theme)
    ).length
    
    const basicCount = problem.themes.filter(theme => 
      basicThemes.includes(theme)
    ).length
    
    // Multiple themes increase complexity
    if (problem.themes.length > 3) {
      complexity += 0.2
    }
    
    // Adjust based on theme types
    complexity += complexCount * 0.15
    complexity += basicCount * 0.05
    
    return Math.max(0, Math.min(1, complexity))
  }
  
  private analyzePositionComplexity(problem: ChessProblem): number {
    // Analyze FEN for position complexity
    // This is simplified - would need actual chess position analysis
    const fen = problem.fen
    
    let complexity = 0.5
    
    // Count pieces (more pieces = more complex)
    const pieceCount = (fen.match(/[rnbqkpRNBQKP]/g) || []).length
    if (pieceCount > 20) complexity += 0.2
    else if (pieceCount < 10) complexity -= 0.2
    
    // Detect endgame (simpler positions generally)
    if (pieceCount < 12) {
      complexity -= 0.1
    }
    
    return Math.max(0, Math.min(1, complexity))
  }
  
  private estimateCalculationDepth(problem: ChessProblem): number {
    // Estimate moves required to solve
    const solutionLength = problem.solution.length
    
    // More moves = higher calculation requirement
    if (solutionLength > 6) return 0.9
    if (solutionLength > 4) return 0.7
    if (solutionLength > 2) return 0.5
    return 0.3
  }
  
  private estimateTimeRequirement(problem: ChessProblem): number {
    // Use average solve time as indicator
    const avgTime = problem.averageSolveTime // in seconds
    
    // Normalize to 0-1 scale (5 minutes = max)
    return Math.min(1, avgTime / 300)
  }
  
  private assessConceptualDifficulty(problem: ChessProblem): number {
    // Assess based on problem type and themes
    const advancedConcepts = [
      'zugzwang', 'stalemate_trick', 'fortress', 'domination',
      'deflection', 'interference', 'clearance'
    ]
    
    const conceptualThemes = problem.themes.filter(theme => 
      advancedConcepts.includes(theme)
    ).length
    
    // Strategic problems are generally more conceptually difficult
    if (problem.type === 'strategic_planning') {
      return 0.8 + conceptualThemes * 0.05
    }
    
    return 0.4 + conceptualThemes * 0.1
  }
  
  private generateDifficultyReasoning(
    difficulty: number,
    skillLevel: number,
    skill: any,
    profile: any
  ): string {
    const reasons = []
    
    if (difficulty > skillLevel + 0.1) {
      reasons.push('Challenging problems to promote growth')
    } else if (difficulty < skillLevel - 0.1) {
      reasons.push('Confidence-building problems')
    } else {
      reasons.push('Problems matched to current skill level')
    }
    
    if (skill.confidence < 0.5) {
      reasons.push('Conservative difficulty due to uncertain skill assessment')
    }
    
    if (profile.learningRate > 0.7) {
      reasons.push('Higher challenge for fast learners')
    }
    
    return reasons.join('; ')
  }
}