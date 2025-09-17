import { UserContext } from "../claude/claude-client";
import { PromptContext, PromptOptions } from "../prompts/prompt-templates";
import { ConversationManager } from "../conversation/conversation-manager";

export interface AdaptationMetrics {
  comprehensionLevel: number; // 0-1 scale
  engagementScore: number; // 0-1 scale
  progressRate: number; // 0-1 scale
  preferredComplexity: "simple" | "detailed" | "comprehensive";
  attentionSpan: number; // estimated in seconds
  learningEfficiency: number; // 0-1 scale
}

export interface LearningProfile {
  cognitiveLoad: "low" | "medium" | "high";
  processingSpeed: "slow" | "medium" | "fast";
  memoryRetention: "weak" | "average" | "strong";
  analyticalStyle: "intuitive" | "logical" | "visual";
  motivationLevel: "low" | "medium" | "high";
  frustrationThreshold: "low" | "medium" | "high";
}

export interface AdaptationRule {
  id: string;
  name: string;
  condition: (user: UserContext, metrics: AdaptationMetrics, context: PromptContext) => boolean;
  adaptation: (originalPrompt: string, user: UserContext, metrics: AdaptationMetrics) => string;
  priority: number;
  description: string;
}

export interface ExplanationStrategy {
  name: string;
  description: string;
  targetAudience: string[];
  techniques: string[];
  complexity: "simple" | "detailed" | "comprehensive";
  estimatedTime: number; // seconds
  cognitiveLoad: "low" | "medium" | "high";
}

export class AdaptiveExplanationEngine {
  private userMetrics = new Map<string, AdaptationMetrics>();
  private learningProfiles = new Map<string, LearningProfile>();
  private adaptationRules: AdaptationRule[] = [];
  private strategies: ExplanationStrategy[] = [];

  constructor(
    private conversationManager?: ConversationManager
  ) {
    this.initializeAdaptationRules();
    this.initializeExplanationStrategies();
  }

  /**
   * Generate an adaptive explanation based on user context and learning profile
   */
  async generateAdaptiveExplanation(
    originalPrompt: string,
    user: UserContext,
    context: PromptContext,
    options: PromptOptions = {}
  ): Promise<{
    adaptedPrompt: string;
    strategy: ExplanationStrategy;
    adaptations: string[];
    estimatedEffectiveness: number;
  }> {
    // Get or create user metrics and learning profile
    const metrics = await this.getUserMetrics(user.id);
    const profile = await this.getLearningProfile(user.id);

    // Select optimal explanation strategy
    const strategy = this.selectOptimalStrategy(user, metrics, profile, context);

    // Apply adaptation rules
    const { adaptedPrompt, appliedRules } = this.applyAdaptationRules(
      originalPrompt,
      user,
      metrics,
      context,
      strategy
    );

    // Estimate effectiveness
    const effectiveness = this.estimateEffectiveness(strategy, user, metrics, profile);

    return {
      adaptedPrompt,
      strategy,
      adaptations: appliedRules.map(rule => rule.description),
      estimatedEffectiveness: effectiveness
    };
  }

  /**
   * Update user metrics based on interaction feedback
   */
  async updateUserMetrics(
    userId: string,
    feedback: {
      understood: boolean;
      helpful: boolean;
      responseTime: number;
      followUpQuestions: number;
      satisfactionRating?: number;
    }
  ): Promise<void> {
    const currentMetrics = this.userMetrics.get(userId) || this.getDefaultMetrics();

    // Update comprehension level
    if (feedback.understood) {
      currentMetrics.comprehensionLevel = Math.min(1, currentMetrics.comprehensionLevel + 0.05);
    } else {
      currentMetrics.comprehensionLevel = Math.max(0, currentMetrics.comprehensionLevel - 0.1);
    }

    // Update engagement score
    if (feedback.helpful) {
      currentMetrics.engagementScore = Math.min(1, currentMetrics.engagementScore + 0.03);
    } else {
      currentMetrics.engagementScore = Math.max(0, currentMetrics.engagementScore - 0.05);
    }

    // Update learning efficiency based on follow-up questions
    const questionRatio = feedback.followUpQuestions / Math.max(1, feedback.responseTime / 30);
    if (questionRatio < 0.1) {
      currentMetrics.learningEfficiency = Math.min(1, currentMetrics.learningEfficiency + 0.02);
    } else if (questionRatio > 0.3) {
      currentMetrics.learningEfficiency = Math.max(0, currentMetrics.learningEfficiency - 0.03);
    }

    // Update attention span estimate
    currentMetrics.attentionSpan = (currentMetrics.attentionSpan + feedback.responseTime) / 2;

    // Adjust preferred complexity
    if (feedback.understood && feedback.helpful) {
      if (currentMetrics.preferredComplexity === "simple") {
        currentMetrics.preferredComplexity = "detailed";
      } else if (currentMetrics.preferredComplexity === "detailed" && currentMetrics.comprehensionLevel > 0.8) {
        currentMetrics.preferredComplexity = "comprehensive";
      }
    } else if (!feedback.understood) {
      if (currentMetrics.preferredComplexity === "comprehensive") {
        currentMetrics.preferredComplexity = "detailed";
      } else if (currentMetrics.preferredComplexity === "detailed") {
        currentMetrics.preferredComplexity = "simple";
      }
    }

    this.userMetrics.set(userId, currentMetrics);
  }

