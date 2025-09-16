/**
 * Real-time Emotional State Monitoring System
 *
 * Continuously monitors player emotional state through multiple data streams
 * and provides real-time feedback and coaching interventions.
 */

export interface EmotionalState {
  // Primary emotions (based on Ekman's basic emotions + chess-specific)
  frustration: number;      // 0-100
  anxiety: number;          // 0-100
  confidence: number;       // 0-100
  focus: number;            // 0-100
  excitement: number;       // 0-100
  resignation: number;      // 0-100 (acceptance of loss)

  // Composite states
  flow: number;            // 0-100 optimal performance state
  tilt: number;            // 0-100 overall tilt level
  mentalFatigue: number;   // 0-100 cognitive exhaustion

  // Meta-emotional awareness
  emotionalIntelligence: number; // How aware is player of their emotions
  regulationSkill: number;       // How well can they regulate emotions

  timestamp: number;
  confidence: number;      // 0-100 confidence in assessment
}

export interface EmotionalTrigger {
  type: 'blunder' | 'time_pressure' | 'losing_position' | 'opponent_behavior' | 'external';
  intensity: number;       // 0-100 how strong the trigger
  duration: number;        // milliseconds the trigger lasted
  playerResponse: EmotionalState;
  contextualFactors: string[];
  timestamp: number;
}

export interface EmotionalPattern {
  userId: string;
  patternType: 'escalation' | 'recovery' | 'resilience' | 'vulnerability';
  triggerSequence: EmotionalTrigger[];
  predictedOutcome: 'positive' | 'negative' | 'neutral';
  confidence: number;
  interventionOpportunity: boolean;
}

export interface BiometricData {
  heartRate?: number;
  heartRateVariability?: number;
  skinConductance?: number;     // Galvanic skin response
  eyeTracking?: {
    fixationDuration: number;
    blinkRate: number;
    pupilDilation: number;
    gazePattern: 'focused' | 'scattered' | 'avoidant';
  };
  facialExpression?: {
    valence: number;            // -100 (negative) to +100 (positive)
    arousal: number;            // 0-100 emotional intensity
    dominantEmotion: string;
    microExpressions: string[];
  };
  voiceAnalysis?: {
    pitch: number;
    pace: number;
    volume: number;
    stress: number;             // 0-100
    confidence: number;         // 0-100
  };
}

export interface ContextualFactors {
  gameImportance: number;       // 0-100 how important this game is
  ratingDifference: number;     // Opponent rating - player rating
  timeRemaining: number;        // milliseconds
  materialBalance: number;      // centipawns
  positionComplexity: number;   // 0-100
  gamePhase: 'opening' | 'middlegame' | 'endgame';
  recentResults: ('win' | 'loss' | 'draw')[];
  streakType: 'winning' | 'losing' | 'mixed' | 'none';
  externalFactors: {
    noiseLevel: number;         // 0-100
    lightingQuality: number;    // 0-100
    interruptions: number;      // count in last hour
  };
}

export class EmotionalStateMonitor {
  private emotionalHistory: Map<string, EmotionalState[]> = new Map();
  private triggerHistory: Map<string, EmotionalTrigger[]> = new Map();
  private patterns: Map<string, EmotionalPattern[]> = new Map();
  private baselineEmotions: Map<string, EmotionalState> = new Map();

  // Real-time monitoring
  private monitoringActive: Map<string, boolean> = new Map();
  private monitoringCallbacks: Map<string, ((state: EmotionalState) => void)[]> = new Map();

  // Calibration and learning
  private readonly CALIBRATION_PERIOD = 5; // games needed to establish baseline
  private readonly HISTORY_LIMIT = 1000;   // emotional states to keep in memory

  /**
   * Start real-time emotional monitoring for a player
   */
  startMonitoring(userId: string, callback?: (state: EmotionalState) => void): void {
    this.monitoringActive.set(userId, true);

    if (callback) {
      const callbacks = this.monitoringCallbacks.get(userId) || [];
      callbacks.push(callback);
      this.monitoringCallbacks.set(userId, callbacks);
    }

    console.log(`Started emotional monitoring for user ${userId}`);
  }

