import {
  ExperimentConfig,
  ExperimentVariant,
  ExperimentResult,
  StudentModel
} from '../types'
import * as ss from 'simple-statistics'

interface LearningHypothesis {
  id: string
  description: string
  expectedEffect: number // Expected improvement (0-1)
  riskLevel: 'low' | 'medium' | 'high'
  targetMetrics: string[]
}

interface StudentSegment {
  id: string
  criteria: {
    skillLevel?: { min: number; max: number }
    learningRate?: { min: number; max: number }
    sessionFrequency?: { min: number; max: number }
    weaknessTypes?: string[]
  }
  description: string
}

interface LearningMetric {
  name: string
  type: 'engagement' | 'learning_outcome' | 'retention' | 'satisfaction'
  primaryIndicator: boolean
  minDetectableEffect: number // Minimum change we want to detect
  direction: 'higher_is_better' | 'lower_is_better'
}

export class LearningExperimentFramework {
  private readonly ALPHA_LEVEL = 0.05 // Statistical significance threshold
  private readonly POWER = 0.8 // Statistical power target
  private readonly MIN_SAMPLE_SIZE = 100 // Minimum users per variant
  
  /**
   * Design learning experiment with proper statistical controls
   */
  designLearningExperiment(
    hypothesis: LearningHypothesis,
    studentSegments: StudentSegment[],
    successMetrics: LearningMetric[]
  ): {
    experimentConfig: ExperimentConfig
    sampleSizeRequirement: number
    estimatedDuration: number // days
    powerAnalysis: PowerAnalysisResult
  } {
    // Create experiment variants
    const variants = this.createExperimentVariants(hypothesis)
    
    // Calculate required sample size
    const primaryMetric = successMetrics.find(m => m.primaryIndicator)
    if (!primaryMetric) {
      throw new Error('At least one primary metric must be specified')
    }
    
    const sampleSizeRequirement = this.calculateSampleSize(
      hypothesis.expectedEffect,
      primaryMetric.minDetectableEffect,
      variants.length
    )
    
    // Estimate experiment duration
    const estimatedDuration = this.estimateExperimentDuration(
      sampleSizeRequirement,
      studentSegments
    )
    
    // Perform power analysis
    const powerAnalysis = this.performPowerAnalysis(
      sampleSizeRequirement,
      hypothesis.expectedEffect,
      variants.length
    )
    
    // Create experiment configuration
    const experimentConfig: ExperimentConfig = {
      experimentId: `exp_${Date.now()}`,
      name: hypothesis.description,
      hypothesis: hypothesis.description,
      variants,
      metrics: successMetrics.map(m => m.name),
      startDate: new Date(),
      status: 'planning'
    }
    
    return {
      experimentConfig,
      sampleSizeRequirement,
      estimatedDuration,
      powerAnalysis
    }
  }
  
  /**
   * Assign users to experiment variants using stratified randomization
   */
  assignToVariant(
    userId: string,
    studentModel: StudentModel,
    experiment: ExperimentConfig
  ): {
    variantId: string
    assignmentReason: string
    isEligible: boolean
  } {
    // Check experiment eligibility
    const eligibility = this.checkExperimentEligibility(
      studentModel,
      experiment
    )
    
    if (!eligibility.isEligible) {
      return {
        variantId: '',
        assignmentReason: eligibility.reason,
        isEligible: false
      }
    }
    
    // Use deterministic hash-based assignment for consistency
    const assignment = this.deterministicAssignment(
      userId,
      experiment.variants
    )
    
    return {
      variantId: assignment.variantId,
      assignmentReason: 'Random assignment based on user hash',
      isEligible: true
    }
  }
  
