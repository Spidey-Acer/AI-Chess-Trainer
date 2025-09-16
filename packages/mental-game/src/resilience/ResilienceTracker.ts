/**
 * Confidence and Resilience Tracking System
 *
 * Monitors and tracks player mental resilience, confidence levels, and
 * psychological growth over time using validated psychological metrics.
 */

export interface ResilienceMetrics {
  // Core resilience factors (based on Connor-Davidson Resilience Scale)
  adversityAdaptation: number;    // 0-100 ability to bounce back from setbacks
  stressManagement: number;       // 0-100 handling pressure and stress
  emotionalRegulation: number;    // 0-100 managing emotional responses
  selfEfficacy: number;          // 0-100 belief in one's capabilities
  optimism: number;              // 0-100 positive outlook maintenance
  socialSupport: number;         // 0-100 utilizing support systems
  goalOrientation: number;       // 0-100 focus on objectives under pressure

  // Chess-specific resilience
  comebackAbility: number;       // 0-100 recovering from losing positions
  blunderRecovery: number;       // 0-100 bouncing back from mistakes
  timeManagementUnderPressure: number; // 0-100 playing well in time trouble
  clutchPerformance: number;     // 0-100 performing in critical moments

  // Composite scores
  overallResilience: number;     // 0-100 weighted combination
  resilienceGrowth: number;      // -100 to +100 change over time

  timestamp: number;
  confidence: number;            // 0-100 confidence in assessment
}

export interface ConfidenceMetrics {
  // Self-confidence dimensions
  gameConfidence: number;        // 0-100 confidence in chess abilities
  decisionConfidence: number;    // 0-100 trust in move choices
  situationalConfidence: number; // 0-100 confidence in current position
  learningConfidence: number;    // 0-100 belief in improvement ability
  competitiveConfidence: number; // 0-100 confidence against opponents

  // Meta-cognitive confidence
  calibrationAccuracy: number;   // 0-100 how well confidence matches performance
  confidenceStability: number;   // 0-100 consistency of confidence levels
  adaptiveConfidence: number;    // 0-100 adjusting confidence appropriately

  // Behavioral confidence indicators
  riskTaking: number;            // 0-100 willingness to make bold moves
  assertiveness: number;         // 0-100 playing actively vs passively
  persistenceLevel: number;      // 0-100 continuing effort when behind

  timestamp: number;
  confidence: number;
}

export interface PsychologicalEvent {
  type: 'setback' | 'success' | 'pressure_situation' | 'comeback' | 'clutch_moment' | 'learning_opportunity';
  severity: number;              // 0-100 magnitude of the event
  context: {
    gameImportance: number;
    materialBalance: number;
    timeRemaining: number;
    opponentStrength: number;
  };
  playerResponse: {
    immediate: EmotionalResponse;
    shortTerm: BehavioralResponse;
    longTerm?: LearningResponse;
  };
  resilienceFactorsInvolved: string[];
  confidenceImpact: number;      // -100 to +100 effect on confidence
  growthPotential: number;       // 0-100 opportunity for development
  timestamp: number;
}

interface EmotionalResponse {
  emotionalIntensity: number;    // 0-100
  emotionalRecoveryTime: number; // seconds
  adaptiveResponse: boolean;     // whether response was constructive
}

interface BehavioralResponse {
  performanceChange: number;     // -100 to +100 change in play quality
  strategicAdjustment: boolean;  // made appropriate adjustments
  persistenceShown: number;      // 0-100 continued effort level
}

interface LearningResponse {
  insightGained: boolean;
  strategyDevelopment: boolean;
  skillImprovement: number;      // 0-100
}

export interface ResilienceProfile {
  userId: string;
  baselineResilience: ResilienceMetrics;
  currentResilience: ResilienceMetrics;
  resilienceHistory: ResilienceMetrics[];

  baselineConfidence: ConfidenceMetrics;
  currentConfidence: ConfidenceMetrics;
  confidenceHistory: ConfidenceMetrics[];

  psychologicalEvents: PsychologicalEvent[];
  growthAreas: {
    strengths: string[];
    weaknesses: string[];
    developmentPriorities: string[];
  };