  /**
   * Stop real-time monitoring
   */
  stopMonitoring(userId: string): void {
    this.monitoringActive.set(userId, false);
    this.monitoringCallbacks.delete(userId);
    console.log(`Stopped emotional monitoring for user ${userId}`);
  }

  /**
   * Process multi-modal input and determine emotional state
   */
  processEmotionalInput(
    userId: string,
    biometricData: Partial<BiometricData>,
    contextualFactors: ContextualFactors,
    behavioralIndicators: {
      moveTime: number;
      moveQuality: number;
      chatMessages?: string[];
      mouseActivity?: {
        velocity: number;
        erraticness: number;
        idleTime: number;
      };
    }
  ): EmotionalState {

    // Analyze each data stream
    const biometricEmotions = this.analyzeBiometricData(biometricData, userId);
    const contextualEmotions = this.analyzeContextualFactors(contextualFactors, userId);
    const behavioralEmotions = this.analyzeBehavioralIndicators(behavioralIndicators, userId);

    // Fuse multi-modal emotional indicators
    const fusedEmotions = this.fuseEmotionalIndicators(
      biometricEmotions,
      contextualEmotions,
      behavioralEmotions,
      userId
    );

    // Apply temporal smoothing and pattern recognition
    const smoothedEmotions = this.applyTemporalSmoothing(fusedEmotions, userId);

    // Update history and detect patterns
    this.updateEmotionalHistory(userId, smoothedEmotions);
    this.detectEmotionalPatterns(userId);

    // Notify callbacks if monitoring is active
    if (this.monitoringActive.get(userId)) {
      const callbacks = this.monitoringCallbacks.get(userId) || [];
      callbacks.forEach(callback => callback(smoothedEmotions));
    }

    return smoothedEmotions;
  }

  /**
   * Analyze biometric data for emotional indicators
   */
  private analyzeBiometricData(data: Partial<BiometricData>, userId: string): Partial<EmotionalState> {
    const baseline = this.getEmotionalBaseline(userId);
    const emotions: Partial<EmotionalState> = {};

    // Heart rate analysis
    if (data.heartRate && baseline.heartRate) {
      const hrIncrease = (data.heartRate - baseline.heartRate) / baseline.heartRate;

      if (hrIncrease > 0.15) { // 15% increase
        emotions.anxiety = Math.min(100, hrIncrease * 300);
        emotions.focus = Math.max(0, 100 - hrIncrease * 200);
      } else if (hrIncrease > 0.05) { // 5-15% increase
        emotions.excitement = Math.min(100, hrIncrease * 500);
      }
    }

    // Heart rate variability (stress indicator)
    if (data.heartRateVariability && baseline.heartRateVariability) {
      const hrvDecrease = (baseline.heartRateVariability - data.heartRateVariability) / baseline.heartRateVariability;
      if (hrvDecrease > 0.2) {
        emotions.anxiety = (emotions.anxiety || 0) + Math.min(50, hrvDecrease * 150);
        emotions.mentalFatigue = Math.min(100, hrvDecrease * 200);
      }
    }

    // Eye tracking analysis
    if (data.eyeTracking) {
      const eyeData = data.eyeTracking;

      // High blink rate indicates stress/fatigue
      if (eyeData.blinkRate > 20) { // blinks per minute
        emotions.mentalFatigue = (emotions.mentalFatigue || 0) + (eyeData.blinkRate - 20) * 2;
      }

      // Pupil dilation indicates cognitive load
      if (eyeData.pupilDilation > baseline.pupilDilation || 4) {
        emotions.focus = Math.min(100, (eyeData.pupilDilation - 4) * 20);
      }

      // Gaze pattern analysis
      switch (eyeData.gazePattern) {
        case 'focused':
          emotions.focus = (emotions.focus || 0) + 30;
          emotions.flow = (emotions.flow || 0) + 20;
          break;
        case 'scattered':
          emotions.anxiety = (emotions.anxiety || 0) + 25;
          emotions.focus = Math.max(0, (emotions.focus || 50) - 30);
          break;
        case 'avoidant':
          emotions.resignation = (emotions.resignation || 0) + 40;
          emotions.confidence = Math.max(0, (emotions.confidence || 50) - 40);
          break;
      }
    }

    // Facial expression analysis
    if (data.facialExpression) {
      const face = data.facialExpression;

      emotions.frustration = face.valence < -50 ? Math.abs(face.valence) : (emotions.frustration || 0);
      emotions.confidence = face.valence > 20 ? face.valence : (emotions.confidence || 50);

      // Map dominant emotion
      const emotionMapping: Record<string, keyof EmotionalState> = {
        'anger': 'frustration',
        'fear': 'anxiety',
        'joy': 'confidence',
        'surprise': 'excitement',
        'sadness': 'resignation',
      };

      if (emotionMapping[face.dominantEmotion]) {
        const targetEmotion = emotionMapping[face.dominantEmotion];
        emotions[targetEmotion] = Math.min(100, (emotions[targetEmotion] || 0) + face.arousal * 0.8);
      }
    }

    // Voice analysis (if player is speaking/coaching is active)
    if (data.voiceAnalysis) {
      const voice = data.voiceAnalysis;

      emotions.anxiety = Math.min(100, voice.stress);
      emotions.confidence = Math.min(100, voice.confidence);

      // Rapid speech often indicates anxiety or excitement
      if (voice.pace > 150) { // words per minute
        emotions.anxiety = (emotions.anxiety || 0) + (voice.pace - 150) * 0.3;
      }
    }

    return emotions;
  }