  /**
   * Collect and analyze experiment results
   */
  analyzeExperimentResults(
    experiment: ExperimentConfig,
    userResults: Array<{
      userId: string
      variantId: string
      metrics: Record<string, number>
      sessionCount: number
      experimentDuration: number // days
    }>
  ): {
    results: ExperimentResult[]
    statisticalSignificance: StatisticalTest[]
    recommendations: ExperimentRecommendation[]
    confidence: number
  } {
    // Group results by variant
    const variantGroups = this.groupResultsByVariant(userResults)
    
    // Calculate variant performance
    const results = this.calculateVariantPerformance(
      experiment.variants,
      variantGroups,
      experiment.metrics
    )
    
    // Perform statistical tests
    const statisticalTests = this.performStatisticalTests(
      variantGroups,
      experiment.metrics
    )
    
    // Generate recommendations
    const recommendations = this.generateExperimentRecommendations(
      results,
      statisticalTests,
      experiment
    )
    
    // Calculate overall confidence in results
    const confidence = this.calculateResultConfidence(
      userResults.length,
      statisticalTests
    )
    
    return {
      results,
      statisticalSignificance: statisticalTests,
      recommendations,
      confidence
    }
  }
  
  /**
   * Continuous monitoring for early stopping or variant allocation adjustment
   */
  monitorExperimentProgress(
    experiment: ExperimentConfig,
    currentResults: Array<{
      userId: string
      variantId: string
      metrics: Record<string, number>
    }>
  ): {
    shouldStop: boolean
    reason?: string
    adjustments?: {
      reallocateTraffic?: Record<string, number> // variantId -> new allocation
      addUsers?: number
      extendDuration?: number
    }
  } {
    // Check for early stopping conditions
    const earlyStoppingResult = this.checkEarlyStoppingConditions(
      experiment,
      currentResults
    )
    
    if (earlyStoppingResult.shouldStop) {
      return earlyStoppingResult
    }
    
    // Check for harmful effects
    const harmfulEffects = this.detectHarmfulEffects(
      experiment,
      currentResults
    )
    
    if (harmfulEffects.detected) {
      return {
        shouldStop: true,
        reason: `Harmful effect detected: ${harmfulEffects.description}`
      }
    }
    
    // Suggest traffic reallocation if needed
    const reallocationSuggestion = this.suggestTrafficReallocation(
      experiment,
      currentResults
    )
    
    return {
      shouldStop: false,
      adjustments: reallocationSuggestion
    }
  }
  
  /**
   * Meta-analysis across multiple experiments
   */
  performMetaAnalysis(
    experiments: Array<{
      config: ExperimentConfig
      results: ExperimentResult[]
      duration: number
      sampleSize: number
    }>
  ): {
    overallEffects: Record<string, number> // metric -> effect size
    consistencyAnalysis: {
      metric: string
      consistency: number // 0-1
      heterogeneity: number
    }[]
    recommendations: string[]
  } {
    // Group experiments by intervention type
    const interventionGroups = this.groupExperimentsByIntervention(experiments)
    
    // Calculate pooled effect sizes
    const overallEffects = this.calculatePooledEffectSizes(interventionGroups)
    
    // Analyze consistency across experiments
    const consistencyAnalysis = this.analyzeEffectConsistency(interventionGroups)
    
    // Generate meta-analysis recommendations
    const recommendations = this.generateMetaAnalysisRecommendations(
      overallEffects,
      consistencyAnalysis
    )
    
    return {
      overallEffects,
      consistencyAnalysis,
      recommendations
    }
  }
  
  // Private helper methods
  
  private createExperimentVariants(hypothesis: LearningHypothesis): ExperimentVariant[] {
    const variants: ExperimentVariant[] = [
      {
        variantId: 'control',
        name: 'Control Group',
        description: 'Current learning system without modifications',
        allocation: 50,
        parameters: {}
      },
      {
        variantId: 'treatment',
        name: 'Treatment Group',
        description: hypothesis.description,
        allocation: 50,
        parameters: {
          hypothesis: hypothesis.id,
          expectedEffect: hypothesis.expectedEffect
        }
      }
    ]
    
    // For high-risk experiments, add a smaller treatment group
    if (hypothesis.riskLevel === 'high') {
      variants[0].allocation = 80
      variants[1].allocation = 20
    }
    
    return variants
  }
  
