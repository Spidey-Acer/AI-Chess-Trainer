import { v4 as uuidv4 } from "uuid";
import { z } from "zod";
import { ChessCache } from "../cache/redis-cache";
import { UserContext } from "../claude/claude-client";
import { PromptContext } from "../prompts/prompt-templates";

export interface ConversationMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  timestamp: number;
  context?: PromptContext;
  metadata?: {
    tokenCount?: number;
    responseTime?: number;
    model?: string;
    confidence?: number;
    tags?: string[];
  };
}

export interface ConversationTurn {
  id: string;
  userMessage: ConversationMessage;
  assistantMessage: ConversationMessage;
  context: PromptContext;
  feedback?: {
    helpful: boolean;
    rating: number;
    comment?: string;
    timestamp: number;
  };
}

export interface ConversationSession {
  id: string;
  userId: string;
  title: string;
  startTime: number;
  lastActivity: number;
  turns: ConversationTurn[];
  context: {
    currentPosition?: string;
    gamePhase?: "opening" | "middlegame" | "endgame";
    focusArea?: "tactical" | "positional" | "psychological" | "educational";
    learningGoals?: string[];
    sessionType: "analysis" | "training" | "coaching" | "review";
  };
  summary?: string;
  status: "active" | "paused" | "completed";
}

export interface ConversationHistory {
  sessions: ConversationSession[];
  totalSessions: number;
  averageSessionLength: number;
  favoriteTopics: string[];
  learningProgress: {
    weaknessesAddressed: string[];
    conceptsLearned: string[];
    improvementAreas: string[];
  };
}

const ConversationMessageSchema = z.object({
  id: z.string(),
  role: z.enum(["user", "assistant", "system"]),
  content: z.string(),
  timestamp: z.number(),
  context: z.any().optional(),
  metadata: z.object({
    tokenCount: z.number().optional(),
    responseTime: z.number().optional(),
    model: z.string().optional(),
    confidence: z.number().optional(),
    tags: z.array(z.string()).optional()
  }).optional()
});

const ConversationSessionSchema = z.object({
  id: z.string(),
  userId: z.string(),
  title: z.string(),
  startTime: z.number(),
  lastActivity: z.number(),
  turns: z.array(z.any()),
  context: z.object({
    currentPosition: z.string().optional(),
    gamePhase: z.enum(["opening", "middlegame", "endgame"]).optional(),
    focusArea: z.enum(["tactical", "positional", "psychological", "educational"]).optional(),
    learningGoals: z.array(z.string()).optional(),
    sessionType: z.enum(["analysis", "training", "coaching", "review"])
  }),
  summary: z.string().optional(),
  status: z.enum(["active", "paused", "completed"])
});

export class ConversationManager {
  private sessions = new Map<string, ConversationSession>();
  private userSessions = new Map<string, string[]>(); // userId -> sessionIds
  private readonly MAX_TURNS_PER_SESSION = 50;
  private readonly SESSION_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes
  private readonly MAX_SESSIONS_PER_USER = 100;

  constructor(
    private cache?: ChessCache
  ) {
    this.startCleanupTimer();
  }

  /**
   * Start a new conversation session
   */
  async startSession(
    userId: string,
    sessionType: ConversationSession["context"]["sessionType"],
    initialContext?: Partial<ConversationSession["context"]>
  ): Promise<ConversationSession> {
    const sessionId = uuidv4();
    const now = Date.now();

    const session: ConversationSession = {
      id: sessionId,
      userId,
      title: this.generateSessionTitle(sessionType, initialContext),
      startTime: now,
      lastActivity: now,
      turns: [],
      context: {
        sessionType,
        ...initialContext
      },
      status: "active"
    };

    // Store session
    this.sessions.set(sessionId, session);

    // Update user sessions
    if (!this.userSessions.has(userId)) {
      this.userSessions.set(userId, []);
    }
    const userSessionList = this.userSessions.get(userId)!;
    userSessionList.unshift(sessionId);

    // Limit sessions per user
    if (userSessionList.length > this.MAX_SESSIONS_PER_USER) {
      const oldSessionId = userSessionList.pop()!;
      await this.deleteSession(oldSessionId);
    }

    // Cache session if available
    if (this.cache) {
      await this.cache.set(
        `session:${sessionId}`,
        session,
        3600, // 1 hour
        ["session", `user:${userId}`]
      );
    }

    return session;
  }