  interventionResponsiveness: {
    effectiveApproaches: string[];
    ineffectiveApproaches: string[];
    personalizedStrategies: string[];
  };

  resilienceGoals: {
    shortTerm: string[];   // 1-4 weeks
    mediumTerm: string[];  // 1-3 months
    longTerm: string[];    // 3+ months
  };
}

export class ResilienceTracker {
  private resilienceProfiles: Map<string, ResilienceProfile> = new Map();
  private eventProcessors: Map<string, (event: PsychologicalEvent) => void> = new Map();

  // Research-based weights for resilience calculation
  private readonly RESILIENCE_WEIGHTS = {
    adversityAdaptation: 0.20,
    stressManagement: 0.18,
    emotionalRegulation: 0.16,
    selfEfficacy: 0.14,
    optimism: 0.12,
    socialSupport: 0.10,
    goalOrientation: 0.10,
  };

  // Chess-specific resilience weights
  private readonly CHESS_RESILIENCE_WEIGHTS = {
    comebackAbility: 0.30,
    blunderRecovery: 0.25,
    timeManagementUnderPressure: 0.25,
    clutchPerformance: 0.20,
  };

  /**
   * Process a psychological event and update resilience/confidence metrics
   */
  processEvent(userId: string, event: PsychologicalEvent): void {
    const profile = this.getOrCreateProfile(userId);

    // Add event to history
    profile.psychologicalEvents.push(event);

    // Limit event history
    if (profile.psychologicalEvents.length > 500) {
      profile.psychologicalEvents.shift();
    }

    // Update resilience metrics based on event
    this.updateResilienceFromEvent(profile, event);

    // Update confidence metrics based on event
    this.updateConfidenceFromEvent(profile, event);

    // Recalculate composite metrics
    this.recalculateCompositeMetrics(profile);

    // Update growth areas and recommendations
    this.updateGrowthAreas(profile);

    // Trigger event processors
    const processor = this.eventProcessors.get(userId);
    if (processor) {
      processor(event);
    }

    console.log(`Processed ${event.type} event for user ${userId}. Resilience: ${profile.currentResilience.overallResilience.toFixed(1)}`);
  }

  /**
   * Update resilience metrics based on psychological event
   */
  private updateResilienceFromEvent(profile: ResilienceProfile, event: PsychologicalEvent): void {
    const resilience = profile.currentResilience;
    const learningRate = 0.1; // How much each event affects metrics

    switch (event.type) {
      case 'setback':
        this.updateResilienceFromSetback(resilience, event, learningRate);
        break;
      case 'success':
        this.updateResilienceFromSuccess(resilience, event, learningRate);
        break;
      case 'pressure_situation':
        this.updateResilienceFromPressure(resilience, event, learningRate);
        break;
      case 'comeback':
        this.updateResilienceFromComeback(resilience, event, learningRate);
        break;
      case 'clutch_moment':
        this.updateResilienceFromClutch(resilience, event, learningRate);
        break;
    }

    resilience.timestamp = Date.now();
  }

  private updateResilienceFromSetback(resilience: ResilienceMetrics, event: PsychologicalEvent, learningRate: number): void {
    const response = event.playerResponse;

    // Adversity adaptation - how well did they handle the setback?
    const adaptationScore = this.calculateAdaptationScore(response);
    resilience.adversityAdaptation = this.updateMetric(resilience.adversityAdaptation, adaptationScore, learningRate);

    // Emotional regulation - how quickly did they recover emotionally?
    const regulationScore = this.calculateEmotionalRegulationScore(response.immediate);
    resilience.emotionalRegulation = this.updateMetric(resilience.emotionalRegulation, regulationScore, learningRate);

    // Self-efficacy may decrease initially but can increase with proper response
    if (response.longTerm?.insightGained) {
      const efficacyBoost = 75;
      resilience.selfEfficacy = this.updateMetric(resilience.selfEfficacy, efficacyBoost, learningRate * 0.5);
    } else {
      const efficacyDrop = Math.max(20, 80 - event.severity);
      resilience.selfEfficacy = this.updateMetric(resilience.selfEfficacy, efficacyDrop, learningRate * 0.3);
    }

    // Chess-specific: blunder recovery
    if (event.context.materialBalance < -200) { // Significant material loss
      const recoveryScore = response.shortTerm.persistenceShown;
      resilience.blunderRecovery = this.updateMetric(resilience.blunderRecovery, recoveryScore, learningRate);
    }
  }