  /**
   * Analyze user's learning profile from conversation history
   */
  async analyzeLearningProfile(userId: string): Promise<LearningProfile> {
    if (!this.conversationManager) {
      return this.getDefaultLearningProfile();
    }

    const stats = await this.conversationManager.getUserConversationStats(userId);
    const profile: LearningProfile = {
      cognitiveLoad: "medium",
      processingSpeed: "medium",
      memoryRetention: "average",
      analyticalStyle: "logical",
      motivationLevel: "medium",
      frustrationThreshold: "medium"
    };

    // Analyze cognitive load based on average turns per session
    if (stats.averageTurnsPerSession < 5) {
      profile.cognitiveLoad = "high"; // Quick sessions suggest cognitive overload
    } else if (stats.averageTurnsPerSession > 15) {
      profile.cognitiveLoad = "low"; // Long sessions suggest comfortable cognitive load
    }

    // Analyze processing speed based on session duration
    const avgSessionMinutes = stats.averageSessionDuration / (1000 * 60);
    if (avgSessionMinutes < 10) {
      profile.processingSpeed = "fast";
    } else if (avgSessionMinutes > 30) {
      profile.processingSpeed = "slow";
    }

    // Analyze retention based on concept discussion patterns
    const conceptsPerSession = stats.learningProgress.conceptsDiscussed.length / Math.max(1, stats.totalSessions);
    if (conceptsPerSession > 3) {
      profile.memoryRetention = "strong";
    } else if (conceptsPerSession < 1.5) {
      profile.memoryRetention = "weak";
    }

    // Analyze analytical style based on favorite topics
    if (stats.favoriteTopics.includes("tactics")) {
      profile.analyticalStyle = "logical";
    } else if (stats.favoriteTopics.includes("position")) {
      profile.analyticalStyle = "visual";
    } else if (stats.favoriteTopics.includes("strategy")) {
      profile.analyticalStyle = "intuitive";
    }

    // Analyze motivation based on session frequency
    if (stats.totalSessions > 20) {
      profile.motivationLevel = "high";
    } else if (stats.totalSessions < 5) {
      profile.motivationLevel = "low";
    }

    this.learningProfiles.set(userId, profile);
    return profile;
  }

  /**
   * Get personalized learning recommendations
   */
  async getPersonalizedRecommendations(
    userId: string,
    user: UserContext
  ): Promise<{
    strategies: string[];
    complexity: "simple" | "detailed" | "comprehensive";
    focusAreas: string[];
    pacing: "slow" | "medium" | "fast";
    supportLevel: "minimal" | "moderate" | "high";
  }> {
    const metrics = await this.getUserMetrics(userId);
    const profile = await this.getLearningProfile(userId);

    const recommendations = {
      strategies: this.getRecommendedStrategies(user, metrics, profile),
      complexity: metrics.preferredComplexity,
      focusAreas: this.getRecommendedFocusAreas(user, profile),
      pacing: this.getRecommendedPacing(metrics, profile),
      supportLevel: this.getRecommendedSupportLevel(metrics, profile)
    };

    return recommendations;
  }

