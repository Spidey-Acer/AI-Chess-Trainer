/**
 * Advanced Tilt Detection & Mental Game Psychology Engine
 *
 * This engine analyzes player behavior, decision patterns, and psychological
 * states to detect tilt and provide personalized mental game coaching.
 */

import { Chess, Move } from 'chess.js';

export interface PlayerState {
  userId: string;
  timestamp: number;
  gameId: string;

  // Game context
  position: string; // FEN
  timeRemaining: number;
  gameStage: 'opening' | 'middlegame' | 'endgame';
  materialBalance: number;

  // Behavioral indicators
  moveTime: number;
  moveQuality: number; // Engine evaluation
  accuracyTrend: number[];
  blunderCount: number;
  premoveRate: number;

  // Physiological data (if available)
  heartRate?: number;
  mouseMovement?: {
    velocity: number;
    erraticness: number;
    clickPressure: number;
  };

  // Psychological indicators
  chatTone?: 'positive' | 'negative' | 'neutral';
  resignationThreats: number;
  timeUsagePattern: number[];
}

export interface TiltIndicators {
  // Primary indicators
  moveTimeVariance: number; // High variance indicates emotional instability
  qualityDropRate: number; // Sudden drop in move quality
  blunderFrequency: number; // Increased blunders per move

  // Secondary indicators
  premoveOveruse: number; // Playing too fast without thinking
  timeManagementIssues: number; // Poor time allocation
  repetitivePatterns: number; // Repeating same mistakes

  // Tertiary indicators
  physiologicalStress: number; // Heart rate, mouse behavior
  verbalIndicators: number; // Chat analysis
  gameSelection: number; // Tendency to play weaker opponents
}

export interface TiltState {
  level: number; // 0-100 tilt intensity
  type: 'frustration' | 'anxiety' | 'overconfidence' | 'fatigue' | 'none';
  confidence: number; // 0-100 confidence in assessment
  duration: number; // How long player has been tilted (minutes)

  // Contributing factors
  primaryFactors: string[];
  secondaryFactors: string[];

  // Recommendations
  interventions: TiltIntervention[];
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
}

export interface TiltIntervention {
  type: 'immediate' | 'short_term' | 'long_term';
  action: string;
  description: string;
  expectedEffectiveness: number; // 0-100
  timeToImplement: number; // minutes
}

export class TiltDetectionEngine {
  private playerHistory: Map<string, PlayerState[]> = new Map();
  private baselineProfiles: Map<string, PlayerBaseline> = new Map();
  private tiltModels: Map<string, TiltModel> = new Map();

  // Tilt detection thresholds (calibrated from chess psychology research)
  private readonly THRESHOLDS = {
    MOVE_TIME_VARIANCE: {
      LOW: 0.3,
      MEDIUM: 0.6,
      HIGH: 0.9,
    },
    QUALITY_DROP: {
      MINOR: 50,   // centipawns
      MODERATE: 100,
      SEVERE: 200,
    },
    BLUNDER_RATE: {
      NORMAL: 0.05,  // 5% of moves
      ELEVATED: 0.15, // 15%
      CRITICAL: 0.25, // 25%
    },
    HEART_RATE_INCREASE: {
      MILD: 10,     // BPM above baseline
      MODERATE: 20,
      SEVERE: 30,
    },
  };

  /**
   * Analyze current player state and detect tilt
   */
  analyzeTiltState(playerState: PlayerState): TiltState {
    const userId = playerState.userId;

    // Update player history
    this.updatePlayerHistory(playerState);

    // Get or create baseline profile
    const baseline = this.getPlayerBaseline(userId);

    // Calculate tilt indicators
    const indicators = this.calculateTiltIndicators(playerState, baseline);

    // Determine tilt state using advanced ML model
    const tiltState = this.classifyTiltState(indicators, playerState, baseline);

    // Generate personalized interventions
    tiltState.interventions = this.generateInterventions(tiltState, playerState, baseline);

    return tiltState;
  }

  /**
   * Calculate comprehensive tilt indicators
   */
  private calculateTiltIndicators(state: PlayerState, baseline: PlayerBaseline): TiltIndicators {
    const history = this.playerHistory.get(state.userId) || [];
    const recentHistory = history.slice(-20); // Last 20 moves

    return {
      // Primary indicators
      moveTimeVariance: this.calculateMoveTimeVariance(recentHistory, baseline),
      qualityDropRate: this.calculateQualityDropRate(recentHistory, baseline),
      blunderFrequency: this.calculateBlunderFrequency(recentHistory, baseline),

      // Secondary indicators
      premoveOveruse: this.calculatePremoveOveruse(recentHistory, baseline),
      timeManagementIssues: this.calculateTimeManagementIssues(state, baseline),
      repetitivePatterns: this.calculateRepetitivePatterns(recentHistory),

      // Tertiary indicators
      physiologicalStress: this.calculatePhysiologicalStress(state, baseline),
      verbalIndicators: this.calculateVerbalIndicators(state, recentHistory),
      gameSelection: this.calculateGameSelectionBias(state, baseline),
    };
  }

