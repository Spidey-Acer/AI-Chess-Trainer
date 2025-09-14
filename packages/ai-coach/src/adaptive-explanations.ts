import { ExplanationRequest, CoachingContext } from './claude-client';
import { ChessMove, ChessPosition, Opening } from '@chessmind/chess-engine';

export interface AdaptationConfig {
  enableRatingBasedAdaptation: boolean;
  enableProgressTracking: boolean;
  enableDifficultyAdjustment: boolean;
  enablePersonalizedVocabulary: boolean;
  ratingThresholds: {
    beginner: { min: 0; max: 1200 };
    intermediate: { min: 1200; max: 1600 };
    advanced: { min: 1600; max: 2000 };
    expert: { min: 2000; max: 3000 };
  };
  adaptationFactors: {
    vocabularyComplexity: number;
    variationDepth: number;
    conceptualDepth: number;
    exampleCount: number;
  };
}

export interface UserProfile {
  rating: number;
  level: 'beginner' | 'intermediate' | 'advanced' | 'expert';
  strengthAreas: string[];
  weaknessAreas: string[];
  learningStyle: 'visual' | 'analytical' | 'practical' | 'intuitive';
  experienceAreas: {
    openings: number;  // 0-10 scale
    middlegame: number;
    endgame: number;
    tactics: number;
    strategy: number;
  };
  recentPerformance: {
    accuracy: number;
    improvements: string[];
    struggles: string[];
  };
  preferredComplexity: 'simple' | 'moderate' | 'detailed' | 'comprehensive';
}

export interface AdaptedExplanation {
  originalRequest: ExplanationRequest;
  adaptedPrompt: string;
  adaptationApplied: string[];
  targetComplexity: number;
  estimatedComprehension: number;
  followUpSuggestions: string[];
  vocabularyLevel: 'basic' | 'intermediate' | 'advanced' | 'expert';
}

export class AdaptiveExplanationEngine {
  private userProfiles = new Map<string, UserProfile>();
  private adaptationHistory = new Map<string, AdaptedExplanation[]>();

  constructor(private config: AdaptationConfig) {}

  updateUserProfile(userId: string, profile: Partial<UserProfile>): void {
    const existing = this.userProfiles.get(userId) || this.createDefaultProfile(profile.rating || 1200);
    this.userProfiles.set(userId, { ...existing, ...profile });
  }

  adaptExplanation(
    userId: string,
    request: ExplanationRequest,
    basePrompt: string
  ): AdaptedExplanation {
    const userProfile = this.getUserProfile(userId, request.context);
    const adaptations: string[] = [];

    let adaptedPrompt = basePrompt;
    let targetComplexity = this.calculateTargetComplexity(userProfile, request);

    // Apply rating-based adaptation
    if (this.config.enableRatingBasedAdaptation) {
      const ratingAdaptation = this.applyRatingBasedAdaptation(adaptedPrompt, userProfile, request);
      adaptedPrompt = ratingAdaptation.prompt;
      adaptations.push(...ratingAdaptation.adaptations);
    }

    // Apply vocabulary adaptation
    if (this.config.enablePersonalizedVocabulary) {
      const vocabAdaptation = this.adaptVocabulary(adaptedPrompt, userProfile, request);
      adaptedPrompt = vocabAdaptation.prompt;
      adaptations.push(...vocabAdaptation.adaptations);
    }

    // Apply difficulty adjustment
    if (this.config.enableDifficultyAdjustment) {
      const difficultyAdaptation = this.adjustDifficulty(adaptedPrompt, userProfile, request, targetComplexity);
      adaptedPrompt = difficultyAdaptation.prompt;
      adaptations.push(...difficultyAdaptation.adaptations);
      targetComplexity = difficultyAdaptation.adjustedComplexity;
    }

    // Generate follow-up suggestions
    const followUpSuggestions = this.generateFollowUpSuggestions(userProfile, request);

    const adaptedExplanation: AdaptedExplanation = {
      originalRequest: request,
      adaptedPrompt,
      adaptationApplied: adaptations,
      targetComplexity,
      estimatedComprehension: this.estimateComprehension(userProfile, request, targetComplexity),
      followUpSuggestions,
      vocabularyLevel: this.determineVocabularyLevel(userProfile),
    };

    // Store adaptation history
    this.recordAdaptation(userId, adaptedExplanation);

    return adaptedExplanation;
  }