  /**
   * Add a turn to a conversation session
   */
  async addTurn(
    sessionId: string,
    userMessage: string,
    assistantResponse: string,
    context: PromptContext,
    userContext: UserContext,
    metadata?: ConversationMessage["metadata"]
  ): Promise<ConversationTurn> {
    const session = await this.getSession(sessionId);
    if (!session) {
      throw new Error("Session not found");
    }

    if (session.status !== "active") {
      throw new Error("Session is not active");
    }

    if (session.turns.length >= this.MAX_TURNS_PER_SESSION) {
      throw new Error("Maximum turns per session exceeded");
    }

    const now = Date.now();
    const turnId = uuidv4();

    const userMsg: ConversationMessage = {
      id: uuidv4(),
      role: "user",
      content: userMessage,
      timestamp: now,
      context
    };

    const assistantMsg: ConversationMessage = {
      id: uuidv4(),
      role: "assistant",
      content: assistantResponse,
      timestamp: now,
      context,
      metadata
    };

    const turn: ConversationTurn = {
      id: turnId,
      userMessage: userMsg,
      assistantMessage: assistantMsg,
      context
    };

    // Add turn to session
    session.turns.push(turn);
    session.lastActivity = now;

    // Update context if position changed
    if (context.position) {
      session.context.currentPosition = context.position;
    }
    if (context.gamePhase) {
      session.context.gamePhase = context.gamePhase;
    }

    // Update session title if this is the first turn
    if (session.turns.length === 1) {
      session.title = this.generateContextualTitle(userMessage, context);
    }

    // Save updated session
    await this.saveSession(session);

    return turn;
  }

  /**
   * Get conversation session by ID
   */
  async getSession(sessionId: string): Promise<ConversationSession | null> {
    // Try memory first
    let session = this.sessions.get(sessionId);

    // Try cache if not in memory
    if (!session && this.cache) {
      const cached = await this.cache.get<ConversationSession>(`session:${sessionId}`);
      if (cached) {
        session = ConversationSessionSchema.parse(cached);
        this.sessions.set(sessionId, session);
      }
    }

    return session || null;
  }

  /**
   * Get all sessions for a user
   */
  async getUserSessions(
    userId: string,
    limit: number = 20,
    offset: number = 0
  ): Promise<ConversationSession[]> {
    const sessionIds = this.userSessions.get(userId) || [];
    const paginatedIds = sessionIds.slice(offset, offset + limit);

    const sessions: ConversationSession[] = [];

    for (const sessionId of paginatedIds) {
      const session = await this.getSession(sessionId);
      if (session) {
        sessions.push(session);
      }
    }

    return sessions.sort((a, b) => b.lastActivity - a.lastActivity);
  }

  /**
   * Get conversation context for continuing a conversation
   */
  async getConversationContext(
    sessionId: string,
    maxTurns: number = 5
  ): Promise<{
    recentTurns: ConversationTurn[];
    context: ConversationSession["context"];
    summary?: string;
  }> {
    const session = await this.getSession(sessionId);
    if (!session) {
      throw new Error("Session not found");
    }

    const recentTurns = session.turns.slice(-maxTurns);

    return {
      recentTurns,
      context: session.context,
      summary: session.summary
    };
  }