  /**
   * Analyze contextual factors for emotional impact
   */
  private analyzeContextualFactors(factors: ContextualFactors, userId: string): Partial<EmotionalState> {
    const emotions: Partial<EmotionalState> = {};

    // Game importance creates pressure
    if (factors.gameImportance > 70) {
      emotions.anxiety = factors.gameImportance * 0.8;
      emotions.focus = factors.gameImportance * 0.6;
    }

    // Rating difference affects confidence
    if (factors.ratingDifference < -200) {
      // Playing much stronger opponent
      emotions.anxiety = Math.min(100, Math.abs(factors.ratingDifference) * 0.3);
      emotions.confidence = Math.max(0, 50 + factors.ratingDifference * 0.2);
    } else if (factors.ratingDifference > 200) {
      // Playing much weaker opponent
      emotions.confidence = Math.min(100, 50 + factors.ratingDifference * 0.2);
    }

    // Time pressure
    if (factors.timeRemaining < 60000 && factors.gamePhase !== 'endgame') { // Less than 1 minute
      emotions.anxiety = Math.min(100, (60000 - factors.timeRemaining) * 0.002);
      emotions.focus = Math.max(0, 100 - (60000 - factors.timeRemaining) * 0.001);
    }

    // Material balance emotional impact
    if (factors.materialBalance < -200) { // Significantly behind in material
      emotions.frustration = Math.min(100, Math.abs(factors.materialBalance) * 0.3);
      emotions.resignation = Math.min(100, Math.abs(factors.materialBalance) * 0.2);
    } else if (factors.materialBalance > 200) {
      emotions.confidence = Math.min(100, 50 + factors.materialBalance * 0.2);
    }

    // Recent results streak impact
    const recentLosses = factors.recentResults.filter(r => r === 'loss').length;
    const recentWins = factors.recentResults.filter(r => r === 'win').length;

    if (recentLosses >= 3) {
      emotions.frustration = Math.min(100, recentLosses * 15);
      emotions.confidence = Math.max(0, 80 - recentLosses * 20);
    } else if (recentWins >= 3) {
      emotions.confidence = Math.min(100, 50 + recentWins * 15);
    }

    // Environmental factors
    if (factors.externalFactors.noiseLevel > 70) {
      emotions.focus = Math.max(0, (emotions.focus || 80) - (factors.externalFactors.noiseLevel - 70));
    }

    if (factors.externalFactors.interruptions > 3) {
      emotions.frustration = (emotions.frustration || 0) + factors.externalFactors.interruptions * 10;
      emotions.focus = Math.max(0, (emotions.focus || 80) - factors.externalFactors.interruptions * 15);
    }

    return emotions;
  }