  private getUserProfile(userId: string, context: CoachingContext): UserProfile {
    let profile = this.userProfiles.get(userId);

    if (!profile) {
      profile = this.createDefaultProfile(context.userRating);
      this.userProfiles.set(userId, profile);
    }

    // Update profile with current context
    profile.rating = context.userRating;
    profile.level = this.determineLevel(context.userRating);

    return profile;
  }

  private createDefaultProfile(rating: number): UserProfile {
    return {
      rating,
      level: this.determineLevel(rating),
      strengthAreas: [],
      weaknessAreas: [],
      learningStyle: 'analytical',
      experienceAreas: {
        openings: 5,
        middlegame: 5,
        endgame: 5,
        tactics: 5,
        strategy: 5,
      },
      recentPerformance: {
        accuracy: 0.7,
        improvements: [],
        struggles: [],
      },
      preferredComplexity: this.getDefaultComplexity(rating),
    };
  }

  private determineLevel(rating: number): 'beginner' | 'intermediate' | 'advanced' | 'expert' {
    if (rating < 1200) return 'beginner';
    if (rating < 1600) return 'intermediate';
    if (rating < 2000) return 'advanced';
    return 'expert';
  }

  private getDefaultComplexity(rating: number): 'simple' | 'moderate' | 'detailed' | 'comprehensive' {
    if (rating < 1000) return 'simple';
    if (rating < 1400) return 'moderate';
    if (rating < 1800) return 'detailed';
    return 'comprehensive';
  }

  private calculateTargetComplexity(profile: UserProfile, request: ExplanationRequest): number {
    let baseComplexity = 0.5; // 0-1 scale

    // Rating influence
    baseComplexity = Math.min(1, profile.rating / 2400);

    // Request type influence
    const typeComplexity = {
      'move': 0.4,
      'position': 0.7,
      'opening': 0.6,
      'tactical': 0.8,
      'strategic': 0.9,
      'endgame': 0.7,
    };
    baseComplexity = (baseComplexity + typeComplexity[request.type]) / 2;

    // Experience area influence
    const relevantArea = this.mapRequestTypeToExperience(request.type);
    const experienceModifier = profile.experienceAreas[relevantArea] / 10;
    baseComplexity = (baseComplexity * 0.7) + (experienceModifier * 0.3);

    // Learning style influence
    if (profile.learningStyle === 'intuitive' && request.type === 'strategic') {
      baseComplexity += 0.1;
    } else if (profile.learningStyle === 'practical' && request.type === 'tactical') {
      baseComplexity += 0.1;
    }

    return Math.max(0.1, Math.min(1, baseComplexity));
  }

  private mapRequestTypeToExperience(type: ExplanationRequest['type']): keyof UserProfile['experienceAreas'] {
    switch (type) {
      case 'opening': return 'openings';
      case 'tactical': return 'tactics';
      case 'strategic': return 'strategy';
      case 'endgame': return 'endgame';
      case 'position':
      case 'move':
      default:
        return 'middlegame';
    }
  }

