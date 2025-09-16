import { EventEmitter } from 'events';

export interface TiltTrigger {
  id: string;
  type: 'blunder' | 'time_pressure' | 'losing_streak' | 'opponent_behavior' | 'external_distraction';
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  personalizedFor?: string;
  detectionCriteria: {
    biometric?: {
      heartRateIncrease?: number;
      stressLevelThreshold?: number;
      movementAgitation?: number;
    };
    behavioral?: {
      moveTimeDeviation?: number;
      moveQualityDrop?: number;
      chatSentiment?: number;
    };
    contextual?: {
      gameImportance?: number;
      ratingDifference?: number;
      materialDeficit?: number;
    };
  };
  interventions: TiltIntervention[];
}

export interface TiltIntervention {
  id: string;
  name: string;
  type: 'immediate' | 'delayed' | 'post_game';
  timing: 'preventive' | 'reactive' | 'recovery';
  urgency: 'low' | 'medium' | 'high' | 'emergency';
  duration: number;
  techniques: InterventionTechnique[];
  conditions: {
    minTiltLevel: number;
    maxTiltLevel?: number;
    gamePhase?: string[];
    timeRemaining?: number;
  };
  effectiveness: {
    successRate: number;
    userSatisfaction: number;
    adaptationHistory: { timestamp: number; result: 'success' | 'partial' | 'failure' }[];
  };
}

export interface InterventionTechnique {
  technique: 'breathing' | 'visualization' | 'cognitive_reframe' | 'physical_reset' | 'time_out' | 'affirmation';
  description: string;
  instructions: string[];
  duration: number;
  audioGuidance?: string;
  visualCues?: string[];
  biometricFeedback?: boolean;
}

export interface TiltRecoveryPlan {
  userId: string;
  triggerId: string;
  interventionSequence: TiltIntervention[];
  contingencyPlans: {
    if: string;
    then: TiltIntervention[];
  }[];
  personalizedFactors: {
    preferredTechniques: string[];
    avoidedTechniques: string[];
    timeConstraints: number;
    privacyLevel: 'public' | 'private' | 'minimal';
  };
}

export interface TiltIncident {
  id: string;
  userId: string;
  timestamp: number;
  trigger: TiltTrigger;
  severity: number;
  context: {
    gameId?: string;
    gamePhase: string;
    timeRemaining: number;
    materialBalance: number;
    recentMoves: string[];
  };
  interventionUsed?: TiltIntervention;
  outcome: {
    recoveryTime: number;
    effectivenessRating: number;
    playerFeedback?: string;
    biometricImprovement?: number;
  };
  lessons: {
    whatWorked: string[];
    whatDidntWork: string[];
    recommendations: string[];
  };
}

export class TiltPreventionProtocols extends EventEmitter {
  private triggers = new Map<string, TiltTrigger>();
  private interventions = new Map<string, TiltIntervention>();
  private recoveryPlans = new Map<string, TiltRecoveryPlan>();
  private incidents: TiltIncident[] = [];
  private activeInterventions = new Map<string, { interventionId: string; startTime: number }>();

  private readonly maxIncidentHistory = 1000;

  constructor() {
    super();
    this.initializeProtocols();
  }

  private initializeProtocols() {
    this.initializeTriggers();
    this.initializeInterventions();
  }

