// Claude API client for chess coaching and explanations
import Anthropic from '@anthropic-ai/sdk';
import { z } from 'zod';
import { ChessPosition, ChessMove, Opening } from '@chessmind/chess-engine';
import { ChessCoachCache, CacheConfig, getDefaultCacheConfig } from './cache';
import {
  TokenCostManager,
  CostLimits,
  OptimizationSettings,
  getDefaultCostLimits,
  getDefaultOptimizationSettings
} from './cost-manager';
import {
  ChessCoachFallbackSystem,
  FallbackConfig,
  FallbackResponse,
  getDefaultFallbackConfig
} from './fallback-system';
import {
  ChessConversationManager,
  ConversationConfig,
  ConversationThread,
  getDefaultConversationConfig
} from './conversation-manager';
import {
  AdaptiveExplanationEngine,
  AdaptationConfig,
  UserProfile,
  getDefaultAdaptationConfig
} from './adaptive-explanations';
import {
  ChessCoachPersonality,
  PersonalityConfig,
  PersonalityType,
  getDefaultPersonalityConfig
} from './coaching-personality';
import {
  ChessVoiceCoach,
  VoiceConfig,
  getDefaultVoiceConfig
} from './voice-coach';

export interface ClaudeConfig {
  apiKey: string;
  model?: string;
  maxTokens?: number;
  temperature?: number;
  timeout?: number;
  enableCache?: boolean;
  cacheConfig?: CacheConfig;
  enableCostManagement?: boolean;
  costLimits?: CostLimits;
  optimizationSettings?: OptimizationSettings;
  enableFallbacks?: boolean;
  fallbackConfig?: FallbackConfig;
  enableConversations?: boolean;
  conversationConfig?: ConversationConfig;
  enableAdaptiveExplanations?: boolean;
  adaptationConfig?: AdaptationConfig;
  enablePersonality?: boolean;
  personalityConfig?: PersonalityConfig;
  enableVoiceCoaching?: boolean;
  voiceConfig?: VoiceConfig;
}

export interface CoachingContext {
  userRating: number;
  userLevel: 'beginner' | 'intermediate' | 'advanced' | 'expert';
  personality: 'encouraging' | 'analytical' | 'casual' | 'strict';
  previousMoves: ChessMove[];
  currentPosition: ChessPosition;
  gamePhase: 'opening' | 'middlegame' | 'endgame';
  timeSpent?: number;
  mistakes?: number;
  userTier?: 'free' | 'basic' | 'pro' | 'enterprise';
  priority?: 'high' | 'normal' | 'low';
  conversationThreadId?: string;
  userId?: string;
}

export interface ExplanationRequest {
  type: 'move' | 'position' | 'opening' | 'tactical' | 'strategic' | 'endgame';
  context: CoachingContext;
  specificMove?: ChessMove;
  opening?: Opening;
  question?: string;
  includeAlternatives?: boolean;
  focusAreas?: string[];
}

export interface ClaudeResponse {
  explanation: string;
  keyPoints: string[];
  suggestions: string[];
  confidence: number;
  followUpQuestions?: string[];
  relatedConcepts?: string[];
  difficulty: 'beginner' | 'intermediate' | 'advanced';
}

const responseSchema = z.object({
  explanation: z.string(),
  keyPoints: z.array(z.string()),
  suggestions: z.array(z.string()),
  confidence: z.number().min(0).max(1),
  followUpQuestions: z.array(z.string()).optional(),
  relatedConcepts: z.array(z.string()).optional(),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']),
});

export class ClaudeChessCoach {
  private client: Anthropic;
  private config: ClaudeConfig;
  private cache: ChessCoachCache | null = null;
  private costManager: TokenCostManager | null = null;
  private fallbackSystem: ChessCoachFallbackSystem | null = null;
  private conversationManager: ChessConversationManager | null = null;
  private adaptiveEngine: AdaptiveExplanationEngine | null = null;
  private personalityEngine: ChessCoachPersonality | null = null;
  private voiceCoach: ChessVoiceCoach | null = null;
  private requestCount = 0;
  private tokenCount = 0;
  private costEstimate = 0;
  private cacheHits = 0;