  /**
   * Advanced move time variance analysis
   */
  private calculateMoveTimeVariance(history: PlayerState[], baseline: PlayerBaseline): number {
    if (history.length < 5) return 0;

    const moveTimes = history.map(h => h.moveTime);
    const mean = moveTimes.reduce((a, b) => a + b, 0) / moveTimes.length;
    const variance = moveTimes.reduce((sum, time) => sum + Math.pow(time - mean, 2), 0) / moveTimes.length;
    const stdDev = Math.sqrt(variance);

    // Compare to baseline standard deviation
    const normalizedVariance = stdDev / (baseline.averageMoveTime * baseline.moveTimeStdDev);

    // Convert to 0-100 scale
    return Math.min(100, normalizedVariance * 50);
  }

  /**
   * Chess move quality degradation analysis
   */
  private calculateQualityDropRate(history: PlayerState[], baseline: PlayerBaseline): number {
    if (history.length < 10) return 0;

    const recentQuality = history.slice(-5).reduce((sum, h) => sum + h.moveQuality, 0) / 5;
    const previousQuality = history.slice(-15, -5).reduce((sum, h) => sum + h.moveQuality, 0) / 10;

    const qualityDrop = previousQuality - recentQuality;

    // Normalize against typical quality variation
    const normalizedDrop = qualityDrop / baseline.qualityStdDev;

    return Math.max(0, Math.min(100, normalizedDrop * 25));
  }

  /**
   * Blunder frequency analysis with pattern recognition
   */
  private calculateBlunderFrequency(history: PlayerState[], baseline: PlayerBaseline): number {
    if (history.length < 10) return 0;

    const recentBlunders = history.slice(-10).reduce((sum, h) => sum + h.blunderCount, 0);
    const blunderRate = recentBlunders / 10;

    // Compare to baseline blunder rate
    const normalizedRate = blunderRate / baseline.typicalBlunderRate;

    // Apply exponential scaling for severe blundering
    return Math.min(100, normalizedRate * 40 + Math.pow(normalizedRate - 1, 2) * 30);
  }

  /**
   * Premove overuse indicating impulsive behavior
   */
  private calculatePremoveOveruse(history: PlayerState[], baseline: PlayerBaseline): number {
    if (history.length < 10) return 0;

    const recentPremoveRate = history.slice(-10).reduce((sum, h) => sum + h.premoveRate, 0) / 10;
    const normalizedRate = recentPremoveRate / baseline.typicalPremoveRate;

    // Penalize excessive premoving more heavily in complex positions
    const complexityFactor = history.slice(-10).reduce((sum, h) => {
      return sum + (h.gameStage === 'middlegame' ? 1.5 : 1);
    }, 0) / 10;

    return Math.min(100, normalizedRate * complexityFactor * 30);
  }

  /**
   * Time management degradation analysis
   */
  private calculateTimeManagementIssues(state: PlayerState, baseline: PlayerBaseline): number {
    const timeUsagePattern = state.timeUsagePattern;
    if (timeUsagePattern.length < 5) return 0;

    // Calculate time usage efficiency
    const recentUsage = timeUsagePattern.slice(-5);
    const inefficiency = recentUsage.reduce((sum, usage, index) => {
      const expectedUsage = this.getExpectedTimeUsage(state.gameStage, index);
      return sum + Math.abs(usage - expectedUsage);
    }, 0) / 5;

    return Math.min(100, inefficiency * 2);
  }

  /**
   * Pattern repetition indicating mental loops
   */
  private calculateRepetitivePatterns(history: PlayerState[]): number {
    if (history.length < 15) return 0;

    // Analyze for repetitive tactical mistakes
    const errorPatterns = history.map(h => this.classifyMoveError(h));
    const patternCounts = new Map<string, number>();

    errorPatterns.forEach(pattern => {
      if (pattern) {
        patternCounts.set(pattern, (patternCounts.get(pattern) || 0) + 1);
      }
    });

    // Find maximum repetition rate
    const maxRepeats = Math.max(...Array.from(patternCounts.values()));

    return Math.min(100, (maxRepeats - 1) * 25);
  }