  /**
   * Generate a summary of the conversation
   */
  async generateSessionSummary(sessionId: string): Promise<string> {
    const session = await this.getSession(sessionId);
    if (!session) {
      throw new Error("Session not found");
    }

    if (session.turns.length === 0) {
      return "No conversation content to summarize.";
    }

    // Extract key topics and concepts discussed
    const topics = new Set<string>();
    const concepts = new Set<string>();
    const positions = new Set<string>();

    session.turns.forEach(turn => {
      // Extract chess-related terms
      const content = turn.userMessage.content + " " + turn.assistantMessage.content;

      // Chess topics
      const topicMatches = content.match(/\b(opening|middlegame|endgame|tactics?|strategy|position|blunder|mistake)\b/gi);
      topicMatches?.forEach(topic => topics.add(topic.toLowerCase()));

      // Chess concepts
      const conceptMatches = content.match(/\b(fork|pin|skewer|discovery|sacrifice|castle|development|initiative)\b/gi);
      conceptMatches?.forEach(concept => concepts.add(concept.toLowerCase()));

      // Positions discussed
      if (turn.context.position) {
        positions.add(turn.context.position);
      }
    });

    const summary = [
      `Session covered ${session.turns.length} exchanges about chess.`,
      topics.size > 0 ? `Main topics: ${Array.from(topics).join(", ")}.` : "",
      concepts.size > 0 ? `Key concepts: ${Array.from(concepts).join(", ")}.` : "",
      positions.size > 0 ? `Analyzed ${positions.size} different positions.` : "",
      `Session type: ${session.context.sessionType}.`
    ].filter(Boolean).join(" ");

    // Cache summary
    session.summary = summary;
    await this.saveSession(session);

    return summary;
  }

  /**
   * Add feedback to a conversation turn
   */
  async addTurnFeedback(
    sessionId: string,
    turnId: string,
    feedback: {
      helpful: boolean;
      rating: number;
      comment?: string;
    }
  ): Promise<void> {
    const session = await this.getSession(sessionId);
    if (!session) {
      throw new Error("Session not found");
    }

    const turn = session.turns.find(t => t.id === turnId);
    if (!turn) {
      throw new Error("Turn not found");
    }

    turn.feedback = {
      ...feedback,
      timestamp: Date.now()
    };

    await this.saveSession(session);
  }

  /**
   * Pause a session
   */
  async pauseSession(sessionId: string): Promise<void> {
    const session = await this.getSession(sessionId);
    if (!session) {
      throw new Error("Session not found");
    }

    session.status = "paused";
    await this.saveSession(session);
  }

  /**
   * Resume a paused session
   */
  async resumeSession(sessionId: string): Promise<void> {
    const session = await this.getSession(sessionId);
    if (!session) {
      throw new Error("Session not found");
    }

    session.status = "active";
    session.lastActivity = Date.now();
    await this.saveSession(session);
  }

  /**
   * Complete a session
   */
  async completeSession(sessionId: string): Promise<void> {
    const session = await this.getSession(sessionId);
    if (!session) {
      throw new Error("Session not found");
    }

    session.status = "completed";

    // Generate summary if not already present
    if (!session.summary) {
      await this.generateSessionSummary(sessionId);
    }

    await this.saveSession(session);
  }

  /**
   * Delete a session
   */
  async deleteSession(sessionId: string): Promise<void> {
    const session = await this.getSession(sessionId);
    if (session) {
      // Remove from user sessions
      const userSessionList = this.userSessions.get(session.userId);
      if (userSessionList) {
        const index = userSessionList.indexOf(sessionId);
        if (index > -1) {
          userSessionList.splice(index, 1);
        }
      }
    }

    // Remove from memory and cache
    this.sessions.delete(sessionId);
    if (this.cache) {
      await this.cache.delete(`session:${sessionId}`);
    }
  }