  private initializeTriggers() {
    const triggers: TiltTrigger[] = [
      {
        id: 'major_blunder',
        type: 'blunder',
        severity: 'high',
        description: 'Player makes a significant tactical or strategic error',
        detectionCriteria: {
          behavioral: {
            moveQualityDrop: -200 // centipawns
          },
          biometric: {
            heartRateIncrease: 15,
            stressLevelThreshold: 70
          }
        },
        interventions: ['immediate_breathing', 'cognitive_reframe_blunder', 'perspective_reset']
      },
      {
        id: 'time_pressure_panic',
        type: 'time_pressure',
        severity: 'medium',
        description: 'Anxiety spike when time becomes critically low',
        detectionCriteria: {
          contextual: {
            gameImportance: 60
          },
          biometric: {
            heartRateIncrease: 20,
            stressLevelThreshold: 65,
            movementAgitation: 80
          },
          behavioral: {
            moveTimeDeviation: -0.7 // Moving much faster than usual
          }
        },
        interventions: ['time_pressure_breathing', 'priority_focus', 'acceptance_technique']
      },
      {
        id: 'losing_streak_frustration',
        type: 'losing_streak',
        severity: 'medium',
        description: 'Accumulating frustration from multiple recent losses',
        detectionCriteria: {
          behavioral: {
            chatSentiment: -70
          },
          biometric: {
            stressLevelThreshold: 60
          }
        },
        interventions: ['streak_breaking_visualization', 'learning_reframe', 'confidence_restoration']
      },
      {
        id: 'opponent_behavior_irritation',
        type: 'opponent_behavior',
        severity: 'low',
        description: 'Frustration with opponent\'s playing style or behavior',
        detectionCriteria: {
          biometric: {
            stressLevelThreshold: 50,
            movementAgitation: 60
          }
        },
        interventions: ['focus_redirection', 'opponent_respect_technique', 'emotional_detachment']
      },
      {
        id: 'external_distraction',
        type: 'external_distraction',
        severity: 'low',
        description: 'Loss of focus due to environmental factors',
        detectionCriteria: {
          behavioral: {
            moveTimeDeviation: 0.5 // Taking longer than usual
          }
        },
        interventions: ['attention_restoration', 'environmental_adaptation', 'focus_anchoring']
      }
    ];

    triggers.forEach(trigger => {
      this.triggers.set(trigger.id, trigger);
    });
  }

