import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import NodeCache from "node-cache";
import Redis from "ioredis";
import { v4 as uuidv4 } from "uuid";

function generateConversationId(): string {
  return uuidv4();
}
import { ChessBoard, ChessMove, GameState } from "@chessmind/chess-engine";
import { retry, debounce } from "@chessmind/utils";

export interface ClaudeConfig {
  apiKey: string;
  model?: string;
  maxTokens?: number;
  temperature?: number;
  redisUrl?: string;
  cacheEnabled?: boolean;
  cacheTtl?: number;
  rateLimit?: {
    requestsPerMinute: number;
    requestsPerHour: number;
  };
}

export interface UserContext {
  id: string;
  rating: number;
  experience: "beginner" | "intermediate" | "advanced" | "expert" | "master";
  preferredLanguage: string;
  learningStyle: "visual" | "analytical" | "intuitive" | "tactical";
  goals: string[];
  weaknesses: string[];
  strengths: string[];
}

export interface ConversationContext {
  sessionId: string;
  userId: string;
  messageHistory: ConversationMessage[];
  currentPosition: string; // FEN
  gameContext?: {
    moves: ChessMove[];
    analysis?: any;
    phase: "opening" | "middlegame" | "endgame";
  };
  createdAt: Date;
  updatedAt: Date;
}

export interface ConversationMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  timestamp: Date;
  metadata?: {
    position?: string;
    move?: string;
    analysisType?: string;
    tokensUsed?: number;
    responseTime?: number;
  };
}

export interface ExplanationRequest {
  type: "move" | "position" | "tactic" | "strategy" | "opening" | "endgame" | "mistake" | "general";
  context: {
    position: string; // FEN
    move?: ChessMove;
    bestMove?: string;
    evaluation?: number;
    depth?: number;
    gamePhase?: "opening" | "middlegame" | "endgame";
  };
  user: UserContext;
  conversation?: ConversationContext;
  customPrompt?: string;
}

export interface ExplanationResponse {
  explanation: string;
  followUpQuestions: string[];
  relatedConcepts: string[];
  difficulty: "beginner" | "intermediate" | "advanced";
  tokensUsed: number;
  cached: boolean;
  responseTime: number;
  confidence: number;
}

const ExplanationResponseSchema = z.object({
  explanation: z.string(),
  followUpQuestions: z.array(z.string()),
  relatedConcepts: z.array(z.string()),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]),
  tokensUsed: z.number(),
  cached: z.boolean(),
  responseTime: z.number(),
  confidence: z.number().min(0).max(1),
});

export class ClaudeClient {
  private anthropic: Anthropic;
  private config: Required<ClaudeConfig>;
  private cache: NodeCache;
  private redis?: Redis;
  private rateLimiter: Map<string, number[]> = new Map();
  private requestQueue: Array<() => Promise<void>> = [];
  private processing = false;

  constructor(config: ClaudeConfig) {
    this.config = {
      model: "claude-3-sonnet-20240229",
      maxTokens: 4000,
      temperature: 0.3,
      cacheEnabled: true,
      cacheTtl: 3600, // 1 hour
      rateLimit: {
        requestsPerMinute: 50,
        requestsPerHour: 1000,
      },
      redisUrl: undefined,
      ...config,
    };

    this.anthropic = new Anthropic({
      apiKey: this.config.apiKey,
    });

    // Initialize cache
    this.cache = new NodeCache({
      stdTTL: this.config.cacheTtl,
      checkperiod: 120,
      useClones: false,
    });

    // Initialize Redis if URL provided
    if (this.config.redisUrl) {
      this.redis = new Redis(this.config.redisUrl);
    }

    // Start processing queue
    this.processQueue();
  }