  /**
   * Validate if explanation was effective
   */
  async validateExplanationEffectiveness(
    userId: string,
    explanationId: string,
    userFeedback: {
      clarity: number; // 1-5
      helpfulness: number; // 1-5
      appropriateLevel: boolean;
      timeToUnderstand: number; // seconds
      additionalQuestionsNeeded: number;
    }
  ): Promise<{
    effectivenessScore: number;
    improvements: string[];
    nextRecommendations: string[];
  }> {
    const metrics = this.userMetrics.get(userId) || this.getDefaultMetrics();

    // Calculate effectiveness score
    const clarityScore = userFeedback.clarity / 5;
    const helpfulnessScore = userFeedback.helpfulness / 5;
    const levelScore = userFeedback.appropriateLevel ? 1 : 0.5;
    const efficiencyScore = Math.max(0, 1 - (userFeedback.timeToUnderstand / 300)); // 5 min max
    const completenessScore = Math.max(0, 1 - (userFeedback.additionalQuestionsNeeded / 5));

    const effectivenessScore = (
      clarityScore * 0.3 +
      helpfulnessScore * 0.25 +
      levelScore * 0.2 +
      efficiencyScore * 0.15 +
      completenessScore * 0.1
    );

    // Generate improvements
    const improvements: string[] = [];
    if (clarityScore < 0.7) {
      improvements.push("Simplify language and use clearer explanations");
    }
    if (helpfulnessScore < 0.7) {
      improvements.push("Provide more practical and actionable advice");
    }
    if (!userFeedback.appropriateLevel) {
      improvements.push("Adjust complexity level to better match user's ability");
    }
    if (userFeedback.timeToUnderstand > 180) {
      improvements.push("Break down complex concepts into smaller parts");
    }
    if (userFeedback.additionalQuestionsNeeded > 2) {
      improvements.push("Provide more comprehensive initial explanations");
    }

    // Generate next recommendations
    const nextRecommendations = this.generateNextStepRecommendations(
      metrics,
      effectivenessScore,
      userFeedback
    );

    // Update metrics based on feedback
    await this.updateUserMetrics(userId, {
      understood: userFeedback.appropriateLevel && clarityScore > 0.6,
      helpful: helpfulnessScore > 0.6,
      responseTime: userFeedback.timeToUnderstand,
      followUpQuestions: userFeedback.additionalQuestionsNeeded,
      satisfactionRating: (userFeedback.clarity + userFeedback.helpfulness) / 2
    });

    return {
      effectivenessScore,
      improvements,
      nextRecommendations
    };
  }

  private async getUserMetrics(userId: string): Promise<AdaptationMetrics> {
    if (!this.userMetrics.has(userId)) {
      this.userMetrics.set(userId, this.getDefaultMetrics());
    }
    return this.userMetrics.get(userId)!;
  }

  private async getLearningProfile(userId: string): Promise<LearningProfile> {
    if (!this.learningProfiles.has(userId)) {
      const profile = await this.analyzeLearningProfile(userId);
      this.learningProfiles.set(userId, profile);
      return profile;
    }
    return this.learningProfiles.get(userId)!;
  }

  private getDefaultMetrics(): AdaptationMetrics {
    return {
      comprehensionLevel: 0.5,
      engagementScore: 0.5,
      progressRate: 0.5,
      preferredComplexity: "detailed",
      attentionSpan: 120, // 2 minutes
      learningEfficiency: 0.5
    };
  }

  private getDefaultLearningProfile(): LearningProfile {
    return {
      cognitiveLoad: "medium",
      processingSpeed: "medium",
      memoryRetention: "average",
      analyticalStyle: "logical",
      motivationLevel: "medium",
      frustrationThreshold: "medium"
    };
  }

  private selectOptimalStrategy(
    user: UserContext,
    metrics: AdaptationMetrics,
    profile: LearningProfile,
    context: PromptContext
  ): ExplanationStrategy {
    // Score each strategy based on user profile and context
    let bestStrategy = this.strategies[0];
    let bestScore = 0;

    for (const strategy of this.strategies) {
      let score = 0;

      // Match complexity preference
      if (strategy.complexity === metrics.preferredComplexity) {
        score += 3;
      } else if (
        (strategy.complexity === "simple" && metrics.preferredComplexity === "detailed") ||
        (strategy.complexity === "detailed" && metrics.preferredComplexity === "simple")
      ) {
        score += 1;
      }

      // Match cognitive load capacity
      if (strategy.cognitiveLoad === profile.cognitiveLoad) {
        score += 2;
      }

      // Match estimated time with attention span
      if (strategy.estimatedTime <= metrics.attentionSpan) {
        score += 2;
      }

      // Match target audience
      if (strategy.targetAudience.includes(user.experience)) {
        score += 3;
      }

      // Context-specific bonuses
      if (context.gamePhase === "opening" && strategy.name.includes("Opening")) {
        score += 1;
      }
      if (context.gamePhase === "endgame" && strategy.name.includes("Endgame")) {
        score += 1;
      }

      if (score > bestScore) {
        bestScore = score;
        bestStrategy = strategy;
      }
    }

    return bestStrategy;
  }

