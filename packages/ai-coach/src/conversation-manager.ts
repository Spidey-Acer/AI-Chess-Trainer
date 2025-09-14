import { ExplanationRequest, ClaudeResponse, CoachingContext } from './claude-client';
import { ChessMove, ChessPosition } from '@chessmind/chess-engine';

export interface ConversationMessage {
  id: string;
  timestamp: number;
  type: 'user' | 'assistant';
  content: string;
  metadata?: {
    request?: ExplanationRequest;
    response?: ClaudeResponse;
    position?: string; // FEN
    move?: string;     // SAN
  };
}

export interface ConversationThread {
  id: string;
  userId: string;
  gameId?: string;
  startTime: number;
  lastActivity: number;
  messages: ConversationMessage[];
  context: {
    currentPosition: ChessPosition;
    gamePhase: 'opening' | 'middlegame' | 'endgame';
    userLevel: string;
    personality: string;
    sessionGoals?: string[];
    learningFocus?: string[];
  };
  summary?: string;
  topics: string[];
  sentiment: 'positive' | 'neutral' | 'frustrated' | 'engaged';
}

export interface ConversationConfig {
  maxMessages: number;
  maxThreadAge: number; // milliseconds
  contextWindow: number; // number of recent messages to include
  enableSummary: boolean;
  enableTopicTracking: boolean;
  enableSentimentAnalysis: boolean;
  autoSaveInterval: number; // milliseconds
}

export class ChessConversationManager {
  private threads = new Map<string, ConversationThread>();
  private activeThreads = new Set<string>();
  private saveTimer: NodeJS.Timeout | null = null;

  constructor(private config: ConversationConfig) {
    if (config.autoSaveInterval > 0) {
      this.startAutoSave();
    }
  }

  createThread(
    userId: string,
    initialContext: CoachingContext,
    gameId?: string
  ): ConversationThread {
    const threadId = this.generateThreadId();

    const thread: ConversationThread = {
      id: threadId,
      userId,
      gameId,
      startTime: Date.now(),
      lastActivity: Date.now(),
      messages: [],
      context: {
        currentPosition: initialContext.currentPosition,
        gamePhase: initialContext.gamePhase,
        userLevel: initialContext.userLevel,
        personality: initialContext.personality,
        sessionGoals: [],
        learningFocus: [],
      },
      topics: [],
      sentiment: 'neutral',
    };

    this.threads.set(threadId, thread);
    this.activeThreads.add(threadId);

    return thread;
  }

  addMessage(
    threadId: string,
    type: 'user' | 'assistant',
    content: string,
    metadata?: ConversationMessage['metadata']
  ): ConversationMessage {
    const thread = this.threads.get(threadId);
    if (!thread) {
      throw new Error(`Thread ${threadId} not found`);
    }

    const message: ConversationMessage = {
      id: this.generateMessageId(),
      timestamp: Date.now(),
      type,
      content,
      metadata,
    };

    thread.messages.push(message);
    thread.lastActivity = Date.now();

    // Update conversation context
    this.updateThreadContext(thread, message);

    // Trim messages if needed
    this.trimMessages(thread);

    // Update topics and sentiment
    if (this.config.enableTopicTracking) {
      this.updateTopics(thread, message);
    }

    if (this.config.enableSentimentAnalysis) {
      this.updateSentiment(thread, message);
    }

    return message;
  }

  getConversationHistory(threadId: string, limit?: number): ConversationMessage[] {
    const thread = this.threads.get(threadId);
    if (!thread) return [];

    const messages = thread.messages;
    if (limit && messages.length > limit) {
      return messages.slice(-limit);
    }

    return messages;
  }

  buildContextualPrompt(
    threadId: string,
    newRequest: ExplanationRequest
  ): {
    enhancedPrompt: string;
    conversationContext: string;
    continuity: string[];
  } {
    const thread = this.threads.get(threadId);
    if (!thread) {
      return {
        enhancedPrompt: '',
        conversationContext: '',
        continuity: [],
      };
    }

    const recentMessages = this.getRecentMessages(thread);
    const conversationContext = this.buildConversationContext(thread, recentMessages);
    const continuity = this.identifyContinuityElements(thread, newRequest);

    const enhancedPrompt = this.enhancePromptWithHistory(
      newRequest,
      conversationContext,
      continuity
    );

    return {
      enhancedPrompt,
      conversationContext,
      continuity,
    };
  }