  constructor(config: ClaudeConfig) {
    this.config = {
      model: 'claude-3-5-sonnet-20241022',
      maxTokens: 1000,
      temperature: 0.3,
      timeout: 30000,
      enableCache: true,
      enableCostManagement: true,
      enableFallbacks: true,
      enableConversations: true,
      enableAdaptiveExplanations: true,
      enablePersonality: true,
      enableVoiceCoaching: true,
      ...config,
    };

    this.client = new Anthropic({
      apiKey: this.config.apiKey,
    });

    if (this.config.enableCache) {
      const cacheConfig = this.config.cacheConfig || getDefaultCacheConfig();
      this.cache = new ChessCoachCache(cacheConfig);
      this.initializeCache();
    }

    if (this.config.enableCostManagement) {
      const costLimits = this.config.costLimits || getDefaultCostLimits();
      const optimizationSettings = this.config.optimizationSettings || getDefaultOptimizationSettings();
      this.costManager = new TokenCostManager(costLimits, optimizationSettings);
    }

    if (this.config.enableFallbacks) {
      const fallbackConfig = this.config.fallbackConfig || getDefaultFallbackConfig();
      this.fallbackSystem = new ChessCoachFallbackSystem(fallbackConfig);
    }

    if (this.config.enableConversations) {
      const conversationConfig = this.config.conversationConfig || getDefaultConversationConfig();
      this.conversationManager = new ChessConversationManager(conversationConfig);
    }

    if (this.config.enableAdaptiveExplanations) {
      const adaptationConfig = this.config.adaptationConfig || getDefaultAdaptationConfig();
      this.adaptiveEngine = new AdaptiveExplanationEngine(adaptationConfig);
    }

    if (this.config.enablePersonality) {
      const personalityConfig = this.config.personalityConfig || getDefaultPersonalityConfig();
      this.personalityEngine = new ChessCoachPersonality(personalityConfig);
    }

    if (this.config.enableVoiceCoaching) {
      const voiceConfig = this.config.voiceConfig || getDefaultVoiceConfig();
      this.voiceCoach = new ChessVoiceCoach(voiceConfig);
    }
  }

  private async initializeCache(): Promise<void> {
    if (this.cache) {
      try {
        await this.cache.connect();
      } catch (error) {
        console.warn('Cache initialization failed, continuing without cache:', error);
        this.cache = null;
      }
    }
  }

  async explainMove(request: ExplanationRequest): Promise<ClaudeResponse> {
    return this.sendCachedRequest(request);
  }

  async explainPosition(request: ExplanationRequest): Promise<ClaudeResponse> {
    return this.sendCachedRequest(request);
  }

  async explainOpening(request: ExplanationRequest): Promise<ClaudeResponse> {
    return this.sendCachedRequest(request);
  }

  async analyzeMistake(
    mistake: ChessMove,
    betterMove: ChessMove,
    context: CoachingContext
  ): Promise<ClaudeResponse> {
    const request: ExplanationRequest = {
      type: 'tactical',
      context,
      specificMove: mistake,
      focusAreas: [`Better move: ${betterMove.san}`],
    };
    return this.sendCachedRequest(request);
  }

  async answerQuestion(question: string, context: CoachingContext): Promise<ClaudeResponse> {
    const request: ExplanationRequest = {
      type: 'strategic',
      context,
      question,
    };
    return this.sendCachedRequest(request);
  }