  private applyAdaptationRules(
    originalPrompt: string,
    user: UserContext,
    metrics: AdaptationMetrics,
    context: PromptContext,
    strategy: ExplanationStrategy
  ): { adaptedPrompt: string; appliedRules: AdaptationRule[] } {
    let adaptedPrompt = originalPrompt;
    const appliedRules: AdaptationRule[] = [];

    // Sort rules by priority (higher priority first)
    const sortedRules = [...this.adaptationRules].sort((a, b) => b.priority - a.priority);

    for (const rule of sortedRules) {
      if (rule.condition(user, metrics, context)) {
        adaptedPrompt = rule.adaptation(adaptedPrompt, user, metrics);
        appliedRules.push(rule);
      }
    }

    return { adaptedPrompt, appliedRules };
  }

  private estimateEffectiveness(
    strategy: ExplanationStrategy,
    user: UserContext,
    metrics: AdaptationMetrics,
    profile: LearningProfile
  ): number {
    let effectiveness = 0.5; // Base effectiveness

    // Strategy-user alignment
    if (strategy.targetAudience.includes(user.experience)) {
      effectiveness += 0.2;
    }

    // Complexity alignment
    if (strategy.complexity === metrics.preferredComplexity) {
      effectiveness += 0.15;
    }

    // Cognitive load alignment
    if (strategy.cognitiveLoad === profile.cognitiveLoad) {
      effectiveness += 0.1;
    }

    // Learning efficiency factor
    effectiveness += metrics.learningEfficiency * 0.1;

    // Engagement factor
    effectiveness += metrics.engagementScore * 0.05;

    return Math.min(1, Math.max(0, effectiveness));
  }

  private getRecommendedStrategies(
    user: UserContext,
    metrics: AdaptationMetrics,
    profile: LearningProfile
  ): string[] {
    const strategies: string[] = [];

    if (profile.analyticalStyle === "visual") {
      strategies.push("Use visual analogies and board diagrams");
      strategies.push("Emphasize spatial relationships");
    }

    if (profile.analyticalStyle === "logical") {
      strategies.push("Provide step-by-step logical reasoning");
      strategies.push("Use if-then conditional explanations");
    }

    if (profile.analyticalStyle === "intuitive") {
      strategies.push("Focus on pattern recognition");
      strategies.push("Use experiential learning examples");
    }

    if (metrics.attentionSpan < 90) {
      strategies.push("Break explanations into short segments");
      strategies.push("Use interactive elements to maintain engagement");
    }

    if (profile.motivationLevel === "low") {
      strategies.push("Include encouraging feedback");
      strategies.push("Highlight immediate practical benefits");
    }

    return strategies;
  }

  private getRecommendedFocusAreas(user: UserContext, profile: LearningProfile): string[] {
    const areas: string[] = [];

    // Base on user's stated weaknesses
    areas.push(...user.weaknesses);

    // Add based on learning profile
    if (profile.memoryRetention === "weak") {
      areas.push("Pattern reinforcement");
      areas.push("Spaced repetition");
    }

    if (profile.processingSpeed === "slow") {
      areas.push("Calculation techniques");
      areas.push("Position evaluation shortcuts");
    }

    if (profile.frustrationThreshold === "low") {
      areas.push("Confidence building");
      areas.push("Stress management");
    }

    return [...new Set(areas)]; // Remove duplicates
  }

  private getRecommendedPacing(
    metrics: AdaptationMetrics,
    profile: LearningProfile
  ): "slow" | "medium" | "fast" {
    if (profile.processingSpeed === "slow" || metrics.comprehensionLevel < 0.4) {
      return "slow";
    }
    if (profile.processingSpeed === "fast" && metrics.comprehensionLevel > 0.7) {
      return "fast";
    }
    return "medium";
  }

  private getRecommendedSupportLevel(
    metrics: AdaptationMetrics,
    profile: LearningProfile
  ): "minimal" | "moderate" | "high" {
    let supportScore = 0;

    if (metrics.comprehensionLevel < 0.4) supportScore += 2;
    if (profile.frustrationThreshold === "low") supportScore += 2;
    if (profile.motivationLevel === "low") supportScore += 1;
    if (metrics.learningEfficiency < 0.4) supportScore += 1;

    if (supportScore >= 4) return "high";
    if (supportScore >= 2) return "moderate";
    return "minimal";
  }