  private initializeInterventions() {
    const interventions: TiltIntervention[] = [
      {
        id: 'immediate_breathing',
        name: 'Emergency Breathing Reset',
        type: 'immediate',
        timing: 'reactive',
        urgency: 'high',
        duration: 30000, // 30 seconds
        techniques: [
          {
            technique: 'breathing',
            description: 'Rapid stress reduction breathing',
            instructions: [
              'Stop all analysis immediately',
              'Take one very deep breath in (4 counts)',
              'Hold for 4 counts',
              'Exhale slowly (6 counts)',
              'Repeat 3 times',
              'Return to the position with fresh perspective'
            ],
            duration: 30000,
            audioGuidance: 'emergency_breathing.mp3',
            biometricFeedback: true
          }
        ],
        conditions: {
          minTiltLevel: 60,
          maxTiltLevel: 90
        },
        effectiveness: {
          successRate: 75,
          userSatisfaction: 80,
          adaptationHistory: []
        }
      },
      {
        id: 'cognitive_reframe_blunder',
        name: 'Blunder Recovery Reframe',
        type: 'immediate',
        timing: 'reactive',
        urgency: 'medium',
        duration: 60000, // 1 minute
        techniques: [
          {
            technique: 'cognitive_reframe',
            description: 'Transform blunder into learning opportunity',
            instructions: [
              'Acknowledge: "I made an error, this is part of learning"',
              'Analyze briefly: "What can I learn from this?"',
              'Refocus: "The game continues, I can still fight"',
              'Commit: "I\'ll be more careful with similar patterns"',
              'Proceed with renewed attention'
            ],
            duration: 60000,
            visualCues: ['learning_mindset.svg', 'growth_visualization.svg']
          }
        ],
        conditions: {
          minTiltLevel: 40,
          gamePhase: ['opening', 'middlegame', 'endgame']
        },
        effectiveness: {
          successRate: 68,
          userSatisfaction: 72,
          adaptationHistory: []
        }
      },
      {
        id: 'time_pressure_breathing',
        name: 'Time Pressure Calm',
        type: 'immediate',
        timing: 'reactive',
        urgency: 'high',
        duration: 15000, // 15 seconds
        techniques: [
          {
            technique: 'breathing',
            description: 'Quick centering under time pressure',
            instructions: [
              'One deep breath to center',
              'Remind yourself: "I have enough time for good moves"',
              'Prioritize: "What\'s the most important factor here?"',
              'Decide with confidence'
            ],
            duration: 15000,
            biometricFeedback: true
          }
        ],
        conditions: {
          minTiltLevel: 50,
          timeRemaining: 180000 // Less than 3 minutes
        },
        effectiveness: {
          successRate: 82,
          userSatisfaction: 78,
          adaptationHistory: []
        }
      },
      {
        id: 'perspective_reset',
        name: 'Perspective Reset',
        type: 'immediate',
        timing: 'reactive',
        urgency: 'medium',
        duration: 45000, // 45 seconds
        techniques: [
          {
            technique: 'visualization',
            description: 'Zoom out to see bigger picture',
            instructions: [
              'Imagine viewing this game from above',
              'Remember: "This is one game of many I\'ll play"',
              'Visualize yourself playing this position calmly',
              'Feel the quiet confidence of a master',
              'Return to the board with perspective'
            ],
            duration: 45000,
            audioGuidance: 'perspective_meditation.mp3'
          }
        ],
        conditions: {
          minTiltLevel: 30
        },
        effectiveness: {
          successRate: 65,
          userSatisfaction: 70,
          adaptationHistory: []
        }
      },
      {
        id: 'streak_breaking_visualization',
        name: 'Streak Breaking Visualization',
        type: 'delayed',
        timing: 'preventive',
        urgency: 'low',
        duration: 180000, // 3 minutes
        techniques: [
          {
            technique: 'visualization',
            description: 'Visualize breaking losing streak',
            instructions: [
              'See yourself playing your best chess',
              'Visualize making strong, confident moves',
              'Imagine your opponent respecting your play',
              'Feel the satisfaction of a well-earned victory',
              'Anchor this feeling for the current game'
            ],
            duration: 180000,
            audioGuidance: 'victory_visualization.mp3',
            visualCues: ['success_imagery.svg']
          }
        ],
        conditions: {
          minTiltLevel: 20,
          gamePhase: ['pre_game']
        },
        effectiveness: {
          successRate: 58,
          userSatisfaction: 75,
          adaptationHistory: []
        }
      },
      {
        id: 'confidence_restoration',
        name: 'Confidence Restoration',
        type: 'delayed',
        timing: 'recovery',
        urgency: 'low',
        duration: 120000, // 2 minutes
        techniques: [
          {
            technique: 'affirmation',
            description: 'Rebuild confidence through positive self-talk',
            instructions: [
              'Recall your recent chess successes',
              'Repeat: "I am a capable chess player"',
              'Remember positions you\'ve handled well',
              'Feel your knowledge and experience',
              'Trust in your ability to improve'
            ],
            duration: 120000,
            audioGuidance: 'confidence_affirmations.mp3'
          }
        ],
        conditions: {
          minTiltLevel: 0,
          maxTiltLevel: 40
        },
        effectiveness: {
          successRate: 72,
          userSatisfaction: 85,
          adaptationHistory: []
        }
      },
      {
        id: 'focus_redirection',
        name: 'Focus Redirection',
        type: 'immediate',
        timing: 'reactive',
        urgency: 'low',
        duration: 20000, // 20 seconds
        techniques: [
          {
            technique: 'physical_reset',
            description: 'Physically redirect attention to the board',
            instructions: [
              'Look away from the opponent/distraction',
              'Focus eyes on the center of the board',
              'Take one centering breath',
              'Ask: "What does this position require?"',
              'Immerse fully in the chess'
            ],
            duration: 20000
          }
        ],
        conditions: {
          minTiltLevel: 20,
          maxTiltLevel: 60
        },
        effectiveness: {
          successRate: 70,
          userSatisfaction: 68,
          adaptationHistory: []
        }
      },
      {
        id: 'emergency_timeout',
        name: 'Emergency Mental Timeout',
        type: 'immediate',
        timing: 'reactive',
        urgency: 'emergency',
        duration: 120000, // 2 minutes
        techniques: [
          {
            technique: 'time_out',
            description: 'Complete mental break from the game',
            instructions: [
              'Step away from the board if possible',
              'Take 5 deep cleansing breaths',
              'Remind yourself this is just a game',
              'Think of something that makes you happy',
              'Return only when feeling centered'
            ],
            duration: 120000,
            biometricFeedback: true
          }
        ],
        conditions: {
          minTiltLevel: 90
        },
        effectiveness: {
          successRate: 85,
          userSatisfaction: 60, // Lower satisfaction due to game disruption
          adaptationHistory: []
        }
      }
    ];

    interventions.forEach(intervention => {
      this.interventions.set(intervention.id, intervention);
    });
  }