  private getRecentMessages(thread: ConversationThread): ConversationMessage[] {
    const contextWindow = this.config.contextWindow;
    return thread.messages.slice(-contextWindow);
  }

  private buildConversationContext(
    thread: ConversationThread,
    recentMessages: ConversationMessage[]
  ): string {
    if (recentMessages.length === 0) return '';

    const context = [`CONVERSATION CONTEXT:`];

    // Add session goals if any
    if (thread.context.sessionGoals && thread.context.sessionGoals.length > 0) {
      context.push(`Session Goals: ${thread.context.sessionGoals.join(', ')}`);
    }

    // Add learning focus
    if (thread.context.learningFocus && thread.context.learningFocus.length > 0) {
      context.push(`Learning Focus: ${thread.context.learningFocus.join(', ')}`);
    }

    // Add recent topics
    if (thread.topics.length > 0) {
      context.push(`Recent Topics: ${thread.topics.slice(-5).join(', ')}`);
    }

    // Add sentiment
    context.push(`User Sentiment: ${thread.sentiment}`);

    // Add recent conversation
    context.push(`\nRECENT CONVERSATION:`);

    recentMessages.forEach((msg, index) => {
      const role = msg.type === 'user' ? 'Student' : 'Coach';
      const timestamp = new Date(msg.timestamp).toISOString().slice(11, 19);
      context.push(`[${timestamp}] ${role}: ${msg.content.slice(0, 150)}${msg.content.length > 150 ? '...' : ''}`);
    });

    return context.join('\n');
  }

  private identifyContinuityElements(
    thread: ConversationThread,
    newRequest: ExplanationRequest
  ): string[] {
    const continuity: string[] = [];

    // Check for position changes
    const lastPosition = thread.context.currentPosition.fen;
    const currentPosition = newRequest.context.currentPosition.fen;

    if (lastPosition !== currentPosition) {
      continuity.push('Position has changed since last discussion');
    }

    // Check for recurring themes
    const recentMessages = this.getRecentMessages(thread);
    const currentTopic = this.extractTopicFromRequest(newRequest);

    if (thread.topics.includes(currentTopic)) {
      continuity.push(`Continuing discussion about ${currentTopic}`);
    }

    // Check for follow-up questions
    const lastMessage = recentMessages[recentMessages.length - 1];
    if (lastMessage && lastMessage.type === 'assistant') {
      const hasQuestion = lastMessage.content.includes('?');
      if (hasQuestion) {
        continuity.push('Responding to previous question');
      }
    }

    // Check for mistake patterns
    if (newRequest.type === 'tactical' && thread.topics.includes('mistakes')) {
      continuity.push('Building on previous mistake analysis');
    }

    return continuity;
  }

  private enhancePromptWithHistory(
    request: ExplanationRequest,
    conversationContext: string,
    continuity: string[]
  ): string {
    const basePrompt = this.buildBasePrompt(request);

    let enhancedPrompt = basePrompt;

    if (conversationContext) {
      enhancedPrompt = `${conversationContext}\n\n${enhancedPrompt}`;
    }

    if (continuity.length > 0) {
      const continuityText = `\nCONTEXT CONTINUITY:\n${continuity.map(c => `- ${c}`).join('\n')}`;
      enhancedPrompt += continuityText;
    }

    enhancedPrompt += `\n\nPlease provide a response that builds on our conversation history and maintains continuity with previous discussions.`;

    return enhancedPrompt;
  }

  private buildBasePrompt(request: ExplanationRequest): string {
    // This would normally use the prompt templates, but for now a basic implementation
    switch (request.type) {
      case 'move':
        return `Explain the move ${request.specificMove?.san} in the current position.`;
      case 'position':
        return `Analyze the current chess position.`;
      case 'opening':
        return `Explain the opening ${request.opening?.name}.`;
      default:
        return `Provide chess guidance for this ${request.type} situation.`;
    }
  }