  private async sendCachedRequest(request: ExplanationRequest): Promise<ClaudeResponse | FallbackResponse> {
    const userTier = request.context.userTier || 'free';
    const priority = request.context.priority || 'normal';

    // Check cost limits before processing
    if (this.costManager) {
      const canMakeRequest = this.costManager.canMakeRequest(userTier, priority);
      if (!canMakeRequest.allowed) {
        throw new Error(`Request blocked: ${canMakeRequest.reason}. ${
          canMakeRequest.suggestedDelay ? `Try again in ${Math.ceil(canMakeRequest.suggestedDelay / 3600)} hours.` : ''
        }`);
      }
    }

    // Try cache first
    if (this.cache) {
      const cached = await this.cache.get(request);
      if (cached) {
        this.cacheHits++;
        return cached;
      }
    }

    // Build prompt based on request type
    let prompt: string;
    switch (request.type) {
      case 'move':
        prompt = this.buildMoveExplanationPrompt(request);
        break;
      case 'position':
        prompt = this.buildPositionExplanationPrompt(request);
        break;
      case 'opening':
        prompt = this.buildOpeningExplanationPrompt(request);
        break;
      case 'tactical':
        if (request.focusAreas?.some(area => area.startsWith('Better move:'))) {
          const betterMoveText = request.focusAreas.find(area => area.startsWith('Better move:'));
          const betterMove = betterMoveText?.replace('Better move: ', '') || '';
          prompt = this.buildMistakeAnalysisPrompt(
            request.specificMove!,
            { san: betterMove } as ChessMove,
            request.context
          );
        } else {
          prompt = this.buildPositionExplanationPrompt(request);
        }
        break;
      case 'strategic':
        prompt = this.buildQuestionAnswerPrompt(request.question || '', request.context);
        break;
      case 'endgame':
        prompt = this.buildPositionExplanationPrompt(request);
        break;
      default:
        prompt = this.buildPositionExplanationPrompt(request);
    }

    // Optimize request based on cost management
    let optimizedMaxTokens = this.config.maxTokens!;
    if (this.costManager) {
      const optimization = this.costManager.optimizeRequest(request, userTier);
      optimizedMaxTokens = optimization.maxTokens;

      if (optimization.optimizationApplied.length > 0) {
        console.log('Applied optimizations:', optimization.optimizationApplied.join(', '));
      }
    }

    // Get response from Claude with retry and fallback handling
    const response = await this.sendRequestWithRetry(prompt, request.context, optimizedMaxTokens, request);

    // Cache the response (only if not from fallback)
    if (this.cache && !('fallbackUsed' in response)) {
      await this.cache.set(request, response);
    }

    return response;
  }

  private async sendRequestWithRetry(
    prompt: string,
    context: CoachingContext,
    maxTokens: number,
    request: ExplanationRequest,
    retryCount = 0
  ): Promise<ClaudeResponse | FallbackResponse> {
    try {
      const response = await this.sendRequest(prompt, context, maxTokens);

      // Record success in fallback system
      if (this.fallbackSystem) {
        this.fallbackSystem.recordSuccess();
      }

      return response;
    } catch (error) {
      console.error(`API request failed (attempt ${retryCount + 1}):`, error);

      // Use fallback system if available
      if (this.fallbackSystem) {
        try {
          return await this.fallbackSystem.handleAPIFailure(request, error as Error, retryCount);
        } catch (fallbackError) {
          // If fallback system says to retry, do it
          if (retryCount < (this.config.fallbackConfig?.maxRetries ?? 3)) {
            const delay = (this.config.fallbackConfig?.retryDelay ?? 1000) * Math.pow(2, retryCount);
            await new Promise(resolve => setTimeout(resolve, delay));
            return this.sendRequestWithRetry(prompt, context, maxTokens, request, retryCount + 1);
          }
        }
      }

      // If no fallback system or it failed, throw the original error
      throw error;
    }
  }