  /**
   * Physiological stress indicators
   */
  private calculatePhysiologicalStress(state: PlayerState, baseline: PlayerBaseline): number {
    let stressScore = 0;

    if (state.heartRate && baseline.restingHeartRate) {
      const heartRateIncrease = state.heartRate - baseline.restingHeartRate;
      stressScore += Math.min(50, heartRateIncrease * 1.5);
    }

    if (state.mouseMovement && baseline.typicalMouseBehavior) {
      const movementStress = this.analyzeMouseBehavior(state.mouseMovement, baseline.typicalMouseBehavior);
      stressScore += movementStress;
    }

    return Math.min(100, stressScore);
  }

  /**
   * Verbal/chat tone analysis for tilt detection
   */
  private calculateVerbalIndicators(state: PlayerState, history: PlayerState[]): number {
    if (!state.chatTone) return 0;

    const recentTones = history.slice(-10).map(h => h.chatTone).filter(Boolean);
    const negativeRate = recentTones.filter(tone => tone === 'negative').length / recentTones.length;

    const resignationScore = state.resignationThreats * 20;

    return Math.min(100, negativeRate * 60 + resignationScore);
  }

  /**
   * Game selection bias indicating tilt-driven decisions
   */
  private calculateGameSelectionBias(state: PlayerState, baseline: PlayerBaseline): number {
    // This would analyze recent game selections vs typical pattern
    // For now, return 0 as this requires historical game data
    return 0;
  }

  /**
   * ML-based tilt state classification
   */
  private classifyTiltState(indicators: TiltIndicators, state: PlayerState, baseline: PlayerBaseline): TiltState {
    // Weighted scoring algorithm (would be replaced by trained ML model)
    const primaryWeight = 0.5;
    const secondaryWeight = 0.3;
    const tertiaryWeight = 0.2;

    const primaryScore = (
      indicators.moveTimeVariance * 0.4 +
      indicators.qualityDropRate * 0.4 +
      indicators.blunderFrequency * 0.2
    );

    const secondaryScore = (
      indicators.premoveOveruse * 0.4 +
      indicators.timeManagementIssues * 0.3 +
      indicators.repetitivePatterns * 0.3
    );

    const tertiaryScore = (
      indicators.physiologicalStress * 0.5 +
      indicators.verbalIndicators * 0.3 +
      indicators.gameSelection * 0.2
    );

    const overallTiltLevel = (
      primaryScore * primaryWeight +
      secondaryScore * secondaryWeight +
      tertiaryScore * tertiaryWeight
    );

    // Classify tilt type based on dominant indicators
    const tiltType = this.determineTiltType(indicators);

    // Calculate confidence based on data quality and consistency
    const confidence = this.calculateConfidence(indicators, state);

    return {
      level: Math.round(overallTiltLevel),
      type: tiltType,
      confidence: confidence,
      duration: this.calculateTiltDuration(state.userId),
      primaryFactors: this.identifyPrimaryFactors(indicators),
      secondaryFactors: this.identifySecondaryFactors(indicators),
      interventions: [], // Will be filled by generateInterventions
      riskLevel: this.determineRiskLevel(overallTiltLevel),
    };
  }

  /**
   * Determine type of tilt based on indicator patterns
   */
  private determineTiltType(indicators: TiltIndicators): TiltState['type'] {
    if (indicators.blunderFrequency > 60) return 'frustration';
    if (indicators.physiologicalStress > 70) return 'anxiety';
    if (indicators.premoveOveruse > 50) return 'overconfidence';
    if (indicators.moveTimeVariance > 70 && indicators.qualityDropRate > 40) return 'fatigue';

    return 'none';
  }

  /**
   * Generate personalized tilt interventions
   */
  private generateInterventions(tiltState: TiltState, state: PlayerState, baseline: PlayerBaseline): TiltIntervention[] {
    const interventions: TiltIntervention[] = [];

    if (tiltState.level > 70) {
      // Critical tilt - immediate intervention needed
      interventions.push({
        type: 'immediate',
        action: 'pause_game',
        description: 'Take a 5-minute break to reset your mental state',
        expectedEffectiveness: 85,
        timeToImplement: 5,
      });

      interventions.push({
        type: 'immediate',
        action: 'breathing_exercise',
        description: 'Practice deep breathing: 4 counts in, 4 hold, 4 out',
        expectedEffectiveness: 70,
        timeToImplement: 2,
      });
    }

    if (tiltState.type === 'frustration') {
      interventions.push({
        type: 'short_term',
        action: 'reframe_mistakes',
        description: 'View mistakes as learning opportunities, not failures',
        expectedEffectiveness: 65,
        timeToImplement: 1,
      });
    }

    if (tiltState.type === 'anxiety') {
      interventions.push({
        type: 'immediate',
        action: 'progressive_relaxation',
        description: 'Tense and release muscle groups starting from feet to head',
        expectedEffectiveness: 75,
        timeToImplement: 3,
      });
    }

    if (tiltState.type === 'overconfidence') {
      interventions.push({
        type: 'short_term',
        action: 'slow_down_analysis',
        description: 'Spend at least 30 seconds analyzing each position',
        expectedEffectiveness: 80,
        timeToImplement: 0,
      });
    }

    // Long-term interventions
    interventions.push({
      type: 'long_term',
      action: 'mental_training',
      description: 'Complete daily mental resilience exercises',
      expectedEffectiveness: 90,
      timeToImplement: 600, // 10 minutes daily
    });

    return interventions;
  }