  private updateThreadContext(thread: ConversationThread, message: ConversationMessage): void {
    // Update position if available
    if (message.metadata?.position) {
      thread.context.currentPosition = { fen: message.metadata.position } as ChessPosition;
    }

    // Extract learning goals from user messages
    if (message.type === 'user') {
      const goals = this.extractLearningGoals(message.content);
      if (goals.length > 0) {
        thread.context.sessionGoals = [...(thread.context.sessionGoals || []), ...goals];
        // Keep only the most recent goals
        thread.context.sessionGoals = thread.context.sessionGoals.slice(-5);
      }
    }
  }

  private extractLearningGoals(content: string): string[] {
    const goals: string[] = [];
    const goalPatterns = [
      /want to learn (about )?(.+?)(?:\.|$)/gi,
      /help me (with |understand )?(.+?)(?:\.|$)/gi,
      /struggling with (.+?)(?:\.|$)/gi,
      /improve (?:my )?(.+?)(?:\.|$)/gi,
    ];

    goalPatterns.forEach(pattern => {
      const matches = content.matchAll(pattern);
      for (const match of matches) {
        if (match[2]) {
          goals.push(match[2].trim());
        }
      }
    });

    return goals.filter(goal => goal.length > 3 && goal.length < 50);
  }

  private updateTopics(thread: ConversationThread, message: ConversationMessage): void {
    const topics = this.extractTopics(message.content);

    topics.forEach(topic => {
      if (!thread.topics.includes(topic)) {
        thread.topics.push(topic);
      }
    });

    // Keep only recent topics
    if (thread.topics.length > 20) {
      thread.topics = thread.topics.slice(-15);
    }
  }

  private extractTopics(content: string): string[] {
    const chessTopics = [
      'opening', 'middlegame', 'endgame', 'tactics', 'strategy', 'blunder', 'mistake',
      'sacrifice', 'attack', 'defense', 'pawn structure', 'piece activity', 'king safety',
      'development', 'center control', 'calculation', 'pattern recognition', 'time management',
      'psychology', 'preparation', 'analysis', 'evaluation', 'planning'
    ];

    const foundTopics: string[] = [];
    const lowerContent = content.toLowerCase();

    chessTopics.forEach(topic => {
      if (lowerContent.includes(topic)) {
        foundTopics.push(topic);
      }
    });

    return foundTopics;
  }

  private extractTopicFromRequest(request: ExplanationRequest): string {
    switch (request.type) {
      case 'move': return 'move analysis';
      case 'position': return 'position evaluation';
      case 'opening': return 'opening theory';
      case 'tactical': return 'tactics';
      case 'strategic': return 'strategy';
      case 'endgame': return 'endgame';
      default: return 'general';
    }
  }

  private updateSentiment(thread: ConversationThread, message: ConversationMessage): void {
    if (message.type === 'user') {
      const sentiment = this.analyzeSentiment(message.content);
      thread.sentiment = sentiment;
    }
  }

  private analyzeSentiment(content: string): ConversationThread['sentiment'] {
    const lowerContent = content.toLowerCase();

    const frustratedWords = ['confused', 'don\'t understand', 'difficult', 'hard', 'stuck', 'frustrated'];
    const positiveWords = ['thanks', 'helpful', 'great', 'good', 'understand', 'clear', 'awesome'];
    const engagedWords = ['interesting', 'why', 'how', 'what if', 'curious', 'more'];

    const frustratedCount = frustratedWords.filter(word => lowerContent.includes(word)).length;
    const positiveCount = positiveWords.filter(word => lowerContent.includes(word)).length;
    const engagedCount = engagedWords.filter(word => lowerContent.includes(word)).length;

    if (frustratedCount > 0) return 'frustrated';
    if (positiveCount > engagedCount) return 'positive';
    if (engagedCount > 0) return 'engaged';

    return 'neutral';
  }