  private updateResilienceFromSuccess(resilience: ResilienceMetrics, event: PsychologicalEvent, learningRate: number): void {
    // Success generally boosts most resilience metrics
    const successBoost = 70 + event.severity * 0.3; // Higher for more significant successes

    resilience.selfEfficacy = this.updateMetric(resilience.selfEfficacy, successBoost, learningRate * 0.8);
    resilience.optimism = this.updateMetric(resilience.optimism, successBoost, learningRate * 0.6);
    resilience.goalOrientation = this.updateMetric(resilience.goalOrientation, successBoost, learningRate * 0.4);

    // Chess-specific improvements
    if (event.context.materialBalance > 200) { // Won with material advantage
      resilience.clutchPerformance = this.updateMetric(resilience.clutchPerformance, successBoost, learningRate * 0.5);
    }
  }

  private updateResilienceFromPressure(resilience: ResilienceMetrics, event: PsychologicalEvent, learningRate: number): void {
    const stressHandlingScore = this.calculateStressHandlingScore(event);

    resilience.stressManagement = this.updateMetric(resilience.stressManagement, stressHandlingScore, learningRate);

    // Time pressure specifically
    if (event.context.timeRemaining < 60000) { // Less than 1 minute
      const timeManagementScore = event.playerResponse.shortTerm.performanceChange > -20 ? 80 : 40;
      resilience.timeManagementUnderPressure = this.updateMetric(
        resilience.timeManagementUnderPressure,
        timeManagementScore,
        learningRate
      );
    }
  }

  private updateResilienceFromComeback(resilience: ResilienceMetrics, event: PsychologicalEvent, learningRate: number): void {
    // Comebacks are strong indicators of resilience
    const comebackScore = 80 + event.severity * 0.2;

    resilience.comebackAbility = this.updateMetric(resilience.comebackAbility, comebackScore, learningRate * 1.2);
    resilience.adversityAdaptation = this.updateMetric(resilience.adversityAdaptation, comebackScore, learningRate);
    resilience.optimism = this.updateMetric(resilience.optimism, comebackScore, learningRate * 0.8);
    resilience.selfEfficacy = this.updateMetric(resilience.selfEfficacy, comebackScore, learningRate * 0.6);
  }

  private updateResilienceFromClutch(resilience: ResilienceMetrics, event: PsychologicalEvent, learningRate: number): void {
    const clutchScore = event.playerResponse.shortTerm.performanceChange > 0 ? 85 : 45;

    resilience.clutchPerformance = this.updateMetric(resilience.clutchPerformance, clutchScore, learningRate);
    resilience.stressManagement = this.updateMetric(resilience.stressManagement, clutchScore, learningRate * 0.6);
  }

  /**
   * Update confidence metrics based on psychological event
   */
  private updateConfidenceFromEvent(profile: ResilienceProfile, event: PsychologicalEvent): void {
    const confidence = profile.currentConfidence;
    const learningRate = 0.15; // Confidence changes faster than resilience

    // Apply confidence impact from event
    const impactScore = 50 + event.confidenceImpact;

    switch (event.type) {
      case 'setback':
        confidence.gameConfidence = this.updateMetric(confidence.gameConfidence, impactScore * 0.7, learningRate);
        confidence.decisionConfidence = this.updateMetric(confidence.decisionConfidence, impactScore * 0.8, learningRate);
        break;

      case 'success':
        confidence.gameConfidence = this.updateMetric(confidence.gameConfidence, impactScore * 1.2, learningRate);
        confidence.competitiveConfidence = this.updateMetric(confidence.competitiveConfidence, impactScore, learningRate);
        break;

      case 'comeback':
        // Comebacks massively boost confidence
        confidence.gameConfidence = this.updateMetric(confidence.gameConfidence, 85, learningRate * 1.5);
        confidence.situationalConfidence = this.updateMetric(confidence.situationalConfidence, 80, learningRate);
        confidence.assertiveness = this.updateMetric(confidence.assertiveness, 75, learningRate);
        break;

      case 'clutch_moment':
        const clutchSuccess = event.playerResponse.shortTerm.performanceChange > 0;
        const clutchScore = clutchSuccess ? 80 : 35;
        confidence.situationalConfidence = this.updateMetric(confidence.situationalConfidence, clutchScore, learningRate);
        confidence.riskTaking = this.updateMetric(confidence.riskTaking, clutchScore, learningRate * 0.8);
        break;
    }

    // Update meta-cognitive confidence metrics
    this.updateMetaCognitiveConfidence(confidence, event);

    confidence.timestamp = Date.now();
  }

