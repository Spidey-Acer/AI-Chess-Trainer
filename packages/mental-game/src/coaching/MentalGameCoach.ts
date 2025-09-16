/**
 * Adaptive AI Mental Game Coach
 *
 * Provides personalized psychological coaching based on player's emotional state,
 * tilt levels, and performance patterns. Uses advanced NLP and psychology principles.
 */

import { EmotionalState, EmotionalPattern } from '../emotional-monitoring/EmotionalStateMonitor';
import { TiltState, TiltIntervention } from '../tilt-detector/TiltDetectionEngine';

export interface CoachingPersonality {
  empathy: number;          // 0-100 how empathetic the coach is
  directness: number;       // 0-100 how direct vs subtle
  encouragement: number;    // 0-100 how encouraging vs tough love
  technicality: number;     // 0-100 focus on technical vs mental aspects
  humor: number;            // 0-100 use of humor and lightness
}

export interface CoachingContext {
  playerProfile: {
    age: number;
    experienceLevel: 'beginner' | 'intermediate' | 'advanced' | 'expert';
    personalityType: 'analytical' | 'intuitive' | 'competitive' | 'social';
    learningStyle: 'visual' | 'auditory' | 'kinesthetic' | 'reading';
    mentalGameStrengths: string[];
    mentalGameWeaknesses: string[];
  };

  currentSession: {
    gameImportance: number;
    timeOfDay: number;        // 0-23 hours
    sessionLength: number;    // minutes
    energyLevel: number;      // 0-100
    recentPerformance: number; // 0-100
  };

  relationshipHistory: {
    sessionsWithCoach: number;
    trustLevel: number;       // 0-100
    preferredInterventions: string[];
    effectiveStrategies: string[];
    communicationPreferences: {
      tone: 'formal' | 'casual' | 'friendly' | 'professional';
      length: 'brief' | 'moderate' | 'detailed';
      timing: 'immediate' | 'delayed' | 'interval';
    };
  };
}

export interface CoachingIntervention {
  id: string;
  type: 'immediate' | 'contextual' | 'strategic' | 'educational';
  category: 'tilt_recovery' | 'confidence_building' | 'focus_enhancement' | 'pressure_management' | 'resilience_training';

  content: {
    primary: string;          // Main coaching message
    elaboration?: string;     // Additional explanation if needed
    techniques?: string[];    // Specific techniques to try
    affirmations?: string[];  // Positive reinforcement phrases
  };

  delivery: {
    urgency: 'low' | 'medium' | 'high' | 'critical';
    timing: 'immediate' | 'between_moves' | 'end_of_game' | 'post_session';
    modality: 'text' | 'voice' | 'visual' | 'multi_modal';
    tone: 'supportive' | 'motivational' | 'instructional' | 'calming' | 'energizing';
  };

  personalization: {
    personalityMatch: number; // 0-100 how well this matches player's personality
    contextRelevance: number; // 0-100 how relevant to current situation
    historicalEffectiveness: number; // 0-100 how effective this has been for player
  };

  expectedOutcome: {
    immediateEffect: string[];
    longTermBenefit: string[];
    successMetrics: string[];
  };

  followUp?: {
    checkInTime: number;      // minutes after intervention
    expectedResponse: string[];
    alternativeActions: string[];
  };
}

export class MentalGameCoach {
  private coachingPersonality: CoachingPersonality;
  private playerContexts: Map<string, CoachingContext> = new Map();
  private interventionHistory: Map<string, CoachingIntervention[]> = new Map();
  private effectivenessData: Map<string, Map<string, number>> = new Map();

  // Pre-defined coaching strategies based on sports psychology research
  private readonly COACHING_STRATEGIES = {
    TILT_RECOVERY: {
      frustration: [
        'breathing_reset',
        'reframe_perspective',
        'focus_redirect',
        'acceptance_practice',
        'energy_channel'
      ],
      anxiety: [
        'progressive_relaxation',
        'confidence_anchoring',
        'process_focus',
        'positive_self_talk',
        'grounding_technique'
      ],
      overconfidence: [
        'humility_reminder',
        'process_emphasis',
        'respect_opponent',
        'caution_balance',
        'preparation_focus'
      ]
    },

    CONFIDENCE_BUILDING: [
      'strength_recognition',
      'past_success_recall',
      'progress_acknowledgment',
      'capability_affirmation',
      'achievement_visualization'
    ],

    FOCUS_ENHANCEMENT: [
      'attention_narrowing',
      'mindfulness_moment',
      'priority_clarification',
      'distraction_elimination',
      'flow_state_induction'
    ],

    PRESSURE_MANAGEMENT: [
      'pressure_reframing',
      'routine_establishment',
      'expectation_management',
      'process_orientation',
      'courage_building'
    ]
  };