  private calculateSampleSize(
    expectedEffect: number,
    minDetectableEffect: number,
    numVariants: number
  ): number {
    // Cohen's d calculation for effect size
    const effectSize = Math.max(expectedEffect, minDetectableEffect)
    
    // Sample size calculation using power analysis
    // This is a simplified version - real implementation would use statistical libraries
    const zAlpha = 1.96 // Z-score for 95% confidence
    const zBeta = 0.84 // Z-score for 80% power
    
    const samplePerGroup = Math.ceil(
      2 * Math.pow((zAlpha + zBeta), 2) / Math.pow(effectSize, 2)
    )
    
    return Math.max(this.MIN_SAMPLE_SIZE, samplePerGroup * numVariants)
  }
  
  private estimateExperimentDuration(
    sampleSize: number,
    segments: StudentSegment[]
  ): number {
    // Estimate based on typical daily active users
    // This would be based on historical data in real implementation
    const estimatedDailyUsers = 100 // Placeholder
    const eligibilityRate = 0.6 // Estimated portion of users eligible
    
    const effectiveDailyUsers = estimatedDailyUsers * eligibilityRate
    const daysRequired = Math.ceil(sampleSize / effectiveDailyUsers)
    
    return Math.max(7, daysRequired) // Minimum 1 week
  }
  
  private performPowerAnalysis(
    sampleSize: number,
    expectedEffect: number,
    numVariants: number
  ): PowerAnalysisResult {
    // Simplified power analysis
    const power = this.calculateStatisticalPower(
      sampleSize / numVariants,
      expectedEffect
    )
    
    return {
      power,
      sampleSizePerVariant: sampleSize / numVariants,
      minDetectableEffect: this.calculateMDE(sampleSize / numVariants),
      falsePositiveRate: this.ALPHA_LEVEL
    }
  }
  
  private checkExperimentEligibility(
    studentModel: StudentModel,
    experiment: ExperimentConfig
  ): { isEligible: boolean; reason: string } {
    // Basic eligibility checks
    if (!studentModel.recentSessions || studentModel.recentSessions.length < 3) {
      return {
        isEligible: false,
        reason: 'Insufficient activity history'
      }
    }
    
    // Check if user is already in another experiment
    // This would check against a registry in real implementation
    
    return {
      isEligible: true,
      reason: 'User meets all eligibility criteria'
    }
  }
  
  private deterministicAssignment(
    userId: string,
    variants: ExperimentVariant[]
  ): { variantId: string } {
    // Simple hash-based assignment
    let hash = 0
    for (let i = 0; i < userId.length; i++) {
      const char = userId.charCodeAt(i)
      hash = ((hash << 5) - hash) + char
      hash = hash & hash // Convert to 32-bit integer
    }
    
    const normalizedHash = Math.abs(hash) % 100
    
    // Assign based on allocation percentages
    let cumulativeAllocation = 0
    for (const variant of variants) {
      cumulativeAllocation += variant.allocation
      if (normalizedHash < cumulativeAllocation) {
        return { variantId: variant.variantId }
      }
    }
    
    // Fallback to first variant
    return { variantId: variants[0].variantId }
  }
  
  private groupResultsByVariant(
    results: Array<{
      userId: string
      variantId: string
      metrics: Record<string, number>
      sessionCount: number
      experimentDuration: number
    }>
  ): Map<string, typeof results> {
    const groups = new Map<string, typeof results>()
    
    for (const result of results) {
      if (!groups.has(result.variantId)) {
        groups.set(result.variantId, [])
      }
      groups.get(result.variantId)!.push(result)
    }
    
    return groups
  }
  