  private applyRatingBasedAdaptation(
    prompt: string,
    profile: UserProfile,
    request: ExplanationRequest
  ): { prompt: string; adaptations: string[] } {
    const adaptations: string[] = [];
    let adaptedPrompt = prompt;

    // Add rating-specific instructions
    const ratingInstructions = this.getRatingSpecificInstructions(profile.rating, request.type);
    if (ratingInstructions) {
      adaptedPrompt += `\n\nRATING-SPECIFIC GUIDANCE (${profile.rating} rating):\n${ratingInstructions}`;
      adaptations.push(`Added ${profile.level}-level guidance`);
    }

    // Adjust calculation depth based on rating
    if (profile.rating < 1400 && (request.type === 'tactical' || request.type === 'position')) {
      adaptedPrompt += `\n\nKeep calculations to 2-3 moves deep and explain each step clearly.`;
      adaptations.push('Limited calculation depth for accessibility');
    } else if (profile.rating > 1800) {
      adaptedPrompt += `\n\nInclude deeper variations (4-6 moves) and discuss alternative continuations.`;
      adaptations.push('Extended calculation depth for advanced player');
    }

    return { prompt: adaptedPrompt, adaptations };
  }

  private getRatingSpecificInstructions(rating: number, type: ExplanationRequest['type']): string {
    if (rating < 1200) {
      switch (type) {
        case 'move':
          return 'Focus on basic principles: development, safety, and simple tactics. Avoid complex analysis.';
        case 'position':
          return 'Evaluate using basic criteria: material, piece activity, and king safety. Keep it simple.';
        case 'opening':
          return 'Emphasize fundamental opening principles rather than specific theory or variations.';
        case 'tactical':
          return 'Break down the tactic step-by-step, explaining why each move is necessary.';
        default:
          return 'Use simple language and focus on fundamental chess concepts.';
      }
    } else if (rating < 1600) {
      switch (type) {
        case 'position':
          return 'Include pawn structure analysis and discuss typical plans for both sides.';
        case 'tactical':
          return 'Show the main variation and one alternative, explaining the key tactical motifs.';
        case 'strategic':
          return 'Connect strategic concepts to concrete plans and explain the reasoning behind them.';
        default:
          return 'Provide moderate detail with clear explanations of intermediate concepts.';
      }
    } else if (rating < 2000) {
      return 'Include detailed analysis, multiple variations, and discuss positional nuances. Reference master-level concepts when relevant.';
    } else {
      return 'Provide comprehensive analysis with deep variations, positional subtleties, and tournament-level insights.';
    }
  }

  private adaptVocabulary(
    prompt: string,
    profile: UserProfile,
    request: ExplanationRequest
  ): { prompt: string; adaptations: string[] } {
    const adaptations: string[] = [];
    let adaptedPrompt = prompt;

    const vocabularyLevel = this.determineVocabularyLevel(profile);

    // Add vocabulary instructions
    const vocabInstructions = this.getVocabularyInstructions(vocabularyLevel);
    adaptedPrompt += `\n\nVOCABULARY LEVEL: ${vocabInstructions}`;
    adaptations.push(`Adapted vocabulary for ${vocabularyLevel} level`);

    // Add terminology explanations for lower-rated players
    if (profile.rating < 1400) {
      adaptedPrompt += `\n\nIMPORTANT: Explain any advanced chess terminology when you use it.`;
      adaptations.push('Added terminology explanations');
    }

    return { prompt: adaptedPrompt, adaptations };
  }

  private determineVocabularyLevel(profile: UserProfile): 'basic' | 'intermediate' | 'advanced' | 'expert' {
    if (profile.rating < 1200) return 'basic';
    if (profile.rating < 1600) return 'intermediate';
    if (profile.rating < 2000) return 'advanced';
    return 'expert';
  }

  private getVocabularyInstructions(level: 'basic' | 'intermediate' | 'advanced' | 'expert'): string {
    switch (level) {
      case 'basic':
        return 'Use simple, clear language. Explain technical terms. Avoid chess jargon unless necessary.';
      case 'intermediate':
        return 'Use standard chess terminology but explain advanced concepts. Balance accessibility with accuracy.';
      case 'advanced':
        return 'Use precise chess vocabulary. Include technical terms with brief explanations when needed.';
      case 'expert':
        return 'Use advanced chess terminology and concepts. Assume familiarity with standard chess language.';
    }
  }