  detectTiltTrigger(
    userId: string,
    biometricData: any,
    behavioralData: any,
    contextualData: any
  ): TiltTrigger | null {

    for (const trigger of this.triggers.values()) {
      if (this.evaluateTriggerCriteria(trigger, biometricData, behavioralData, contextualData)) {
        this.emit('tiltTriggerDetected', { userId, trigger });
        return trigger;
      }
    }

    return null;
  }

  private evaluateTriggerCriteria(
    trigger: TiltTrigger,
    biometricData: any,
    behavioralData: any,
    contextualData: any
  ): boolean {
    let score = 0;
    let maxScore = 0;

    if (trigger.detectionCriteria.biometric) {
      const bio = trigger.detectionCriteria.biometric;
      maxScore += 3;

      if (bio.heartRateIncrease && biometricData.heartRateIncrease >= bio.heartRateIncrease) {
        score += 1;
      }
      if (bio.stressLevelThreshold && biometricData.stressLevel >= bio.stressLevelThreshold) {
        score += 1;
      }
      if (bio.movementAgitation && biometricData.movementAgitation >= bio.movementAgitation) {
        score += 1;
      }
    }

    if (trigger.detectionCriteria.behavioral) {
      const beh = trigger.detectionCriteria.behavioral;
      maxScore += 3;

      if (beh.moveTimeDeviation && Math.abs(behavioralData.moveTimeDeviation) >= Math.abs(beh.moveTimeDeviation)) {
        score += 1;
      }
      if (beh.moveQualityDrop && behavioralData.moveQualityDrop <= beh.moveQualityDrop) {
        score += 1;
      }
      if (beh.chatSentiment && behavioralData.chatSentiment <= beh.chatSentiment) {
        score += 1;
      }
    }

    if (trigger.detectionCriteria.contextual) {
      const ctx = trigger.detectionCriteria.contextual;
      maxScore += 3;

      if (ctx.gameImportance && contextualData.gameImportance >= ctx.gameImportance) {
        score += 1;
      }
      if (ctx.ratingDifference && Math.abs(contextualData.ratingDifference) >= Math.abs(ctx.ratingDifference)) {
        score += 1;
      }
      if (ctx.materialDeficit && contextualData.materialBalance <= (ctx.materialDeficit * -1)) {
        score += 1;
      }
    }

    return maxScore > 0 && (score / maxScore) >= 0.6; // 60% of criteria met
  }

  async executeIntervention(
    userId: string,
    triggerId: string,
    currentTiltLevel: number,
    gameContext: any
  ): Promise<TiltIntervention | null> {

    const trigger = this.triggers.get(triggerId);
    if (!trigger) return null;

    const suitableIntervention = this.selectOptimalIntervention(
      userId,
      trigger.interventions,
      currentTiltLevel,
      gameContext
    );

    if (!suitableIntervention) return null;

    this.activeInterventions.set(userId, {
      interventionId: suitableIntervention.id,
      startTime: Date.now()
    });

    this.emit('interventionStarted', {
      userId,
      intervention: suitableIntervention,
      triggerId,
      tiltLevel: currentTiltLevel
    });

    // Auto-complete intervention after duration
    setTimeout(() => {
      this.completeIntervention(userId, suitableIntervention.id);
    }, suitableIntervention.duration);

    return suitableIntervention;
  }