  /**
   * Get chess explanation from Claude
   */
  public async getExplanation(request: ExplanationRequest): Promise<ExplanationResponse> {
    const startTime = Date.now();

    // Check cache first
    const cacheKey = this.generateCacheKey(request);
    if (this.config.cacheEnabled) {
      const cached = await this.getFromCache(cacheKey);
      if (cached) {
        return {
          ...cached,
          cached: true,
          responseTime: Date.now() - startTime,
        };
      }
    }

    // Check rate limits
    await this.checkRateLimit(request.user.id);

    // Generate prompt
    const prompt = await this.generatePrompt(request);

    // Make API call with retry logic
    const response = await retry(
      async () => {
        const completion = await this.anthropic.messages.create({
          model: this.config.model,
          max_tokens: this.config.maxTokens,
          temperature: this.config.temperature,
          messages: [
            {
              role: "user",
              content: prompt,
            },
          ],
        });

        return completion;
      },
      3,
      1000
    );

    // Parse response
    const explanation = this.parseResponse(response);
    const tokensUsed = response.usage?.input_tokens + response.usage?.output_tokens || 0;
    const responseTime = Date.now() - startTime;

    const result: ExplanationResponse = {
      explanation,
      followUpQuestions: this.generateFollowUpQuestions(request, explanation),
      relatedConcepts: this.extractRelatedConcepts(explanation),
      difficulty: this.determineDifficulty(request.user.experience),
      tokensUsed,
      cached: false,
      responseTime,
      confidence: this.calculateConfidence(explanation, request),
    };

    // Cache the result
    if (this.config.cacheEnabled) {
      await this.saveToCache(cacheKey, result);
    }

    // Update conversation context if provided
    if (request.conversation) {
      await this.updateConversationContext(request.conversation.sessionId, {
        role: "assistant",
        content: explanation,
        timestamp: new Date(),
        metadata: {
          position: request.context.position,
          move: request.context.move?.san,
          analysisType: request.type,
          tokensUsed,
          responseTime,
        },
      });
    }

    return result;
  }