  private calculateVariantPerformance(
    variants: ExperimentVariant[],
    variantGroups: Map<string, any[]>,
    metrics: string[]
  ): ExperimentResult[] {
    const results: ExperimentResult[] = []
    
    for (const variant of variants) {
      const variantData = variantGroups.get(variant.variantId) || []
      const metricsResults: Record<string, number> = {}
      
      for (const metricName of metrics) {
        const metricValues = variantData
          .map(d => d.metrics[metricName])
          .filter(v => v !== undefined)
        
        if (metricValues.length > 0) {
          metricsResults[metricName] = ss.mean(metricValues)
        }
      }
      
      results.push({
        experimentId: '', // Would be filled in
        variantId: variant.variantId,
        metrics: metricsResults,
        sampleSize: variantData.length,
        statisticalSignificance: 0, // Calculated separately
        winner: false // Determined later
      })
    }
    
    return results
  }
  
  private performStatisticalTests(
    variantGroups: Map<string, any[]>,
    metrics: string[]
  ): StatisticalTest[] {
    const tests: StatisticalTest[] = []
    
    const variants = Array.from(variantGroups.keys())
    if (variants.length !== 2) {
      // For simplicity, only handle two-variant tests
      return tests
    }
    
    const controlData = variantGroups.get(variants[0]) || []
    const treatmentData = variantGroups.get(variants[1]) || []
    
    for (const metric of metrics) {
      const controlValues = controlData
        .map(d => d.metrics[metric])
        .filter(v => v !== undefined)
      const treatmentValues = treatmentData
        .map(d => d.metrics[metric])
        .filter(v => v !== undefined)
      
      if (controlValues.length > 0 && treatmentValues.length > 0) {
        const tTest = this.performTTest(controlValues, treatmentValues)
        
        tests.push({
          metric,
          testType: 'two_sample_t_test',
          pValue: tTest.pValue,
          effectSize: tTest.effectSize,
          significant: tTest.pValue < this.ALPHA_LEVEL
        })
      }
    }
    
    return tests
  }
  
  private performTTest(
    control: number[],
    treatment: number[]
  ): { pValue: number; effectSize: number } {
    // Simplified t-test implementation
    const controlMean = ss.mean(control)
    const treatmentMean = ss.mean(treatment)
    const controlStd = ss.standardDeviation(control)
    const treatmentStd = ss.standardDeviation(treatment)
    
    const pooledStd = Math.sqrt(
      ((control.length - 1) * controlStd * controlStd +
       (treatment.length - 1) * treatmentStd * treatmentStd) /
      (control.length + treatment.length - 2)
    )
    
    const standardError = pooledStd * Math.sqrt(
      1 / control.length + 1 / treatment.length
    )
    
    const tStatistic = (treatmentMean - controlMean) / standardError
    const effectSize = (treatmentMean - controlMean) / pooledStd
    
    // Simplified p-value calculation (would use proper distribution in real implementation)
    const pValue = 2 * (1 - this.normalCDF(Math.abs(tStatistic)))
    
    return { pValue, effectSize }
  }
  
  private normalCDF(x: number): number {
    // Simplified normal CDF approximation
    return 0.5 * (1 + this.erf(x / Math.sqrt(2)))
  }
  
  private erf(x: number): number {
    // Abramowitz and Stegun approximation
    const sign = x >= 0 ? 1 : -1
    x = Math.abs(x)
    
    const a1 = 0.254829592
    const a2 = -0.284496736
    const a3 = 1.421413741
    const a4 = -1.453152027
    const a5 = 1.061405429
    const p = 0.3275911
    
    const t = 1.0 / (1.0 + p * x)
    const y = 1.0 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-x * x)
    