  constructor(personality: Partial<CoachingPersonality> = {}) {
    this.coachingPersonality = {
      empathy: 75,
      directness: 60,
      encouragement: 80,
      technicality: 40,
      humor: 50,
      ...personality
    };
  }

  /**
   * Generate adaptive coaching intervention based on current state
   */
  generateCoachingIntervention(
    userId: string,
    emotionalState: EmotionalState,
    tiltState: TiltState,
    gameContext?: {
      position: string;
      moveQuality: number;
      timeRemaining: number;
      criticalMoment: boolean;
    }
  ): CoachingIntervention | null {

    const context = this.getPlayerContext(userId);
    const urgency = this.assessInterventionUrgency(emotionalState, tiltState, gameContext);

    if (urgency === 'none') {
      return null; // No intervention needed
    }

    // Select appropriate intervention strategy
    const strategy = this.selectOptimalStrategy(emotionalState, tiltState, context, gameContext);

    // Generate personalized content
    const content = this.generatePersonalizedContent(strategy, emotionalState, tiltState, context);

    // Determine delivery approach
    const delivery = this.determineDeliveryApproach(urgency, context, gameContext);

    // Calculate personalization metrics
    const personalization = this.calculatePersonalizationMetrics(strategy, context);

    // Create intervention
    const intervention: CoachingIntervention = {
      id: `intervention_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      type: this.categorizeInterventionType(urgency, strategy),
      category: this.categorizeInterventionCategory(tiltState, emotionalState),
      content,
      delivery,
      personalization,
      expectedOutcome: this.predictOutcome(strategy, emotionalState, tiltState),
      followUp: this.planFollowUp(strategy, urgency),
    };

    // Store intervention for learning
    this.recordIntervention(userId, intervention);

    return intervention;
  }

  /**
   * Assess urgency of intervention needed
   */
  private assessInterventionUrgency(
    emotional: EmotionalState,
    tilt: TiltState,
    gameContext?: any
  ): 'none' | 'low' | 'medium' | 'high' | 'critical' {

    // Critical - immediate intervention required
    if (tilt.level > 80 || emotional.frustration > 85 || emotional.anxiety > 90) {
      return 'critical';
    }

    // High - intervention strongly recommended
    if (tilt.level > 60 || emotional.frustration > 70 || emotional.resignation > 70) {
      return 'high';
    }

    // Medium - intervention would be beneficial
    if (tilt.level > 40 || emotional.anxiety > 60 || emotional.focus < 40) {
      return 'medium';
    }

    // Low - gentle guidance available
    if (emotional.confidence < 40 || emotional.flow < 30) {
      return 'low';
    }

    return 'none';
  }

  /**
   * Select optimal coaching strategy based on multiple factors
   */
  private selectOptimalStrategy(
    emotional: EmotionalState,
    tilt: TiltState,
    context: CoachingContext,
    gameContext?: any
  ): string {

    // Primary strategy based on dominant emotional state
    let primaryStrategy: string;

    if (tilt.level > 50) {
      // Tilt recovery is priority
      if (tilt.type === 'frustration') {
        primaryStrategy = this.selectFromStrategies(this.COACHING_STRATEGIES.TILT_RECOVERY.frustration, context);
      } else if (tilt.type === 'anxiety') {
        primaryStrategy = this.selectFromStrategies(this.COACHING_STRATEGIES.TILT_RECOVERY.anxiety, context);
      } else if (tilt.type === 'overconfidence') {
        primaryStrategy = this.selectFromStrategies(this.COACHING_STRATEGIES.TILT_RECOVERY.overconfidence, context);
      } else {
        primaryStrategy = 'general_reset';
      }
    } else if (emotional.confidence < 40) {
      primaryStrategy = this.selectFromStrategies(this.COACHING_STRATEGIES.CONFIDENCE_BUILDING, context);
    } else if (emotional.focus < 40) {
      primaryStrategy = this.selectFromStrategies(this.COACHING_STRATEGIES.FOCUS_ENHANCEMENT, context);
    } else if (gameContext?.criticalMoment) {
      primaryStrategy = this.selectFromStrategies(this.COACHING_STRATEGIES.PRESSURE_MANAGEMENT, context);
    } else {
      primaryStrategy = 'positive_reinforcement';
    }

    return primaryStrategy;
  }

  /**
   * Select strategy from list based on context and effectiveness
   */
  private selectFromStrategies(strategies: string[], context: CoachingContext): string {
    // Weight strategies by historical effectiveness
    const effectiveness = this.effectivenessData.get('global') || new Map();

    const weightedStrategies = strategies.map(strategy => ({
      strategy,
      weight: (effectiveness.get(strategy) || 0.5) + Math.random() * 0.1 // Add small random factor
    }));

    // Sort by weight and return top strategy
    weightedStrategies.sort((a, b) => b.weight - a.weight);
    return weightedStrategies[0].strategy;
  }

  /**
   * Generate personalized coaching content
   */
  private generatePersonalizedContent(
    strategy: string,
    emotional: EmotionalState,
    tilt: TiltState,
    context: CoachingContext
  ): CoachingIntervention['content'] {

    const playerName = context.playerProfile ? 'champion' : 'friend'; // Would use actual name
    const personality = this.coachingPersonality;

    // Base content library (would be much larger in production)
    const contentLibrary = this.getContentLibrary();
    const baseContent = contentLibrary[strategy] || contentLibrary['default'];

    // Personalize based on coaching personality
    let primary = baseContent.primary;
    let elaboration = baseContent.elaboration;

    // Adjust tone based on personality
    if (personality.empathy > 70) {
      primary = `I understand this is challenging, ${playerName}. ${primary}`;
    }

    if (personality.encouragement > 70 && emotional.confidence < 50) {
      primary += ' You have the skills to handle this - trust yourself.';
    }

    if (personality.directness > 70 && tilt.level > 60) {
      primary = primary.replace('might want to', 'need to').replace('consider', 'should');
    }

    if (personality.humor > 60 && tilt.level < 40 && emotional.frustration < 50) {
      primary += ' Remember, even Kasparov had his off days! 😊';
    }

    // Add context-specific elements
    if (context.currentSession.energyLevel < 40) {
      elaboration += ' Since your energy seems low, this might be especially important.';
    }

    return {
      primary,
      elaboration,
      techniques: baseContent.techniques,
      affirmations: this.generatePersonalizedAffirmations(emotional, context),
    };
  }

  /**
   * Generate personalized affirmations
   */
  private generatePersonalizedAffirmations(emotional: EmotionalState, context: CoachingContext): string[] {
    const affirmations: string[] = [];

    if (emotional.confidence < 50) {
      affirmations.push('I have prepared well and I am ready for this challenge');
      affirmations.push('Every move is an opportunity to demonstrate my skills');
    }

    if (emotional.anxiety > 60) {
      affirmations.push('I am calm, focused, and in control');
      affirmations.push('I breathe deeply and trust my preparation');
    }

    if (emotional.focus < 50) {
      affirmations.push('I am fully present and engaged with this position');
      affirmations.push('My mind is clear and sharp');
    }

    // Add experience-level appropriate affirmations
    if (context.playerProfile.experienceLevel === 'beginner') {
      affirmations.push('I am learning and growing with every game');
    } else if (context.playerProfile.experienceLevel === 'expert') {
      affirmations.push('I trust my deep understanding of chess');
    }

    return affirmations;
  }

  /**
   * Determine how intervention should be delivered
   */
  private determineDeliveryApproach(
    urgency: string,
    context: CoachingContext,
    gameContext?: any
  ): CoachingIntervention['delivery'] {

    let timing: CoachingIntervention['delivery']['timing'] = 'between_moves';
    let modality: CoachingIntervention['delivery']['modality'] = 'text';
    let tone: CoachingIntervention['delivery']['tone'] = 'supportive';

    // Adjust based on urgency
    if (urgency === 'critical') {
      timing = 'immediate';
      modality = 'multi_modal'; // Use all available channels
      tone = 'calming';
    } else if (urgency === 'high') {
      timing = 'immediate';
      modality = context.relationshipHistory.communicationPreferences.tone === 'casual' ? 'voice' : 'text';
      tone = 'motivational';
    }

    // Adjust based on game context
    if (gameContext?.timeRemaining < 60000) { // Less than 1 minute
      timing = 'immediate';
      modality = 'visual'; // Quick visual cue
    }

    // Adjust based on player preferences
    if (context.relationshipHistory.communicationPreferences.length === 'brief') {
      // Keep it concise
    }

    return {
      urgency: urgency as CoachingIntervention['delivery']['urgency'],
      timing,
      modality,
      tone,
    };
  }

  /**
   * Calculate how well intervention matches player
   */
  private calculatePersonalizationMetrics(strategy: string, context: CoachingContext): CoachingIntervention['personalization'] {
    // Calculate personality match
    const personalityMatch = this.calculatePersonalityMatch(strategy, context);

    // Calculate context relevance
    const contextRelevance = this.calculateContextRelevance(strategy, context);

    // Get historical effectiveness
    const userEffectiveness = this.effectivenessData.get(context.playerProfile?.personalityType || 'default');
    const historicalEffectiveness = userEffectiveness?.get(strategy) || 50;

    return {
      personalityMatch,
      contextRelevance,
      historicalEffectiveness,
    };
  }

  /**
   * Predict expected outcome of intervention
   */
  private predictOutcome(strategy: string, emotional: EmotionalState, tilt: TiltState): CoachingIntervention['expectedOutcome'] {
    // This would use ML models in production
    const outcomes = {
      immediateEffect: [] as string[],
      longTermBenefit: [] as string[],
      successMetrics: [] as string[],
    };

    // Strategy-specific predictions
    if (strategy.includes('breathing')) {
      outcomes.immediateEffect.push('Reduced anxiety within 2 minutes');
      outcomes.successMetrics.push('Heart rate decrease of 5-10 BPM');
    }

    if (strategy.includes('confidence')) {
      outcomes.immediateEffect.push('Improved self-assessment');
      outcomes.longTermBenefit.push('More decisive play');
      outcomes.successMetrics.push('Confidence score increase of 10+ points');
    }

    if (strategy.includes('focus')) {
      outcomes.immediateEffect.push('Enhanced attention to position');
      outcomes.successMetrics.push('Reduction in move time variance');
    }

    return outcomes;
  }

  /**
   * Plan follow-up actions
   */
  private planFollowUp(strategy: string, urgency: string): CoachingIntervention['followUp'] | undefined {
    if (urgency === 'critical' || urgency === 'high') {
      return {
        checkInTime: urgency === 'critical' ? 2 : 5, // minutes
        expectedResponse: ['Feeling calmer', 'More focused', 'Ready to continue'],
        alternativeActions: ['Extended break recommendation', 'Alternative technique suggestion'],
      };
    }

    return undefined;
  }

  // Helper methods
  private getPlayerContext(userId: string): CoachingContext {
    if (!this.playerContexts.has(userId)) {
      // Create default context
      this.playerContexts.set(userId, {
        playerProfile: {
          age: 25,
          experienceLevel: 'intermediate',
          personalityType: 'analytical',
          learningStyle: 'visual',
          mentalGameStrengths: [],
          mentalGameWeaknesses: [],
        },
        currentSession: {
          gameImportance: 50,
          timeOfDay: 14,
          sessionLength: 60,
          energyLevel: 70,
          recentPerformance: 65,
        },
        relationshipHistory: {
          sessionsWithCoach: 0,
          trustLevel: 50,
          preferredInterventions: [],
          effectiveStrategies: [],
          communicationPreferences: {
            tone: 'friendly',
            length: 'moderate',
            timing: 'immediate',
          },
        },
      });
    }

    return this.playerContexts.get(userId)!;
  }

  private getContentLibrary(): Record<string, any> {
    return {
      breathing_reset: {
        primary: "Let's take a moment to reset with some deep breathing.",
        elaboration: "Breathe in for 4 counts, hold for 4, then out for 4. This activates your parasympathetic nervous system and helps restore calm focus.",
        techniques: ["4-7-8 breathing", "Box breathing", "Belly breathing"],
      },
      reframe_perspective: {
        primary: "This frustration shows how much you care about improving.",
        elaboration: "Channel that competitive energy into careful analysis rather than quick reactions. What would you advise a student in this position?",
        techniques: ["Third-person advice", "Learning opportunity focus", "Growth mindset activation"],
      },
      confidence_anchoring: {
        primary: "Remember your recent successes and the skills that got you here.",
        elaboration: "Think of a recent game where you played well under pressure. You have those same abilities right now.",
        techniques: ["Success visualization", "Skill inventory", "Past performance review"],
      },
      default: {
        primary: "Take a moment to center yourself and trust your preparation.",
        elaboration: "You have the knowledge and skills needed for this position.",
        techniques: ["Centering breath", "Confidence affirmation"],
      },
    };
  }

  private recordIntervention(userId: string, intervention: CoachingIntervention): void {
    const history = this.interventionHistory.get(userId) || [];
    history.push(intervention);

    // Limit history size
    if (history.length > 100) {
      history.shift();
    }

    this.interventionHistory.set(userId, history);
  }

  private categorizeInterventionType(urgency: string, strategy: string): CoachingIntervention['type'] {
    if (urgency === 'critical' || urgency === 'high') return 'immediate';
    if (strategy.includes('education') || strategy.includes('learning')) return 'educational';
    if (strategy.includes('long_term') || strategy.includes('skill')) return 'strategic';
    return 'contextual';
  }

  private categorizeInterventionCategory(tilt: TiltState, emotional: EmotionalState): CoachingIntervention['category'] {
    if (tilt.level > 50) return 'tilt_recovery';
    if (emotional.confidence < 40) return 'confidence_building';
    if (emotional.focus < 40) return 'focus_enhancement';
    if (emotional.anxiety > 60) return 'pressure_management';
    return 'resilience_training';
  }

  private calculatePersonalityMatch(strategy: string, context: CoachingContext): number {
    // Simplified personality matching
    const personality = context.playerProfile.personalityType;

    if (personality === 'analytical' && strategy.includes('logic')) return 90;
    if (personality === 'intuitive' && strategy.includes('feel')) return 85;
    if (personality === 'competitive' && strategy.includes('win')) return 80;

    return 70; // Default decent match
  }

  private calculateContextRelevance(strategy: string, context: CoachingContext): number {
    let relevance = 70; // Base relevance

    // Adjust for energy level
    if (context.currentSession.energyLevel < 40 && strategy.includes('energy')) {
      relevance += 20;
    }

    // Adjust for experience level
    if (context.playerProfile.experienceLevel === 'beginner' && strategy.includes('simple')) {
      relevance += 15;
    }

    return Math.min(100, relevance);
  }

  /**
   * Update coaching effectiveness based on player response
   */
  updateEffectiveness(
    userId: string,
    interventionId: string,
    effectiveness: number,
    playerFeedback?: string
  ): void {
    // Find the intervention
    const history = this.interventionHistory.get(userId) || [];
    const intervention = history.find(i => i.id === interventionId);

    if (intervention) {
      // Update effectiveness data
      const context = this.getPlayerContext(userId);
      const playerType = context.playerProfile.personalityType;

      if (!this.effectivenessData.has(playerType)) {
        this.effectivenessData.set(playerType, new Map());
      }

      const typeData = this.effectivenessData.get(playerType)!;
      const currentEffectiveness = typeData.get(intervention.category) || 0.5;

      // Update with exponential moving average
      const alpha = 0.3;
      const newEffectiveness = alpha * (effectiveness / 100) + (1 - alpha) * currentEffectiveness;
      typeData.set(intervention.category, newEffectiveness);

      // Update global effectiveness
      if (!this.effectivenessData.has('global')) {
        this.effectivenessData.set('global', new Map());
      }

      const globalData = this.effectivenessData.get('global')!;
      const globalEffectiveness = globalData.get(intervention.category) || 0.5;
      const newGlobalEffectiveness = alpha * (effectiveness / 100) + (1 - alpha) * globalEffectiveness;
      globalData.set(intervention.category, newGlobalEffectiveness);

      console.log(`Updated effectiveness for ${intervention.category}: ${newEffectiveness * 100}%`);
    }
  }

  /**
   * Get coaching analytics for a player
   */
  getCoachingAnalytics(userId: string): {
    totalInterventions: number;
    averageEffectiveness: number;
    mostEffectiveStrategies: string[];
    improvementTrend: number;
  } {
    const history = this.interventionHistory.get(userId) || [];
    const context = this.getPlayerContext(userId);

    const effectiveness = this.effectivenessData.get(context.playerProfile.personalityType);
    const strategies = Array.from(effectiveness?.entries() || [])
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([strategy]) => strategy);

    const avgEffectiveness = Array.from(effectiveness?.values() || [])
      .reduce((sum, eff) => sum + eff, 0) / (effectiveness?.size || 1) * 100;

    return {
      totalInterventions: history.length,
      averageEffectiveness: avgEffectiveness,
      mostEffectiveStrategies: strategies,
      improvementTrend: 5, // Placeholder - would calculate actual trend
    };
  }
}