  private selectOptimalIntervention(
    userId: string,
    interventionIds: string[],
    currentTiltLevel: number,
    gameContext: any
  ): TiltIntervention | null {

    const candidates = interventionIds
      .map(id => this.interventions.get(id))
      .filter(intervention => intervention && this.isInterventionSuitable(intervention, currentTiltLevel, gameContext))
      .sort((a, b) => this.scoreIntervention(b!, userId, gameContext) - this.scoreIntervention(a!, userId, gameContext));

    return candidates.length > 0 ? candidates[0]! : null;
  }

  private isInterventionSuitable(
    intervention: TiltIntervention,
    currentTiltLevel: number,
    gameContext: any
  ): boolean {

    if (currentTiltLevel < intervention.conditions.minTiltLevel) return false;
    if (intervention.conditions.maxTiltLevel && currentTiltLevel > intervention.conditions.maxTiltLevel) return false;

    if (intervention.conditions.gamePhase) {
      if (!intervention.conditions.gamePhase.includes(gameContext.gamePhase)) return false;
    }

    if (intervention.conditions.timeRemaining) {
      if (gameContext.timeRemaining > intervention.conditions.timeRemaining) return false;
    }

    return true;
  }

  private scoreIntervention(
    intervention: TiltIntervention,
    userId: string,
    gameContext: any
  ): number {

    let score = intervention.effectiveness.successRate;

    // Boost score for user satisfaction
    score += intervention.effectiveness.userSatisfaction * 0.5;

    // Consider recent adaptation history
    const recentHistory = intervention.effectiveness.adaptationHistory.slice(-5);
    const recentSuccessRate = recentHistory.length > 0 ?
      (recentHistory.filter(h => h.result === 'success').length / recentHistory.length) * 100 : 50;

    score = (score + recentSuccessRate) / 2;

    // Urgency matching
    const urgencyScores = { low: 1, medium: 2, high: 3, emergency: 4 };
    const contextUrgency = gameContext.timeRemaining < 60000 ? 'high' :
                          gameContext.tiltLevel > 80 ? 'high' : 'medium';

    if (intervention.urgency === contextUrgency) {
      score += 10;
    }

    return score;
  }

  completeIntervention(userId: string, interventionId: string, outcome?: {
    effectivenessRating: number;
    recoveryTime: number;
    playerFeedback?: string;
  }): void {

    const activeIntervention = this.activeInterventions.get(userId);
    if (!activeIntervention || activeIntervention.interventionId !== interventionId) return;

    const intervention = this.interventions.get(interventionId);
    if (!intervention) return;

    this.activeInterventions.delete(userId);

    if (outcome) {
      // Update intervention effectiveness based on outcome
      const result: 'success' | 'partial' | 'failure' =
        outcome.effectivenessRating >= 70 ? 'success' :
        outcome.effectivenessRating >= 40 ? 'partial' : 'failure';

      intervention.effectiveness.adaptationHistory.push({
        timestamp: Date.now(),
        result
      });

      // Update running averages
      const alpha = 0.1; // Learning rate
      if (result === 'success') {
        intervention.effectiveness.successRate = Math.min(100,
          intervention.effectiveness.successRate + alpha * (100 - intervention.effectiveness.successRate)
        );
      } else if (result === 'failure') {
        intervention.effectiveness.successRate = Math.max(0,
          intervention.effectiveness.successRate - alpha * intervention.effectiveness.successRate
        );
      }
    }

    this.emit('interventionCompleted', {
      userId,
      interventionId,
      outcome,
      duration: Date.now() - activeIntervention.startTime
    });
  }

