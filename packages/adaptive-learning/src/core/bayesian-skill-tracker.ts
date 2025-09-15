import {
  SkillProbability,
  PerformanceEvidence,
  DifficultyRating,
  ChessProblem
} from '../types'
import * as ss from 'simple-statistics'

export class BayesianSkillTracker {
  // Item Response Theory parameters
  private readonly GUESS_RATE = 0.25 // Probability of guessing correctly
  private readonly SLIP_RATE = 0.1 // Probability of knowing but making error
  private readonly LEARNING_RATE = 0.3 // Rate at which skills improve
  private readonly PRIOR_WEIGHT = 10 // Weight given to prior belief
  
  /**
   * Update skill probability using Bayesian inference with Item Response Theory
   */
  updateSkillProbability(
    priorBelief: SkillProbability,
    observedPerformance: PerformanceEvidence,
    problemDifficulty: DifficultyRating
  ): SkillProbability {
    // Calculate expected probability of success using IRT 2-parameter model
    const discrimination = this.calculateDiscrimination(problemDifficulty)
    const difficulty = problemDifficulty.overall * 100 // Scale to 0-100
    
    // Probability of success given skill level
    const probSuccess = this.itemResponseFunction(
      priorBelief.mean,
      difficulty,
      discrimination
    )
    
    // Account for guess and slip rates
    const adjustedProbSuccess = this.adjustForGuessSlip(probSuccess)
    
    // Calculate likelihood based on observed outcome
    const likelihood = observedPerformance.success 
      ? adjustedProbSuccess 
      : (1 - adjustedProbSuccess)
    
    // Bayesian update using conjugate prior (Beta distribution)
    const alpha = priorBelief.mean * priorBelief.samples
    const beta = (1 - priorBelief.mean) * priorBelief.samples
    
    // Update based on evidence
    const newAlpha = observedPerformance.success ? alpha + 1 : alpha
    const newBeta = observedPerformance.success ? beta : beta + 1
    
    // Apply learning rate for skill improvement over time
    const learningBonus = this.calculateLearningBonus(
      observedPerformance,
      problemDifficulty
    )
    
    // Calculate posterior
    const posteriorMean = (newAlpha + learningBonus) / (newAlpha + newBeta)
    const posteriorVariance = this.calculatePosteriorVariance(
      newAlpha,
      newBeta,
      priorBelief.variance
    )
    
    // Update confidence based on evidence quality
    const evidenceQuality = this.assessEvidenceQuality(observedPerformance)
    const effectiveSamples = priorBelief.samples + evidenceQuality
    
    return {
      mean: Math.max(0, Math.min(1, posteriorMean)),
      variance: posteriorVariance,
      samples: effectiveSamples,
      priorWeight: this.updatePriorWeight(priorBelief.priorWeight, likelihood)
    }
  }
  
  /**
   * Predict performance on a given problem based on current skill state
   */
  predictPerformance(
    currentSkill: SkillProbability,
    problem: ChessProblem
  ): {
    successProbability: number
    confidenceInterval: [number, number]
    expectedTime: number
  } {
    const discrimination = this.calculateDiscrimination(problem.difficulty)
    const difficulty = problem.difficulty.overall * 100
    
    // Base probability from IRT model
    const baseProb = this.itemResponseFunction(
      currentSkill.mean * 100,
      difficulty,
      discrimination
    )
    
    // Adjust for guess and slip
    const adjustedProb = this.adjustForGuessSlip(baseProb)
    
    // Calculate confidence interval
    const stdDev = Math.sqrt(currentSkill.variance)
    const lowerBound = Math.max(0, adjustedProb - 1.96 * stdDev)
    const upperBound = Math.min(1, adjustedProb + 1.96 * stdDev)
    
    // Estimate expected solving time
    const expectedTime = this.estimateSolvingTime(
      currentSkill.mean,
      problem.difficulty,
      problem.averageSolveTime
    )
    
    return {
      successProbability: adjustedProb,
      confidenceInterval: [lowerBound, upperBound],
      expectedTime
    }
  }
  
  /**
   * Batch update skills from multiple performance observations
   */
  batchUpdateSkills(
    priorBeliefs: Map<string, SkillProbability>,
    performances: PerformanceEvidence[],
    problems: ChessProblem[]
  ): Map<string, SkillProbability> {
    const updatedSkills = new Map(priorBeliefs)
    
    // Group performances by skill type
    const skillPerformances = this.groupPerformancesBySkill(performances, problems)
    
    for (const [skillName, skillEvidence] of skillPerformances) {
      let currentBelief = updatedSkills.get(skillName) || this.getDefaultSkillProbability()
      
      // Sequential Bayesian update for each piece of evidence
      for (const evidence of skillEvidence) {
        currentBelief = this.updateSkillProbability(
          currentBelief,
          evidence.performance,
          evidence.problem.difficulty
        )
      }
      
      updatedSkills.set(skillName, currentBelief)
    }
    
    return updatedSkills
  }
  