  /**
   * Analyze behavioral indicators from chess play
   */
  private analyzeBehavioralIndicators(
    indicators: {
      moveTime: number;
      moveQuality: number;
      chatMessages?: string[];
      mouseActivity?: { velocity: number; erraticness: number; idleTime: number };
    },
    userId: string
  ): Partial<EmotionalState> {
    const baseline = this.getEmotionalBaseline(userId);
    const emotions: Partial<EmotionalState> = {};

    // Move time analysis
    const expectedMoveTime = baseline.averageMoveTime || 15000;
    const moveTimeRatio = indicators.moveTime / expectedMoveTime;

    if (moveTimeRatio < 0.3) {
      // Playing too fast - impulsive behavior
      emotions.frustration = Math.min(100, (0.3 - moveTimeRatio) * 200);
      emotions.focus = Math.max(0, 100 - (0.3 - moveTimeRatio) * 300);
    } else if (moveTimeRatio > 3.0) {
      // Taking too long - analysis paralysis or time trouble
      emotions.anxiety = Math.min(100, (moveTimeRatio - 3.0) * 50);
      emotions.confidence = Math.max(0, 100 - (moveTimeRatio - 3.0) * 30);
    }

    // Move quality trend
    if (indicators.moveQuality < -100) { // Blunder territory
      emotions.frustration = Math.min(100, Math.abs(indicators.moveQuality) * 0.5);
      emotions.confidence = Math.max(0, 100 - Math.abs(indicators.moveQuality) * 0.3);
    } else if (indicators.moveQuality > 50) { // Excellent move
      emotions.confidence = Math.min(100, (emotions.confidence || 50) + indicators.moveQuality * 0.3);
      emotions.flow = Math.min(100, (emotions.flow || 0) + indicators.moveQuality * 0.2);
    }

    // Chat sentiment analysis
    if (indicators.chatMessages && indicators.chatMessages.length > 0) {
      const sentiment = this.analyzeChatSentiment(indicators.chatMessages);
      emotions.frustration = Math.max(emotions.frustration || 0, sentiment.negativity);
      emotions.confidence = Math.max(emotions.confidence || 50, sentiment.positivity);
    }

    // Mouse activity analysis
    if (indicators.mouseActivity) {
      const mouse = indicators.mouseActivity;

      // High velocity and erraticness indicates agitation
      if (mouse.velocity > 500 && mouse.erraticness > 0.7) {
        emotions.frustration = (emotions.frustration || 0) + 30;
        emotions.focus = Math.max(0, (emotions.focus || 80) - 25);
      }

      // Long idle times might indicate distraction or resignation
      if (mouse.idleTime > 30000) { // 30 seconds
        emotions.resignation = (emotions.resignation || 0) + (mouse.idleTime / 1000);
        emotions.focus = Math.max(0, (emotions.focus || 80) - (mouse.idleTime / 2000));
      }
    }

    return emotions;
  }