  private async sendRequest(prompt: string, context: CoachingContext, maxTokens?: number): Promise<ClaudeResponse> {
    try {
      this.requestCount++;

      const systemMessage = this.buildSystemMessage(context);

      const response = await this.client.messages.create({
        model: this.config.model!,
        max_tokens: maxTokens || this.config.maxTokens!,
        temperature: this.config.temperature!,
        system: systemMessage,
        messages: [
          {
            role: 'user',
            content: prompt,
          },
        ],
      });

      // Track usage
      if (response.usage) {
        this.tokenCount += response.usage.input_tokens + response.usage.output_tokens;
        const requestCost = this.calculateCost(response.usage.input_tokens, response.usage.output_tokens);
        this.costEstimate += requestCost;

        // Record usage in cost manager
        if (this.costManager) {
          this.costManager.recordUsage({
            inputTokens: response.usage.input_tokens,
            outputTokens: response.usage.output_tokens,
            totalTokens: response.usage.input_tokens + response.usage.output_tokens,
            estimatedCost: requestCost,
          }, context.userTier || 'free');
        }
      }

      const content = response.content[0];
      if (content.type !== 'text') {
        throw new Error('Unexpected response type from Claude');
      }

      return this.parseResponse(content.text);
    } catch (error) {
      console.error('Claude API error:', error);
      throw new Error(`Failed to get explanation from Claude: ${error.message}`);
    }
  }

  private buildSystemMessage(context: CoachingContext): string {
    const personalityPrompts = {
      encouraging: 'You are an encouraging chess coach who focuses on positive reinforcement and building confidence. Always highlight what the student did well before suggesting improvements.',
      analytical: 'You are a precise, analytical chess coach who provides detailed technical explanations with concrete variations and calculations.',
      casual: 'You are a friendly, conversational chess coach who explains concepts in simple terms and uses analogies to make complex ideas accessible.',
      strict: 'You are a disciplined chess coach who emphasizes proper technique, adherence to principles, and rigorous analysis.',
    };

    const levelPrompts = {
      beginner: 'Focus on fundamental principles: piece development, king safety, center control, and basic tactics. Use simple language and avoid complex variations.',
      intermediate: 'Explain strategic concepts, pattern recognition, and intermediate tactics. Include some analysis but keep it accessible.',
      advanced: 'Provide detailed analysis with variations, positional nuances, and advanced strategic concepts. Assume good chess knowledge.',
      expert: 'Give master-level analysis with deep variations, subtle positional ideas, and tournament-level insights.',
    };

    return `You are ChessMind AI, a world-class chess coach and teacher. Your expertise covers all aspects of chess from beginner fundamentals to grandmaster-level concepts.

PERSONALITY: ${personalityPrompts[context.personality]}

STUDENT LEVEL: ${levelPrompts[context.userLevel]} (Rating: ${context.userRating})

CURRENT CONTEXT:
- Game Phase: ${context.gamePhase}
- Position: ${context.currentPosition.fen}
- Move Number: ${context.currentPosition.fullmove}
- Turn: ${context.currentPosition.turn === 'w' ? 'White' : 'Black'}

RESPONSE FORMAT:
Always respond with a JSON object containing:
{
  "explanation": "Main explanation (2-4 sentences)",
  "keyPoints": ["Key point 1", "Key point 2", "Key point 3"],
  "suggestions": ["Suggestion 1", "Suggestion 2"],
  "confidence": 0.85,
  "followUpQuestions": ["Optional follow-up questions"],
  "relatedConcepts": ["Related chess concepts"],
  "difficulty": "beginner|intermediate|advanced"
}

GUIDELINES:
- Keep explanations concise but comprehensive
- Use proper chess notation (algebraic notation)
- Adapt complexity to the student's level
- Be specific and actionable in suggestions
- Always maintain an educational, supportive tone
- Focus on understanding WHY, not just WHAT`;
  }

  private buildMoveExplanationPrompt(request: ExplanationRequest): string {
    const move = request.specificMove;
    if (!move) throw new Error('Move required for move explanation');

    return `Please explain this chess move:

MOVE: ${move.san} (${move.from} → ${move.to})
POSITION BEFORE: ${request.context.currentPosition.fen}

${move.flags.includes('c') ? `This move captures ${move.captured}.` : ''}
${move.flags.includes('+') ? 'This move gives check.' : ''}
${move.flags.includes('#') ? 'This move is checkmate!' : ''}
${move.flags.includes('p') ? `This move promotes to ${move.promotion}.` : ''}

CONTEXT:
- Game phase: ${request.context.gamePhase}
- Recent moves: ${request.context.previousMoves.slice(-4).map(m => m.san).join(' ')}

${request.includeAlternatives ? 'Please also discuss alternative moves that were available.' : ''}
${request.focusAreas ? `Focus particularly on: ${request.focusAreas.join(', ')}` : ''}

Explain why this move was played, what it accomplishes, and how it fits into the overall game plan.`;
  }