  private trimMessages(thread: ConversationThread): void {
    if (thread.messages.length > this.config.maxMessages) {
      const excess = thread.messages.length - this.config.maxMessages;

      // Create summary before removing old messages
      if (this.config.enableSummary && !thread.summary) {
        thread.summary = this.createThreadSummary(thread, thread.messages.slice(0, excess + 5));
      }

      thread.messages = thread.messages.slice(excess);
    }
  }

  private createThreadSummary(thread: ConversationThread, messages: ConversationMessage[]): string {
    const topics = new Set<string>();
    const keyPoints: string[] = [];

    messages.forEach(msg => {
      const msgTopics = this.extractTopics(msg.content);
      msgTopics.forEach(topic => topics.add(topic));

      if (msg.type === 'assistant' && msg.content.length > 100) {
        keyPoints.push(msg.content.slice(0, 100) + '...');
      }
    });

    return `Session covered: ${Array.from(topics).join(', ')}. Key discussions: ${keyPoints.slice(0, 3).join(' | ')}`;
  }

  getThread(threadId: string): ConversationThread | undefined {
    return this.threads.get(threadId);
  }

  getActiveThreads(userId: string): ConversationThread[] {
    return Array.from(this.threads.values())
      .filter(thread => thread.userId === userId && this.activeThreads.has(thread.id))
      .sort((a, b) => b.lastActivity - a.lastActivity);
  }

  closeThread(threadId: string): void {
    this.activeThreads.delete(threadId);

    const thread = this.threads.get(threadId);
    if (thread && this.config.enableSummary) {
      thread.summary = this.createThreadSummary(thread, thread.messages);
    }
  }

  cleanupOldThreads(): number {
    const cutoffTime = Date.now() - this.config.maxThreadAge;
    let cleaned = 0;

    for (const [threadId, thread] of this.threads.entries()) {
      if (thread.lastActivity < cutoffTime) {
        this.closeThread(threadId);
        this.threads.delete(threadId);
        cleaned++;
      }
    }

    return cleaned;
  }

  private startAutoSave(): void {
    this.saveTimer = setInterval(() => {
      this.cleanupOldThreads();
    }, this.config.autoSaveInterval);
  }

  private generateThreadId(): string {
    return `thread_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private generateMessageId(): string {
    return `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  getStats(): {
    totalThreads: number;
    activeThreads: number;
    totalMessages: number;
    averageMessagesPerThread: number;
    sentimentDistribution: Record<string, number>;
    topTopics: Array<{topic: string; count: number}>;
  } {
    const totalThreads = this.threads.size;
    const activeThreadsCount = this.activeThreads.size;

    let totalMessages = 0;
    const sentimentCounts: Record<string, number> = {};
    const topicCounts: Record<string, number> = {};

    for (const thread of this.threads.values()) {
      totalMessages += thread.messages.length;

      sentimentCounts[thread.sentiment] = (sentimentCounts[thread.sentiment] || 0) + 1;

      thread.topics.forEach(topic => {
        topicCounts[topic] = (topicCounts[topic] || 0) + 1;
      });
    }

    const topTopics = Object.entries(topicCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 10)
      .map(([topic, count]) => ({ topic, count }));

    return {
      totalThreads,
      activeThreads: activeThreadsCount,
      totalMessages,
      averageMessagesPerThread: totalThreads > 0 ? totalMessages / totalThreads : 0,
      sentimentDistribution: sentimentCounts,
      topTopics,
    };
  }

  shutdown(): void {
    if (this.saveTimer) {
      clearInterval(this.saveTimer);
      this.saveTimer = null;
    }
  }
}

export const getDefaultConversationConfig = (): ConversationConfig => ({
  maxMessages: 100,
  maxThreadAge: 24 * 60 * 60 * 1000, // 24 hours
  contextWindow: 10,
  enableSummary: true,
  enableTopicTracking: true,
  enableSentimentAnalysis: true,
  autoSaveInterval: 5 * 60 * 1000, // 5 minutes
});