  private generateNextStepRecommendations(
    metrics: AdaptationMetrics,
    effectivenessScore: number,
    feedback: any
  ): string[] {
    const recommendations: string[] = [];

    if (effectivenessScore > 0.8) {
      recommendations.push("Consider increasing complexity level");
      recommendations.push("Introduce advanced concepts");
    } else if (effectivenessScore < 0.5) {
      recommendations.push("Simplify explanations");
      recommendations.push("Provide more examples");
      recommendations.push("Check understanding more frequently");
    }

    if (feedback.additionalQuestionsNeeded > 2) {
      recommendations.push("Provide more comprehensive initial explanations");
      recommendations.push("Anticipate common follow-up questions");
    }

    if (feedback.timeToUnderstand > 120) {
      recommendations.push("Break down complex concepts");
      recommendations.push("Use shorter sentences");
    }

    return recommendations;
  }

  private initializeAdaptationRules(): void {
    this.adaptationRules = [
      {
        id: "simplify-for-beginners",
        name: "Simplify for Beginners",
        condition: (user) => user.experience === "beginner",
        adaptation: (prompt) => prompt.replace(/comprehensive/g, "simple").replace(/detailed/g, "clear"),
        priority: 10,
        description: "Simplified language for beginners"
      },
      {
        id: "reduce-cognitive-load",
        name: "Reduce Cognitive Load",
        condition: (user, metrics) => metrics.comprehensionLevel < 0.4,
        adaptation: (prompt) => prompt + "\n\nFocus on one key concept at a time.",
        priority: 9,
        description: "Reduced cognitive complexity"
      },
      {
        id: "encourage-struggling-users",
        name: "Encourage Struggling Users",
        condition: (user, metrics) => metrics.engagementScore < 0.3,
        adaptation: (prompt) => prompt + "\n\nRemember, learning chess takes time and practice - you're making progress!",
        priority: 8,
        description: "Added encouragement for struggling users"
      },
      {
        id: "match-attention-span",
        name: "Match Attention Span",
        condition: (user, metrics) => metrics.attentionSpan < 60,
        adaptation: (prompt) => "Keep this explanation brief and focused.\n\n" + prompt,
        priority: 7,
        description: "Shortened for limited attention span"
      },
      {
        id: "enhance-for-advanced",
        name: "Enhance for Advanced",
        condition: (user) => user.experience === "advanced",
        adaptation: (prompt) => prompt.replace(/simple/g, "comprehensive").replace(/basic/g, "advanced"),
        priority: 6,
        description: "Enhanced complexity for advanced users"
      }
    ];
  }

  private initializeExplanationStrategies(): void {
    this.strategies = [
      {
        name: "Simple Concept Introduction",
        description: "Basic explanation focusing on fundamental concepts",
        targetAudience: ["beginner"],
        techniques: ["Simple language", "Basic analogies", "Step-by-step"],
        complexity: "simple",
        estimatedTime: 60,
        cognitiveLoad: "low"
      },
      {
        name: "Detailed Analysis",
        description: "Comprehensive explanation with multiple perspectives",
        targetAudience: ["intermediate", "advanced"],
        techniques: ["Multiple examples", "Logical reasoning", "Comparative analysis"],
        complexity: "detailed",
        estimatedTime: 120,
        cognitiveLoad: "medium"
      },
      {
        name: "Expert Deep Dive",
        description: "Advanced explanation with theoretical depth",
        targetAudience: ["advanced", "expert"],
        techniques: ["Complex analysis", "Historical context", "Theoretical frameworks"],
        complexity: "comprehensive",
        estimatedTime: 180,
        cognitiveLoad: "high"
      },
      {
        name: "Visual Learning",
        description: "Explanation emphasizing visual and spatial elements",
        targetAudience: ["beginner", "intermediate"],
        techniques: ["Visual analogies", "Spatial descriptions", "Pattern recognition"],
        complexity: "detailed",
        estimatedTime: 90,
        cognitiveLoad: "medium"
      },
      {
        name: "Tactical Focus",
        description: "Explanation centered on tactical calculations",
        targetAudience: ["intermediate", "advanced"],
        techniques: ["Calculation trees", "Threat analysis", "Combination patterns"],
        complexity: "detailed",
        estimatedTime: 100,
        cognitiveLoad: "medium"
      }
    ];
  }
}