  /**
   * Fuse multiple emotional indicators using weighted fusion
   */
  private fuseEmotionalIndicators(
    biometric: Partial<EmotionalState>,
    contextual: Partial<EmotionalState>,
    behavioral: Partial<EmotionalState>,
    userId: string
  ): EmotionalState {

    // Reliability weights (biometric data is most reliable when available)
    const biometricWeight = Object.keys(biometric).length > 0 ? 0.5 : 0;
    const contextualWeight = 0.3;
    const behavioralWeight = 0.7 - biometricWeight; // Adjust behavioral weight

    const fusedEmotions: EmotionalState = {
      frustration: this.weightedFusion([biometric.frustration, contextual.frustration, behavioral.frustration], [biometricWeight, contextualWeight, behavioralWeight]),
      anxiety: this.weightedFusion([biometric.anxiety, contextual.anxiety, behavioral.anxiety], [biometricWeight, contextualWeight, behavioralWeight]),
      confidence: this.weightedFusion([biometric.confidence, contextual.confidence, behavioral.confidence], [biometricWeight, contextualWeight, behavioralWeight]),
      focus: this.weightedFusion([biometric.focus, contextual.focus, behavioral.focus], [biometricWeight, contextualWeight, behavioralWeight]),
      excitement: this.weightedFusion([biometric.excitement, contextual.excitement, behavioral.excitement], [biometricWeight, contextualWeight, behavioralWeight]),
      resignation: this.weightedFusion([biometric.resignation, contextual.resignation, behavioral.resignation], [biometricWeight, contextualWeight, behavioralWeight]),

      // Composite emotions
      flow: 0,
      tilt: 0,
      mentalFatigue: this.weightedFusion([biometric.mentalFatigue, behavioral.mentalFatigue], [biometricWeight, behavioralWeight]),

      // Meta-emotional
      emotionalIntelligence: 50, // Will be learned over time
      regulationSkill: 50,       // Will be learned over time

      timestamp: Date.now(),
      confidence: this.calculateFusionConfidence(biometric, contextual, behavioral),
    };

    // Calculate composite emotions
    fusedEmotions.flow = this.calculateFlowState(fusedEmotions);
    fusedEmotions.tilt = this.calculateTiltLevel(fusedEmotions);

    return fusedEmotions;
  }

  /**
   * Apply temporal smoothing to reduce noise in emotional readings
   */
  private applyTemporalSmoothing(emotions: EmotionalState, userId: string): EmotionalState {
    const history = this.emotionalHistory.get(userId) || [];

    if (history.length === 0) {
      return emotions;
    }

    const recent = history.slice(-3); // Last 3 readings
    const smoothed = { ...emotions };

    // Apply exponential moving average
    const alpha = 0.3; // Smoothing factor

    Object.keys(emotions).forEach(key => {
      if (typeof emotions[key as keyof EmotionalState] === 'number' && key !== 'timestamp') {
        const currentValue = emotions[key as keyof EmotionalState] as number;
        const historicalAverage = recent.reduce((sum, state) =>
          sum + (state[key as keyof EmotionalState] as number || 0), 0) / recent.length;

        smoothed[key as keyof EmotionalState] = alpha * currentValue + (1 - alpha) * historicalAverage;
      }
    });

    return smoothed;
  }

  /**
   * Update emotional history and manage memory
   */
  private updateEmotionalHistory(userId: string, emotions: EmotionalState): void {
    const history = this.emotionalHistory.get(userId) || [];
    history.push(emotions);

    // Limit history size
    if (history.length > this.HISTORY_LIMIT) {
      history.shift();
    }

    this.emotionalHistory.set(userId, history);
  }

  /**
   * Detect emotional patterns and predict future states
   */
  private detectEmotionalPatterns(userId: string): void {
    const history = this.emotionalHistory.get(userId) || [];
    if (history.length < 10) return;

    const patterns: EmotionalPattern[] = [];

    // Detect escalation patterns (increasing tilt/frustration)
    const escalationPattern = this.detectEscalationPattern(history, userId);
    if (escalationPattern) patterns.push(escalationPattern);

    // Detect recovery patterns (bouncing back from tilt)
    const recoveryPattern = this.detectRecoveryPattern(history, userId);
    if (recoveryPattern) patterns.push(recoveryPattern);

    // Detect resilience patterns (maintaining composure under pressure)
    const resiliencePattern = this.detectResiliencePattern(history, userId);
    if (resiliencePattern) patterns.push(resiliencePattern);

    this.patterns.set(userId, patterns);
  }

  // Helper methods for pattern detection
  private detectEscalationPattern(history: EmotionalState[], userId: string): EmotionalPattern | null {
    const recent = history.slice(-10);
    const frustrationTrend = this.calculateTrend(recent.map(h => h.frustration));
    const tiltTrend = this.calculateTrend(recent.map(h => h.tilt));

    if (frustrationTrend > 5 || tiltTrend > 3) { // Increasing trend
      return {
        userId,
        patternType: 'escalation',
        triggerSequence: [], // Would be populated with actual triggers
        predictedOutcome: 'negative',
        confidence: 75,
        interventionOpportunity: true,
      };
    }

    return null;
  }