  private adjustDifficulty(
    prompt: string,
    profile: UserProfile,
    request: ExplanationRequest,
    targetComplexity: number
  ): { prompt: string; adaptations: string[]; adjustedComplexity: number } {
    const adaptations: string[] = [];
    let adaptedPrompt = prompt;
    let adjustedComplexity = targetComplexity;

    // Check if user has been struggling with similar concepts
    if (profile.recentPerformance.struggles.includes(request.type)) {
      adjustedComplexity *= 0.8; // Reduce complexity
      adaptedPrompt += `\n\nSIMPLIFIED APPROACH: Focus on the most important concepts and provide extra clarity.`;
      adaptations.push('Simplified due to recent struggles');
    }

    // Increase difficulty if user has been excelling
    if (profile.recentPerformance.improvements.includes(request.type)) {
      adjustedComplexity *= 1.2; // Increase complexity
      adaptedPrompt += `\n\nCHALLENGE MODE: Include additional insights and advanced concepts.`;
      adaptations.push('Enhanced complexity due to recent improvements');
    }

    // Adjust based on preferred complexity
    const complexityMultipliers = {
      'simple': 0.7,
      'moderate': 0.9,
      'detailed': 1.1,
      'comprehensive': 1.3,
    };

    const multiplier = complexityMultipliers[profile.preferredComplexity];
    adjustedComplexity *= multiplier;
    adaptations.push(`Applied ${profile.preferredComplexity} complexity preference`);

    // Ensure complexity stays within bounds
    adjustedComplexity = Math.max(0.1, Math.min(1, adjustedComplexity));

    return { prompt: adaptedPrompt, adaptations, adjustedComplexity };
  }

  private generateFollowUpSuggestions(profile: UserProfile, request: ExplanationRequest): string[] {
    const suggestions: string[] = [];

    // Based on weakness areas
    if (profile.weaknessAreas.includes('tactics') && request.type !== 'tactical') {
      suggestions.push('Practice tactical puzzles related to this position');
    }

    if (profile.weaknessAreas.includes('endgame') && request.context.gamePhase === 'middlegame') {
      suggestions.push('Study how this position might transition into the endgame');
    }

    // Based on learning style
    if (profile.learningStyle === 'visual') {
      suggestions.push('Try to visualize similar positions from different angles');
    } else if (profile.learningStyle === 'practical') {
      suggestions.push('Play out similar positions against an engine or friend');
    }

    // Based on experience areas (suggest areas with lower scores)
    const weakestArea = Object.entries(profile.experienceAreas)
      .sort(([,a], [,b]) => a - b)[0];

    if (weakestArea && weakestArea[1] < 6) {
      suggestions.push(`Focus on improving your ${weakestArea[0]} understanding`);
    }

    // Rating-specific suggestions
    if (profile.rating < 1400) {
      suggestions.push('Review basic tactical patterns daily');
      suggestions.push('Practice fundamental endgames');
    } else if (profile.rating < 1800) {
      suggestions.push('Study positional concepts and pawn structures');
      suggestions.push('Analyze master games in your favorite openings');
    } else {
      suggestions.push('Deepen your opening preparation');
      suggestions.push('Study complex strategic themes');
    }

    return suggestions.slice(0, 3); // Limit to 3 suggestions
  }

  private estimateComprehension(
    profile: UserProfile,
    request: ExplanationRequest,
    complexity: number
  ): number {
    let baseComprehension = 0.8; // Assume good baseline comprehension

    // Adjust based on rating relative to complexity
    const ratingFactor = Math.min(1, profile.rating / (complexity * 2400));
    baseComprehension *= ratingFactor;

    // Adjust based on experience in relevant area
    const relevantArea = this.mapRequestTypeToExperience(request.type);
    const experienceFactor = profile.experienceAreas[relevantArea] / 10;
    baseComprehension = (baseComprehension * 0.7) + (experienceFactor * 0.3);

    // Adjust based on recent performance
    if (profile.recentPerformance.struggles.includes(request.type)) {
      baseComprehension *= 0.8;
    } else if (profile.recentPerformance.improvements.includes(request.type)) {
      baseComprehension *= 1.1;
    }

    return Math.max(0.1, Math.min(1, baseComprehension));
  }