  private updateMetaCognitiveConfidence(confidence: ConfidenceMetrics, event: PsychologicalEvent): void {
    // Calibration accuracy - how well does confidence match actual performance?
    const expectedPerformance = confidence.gameConfidence;
    const actualPerformance = 50 + event.playerResponse.shortTerm.performanceChange;
    const calibrationError = Math.abs(expectedPerformance - actualPerformance);
    const calibrationScore = Math.max(0, 100 - calibrationError * 2);

    confidence.calibrationAccuracy = this.updateMetric(confidence.calibrationAccuracy, calibrationScore, 0.1);
  }

  /**
   * Recalculate composite metrics
   */
  private recalculateCompositeMetrics(profile: ResilienceProfile): void {
    const resilience = profile.currentResilience;
    const confidence = profile.currentConfidence;

    // Calculate overall resilience
    resilience.overallResilience =
      resilience.adversityAdaptation * this.RESILIENCE_WEIGHTS.adversityAdaptation +
      resilience.stressManagement * this.RESILIENCE_WEIGHTS.stressManagement +
      resilience.emotionalRegulation * this.RESILIENCE_WEIGHTS.emotionalRegulation +
      resilience.selfEfficacy * this.RESILIENCE_WEIGHTS.selfEfficacy +
      resilience.optimism * this.RESILIENCE_WEIGHTS.optimism +
      resilience.socialSupport * this.RESILIENCE_WEIGHTS.socialSupport +
      resilience.goalOrientation * this.RESILIENCE_WEIGHTS.goalOrientation;

    // Add chess-specific resilience component
    const chessResilience =
      resilience.comebackAbility * this.CHESS_RESILIENCE_WEIGHTS.comebackAbility +
      resilience.blunderRecovery * this.CHESS_RESILIENCE_WEIGHTS.blunderRecovery +
      resilience.timeManagementUnderPressure * this.CHESS_RESILIENCE_WEIGHTS.timeManagementUnderPressure +
      resilience.clutchPerformance * this.CHESS_RESILIENCE_WEIGHTS.clutchPerformance;

    // Combine general and chess-specific resilience
    resilience.overallResilience = (resilience.overallResilience * 0.7 + chessResilience * 0.3);

    // Calculate resilience growth
    if (profile.resilienceHistory.length > 0) {
      const previousResilience = profile.resilienceHistory[profile.resilienceHistory.length - 1];
      resilience.resilienceGrowth = resilience.overallResilience - previousResilience.overallResilience;
    }

    // Calculate confidence stability
    if (profile.confidenceHistory.length >= 5) {
      const recentConfidence = profile.confidenceHistory.slice(-5).map(c => c.gameConfidence);
      const avgConfidence = recentConfidence.reduce((a, b) => a + b, 0) / recentConfidence.length;
      const variance = recentConfidence.reduce((sum, c) => sum + Math.pow(c - avgConfidence, 2), 0) / recentConfidence.length;
      confidence.confidenceStability = Math.max(0, 100 - Math.sqrt(variance));
    }
  }