  private buildPositionExplanationPrompt(request: ExplanationRequest): string {
    return `Please analyze this chess position:

POSITION: ${request.context.currentPosition.fen}
TURN: ${request.context.currentPosition.turn === 'w' ? 'White to move' : 'Black to move'}
GAME PHASE: ${request.context.gamePhase}

CONTEXT:
- Recent moves: ${request.context.previousMoves.slice(-6).map(m => m.san).join(' ')}
- Time spent thinking: ${request.context.timeSpent ? `${request.context.timeSpent}s` : 'Unknown'}

Please evaluate:
1. Key features of the position
2. Plans for both sides
3. Critical pieces and squares
4. Immediate tactical opportunities
5. Long-term strategic considerations

${request.focusAreas ? `Pay special attention to: ${request.focusAreas.join(', ')}` : ''}`;
  }

  private buildOpeningExplanationPrompt(request: ExplanationRequest): string {
    const opening = request.opening;
    if (!opening) throw new Error('Opening required for opening explanation');

    return `Please explain this chess opening:

OPENING: ${opening.name} ${opening.variation ? `(${opening.variation})` : ''}
ECO CODE: ${opening.eco}
MOVES: ${opening.moves}
POSITION: ${opening.fen}

OPENING DETAILS:
- Popularity: ${opening.popularity}/100
- Difficulty: ${opening.difficulty}
- Frequency in master games: ${opening.frequency}%

Please explain:
1. The main strategic ideas behind this opening
2. Key principles and typical pawn structures
3. Common plans for both White and Black
4. Important variations to know
5. Famous players who have used this opening

Adapt the explanation to a ${request.context.userLevel} level player with rating ${request.context.userRating}.`;
  }

  private buildMistakeAnalysisPrompt(
    mistake: ChessMove,
    betterMove: ChessMove,
    context: CoachingContext
  ): string {
    return `Please analyze this chess mistake and provide constructive feedback:

POSITION: ${context.currentPosition.fen}
MOVE PLAYED: ${mistake.san} (${mistake.from} → ${mistake.to})
BETTER MOVE: ${betterMove.san} (${betterMove.from} → ${betterMove.to})

CONTEXT:
- Game phase: ${context.gamePhase}
- Player rating: ${context.userRating}
- Recent mistakes: ${context.mistakes || 0}

Please explain:
1. Why the played move was suboptimal
2. What the better move accomplishes
3. The key difference between these choices
4. How to recognize similar patterns in the future
5. Encouragement and learning points

Be constructive and focus on learning rather than criticism. Help the student understand the thought process behind the better choice.`;
  }

  private buildQuestionAnswerPrompt(question: string, context: CoachingContext): string {
    return `Please answer this chess question from a student:

QUESTION: ${question}

CURRENT CONTEXT:
- Position: ${context.currentPosition.fen}
- Game phase: ${context.gamePhase}
- Student level: ${context.userLevel} (${context.userRating} rating)
- Recent moves: ${context.previousMoves.slice(-4).map(m => m.san).join(' ')}

Provide a clear, educational answer that:
1. Directly addresses the question
2. Explains the underlying principles
3. Gives practical advice
4. Suggests ways to improve understanding
5. Relates to the current position if relevant

Keep the answer appropriate for their skill level and encourage further learning.`;
  }