  recordTiltIncident(
    userId: string,
    trigger: TiltTrigger,
    severity: number,
    context: any,
    intervention?: TiltIntervention,
    outcome?: any
  ): TiltIncident {

    const incident: TiltIncident = {
      id: `incident_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      userId,
      timestamp: Date.now(),
      trigger,
      severity,
      context,
      interventionUsed: intervention,
      outcome: outcome || {
        recoveryTime: 0,
        effectivenessRating: 0
      },
      lessons: {
        whatWorked: [],
        whatDidntWork: [],
        recommendations: []
      }
    };

    this.incidents.push(incident);

    // Limit incident history
    if (this.incidents.length > this.maxIncidentHistory) {
      this.incidents.shift();
    }

    // Analyze incident for learning
    this.analyzeIncidentForLearning(incident);

    this.emit('tiltIncidentRecorded', incident);
    return incident;
  }

  private analyzeIncidentForLearning(incident: TiltIncident): void {
    const userId = incident.userId;
    const userIncidents = this.incidents.filter(i => i.userId === userId);

    // Pattern analysis
    const recentIncidents = userIncidents.slice(-10);
    const commonTriggers = this.findCommonTriggers(recentIncidents);

    // Effectiveness analysis
    if (incident.interventionUsed && incident.outcome.effectivenessRating > 0) {
      if (incident.outcome.effectivenessRating >= 70) {
        incident.lessons.whatWorked.push(`${incident.interventionUsed.name} was effective`);
      } else if (incident.outcome.effectivenessRating < 40) {
        incident.lessons.whatDidntWork.push(`${incident.interventionUsed.name} was not effective for this trigger`);
      }
    }

    // Recommendations based on patterns
    if (commonTriggers.length > 0) {
      incident.lessons.recommendations.push(
        `Focus on preventing ${commonTriggers[0].type} triggers through targeted training`
      );
    }

    if (incident.outcome.recoveryTime > 300000) { // More than 5 minutes
      incident.lessons.recommendations.push(
        'Consider more intensive intervention techniques for faster recovery'
      );
    }
  }

  private findCommonTriggers(incidents: TiltIncident[]): TiltTrigger[] {
    const triggerCounts = new Map<string, { trigger: TiltTrigger; count: number }>();

    incidents.forEach(incident => {
      const key = incident.trigger.id;
      const existing = triggerCounts.get(key);
      if (existing) {
        existing.count++;
      } else {
        triggerCounts.set(key, { trigger: incident.trigger, count: 1 });
      }
    });

    return Array.from(triggerCounts.values())
      .sort((a, b) => b.count - a.count)
      .map(item => item.trigger);
  }

  generatePersonalizedRecoveryPlan(userId: string): TiltRecoveryPlan {
    const userIncidents = this.incidents.filter(i => i.userId === userId);
    const commonTriggers = this.findCommonTriggers(userIncidents);

    const effectiveInterventions = userIncidents
      .filter(i => i.interventionUsed && i.outcome.effectivenessRating >= 60)
      .map(i => i.interventionUsed!)
      .reduce((acc, intervention) => {
        const existing = acc.find(item => item.id === intervention.id);
        if (existing) {
          existing.count++;
        } else {
          acc.push({ ...intervention, count: 1 });
        }
        return acc;
      }, [] as any[])
      .sort((a, b) => b.count - a.count);

    const recoveryPlan: TiltRecoveryPlan = {
      userId,
      triggerId: commonTriggers.length > 0 ? commonTriggers[0].id : 'general',
      interventionSequence: effectiveInterventions.slice(0, 3),
      contingencyPlans: [
        {
          if: 'first_intervention_ineffective',
          then: effectiveInterventions.slice(1, 3)
        },
        {
          if: 'tilt_level_critical',
          then: [this.interventions.get('emergency_timeout')!].filter(Boolean)
        }
      ],
      personalizedFactors: {
        preferredTechniques: this.extractPreferredTechniques(userIncidents),
        avoidedTechniques: this.extractAvoidedTechniques(userIncidents),
        timeConstraints: this.calculateAverageTimeAvailable(userIncidents),
        privacyLevel: 'private' // Default, can be customized
      }
    };

    this.recoveryPlans.set(userId, recoveryPlan);
    this.emit('recoveryPlanGenerated', recoveryPlan);

    return recoveryPlan;
  }

  private extractPreferredTechniques(incidents: TiltIncident[]): string[] {
    const techniqueEffectiveness = new Map<string, { total: number; count: number }>();

    incidents.forEach(incident => {
      if (incident.interventionUsed) {
        incident.interventionUsed.techniques.forEach(technique => {
          const key = technique.technique;
          const effectiveness = incident.outcome.effectivenessRating;
          const existing = techniqueEffectiveness.get(key);

          if (existing) {
            existing.total += effectiveness;
            existing.count++;
          } else {
            techniqueEffectiveness.set(key, { total: effectiveness, count: 1 });
          }
        });
      }
    });

    return Array.from(techniqueEffectiveness.entries())
      .map(([technique, data]) => ({ technique, avg: data.total / data.count }))
      .filter(item => item.avg >= 60)
      .sort((a, b) => b.avg - a.avg)
      .map(item => item.technique)
      .slice(0, 3);
  }

  private extractAvoidedTechniques(incidents: TiltIncident[]): string[] {
    const techniqueEffectiveness = new Map<string, { total: number; count: number }>();

    incidents.forEach(incident => {
      if (incident.interventionUsed) {
        incident.interventionUsed.techniques.forEach(technique => {
          const key = technique.technique;
          const effectiveness = incident.outcome.effectivenessRating;
          const existing = techniqueEffectiveness.get(key);

          if (existing) {
            existing.total += effectiveness;
            existing.count++;
          } else {
            techniqueEffectiveness.set(key, { total: effectiveness, count: 1 });
          }
        });
      }
    });

    return Array.from(techniqueEffectiveness.entries())
      .map(([technique, data]) => ({ technique, avg: data.total / data.count }))
      .filter(item => item.avg < 30)
      .map(item => item.technique);
  }

  private calculateAverageTimeAvailable(incidents: TiltIncident[]): number {
    const timesAvailable = incidents
      .map(i => i.context.timeRemaining)
      .filter(t => t > 0);

    return timesAvailable.length > 0 ?
      timesAvailable.reduce((sum, time) => sum + time, 0) / timesAvailable.length :
      300000; // Default 5 minutes
  }

  getTiltIncidentHistory(userId: string, limit = 20): TiltIncident[] {
    return this.incidents
      .filter(incident => incident.userId === userId)
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, limit);
  }

  getRecoveryPlan(userId: string): TiltRecoveryPlan | null {
    return this.recoveryPlans.get(userId) || null;
  }

  getAllTriggers(): TiltTrigger[] {
    return Array.from(this.triggers.values());
  }

  getAllInterventions(): TiltIntervention[] {
    return Array.from(this.interventions.values());
  }

  getActiveIntervention(userId: string): { intervention: TiltIntervention; startTime: number } | null {
    const active = this.activeInterventions.get(userId);
    if (!active) return null;

    const intervention = this.interventions.get(active.interventionId);
    return intervention ? { intervention, startTime: active.startTime } : null;
  }

  updateInterventionEffectiveness(interventionId: string, outcome: {
    result: 'success' | 'partial' | 'failure';
    userFeedback?: string;
  }): void {
    const intervention = this.interventions.get(interventionId);
    if (!intervention) return;

    intervention.effectiveness.adaptationHistory.push({
      timestamp: Date.now(),
      result: outcome.result
    });

    // Adaptive learning
    const alpha = 0.05;
    if (outcome.result === 'success') {
      intervention.effectiveness.successRate = Math.min(100,
        intervention.effectiveness.successRate + alpha * (100 - intervention.effectiveness.successRate)
      );
    } else if (outcome.result === 'failure') {
      intervention.effectiveness.successRate = Math.max(0,
        intervention.effectiveness.successRate - alpha * intervention.effectiveness.successRate
      );
    }

    this.emit('interventionUpdated', { interventionId, outcome });
  }
}