  private detectRecoveryPattern(history: EmotionalState[], userId: string): EmotionalPattern | null {
    const recent = history.slice(-15);

    // Look for high tilt followed by decreasing tilt
    const highTiltPeriod = recent.slice(0, 8);
    const recentPeriod = recent.slice(-7);

    const avgHighTilt = highTiltPeriod.reduce((sum, h) => sum + h.tilt, 0) / highTiltPeriod.length;
    const avgRecentTilt = recentPeriod.reduce((sum, h) => sum + h.tilt, 0) / recentPeriod.length;

    if (avgHighTilt > 60 && avgRecentTilt < avgHighTilt - 20) {
      return {
        userId,
        patternType: 'recovery',
        triggerSequence: [],
        predictedOutcome: 'positive',
        confidence: 80,
        interventionOpportunity: false, // Already recovering
      };
    }

    return null;
  }

  private detectResiliencePattern(history: EmotionalState[], userId: string): EmotionalPattern | null {
    // Look for maintaining low tilt despite challenging conditions
    const recent = history.slice(-10);
    const avgTilt = recent.reduce((sum, h) => sum + h.tilt, 0) / recent.length;
    const avgAnxiety = recent.reduce((sum, h) => sum + h.anxiety, 0) / recent.length;

    if (avgTilt < 30 && avgAnxiety > 40) { // Low tilt despite anxiety
      return {
        userId,
        patternType: 'resilience',
        triggerSequence: [],
        predictedOutcome: 'positive',
        confidence: 70,
        interventionOpportunity: false, // Player is handling well
      };
    }

    return null;
  }

  // Utility methods
  private getEmotionalBaseline(userId: string): any {
    // Return baseline emotional state for user
    return this.baselineEmotions.get(userId) || {
      heartRate: 70,
      heartRateVariability: 50,
      pupilDilation: 4,
      averageMoveTime: 15000,
    };
  }

  private weightedFusion(values: (number | undefined)[], weights: number[]): number {
    const validPairs = values.map((v, i) => ({ value: v, weight: weights[i] }))
                            .filter(pair => pair.value !== undefined);

    if (validPairs.length === 0) return 50; // Default neutral value

    const totalWeight = validPairs.reduce((sum, pair) => sum + pair.weight, 0);
    const weightedSum = validPairs.reduce((sum, pair) => sum + pair.value! * pair.weight, 0);

    return Math.min(100, Math.max(0, weightedSum / totalWeight));
  }

  private calculateFusionConfidence(biometric: Partial<EmotionalState>, contextual: Partial<EmotionalState>, behavioral: Partial<EmotionalState>): number {
    let confidence = 50;

    if (Object.keys(biometric).length > 2) confidence += 30;
    if (Object.keys(contextual).length > 2) confidence += 10;
    if (Object.keys(behavioral).length > 2) confidence += 10;

    return Math.min(100, confidence);
  }

  private calculateFlowState(emotions: EmotionalState): number {
    // Flow = high focus + moderate confidence + low anxiety + low frustration
    const flowScore = (
      emotions.focus * 0.4 +
      Math.min(emotions.confidence, 80) * 0.3 +
      (100 - emotions.anxiety) * 0.2 +
      (100 - emotions.frustration) * 0.1
    );

    return Math.min(100, Math.max(0, flowScore));
  }

  private calculateTiltLevel(emotions: EmotionalState): number {
    // Tilt = high frustration + high anxiety + low confidence + low focus
    const tiltScore = (
      emotions.frustration * 0.4 +
      emotions.anxiety * 0.3 +
      (100 - emotions.confidence) * 0.2 +
      (100 - emotions.focus) * 0.1
    );

    return Math.min(100, Math.max(0, tiltScore));
  }