  /**
   * Update growth areas based on current metrics
   */
  private updateGrowthAreas(profile: ResilienceProfile): void {
    const resilience = profile.currentResilience;
    const confidence = profile.currentConfidence;

    // Identify strengths (metrics > 70)
    const strengths: string[] = [];
    const weaknesses: string[] = [];

    if (resilience.adversityAdaptation > 70) strengths.push('Adapts well to setbacks');
    else if (resilience.adversityAdaptation < 50) weaknesses.push('Struggles with adversity');

    if (resilience.stressManagement > 70) strengths.push('Handles pressure effectively');
    else if (resilience.stressManagement < 50) weaknesses.push('Needs stress management improvement');

    if (resilience.emotionalRegulation > 70) strengths.push('Excellent emotional control');
    else if (resilience.emotionalRegulation < 50) weaknesses.push('Emotional regulation needs work');

    if (resilience.comebackAbility > 70) strengths.push('Strong comeback ability');
    else if (resilience.comebackAbility < 50) weaknesses.push('Struggles to recover from behind');

    if (confidence.gameConfidence > 70) strengths.push('High chess confidence');
    else if (confidence.gameConfidence < 50) weaknesses.push('Low chess confidence');

    if (confidence.calibrationAccuracy > 70) strengths.push('Well-calibrated confidence');
    else if (confidence.calibrationAccuracy < 50) weaknesses.push('Overconfident or underconfident');

    // Determine development priorities based on weaknesses and potential
    const priorities: string[] = [];
    weaknesses.forEach(weakness => {
      if (weakness.includes('emotional')) priorities.push('Emotional regulation training');
      if (weakness.includes('stress')) priorities.push('Stress management techniques');
      if (weakness.includes('confidence')) priorities.push('Confidence building exercises');
      if (weakness.includes('comeback')) priorities.push('Resilience in difficult positions');
    });

    profile.growthAreas = {
      strengths: strengths.slice(0, 5), // Top 5 strengths
      weaknesses: weaknesses.slice(0, 3), // Top 3 weaknesses
      developmentPriorities: priorities.slice(0, 3), // Top 3 priorities
    };
  }

  // Helper calculation methods
  private calculateAdaptationScore(response: PsychologicalEvent['playerResponse']): number {
    let score = 50; // Baseline

    // Positive indicators
    if (response.immediate.adaptiveResponse) score += 25;
    if (response.shortTerm.strategicAdjustment) score += 20;
    if (response.longTerm?.insightGained) score += 20;

    // Performance maintenance under pressure
    if (response.shortTerm.performanceChange > -10) score += 15;

    return Math.min(100, Math.max(0, score));
  }

  private calculateEmotionalRegulationScore(emotional: EmotionalResponse): number {
    let score = 50;

    // Quick emotional recovery is good
    if (emotional.emotionalRecoveryTime < 30) score += 30;
    else if (emotional.emotionalRecoveryTime < 120) score += 15;

    // Lower emotional intensity for setbacks is better regulation
    score += (100 - emotional.emotionalIntensity) * 0.3;

    // Adaptive response bonus
    if (emotional.adaptiveResponse) score += 20;

    return Math.min(100, Math.max(0, score));
  }

  private calculateStressHandlingScore(event: PsychologicalEvent): number {
    const performance = event.playerResponse.shortTerm.performanceChange;
    const persistence = event.playerResponse.shortTerm.persistenceShown;

    // Base score on maintaining performance under stress
    let score = 50 + performance * 0.5 + persistence * 0.3;

    // Bonus for high-pressure situations
    if (event.context.gameImportance > 70 && performance > -10) {
      score += 20;
    }

    return Math.min(100, Math.max(0, score));
  }

  private updateMetric(current: number, target: number, learningRate: number): number {
    return current + (target - current) * learningRate;
  }

  // Public interface methods
  getOrCreateProfile(userId: string): ResilienceProfile {
    if (!this.resilienceProfiles.has(userId)) {
      const profile: ResilienceProfile = {
        userId,
        baselineResilience: this.createDefaultResilience(),
        currentResilience: this.createDefaultResilience(),
        resilienceHistory: [],
        baselineConfidence: this.createDefaultConfidence(),
        currentConfidence: this.createDefaultConfidence(),
        confidenceHistory: [],
        psychologicalEvents: [],
        growthAreas: {
          strengths: [],
          weaknesses: [],
          developmentPriorities: [],
        },
        interventionResponsiveness: {
          effectiveApproaches: [],
          ineffectiveApproaches: [],
          personalizedStrategies: [],
        },
        resilienceGoals: {
          shortTerm: [],
          mediumTerm: [],
          longTerm: [],
        },
      };

      this.resilienceProfiles.set(userId, profile);
    }

    return this.resilienceProfiles.get(userId)!;
  }