  /**
   * Get conversation statistics for a user
   */
  async getUserConversationStats(userId: string): Promise<{
    totalSessions: number;
    activeSessions: number;
    totalTurns: number;
    averageTurnsPerSession: number;
    averageSessionDuration: number;
    favoriteTopics: string[];
    learningProgress: {
      conceptsDiscussed: string[];
      positionsAnalyzed: number;
      improvementAreas: string[];
    };
  }> {
    const sessions = await this.getUserSessions(userId, 1000); // Get all sessions

    const stats = {
      totalSessions: sessions.length,
      activeSessions: sessions.filter(s => s.status === "active").length,
      totalTurns: sessions.reduce((sum, s) => sum + s.turns.length, 0),
      averageTurnsPerSession: 0,
      averageSessionDuration: 0,
      favoriteTopics: [],
      learningProgress: {
        conceptsDiscussed: [],
        positionsAnalyzed: 0,
        improvementAreas: []
      }
    };

    if (stats.totalSessions > 0) {
      stats.averageTurnsPerSession = stats.totalTurns / stats.totalSessions;

      const totalDuration = sessions.reduce((sum, s) => {
        const duration = s.lastActivity - s.startTime;
        return sum + duration;
      }, 0);
      stats.averageSessionDuration = totalDuration / stats.totalSessions;

      // Analyze topics and concepts
      const topicFrequency = new Map<string, number>();
      const concepts = new Set<string>();
      const positions = new Set<string>();

      sessions.forEach(session => {
        session.turns.forEach(turn => {
          const content = turn.userMessage.content + " " + turn.assistantMessage.content;

          // Count topics
          const topics = content.match(/\b(opening|middlegame|endgame|tactics?|strategy|position)\b/gi);
          topics?.forEach(topic => {
            const normalized = topic.toLowerCase();
            topicFrequency.set(normalized, (topicFrequency.get(normalized) || 0) + 1);
          });

          // Collect concepts
          const conceptMatches = content.match(/\b(fork|pin|skewer|discovery|sacrifice|castle|development)\b/gi);
          conceptMatches?.forEach(concept => concepts.add(concept.toLowerCase()));

          // Count positions
          if (turn.context.position) {
            positions.add(turn.context.position);
          }
        });
      });

      stats.favoriteTopics = Array.from(topicFrequency.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([topic]) => topic);

      stats.learningProgress.conceptsDiscussed = Array.from(concepts);
      stats.learningProgress.positionsAnalyzed = positions.size;
    }

    return stats;
  }

  private async saveSession(session: ConversationSession): Promise<void> {
    // Update memory
    this.sessions.set(session.id, session);

    // Update cache
    if (this.cache) {
      await this.cache.set(
        `session:${session.id}`,
        session,
        3600, // 1 hour
        ["session", `user:${session.userId}`]
      );
    }
  }

  private generateSessionTitle(
    sessionType: ConversationSession["context"]["sessionType"],
    context?: Partial<ConversationSession["context"]>
  ): string {
    const date = new Date().toLocaleDateString();

    switch (sessionType) {
      case "analysis":
        return `Position Analysis - ${date}`;
      case "training":
        return `Training Session - ${date}`;
      case "coaching":
        return `Coaching Session - ${date}`;
      case "review":
        return `Game Review - ${date}`;
      default:
        return `Chess Discussion - ${date}`;
    }
  }

  private generateContextualTitle(userMessage: string, context: PromptContext): string {
    // Extract key elements from the first user message
    const message = userMessage.toLowerCase();

    if (message.includes("opening")) {
      return `Opening Discussion - ${context.gamePhase || "Analysis"}`;
    }
    if (message.includes("tactic") || message.includes("combination")) {
      return `Tactical Training - ${new Date().toLocaleDateString()}`;
    }
    if (message.includes("endgame")) {
      return `Endgame Study - ${new Date().toLocaleDateString()}`;
    }
    if (message.includes("mistake") || message.includes("blunder")) {
      return `Mistake Analysis - ${new Date().toLocaleDateString()}`;
    }
    if (message.includes("position")) {
      return `Position Analysis - ${new Date().toLocaleDateString()}`;
    }

    return `Chess Discussion - ${new Date().toLocaleDateString()}`;
  }

  private startCleanupTimer(): void {
    // Clean up inactive sessions every hour
    setInterval(() => {
      this.cleanupInactiveSessions();
    }, 3600000); // 1 hour
  }

  private async cleanupInactiveSessions(): Promise<void> {
    const now = Date.now();
    const expiredSessions: string[] = [];

    for (const [sessionId, session] of this.sessions) {
      if (
        session.status === "active" &&
        now - session.lastActivity > this.SESSION_TIMEOUT_MS
      ) {
        // Auto-pause inactive sessions
        session.status = "paused";
        await this.saveSession(session);
      }

      // Delete very old completed sessions (older than 30 days)
      if (
        session.status === "completed" &&
        now - session.lastActivity > 30 * 24 * 60 * 60 * 1000
      ) {
        expiredSessions.push(sessionId);
      }
    }

    // Delete expired sessions
    for (const sessionId of expiredSessions) {
      await this.deleteSession(sessionId);
    }
  }
}