  private analyzeChatSentiment(messages: string[]): { negativity: number; positivity: number } {
    // Simple sentiment analysis (would use NLP in production)
    const negativeWords = ['damn', 'stupid', 'hate', 'terrible', 'awful', 'worst', 'give up'];
    const positiveWords = ['good', 'nice', 'excellent', 'great', 'awesome', 'brilliant'];

    let negativity = 0;
    let positivity = 0;

    messages.forEach(message => {
      const lowerMessage = message.toLowerCase();
      negativeWords.forEach(word => {
        if (lowerMessage.includes(word)) negativity += 20;
      });
      positiveWords.forEach(word => {
        if (lowerMessage.includes(word)) positivity += 15;
      });
    });

    return {
      negativity: Math.min(100, negativity),
      positivity: Math.min(100, positivity),
    };
  }

  private calculateTrend(values: number[]): number {
    if (values.length < 3) return 0;

    // Simple linear regression slope
    const n = values.length;
    const sumX = (n - 1) * n / 2;
    const sumY = values.reduce((a, b) => a + b, 0);
    const sumXY = values.reduce((sum, y, x) => sum + x * y, 0);
    const sumXX = values.reduce((sum, _, x) => sum + x * x, 0);

    const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
    return slope;
  }

  /**
   * Get current emotional state for a user
   */
  getCurrentEmotionalState(userId: string): EmotionalState | null {
    const history = this.emotionalHistory.get(userId);
    if (!history || history.length === 0) return null;

    return history[history.length - 1];
  }

  /**
   * Get emotional patterns for a user
   */
  getEmotionalPatterns(userId: string): EmotionalPattern[] {
    return this.patterns.get(userId) || [];
  }

  /**
   * Integrate biometric data directly into emotional monitoring
   */
  async integrateBiometricData(userId: string, biometricData: {
    heartRate?: number;
    skinConductance?: number;
    eyeTracking?: {
      pupilDilation: number;
      blinkRate: number;
      gazeStability: number;
    };
    voiceStress?: number;
    facialExpression?: any;
  }): Promise<EmotionalState | null> {
    const contextualFactors: ContextualFactors = {
      gameImportance: 50,
      ratingDifference: 0,
      timeRemaining: 600000,
      materialBalance: 0,
      positionComplexity: 50,
      gamePhase: 'middlegame',
      recentResults: [],
      streakType: 'none',
      externalFactors: {
        noiseLevel: 30,
        lightingQuality: 80,
        interruptions: 0
      }
    };

    const behavioralIndicators = {
      moveTime: 10000,
      moveQuality: 0,
      mouseActivity: {
        velocity: 100,
        erraticness: 0.3,
        idleTime: 5000
      }
    };

    const biometricFormatted: Partial<BiometricData> = {
      heartRate: biometricData.heartRate,
      skinConductance: biometricData.skinConductance,
      eyeTracking: biometricData.eyeTracking ? {
        pupilDilation: biometricData.eyeTracking.pupilDilation,
        blinkRate: biometricData.eyeTracking.blinkRate,
        fixationDuration: 500,
        gazePattern: biometricData.eyeTracking.gazeStability > 0.7 ? 'focused' :
                    biometricData.eyeTracking.gazeStability > 0.4 ? 'scattered' : 'avoidant'
      } : undefined,
      voiceAnalysis: biometricData.voiceStress ? {
        pitch: 200,
        pace: 150,
        volume: 70,
        stress: biometricData.voiceStress * 100,
        confidence: Math.max(0, 100 - biometricData.voiceStress * 100)
      } : undefined,
      facialExpression: biometricData.facialExpression
    };

    return this.processEmotionalInput(userId, biometricFormatted, contextualFactors, behavioralIndicators);
  }

  /**
   * Reset emotional state (for testing or new sessions)
   */
  resetEmotionalState(userId: string): void {
    this.emotionalHistory.delete(userId);
    this.triggerHistory.delete(userId);
    this.patterns.delete(userId);
    this.stopMonitoring(userId);
  }
}