  private createDefaultResilience(): ResilienceMetrics {
    return {
      adversityAdaptation: 60,
      stressManagement: 55,
      emotionalRegulation: 60,
      selfEfficacy: 65,
      optimism: 60,
      socialSupport: 50,
      goalOrientation: 65,
      comebackAbility: 55,
      blunderRecovery: 50,
      timeManagementUnderPressure: 55,
      clutchPerformance: 50,
      overallResilience: 57,
      resilienceGrowth: 0,
      timestamp: Date.now(),
      confidence: 70,
    };
  }

  private createDefaultConfidence(): ConfidenceMetrics {
    return {
      gameConfidence: 60,
      decisionConfidence: 55,
      situationalConfidence: 60,
      learningConfidence: 70,
      competitiveConfidence: 55,
      calibrationAccuracy: 60,
      confidenceStability: 65,
      adaptiveConfidence: 60,
      riskTaking: 50,
      assertiveness: 55,
      persistenceLevel: 65,
      timestamp: Date.now(),
      confidence: 70,
    };
  }

  /**
   * Get resilience assessment for a player
   */
  getResilienceAssessment(userId: string): {
    currentLevel: 'low' | 'moderate' | 'high' | 'exceptional';
    keyStrengths: string[];
    developmentAreas: string[];
    recommendedInterventions: string[];
    progressTrend: 'improving' | 'stable' | 'declining';
  } {
    const profile = this.getOrCreateProfile(userId);
    const resilience = profile.currentResilience.overallResilience;

    let currentLevel: 'low' | 'moderate' | 'high' | 'exceptional';
    if (resilience >= 80) currentLevel = 'exceptional';
    else if (resilience >= 65) currentLevel = 'high';
    else if (resilience >= 45) currentLevel = 'moderate';
    else currentLevel = 'low';

    let progressTrend: 'improving' | 'stable' | 'declining';
    if (profile.currentResilience.resilienceGrowth > 2) progressTrend = 'improving';
    else if (profile.currentResilience.resilienceGrowth < -2) progressTrend = 'declining';
    else progressTrend = 'stable';

    const recommendations = this.generateRecommendations(profile);

    return {
      currentLevel,
      keyStrengths: profile.growthAreas.strengths,
      developmentAreas: profile.growthAreas.weaknesses,
      recommendedInterventions: recommendations,
      progressTrend,
    };
  }

  private generateRecommendations(profile: ResilienceProfile): string[] {
    const recommendations: string[] = [];
    const weaknesses = profile.growthAreas.weaknesses;

    weaknesses.forEach(weakness => {
      if (weakness.includes('stress')) {
        recommendations.push('Practice breathing exercises before games');
        recommendations.push('Develop pre-game routines to manage pressure');
      }
      if (weakness.includes('emotional')) {
        recommendations.push('Use mindfulness techniques during games');
        recommendations.push('Practice emotional regulation exercises');
      }
      if (weakness.includes('confidence')) {
        recommendations.push('Keep a success journal');
        recommendations.push('Set achievable daily goals');
      }
      if (weakness.includes('comeback')) {
        recommendations.push('Study comeback games by strong players');
        recommendations.push('Practice maintaining effort in lost positions');
      }
    });

    return recommendations.slice(0, 5); // Top 5 recommendations
  }

  /**
   * Register event processor for real-time updates
   */
  registerEventProcessor(userId: string, processor: (event: PsychologicalEvent) => void): void {
    this.eventProcessors.set(userId, processor);
  }

  /**
   * Get psychological event history
   */
  getEventHistory(userId: string, limit: number = 50): PsychologicalEvent[] {
    const profile = this.resilienceProfiles.get(userId);
    if (!profile) return [];

    return profile.psychologicalEvents
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, limit);
  }

  /**
   * Export resilience data for analysis
   */
  exportResilienceData(userId: string): ResilienceProfile | null {
    return this.resilienceProfiles.get(userId) || null;
  }
}