    return sign * y
  }
  
  private generateExperimentRecommendations(
    results: ExperimentResult[],
    tests: StatisticalTest[],
    experiment: ExperimentConfig
  ): ExperimentRecommendation[] {
    const recommendations: ExperimentRecommendation[] = []
    
    // Find significant improvements
    const significantTests = tests.filter(t => t.significant)
    
    if (significantTests.length > 0) {
      const bestVariant = this.findBestVariant(results, tests)
      
      recommendations.push({
        type: 'implement',
        description: `Implement ${bestVariant.variantId} variant`,
        confidence: 0.95,
        expectedImpact: bestVariant.expectedImpact
      })
    } else {
      recommendations.push({
        type: 'no_action',
        description: 'No significant improvements detected',
        confidence: 0.8,
        expectedImpact: 0
      })
    }
    
    return recommendations
  }
  
  private findBestVariant(
    results: ExperimentResult[],
    tests: StatisticalTest[]
  ): { variantId: string; expectedImpact: number } {
    // Simple implementation - find variant with highest effect size
    let bestVariant = results[0].variantId
    let maxEffectSize = 0
    
    for (const test of tests) {
      if (test.significant && test.effectSize > maxEffectSize) {
        maxEffectSize = test.effectSize
        // Find corresponding variant (simplified)
        bestVariant = results[1]?.variantId || bestVariant
      }
    }
    
    return {
      variantId: bestVariant,
      expectedImpact: maxEffectSize
    }
  }
  
  private calculateStatisticalPower(
    sampleSize: number,
    effectSize: number
  ): number {
    // Simplified power calculation
    const ncp = effectSize * Math.sqrt(sampleSize / 2)
    return this.normalCDF(ncp - 1.96)
  }
  
  private calculateMDE(sampleSize: number): number {
    // Minimum detectable effect for given sample size
    const criticalValue = 1.96 // For 95% confidence
    return criticalValue * Math.sqrt(2 / sampleSize)
  }
  
  private calculateResultConfidence(
    totalSampleSize: number,
    tests: StatisticalTest[]
  ): number {
    // Base confidence on sample size and test results
    const sampleSizeConfidence = Math.min(1, totalSampleSize / 1000)
    const testConfidence = tests.length > 0 ? 
      tests.filter(t => t.significant).length / tests.length : 0
    
    return (sampleSizeConfidence + testConfidence) / 2
  }
  
  // Placeholder implementations for monitoring methods
  
  private checkEarlyStoppingConditions(
    experiment: ExperimentConfig,
    results: any[]
  ): { shouldStop: boolean; reason?: string } {
    // Check for overwhelming evidence
    if (results.length > 500) { // Sufficient sample
      // Would perform sequential testing here
      return { shouldStop: false }
    }
    
    return { shouldStop: false }
  }
  
  private detectHarmfulEffects(
    experiment: ExperimentConfig,
    results: any[]
  ): { detected: boolean; description?: string } {
    // Monitor for significant negative effects
    return { detected: false }
  }
  
  private suggestTrafficReallocation(
    experiment: ExperimentConfig,
    results: any[]
  ): { reallocateTraffic?: Record<string, number> } {
    // Multi-armed bandit style reallocation
    return {}
  }
  
  private groupExperimentsByIntervention(experiments: any[]): Map<string, any[]> {
    // Group similar interventions for meta-analysis
    return new Map()
  }
  
  private calculatePooledEffectSizes(groups: Map<string, any[]>): Record<string, number> {
    // Calculate weighted average effect sizes
    return {}
  }
  
  private analyzeEffectConsistency(groups: Map<string, any[]>): any[] {
    // Analyze heterogeneity across studies
    return []
  }
  
  private generateMetaAnalysisRecommendations(
    effects: Record<string, number>,
    consistency: any[]
  ): string[] {
    return ['Conduct more targeted experiments']
  }
}

// Type definitions
interface PowerAnalysisResult {
  power: number
  sampleSizePerVariant: number
  minDetectableEffect: number
  falsePositiveRate: number
}

interface StatisticalTest {
  metric: string
  testType: string
  pValue: number
  effectSize: number
  significant: boolean
}

interface ExperimentRecommendation {
  type: 'implement' | 'iterate' | 'abandon' | 'no_action'
  description: string
  confidence: number
  expectedImpact: number
}