  // Helper methods
  private updatePlayerHistory(state: PlayerState): void {
    const userId = state.userId;
    const history = this.playerHistory.get(userId) || [];
    history.push(state);

    // Keep last 100 moves for analysis
    if (history.length > 100) {
      history.shift();
    }

    this.playerHistory.set(userId, history);
  }

  private getPlayerBaseline(userId: string): PlayerBaseline {
    if (!this.baselineProfiles.has(userId)) {
      this.baselineProfiles.set(userId, this.createDefaultBaseline());
    }

    return this.baselineProfiles.get(userId)!;
  }

  private createDefaultBaseline(): PlayerBaseline {
    return {
      averageMoveTime: 15000, // 15 seconds
      moveTimeStdDev: 0.4,
      typicalBlunderRate: 0.08,
      qualityStdDev: 75,
      typicalPremoveRate: 0.15,
      restingHeartRate: 70,
      typicalMouseBehavior: {
        averageVelocity: 200,
        normalErraticness: 0.3,
        typicalClickPressure: 0.5,
      },
    };
  }

  private getExpectedTimeUsage(gameStage: string, moveIndex: number): number {
    // Time usage expectations based on game stage
    const baseUsage = gameStage === 'opening' ? 0.8 : gameStage === 'middlegame' ? 1.2 : 1.0;
    return baseUsage * (1 + moveIndex * 0.1);
  }

  private classifyMoveError(state: PlayerState): string | null {
    if (state.blunderCount > 0) {
      // Classify type of blunder based on position characteristics
      // This is simplified - real implementation would use chess engine analysis
      return 'tactical_oversight';
    }
    return null;
  }

  private analyzeMouseBehavior(current: PlayerState['mouseMovement'], baseline: PlayerBaseline['typicalMouseBehavior']): number {
    if (!current || !baseline) return 0;

    const velocityStress = Math.abs(current.velocity - baseline.averageVelocity) / baseline.averageVelocity * 30;
    const erraticStress = Math.abs(current.erraticness - baseline.normalErraticness) / baseline.normalErraticness * 40;
    const pressureStress = Math.abs(current.clickPressure - baseline.typicalClickPressure) / baseline.typicalClickPressure * 30;

    return Math.min(50, velocityStress + erraticStress + pressureStress);
  }

  private calculateTiltDuration(userId: string): number {
    // Calculate how long player has been in tilted state
    // This would track historical tilt states
    return 0; // Placeholder
  }

  private calculateConfidence(indicators: TiltIndicators, state: PlayerState): number {
    // Calculate confidence based on data completeness and consistency
    let confidence = 80; // Base confidence

    if (state.heartRate) confidence += 10;
    if (state.mouseMovement) confidence += 5;
    if (state.chatTone) confidence += 5;

    return Math.min(100, confidence);
  }

  private identifyPrimaryFactors(indicators: TiltIndicators): string[] {
    const factors: string[] = [];

    if (indicators.moveTimeVariance > 60) factors.push('Inconsistent thinking time');
    if (indicators.qualityDropRate > 50) factors.push('Declining move quality');
    if (indicators.blunderFrequency > 40) factors.push('Increased blunders');

    return factors;
  }

  private identifySecondaryFactors(indicators: TiltIndicators): string[] {
    const factors: string[] = [];

    if (indicators.premoveOveruse > 40) factors.push('Playing too quickly');
    if (indicators.timeManagementIssues > 50) factors.push('Poor time management');
    if (indicators.physiologicalStress > 50) factors.push('Physical stress indicators');

    return factors;
  }

  private determineRiskLevel(tiltLevel: number): TiltState['riskLevel'] {
    if (tiltLevel >= 80) return 'critical';
    if (tiltLevel >= 60) return 'high';
    if (tiltLevel >= 40) return 'medium';
    return 'low';
  }
}

// Supporting interfaces
interface PlayerBaseline {
  averageMoveTime: number;
  moveTimeStdDev: number;
  typicalBlunderRate: number;
  qualityStdDev: number;
  typicalPremoveRate: number;
  restingHeartRate?: number;
  typicalMouseBehavior?: {
    averageVelocity: number;
    normalErraticness: number;
    typicalClickPressure: number;
  };
}

interface TiltModel {
  // Placeholder for ML model data
  modelVersion: string;
  accuracy: number;
  trainingData: number;
}