  private parseResponse(responseText: string): ClaudeResponse {
    try {
      // Try to extract JSON from the response
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('No JSON found in response');
      }

      const parsed = JSON.parse(jsonMatch[0]);
      return responseSchema.parse(parsed);
    } catch (error) {
      console.error('Failed to parse Claude response:', error);

      // Fallback: create a basic response
      return {
        explanation: responseText.slice(0, 500) + (responseText.length > 500 ? '...' : ''),
        keyPoints: ['Response parsing failed', 'Raw response available'],
        suggestions: ['Please try again', 'Check API response format'],
        confidence: 0.5,
        difficulty: 'intermediate',
      };
    }
  }

  private calculateCost(inputTokens: number, outputTokens: number): number {
    // Claude 3.5 Sonnet pricing (approximate)
    const inputCostPer1k = 0.003; // $3 per 1M tokens
    const outputCostPer1k = 0.015; // $15 per 1M tokens

    return (inputTokens / 1000 * inputCostPer1k) + (outputTokens / 1000 * outputCostPer1k);
  }

  // Usage statistics
  async getUsageStats() {
    const cacheStats = this.cache ? await this.cache.getStats() : {
      hits: 0,
      misses: 0,
      writes: 0,
      hitRate: 0,
    };

    const costStats = this.costManager ? this.costManager.getUsageSummary() : {
      daily: { used: 0, limit: 0, percentage: 0 },
      monthly: { used: 0, limit: 0, percentage: 0 },
      requestCount: 0,
      averageCostPerRequest: 0,
      projectedMonthlyCost: 0,
    };

    const totalRequests = this.requestCount + this.cacheHits;

    return {
      requestCount: this.requestCount,
      tokenCount: this.tokenCount,
      estimatedCost: this.costEstimate,
      averageTokensPerRequest: this.requestCount > 0 ? this.tokenCount / this.requestCount : 0,
      cacheHits: this.cacheHits,
      cacheStats,
      costStats,
      totalRequests,
      cacheSavings: this.cacheHits > 0 ? (this.cacheHits / totalRequests) * this.costEstimate : 0,
    };
  }

  async getCacheInfo() {
    return this.cache ? await this.cache.getInfo() : null;
  }

  async clearCache() {
    if (this.cache) {
      await this.cache.clearAll();
    }
  }

  updateCostLimits(newLimits: Partial<CostLimits>) {
    if (this.costManager) {
      this.costManager.updateLimits(newLimits);
    }
  }

  updateOptimizationSettings(newSettings: Partial<OptimizationSettings>) {
    if (this.costManager) {
      this.costManager.updateSettings(newSettings);
    }
  }

  getCostProjection() {
    return this.costManager ? this.costManager.getUsageSummary() : null;
  }

  resetCostTracking() {
    if (this.costManager) {
      this.costManager.resetDailyUsage();
      this.costManager.resetMonthlyUsage();
    }
  }

  getFallbackSystemStatus() {
    return this.fallbackSystem ? this.fallbackSystem.getSystemStatus() : null;
  }

  updateFallbackConfig(newConfig: Partial<FallbackConfig>) {
    if (this.fallbackSystem) {
      this.fallbackSystem.updateConfig(newConfig);
    }
  }

  resetFallbackSystem() {
    if (this.fallbackSystem) {
      this.fallbackSystem.resetCircuitBreaker();
    }
  }

  // Conversation management methods
  createConversationThread(userId: string, initialContext: CoachingContext, gameId?: string): ConversationThread | null {
    if (!this.conversationManager) return null;
    return this.conversationManager.createThread(userId, initialContext, gameId);
  }

  getConversationHistory(threadId: string, limit?: number) {
    return this.conversationManager ? this.conversationManager.getConversationHistory(threadId, limit) : [];
  }

  getActiveConversations(userId: string) {
    return this.conversationManager ? this.conversationManager.getActiveThreads(userId) : [];
  }

  closeConversation(threadId: string) {
    if (this.conversationManager) {
      this.conversationManager.closeThread(threadId);
    }
  }

  getConversationStats() {
    return this.conversationManager ? this.conversationManager.getStats() : null;
  }

  // Adaptive explanation methods
  updateUserProfile(userId: string, profile: Partial<UserProfile>) {
    if (this.adaptiveEngine) {
      this.adaptiveEngine.updateUserProfile(userId, profile);
    }
  }

  getUserProfile(userId: string): UserProfile | undefined {
    return this.adaptiveEngine ? this.adaptiveEngine.getUserProfile(userId) : undefined;
  }

  analyzeUserProgress(userId: string) {
    return this.adaptiveEngine ? this.adaptiveEngine.analyzeUserProgress(userId) : null;
  }

  getAdaptationHistory(userId: string) {
    return this.adaptiveEngine ? this.adaptiveEngine.getAdaptationHistory(userId) : [];
  }

  updateAdaptationConfig(newConfig: Partial<AdaptationConfig>) {
    if (this.adaptiveEngine) {
      this.adaptiveEngine.updateConfiguation(newConfig);
    }
  }

  // Personality management methods
  setPersonality(personality: PersonalityType, userId?: string) {
    if (this.personalityEngine) {
      this.personalityEngine.setPersonality(personality, userId);
    }
  }

  getPersonalityForUser(userId: string): PersonalityType | null {
    return this.personalityEngine ? this.personalityEngine.getPersonalityForUser(userId) : null;
  }

  getPersonalityStats() {
    return this.personalityEngine ? this.personalityEngine.getPersonalityStats() : null;
  }

  updatePersonalityConfig(newConfig: Partial<PersonalityConfig>) {
    if (this.personalityEngine) {
      this.personalityEngine.updateConfig(newConfig);
    }
  }

  // Voice coaching methods
  async startVoiceCoaching(context: CoachingContext, personality: PersonalityType = 'encouraging'): Promise<string | null> {
    return this.voiceCoach ? await this.voiceCoach.startVoiceCoaching(context, personality) : null;
  }

  async stopVoiceCoaching(): Promise<void> {
    if (this.voiceCoach) {
      await this.voiceCoach.stopVoiceCoaching();
    }
  }

  async startRealtimeTranscription(): Promise<void> {
    if (this.voiceCoach) {
      await this.voiceCoach.startRealtimeTranscription();
    } else {
      throw new Error('Voice coaching not enabled');
    }
  }

  stopRealtimeTranscription(): void {
    if (this.voiceCoach) {
      this.voiceCoach.stopRealtimeTranscription();
    }
  }

  getTranscriptionHistory(sessionId?: string) {
    return this.voiceCoach ? this.voiceCoach.getTranscriptionHistory(sessionId) : [];
  }

  getVoiceSession(sessionId: string) {
    return this.voiceCoach ? this.voiceCoach.getSession(sessionId) : null;
  }

  getAllVoiceSessions() {
    return this.voiceCoach ? this.voiceCoach.getAllSessions() : [];
  }

  getVoiceStats() {
    return this.voiceCoach ? this.voiceCoach.getSessionStats() : null;
  }

  updateVoiceConfig(newConfig: Partial<VoiceConfig>) {
    if (this.voiceCoach) {
      this.voiceCoach.updateConfig(newConfig);
    }
  }

  private extractUserIntent(request: ExplanationRequest): string {
    switch (request.type) {
      case 'move':
        return `Can you explain the move ${request.specificMove?.san}?`;
      case 'position':
        return 'Can you analyze this position?';
      case 'opening':
        return `Can you explain the ${request.opening?.name} opening?`;
      case 'tactical':
        return 'Can you help me with this tactical situation?';
      case 'strategic':
        return request.question || 'Can you help me understand the strategy here?';
      case 'endgame':
        return 'Can you help me with this endgame?';
      default:
        return 'Can you help me with this chess situation?';
    }
  }

  resetUsageStats() {
    this.requestCount = 0;
    this.tokenCount = 0;
    this.costEstimate = 0;
    this.cacheHits = 0;
  }

  async disconnect() {
    if (this.cache) {
      await this.cache.disconnect();
    }
    if (this.conversationManager) {
      this.conversationManager.shutdown();
    }
    if (this.voiceCoach) {
      this.voiceCoach.destroy();
    }
  }
}