  private recordAdaptation(userId: string, adaptation: AdaptedExplanation): void {
    if (!this.adaptationHistory.has(userId)) {
      this.adaptationHistory.set(userId, []);
    }

    const history = this.adaptationHistory.get(userId)!;
    history.push(adaptation);

    // Keep only recent adaptations (last 50)
    if (history.length > 50) {
      history.splice(0, history.length - 50);
    }
  }

  getAdaptationHistory(userId: string): AdaptedExplanation[] {
    return this.adaptationHistory.get(userId) || [];
  }

  analyzeUserProgress(userId: string): {
    improvementTrends: string[];
    strugglingAreas: string[];
    recommendedFocus: string[];
    adaptationEffectiveness: number;
  } {
    const history = this.getAdaptationHistory(userId);
    const profile = this.userProfiles.get(userId);

    if (!profile || history.length === 0) {
      return {
        improvementTrends: [],
        strugglingAreas: [],
        recommendedFocus: [],
        adaptationEffectiveness: 0.5,
      };
    }

    // Analyze comprehension trends
    const recentComprehension = history.slice(-10).map(h => h.estimatedComprehension);
    const avgComprehension = recentComprehension.reduce((a, b) => a + b, 0) / recentComprehension.length;

    // Calculate improvement trends
    const improvementTrends: string[] = [];
    const strugglingAreas: string[] = [];

    // Group by request type and analyze trends
    const typeGroups = new Map<string, AdaptedExplanation[]>();
    history.forEach(adaptation => {
      const type = adaptation.originalRequest.type;
      if (!typeGroups.has(type)) {
        typeGroups.set(type, []);
      }
      typeGroups.get(type)!.push(adaptation);
    });

    typeGroups.forEach((adaptations, type) => {
      if (adaptations.length < 3) return; // Need enough data

      const recent = adaptations.slice(-3);
      const avgRecentComprehension = recent.reduce((sum, a) => sum + a.estimatedComprehension, 0) / recent.length;
      const older = adaptations.slice(-6, -3);

      if (older.length > 0) {
        const avgOlderComprehension = older.reduce((sum, a) => sum + a.estimatedComprehension, 0) / older.length;

        if (avgRecentComprehension > avgOlderComprehension + 0.1) {
          improvementTrends.push(type);
        } else if (avgRecentComprehension < avgOlderComprehension - 0.1) {
          strugglingAreas.push(type);
        }
      }
    });

    // Generate recommendations
    const recommendedFocus = [...strugglingAreas];
    if (recommendedFocus.length === 0 && improvementTrends.length > 0) {
      recommendedFocus.push('Continue building on recent improvements');
    }

    return {
      improvementTrends,
      strugglingAreas,
      recommendedFocus,
      adaptationEffectiveness: avgComprehension,
    };
  }

  updateConfiguation(newConfig: Partial<AdaptationConfig>): void {
    this.config = { ...this.config, ...newConfig };
  }

  getUserProfile(userId: string): UserProfile | undefined {
    return this.userProfiles.get(userId);
  }
}

export const getDefaultAdaptationConfig = (): AdaptationConfig => ({
  enableRatingBasedAdaptation: true,
  enableProgressTracking: true,
  enableDifficultyAdjustment: true,
  enablePersonalizedVocabulary: true,
  ratingThresholds: {
    beginner: { min: 0, max: 1200 },
    intermediate: { min: 1200, max: 1600 },
    advanced: { min: 1600, max: 2000 },
    expert: { min: 2000, max: 3000 },
  },
  adaptationFactors: {
    vocabularyComplexity: 1.0,
    variationDepth: 1.0,
    conceptualDepth: 1.0,
    exampleCount: 1.0,
  },
});