  /**
   * Calculate skill correlation matrix for transfer learning
   */
  calculateSkillCorrelations(
    skillHistory: Map<string, SkillProbability[]>
  ): number[][] {
    const skillNames = Array.from(skillHistory.keys())
    const n = skillNames.length
    const correlationMatrix: number[][] = Array(n).fill(null).map(() => Array(n).fill(0))
    
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        if (i === j) {
          correlationMatrix[i][j] = 1.0
        } else {
          const skill1History = skillHistory.get(skillNames[i]) || []
          const skill2History = skillHistory.get(skillNames[j]) || []
          
          if (skill1History.length > 0 && skill2History.length > 0) {
            const values1 = skill1History.map(s => s.mean)
            const values2 = skill2History.map(s => s.mean)
            
            // Calculate Pearson correlation
            correlationMatrix[i][j] = this.pearsonCorrelation(values1, values2)
          }
        }
      }
    }
    
    return correlationMatrix
  }
  
  // Private helper methods
  
  private itemResponseFunction(
    ability: number,
    difficulty: number,
    discrimination: number
  ): number {
    // 2-parameter logistic IRT model
    const exponent = -discrimination * (ability - difficulty) / 10
    return 1 / (1 + Math.exp(exponent))
  }
  
  private adjustForGuessSlip(probability: number): number {
    // Account for guessing and slipping
    return this.GUESS_RATE + (1 - this.GUESS_RATE - this.SLIP_RATE) * probability
  }
  
  private calculateDiscrimination(difficulty: DifficultyRating): number {
    // Higher difficulty components mean better discrimination
    const components = difficulty.components
    const avgComplexity = (
      components.tactical +
      components.positional +
      components.calculation +
      components.conceptual
    ) / 4
    
    // Discrimination parameter typically ranges from 0.5 to 2.5
    return 0.5 + avgComplexity * 2
  }
  
  private calculateLearningBonus(
    performance: PerformanceEvidence,
    difficulty: DifficultyRating
  ): number {
    // Learning occurs more when attempting challenging problems
    const challengeLevel = difficulty.overall
    const effortFactor = Math.min(1, performance.timeSpent / 60000) // Normalize to minutes
    const attemptFactor = 1 / performance.attemptNumber // Less learning on repeated attempts
    
    // Learning bonus is proportional to effort and challenge
    const bonus = this.LEARNING_RATE * challengeLevel * effortFactor * attemptFactor
    
    // Additional bonus for successful completion of hard problems
    if (performance.success && difficulty.overall > 0.7) {
      return bonus * 1.5
    }
    
    return bonus
  }
  
  private calculatePosteriorVariance(
    alpha: number,
    beta: number,
    priorVariance: number
  ): number {
    // Variance of Beta distribution
    const n = alpha + beta
    const betaVariance = (alpha * beta) / ((n * n) * (n + 1))
    
    // Weighted combination with prior variance
    const weight = 1 / (1 + n / this.PRIOR_WEIGHT)
    return weight * priorVariance + (1 - weight) * betaVariance
  }
  
  private assessEvidenceQuality(evidence: PerformanceEvidence): number {
    // Higher quality evidence has more weight
    let quality = 1.0
    
    // Reduce quality for hints used
    quality *= Math.pow(0.8, evidence.hintsUsed)
    
    // Reduce quality for multiple attempts
    quality *= Math.pow(0.9, evidence.attemptNumber - 1)
    
    // Increase quality for thoughtful attempts (more time spent)
    const timeBonus = Math.min(1.5, 1 + evidence.timeSpent / 120000) // Cap at 2 minutes
    quality *= timeBonus
    
    return quality
  }
  
  private updatePriorWeight(currentWeight: number, likelihood: number): number {
    // Reduce prior weight when evidence is surprising (low likelihood)
    // Increase when evidence confirms prior (high likelihood)
    const surprise = 1 - likelihood
    const adjustment = (likelihood - 0.5) * 0.2
    
    return Math.max(1, Math.min(20, currentWeight + adjustment))
  }
  
  private estimateSolvingTime(
    skillLevel: number,
    difficulty: DifficultyRating,
    averageTime: number
  ): number {
    // Estimate time based on skill-difficulty gap
    const skillDifficultyGap = skillLevel - difficulty.overall
    
    // Time multiplier based on gap
    let timeMultiplier = 1.0
    if (skillDifficultyGap < -0.3) {
      // Problem is much harder than skill level
      timeMultiplier = 1.5 + Math.abs(skillDifficultyGap)
    } else if (skillDifficultyGap > 0.3) {
      // Problem is much easier than skill level
      timeMultiplier = 0.7 - Math.min(0.5, skillDifficultyGap * 0.3)
    }
    
    // Adjust for specific difficulty components
    const calculationPenalty = difficulty.components.calculation * 0.3
    const timePressurePenalty = difficulty.components.timeConstraint * 0.2
    
    return averageTime * timeMultiplier * (1 + calculationPenalty + timePressurePenalty)
  }
  
  private groupPerformancesBySkill(
    performances: PerformanceEvidence[],
    problems: ChessProblem[]
  ): Map<string, Array<{ performance: PerformanceEvidence; problem: ChessProblem }>> {
    const grouped = new Map<string, Array<{ performance: PerformanceEvidence; problem: ChessProblem }>>()
    
    for (let i = 0; i < performances.length; i++) {
      const performance = performances[i]
      const problem = problems.find(p => p.id === performance.problemId)
      
      if (problem) {
        // Map problem type to skill
        const skill = this.problemTypeToSkill(problem.type)
        
        if (!grouped.has(skill)) {
          grouped.set(skill, [])
        }
        
        grouped.get(skill)!.push({ performance, problem })
      }
    }
    
    return grouped
  }
  
  private problemTypeToSkill(problemType: ChessProblem['type']): string {
    const typeToSkill: Record<ChessProblem['type'], string> = {
      'tactical_puzzle': 'tactical',
      'positional_evaluation': 'positional',
      'endgame_technique': 'endgame',
      'opening_theory': 'opening',
      'calculation_exercise': 'calculation',
      'pattern_recognition': 'patternRecognition',
      'strategic_planning': 'strategic',
      'time_management': 'timeManagement'
    }
    
    return typeToSkill[problemType] || 'general'
  }
  
  private getDefaultSkillProbability(): SkillProbability {
    return {
      mean: 0.3, // Start with low skill assumption
      variance: 0.1,
      samples: 0,
      priorWeight: this.PRIOR_WEIGHT
    }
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
}