  /**
   * Start or continue a conversation
   */
  public async startConversation(
    userId: string,
    initialPosition: string,
    gameContext?: ConversationContext["gameContext"]
  ): Promise<ConversationContext> {
    const sessionId = uuidv4();
    const conversation: ConversationContext = {
      sessionId,
      userId,
      messageHistory: [
        {
          id: uuidv4(),
          role: "system",
          content: "Hello! I'm your AI chess coach. I'm here to help you understand chess positions, moves, and concepts. What would you like to learn about?",
          timestamp: new Date(),
        },
      ],
      currentPosition: initialPosition,
      gameContext,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // Save conversation to cache/Redis
    await this.saveConversation(conversation);

    return conversation;
  }

  /**
   * Continue existing conversation
   */
  public async continueConversation(
    sessionId: string,
    userMessage: string,
    user: UserContext,
    newPosition?: string
  ): Promise<ExplanationResponse> {
    const conversation = await this.getConversation(sessionId);
    if (!conversation) {
      throw new Error("Conversation not found");
    }

    // Add user message to history
    const userMsg: ConversationMessage = {
      id: uuidv4(),
      role: "user",
      content: userMessage,
      timestamp: new Date(),
    };

    conversation.messageHistory.push(userMsg);

    if (newPosition) {
      conversation.currentPosition = newPosition;
    }

    // Create explanation request with conversation context
    const request: ExplanationRequest = {
      type: "general",
      context: {
        position: conversation.currentPosition,
        gamePhase: this.determineGamePhase(conversation.currentPosition),
      },
      user,
      conversation,
      customPrompt: userMessage,
    };

    const response = await this.getExplanation(request);

    // Update conversation
    conversation.updatedAt = new Date();
    await this.saveConversation(conversation);

    return response;
  }

  /**
   * Generate contextual prompt for chess explanation
   */
  private async generatePrompt(request: ExplanationRequest): Promise<string> {
    const { type, context, user, conversation } = request;

    let basePrompt = `You are an expert chess coach providing personalized instruction. Your goal is to help students understand chess concepts clearly and improve their play.

STUDENT PROFILE:
- Rating: ${user.rating}
- Experience: ${user.experience}
- Learning Style: ${user.learningStyle}
- Language: ${user.preferredLanguage}
- Goals: ${user.goals.join(", ")}
- Strengths: ${user.strengths.join(", ")}
- Weaknesses: ${user.weaknesses.join(", ")}

CURRENT POSITION: ${context.position}
GAME PHASE: ${context.gamePhase || "unknown"}`;

    // Add conversation history if available
    if (conversation && conversation.messageHistory.length > 1) {
      basePrompt += `\n\nCONVERSATION HISTORY:\n`;
      const recentMessages = conversation.messageHistory.slice(-6); // Last 6 messages
      for (const msg of recentMessages) {
        if (msg.role !== "system") {
          basePrompt += `${msg.role.toUpperCase()}: ${msg.content}\n`;
        }
      }
    }

    // Add specific context based on request type
    switch (type) {
      case "move":
        if (context.move) {
          basePrompt += `\n\nANALYZE THIS MOVE: ${context.move.san}`;
          if (context.bestMove && context.bestMove !== context.move.san) {
            basePrompt += `\nBEST MOVE WAS: ${context.bestMove}`;
          }
          if (context.evaluation !== undefined) {
            basePrompt += `\nPOSITION EVALUATION: ${context.evaluation > 0 ? '+' : ''}${context.evaluation}`;
          }
        }
        break;

      case "position":
        basePrompt += `\n\nEXPLAIN THIS POSITION:`;
        if (context.evaluation !== undefined) {
          basePrompt += `\nEvaluation: ${context.evaluation > 0 ? '+' : ''}${context.evaluation}`;
        }
        if (context.bestMove) {
          basePrompt += `\nBest move: ${context.bestMove}`;
        }
        break;

      case "mistake":
        basePrompt += `\n\nANALYZE THIS MISTAKE:`;
        if (context.move) {
          basePrompt += `\nMove played: ${context.move.san}`;
        }
        if (context.bestMove) {
          basePrompt += `\nBetter move: ${context.bestMove}`;
        }
        break;

      case "tactic":
        basePrompt += `\n\nEXPLAIN THE TACTICAL THEME in this position.`;
        break;

      case "strategy":
        basePrompt += `\n\nDISCUSS THE STRATEGIC ELEMENTS of this position.`;
        break;

      case "opening":
        basePrompt += `\n\nEXPLAIN THIS OPENING POSITION and its key ideas.`;
        break;

      case "endgame":
        basePrompt += `\n\nANALYZE THIS ENDGAME POSITION and the winning technique.`;
        break;
    }

    // Add custom prompt if provided
    if (request.customPrompt) {
      basePrompt += `\n\nSTUDENT QUESTION: ${request.customPrompt}`;
    }

    // Add coaching guidelines
    basePrompt += `\n\nCOACHING GUIDELINES:
1. Adapt explanation complexity to student's ${user.experience} level
2. Use encouraging and supportive tone
3. Provide specific, actionable insights
4. Include relevant chess principles
5. Ask follow-up questions to check understanding
6. Relate to student's goals and weaknesses when relevant
7. Keep explanations clear and concise
8. Use chess notation appropriately for their level

Provide a helpful, educational response that will improve their chess understanding.`;

    return basePrompt;
  }

  private parseResponse(response: Anthropic.Messages.Message): string {
    const content = response.content[0];
    if (content.type === "text") {
      return content.text;
    }
    throw new Error("Unexpected response format from Claude");
  }

  private generateFollowUpQuestions(request: ExplanationRequest, explanation: string): string[] {
    const questions: string[] = [];

    switch (request.type) {
      case "move":
        questions.push(
          "What would happen if we played a different move?",
          "How does this move fit into the overall plan?",
          "What should the opponent's response be?"
        );
        break;
      case "position":
        questions.push(
          "What is the main plan for both sides?",
          "Which pieces should be improved?",
          "What are the key weaknesses to address?"
        );
        break;
      case "tactic":
        questions.push(
          "Can you find a similar tactical pattern?",
          "How could this tactic have been prevented?",
          "What other tactical themes do you see?"
        );
        break;
      default:
        questions.push(
          "What would you like to explore further?",
          "Do you have questions about this concept?",
          "Should we look at a similar example?"
        );
    }

    return questions.slice(0, 3); // Return max 3 questions
  }

  private extractRelatedConcepts(explanation: string): string[] {
    // Simple concept extraction - in production, this could use NLP
    const concepts = [
      "pawn structure", "king safety", "piece activity", "center control",
      "development", "tactics", "strategy", "endgame", "opening principles",
      "time management", "calculation", "pattern recognition", "planning"
    ];

    return concepts.filter(concept =>
      explanation.toLowerCase().includes(concept)
    ).slice(0, 5);
  }

  private determineDifficulty(experience: UserContext["experience"]): "beginner" | "intermediate" | "advanced" {
    switch (experience) {
      case "beginner":
        return "beginner";
      case "intermediate":
        return "intermediate";
      default:
        return "advanced";
    }
  }

  private calculateConfidence(explanation: string, request: ExplanationRequest): number {
    // Simple confidence calculation based on explanation length and context
    let confidence = 0.7; // Base confidence

    if (explanation.length > 200) confidence += 0.1;
    if (explanation.includes("because") || explanation.includes("therefore")) confidence += 0.1;
    if (request.context.evaluation !== undefined) confidence += 0.1;

    return Math.min(confidence, 1.0);
  }

  private determineGamePhase(fen: string): "opening" | "middlegame" | "endgame" {
    const board = new ChessBoard(fen);
    const pieces = board.getAllPieces();
    const totalPieces = pieces.length;

    if (totalPieces > 20) return "opening";
    if (totalPieces > 12) return "middlegame";
    return "endgame";
  }

  // Cache and storage methods
  private generateCacheKey(request: ExplanationRequest): string {
    const keyData = {
      type: request.type,
      position: request.context.position,
      move: request.context.move?.san,
      bestMove: request.context.bestMove,
      userLevel: request.user.experience,
    };
    return `claude:${Buffer.from(JSON.stringify(keyData)).toString("base64")}`;
  }

  private async getFromCache(key: string): Promise<ExplanationResponse | null> {
    try {
      if (this.redis) {
        const cached = await this.redis.get(key);
        return cached ? JSON.parse(cached) : null;
      } else {
        return this.cache.get(key) || null;
      }
    } catch (error) {
      console.warn("Cache retrieval error:", error);
      return null;
    }
  }

  private async saveToCache(key: string, data: ExplanationResponse): Promise<void> {
    try {
      if (this.redis) {
        await this.redis.setex(key, this.config.cacheTtl, JSON.stringify(data));
      } else {
        this.cache.set(key, data);
      }
    } catch (error) {
      console.warn("Cache save error:", error);
    }
  }

  private async saveConversation(conversation: ConversationContext): Promise<void> {
    const key = `conversation:${conversation.sessionId}`;
    try {
      if (this.redis) {
        await this.redis.setex(key, 3600 * 24, JSON.stringify(conversation)); // 24 hour TTL
      } else {
        this.cache.set(key, conversation, 3600 * 24);
      }
    } catch (error) {
      console.warn("Conversation save error:", error);
    }
  }

  private async getConversation(sessionId: string): Promise<ConversationContext | null> {
    const key = `conversation:${sessionId}`;
    try {
      if (this.redis) {
        const data = await this.redis.get(key);
        return data ? JSON.parse(data) : null;
      } else {
        return this.cache.get(key) || null;
      }
    } catch (error) {
      console.warn("Conversation retrieval error:", error);
      return null;
    }
  }

  private async updateConversationContext(sessionId: string, message: ConversationMessage): Promise<void> {
    const conversation = await this.getConversation(sessionId);
    if (conversation) {
      conversation.messageHistory.push(message);
      conversation.updatedAt = new Date();
      await this.saveConversation(conversation);
    }
  }

  // Rate limiting
  private async checkRateLimit(userId: string): Promise<void> {
    const now = Date.now();
    const userRequests = this.rateLimiter.get(userId) || [];

    // Clean old requests
    const validRequests = userRequests.filter(time => now - time < 60 * 60 * 1000); // 1 hour

    // Check limits
    const recentMinute = validRequests.filter(time => now - time < 60 * 1000);
    if (recentMinute.length >= this.config.rateLimit.requestsPerMinute) {
      throw new Error("Rate limit exceeded: too many requests per minute");
    }

    if (validRequests.length >= this.config.rateLimit.requestsPerHour) {
      throw new Error("Rate limit exceeded: too many requests per hour");
    }

    // Add current request
    validRequests.push(now);
    this.rateLimiter.set(userId, validRequests);
  }

  // Queue processing for rate limiting
  private async processQueue(): Promise<void> {
    if (this.processing || this.requestQueue.length === 0) {
      setTimeout(() => this.processQueue(), 1000);
      return;
    }

    this.processing = true;
    const request = this.requestQueue.shift();

    if (request) {
      try {
        await request();
      } catch (error) {
        console.error("Queue processing error:", error);
      }
    }

    this.processing = false;
    setTimeout(() => this.processQueue(), 100); // Small delay between requests
  }

  public async shutdown(): Promise<void> {
    if (this.redis) {
      await this.redis.quit();
    }
    this.cache.close();
  }
}