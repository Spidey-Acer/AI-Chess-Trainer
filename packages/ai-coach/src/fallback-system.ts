import { ExplanationRequest, ClaudeResponse } from './claude-client';
import { ChessMove, ChessPosition, Opening } from '@chessmind/chess-engine';

export interface FallbackConfig {
  enableLocalFallbacks: boolean;
  enableTemplatedResponses: boolean;
  enableBasicAnalysis: boolean;
  maxRetries: number;
  retryDelay: number;
  circuitBreakerThreshold: number;    // Failures before opening circuit
  circuitBreakerTimeout: number;      // Time before trying again (ms)
  degradationMode: 'graceful' | 'minimal' | 'offline';
}

export interface FallbackResponse extends ClaudeResponse {
  fallbackUsed: boolean;
  fallbackReason: string;
  fallbackType: 'template' | 'analysis' | 'cached' | 'basic';
  degradedQuality: boolean;
}

export class ChessCoachFallbackSystem {
  private circuitOpen = false;
  private failureCount = 0;
  private lastFailureTime = 0;
  private basicAnalysisEngine: BasicChessAnalyzer;

  constructor(private config: FallbackConfig) {
    this.basicAnalysisEngine = new BasicChessAnalyzer();
  }

  async handleAPIFailure(
    request: ExplanationRequest,
    error: Error,
    retryCount: number
  ): Promise<FallbackResponse> {
    // Record the failure
    this.recordFailure();

    // If circuit is open and timeout hasn't passed, return fallback immediately
    if (this.isCircuitOpen()) {
      return this.getFallbackResponse(request, 'Circuit breaker active', 'basic');
    }

    // If we've exceeded retry limit, use fallbacks
    if (retryCount >= this.config.maxRetries) {
      return this.getFallbackResponse(request, 'Max retries exceeded', 'template');
    }

    // Otherwise, let the caller retry
    throw error;
  }

  private recordFailure(): void {
    this.failureCount++;
    this.lastFailureTime = Date.now();

    if (this.failureCount >= this.config.circuitBreakerThreshold) {
      this.circuitOpen = true;
      console.warn(`Circuit breaker opened after ${this.failureCount} failures`);
    }
  }

  private isCircuitOpen(): boolean {
    if (!this.circuitOpen) return false;

    // Check if timeout has passed to try closing circuit
    const timeSinceFailure = Date.now() - this.lastFailureTime;
    if (timeSinceFailure > this.config.circuitBreakerTimeout) {
      this.circuitOpen = false;
      this.failureCount = 0;
      console.log('Circuit breaker closed - attempting to reconnect');
      return false;
    }

    return true;
  }

  recordSuccess(): void {
    if (this.circuitOpen) {
      console.log('API call succeeded - circuit breaker reset');
    }
    this.circuitOpen = false;
    this.failureCount = 0;
  }

  private async getFallbackResponse(
    request: ExplanationRequest,
    reason: string,
    type: FallbackResponse['fallbackType']
  ): Promise<FallbackResponse> {
    let response: ClaudeResponse;

    switch (this.config.degradationMode) {
      case 'graceful':
        response = await this.getGracefulFallback(request);
        break;
      case 'minimal':
        response = this.getMinimalFallback(request);
        break;
      case 'offline':
        response = this.getOfflineFallback(request);
        break;
      default:
        response = this.getMinimalFallback(request);
    }

    return {
      ...response,
      fallbackUsed: true,
      fallbackReason: reason,
      fallbackType: type,
      degradedQuality: true,
    };
  }

  private async getGracefulFallback(request: ExplanationRequest): Promise<ClaudeResponse> {
    // Try basic analysis first if enabled
    if (this.config.enableBasicAnalysis) {
      try {
        const analysis = await this.basicAnalysisEngine.analyze(request);
        if (analysis) {
          return {
            explanation: analysis.explanation,
            keyPoints: analysis.keyPoints,
            suggestions: analysis.suggestions,
            confidence: 0.6, // Lower confidence for fallback
            difficulty: 'intermediate',
          };
        }
      } catch (error) {
        console.warn('Basic analysis failed, falling back to templates');
      }
    }

    // Fall back to templated responses
    return this.getTemplatedResponse(request);
  }

  private getMinimalFallback(request: ExplanationRequest): ClaudeResponse {
    const { type, context } = request;

    const baseResponse = {
      explanation: `I'm temporarily unable to provide detailed analysis. The ${type} you've selected is important to understand.`,
      keyPoints: [
        'AI analysis is temporarily unavailable',
        'Consider consulting chess resources',
        'Practice similar positions',
      ],
      suggestions: [
        'Try again in a few minutes',
        'Review basic chess principles',
        'Study similar positions',
      ],
      confidence: 0.3,
      difficulty: context.userLevel as 'beginner' | 'intermediate' | 'advanced',
    };

    // Add type-specific content
    switch (type) {
      case 'move':
        baseResponse.explanation = 'I cannot analyze this specific move right now, but every move should have a clear purpose.';
        baseResponse.keyPoints = [
          'Every move should improve your position',
          'Consider safety, development, and activity',
          'Look for tactical opportunities',
        ];
        break;

      case 'position':
        baseResponse.explanation = 'Position analysis is temporarily unavailable. Focus on basic evaluation criteria.';
        baseResponse.keyPoints = [
          'Evaluate material balance',
          'Consider piece activity and coordination',
          'Assess king safety for both sides',
        ];
        break;

      case 'opening':
        baseResponse.explanation = 'Opening analysis is unavailable. Focus on fundamental opening principles.';
        baseResponse.keyPoints = [
          'Develop pieces toward the center',
          'Control central squares',
          'Ensure king safety with castling',
        ];
        break;
    }

    return baseResponse;
  }

  private getOfflineFallback(request: ExplanationRequest): ClaudeResponse {
    return {
      explanation: 'Chess analysis is currently offline. Please try again later.',
      keyPoints: [
        'Analysis service is temporarily unavailable',
        'Your chess skills are still developing',
        'Keep practicing and studying',
      ],
      suggestions: [
        'Try again in a few minutes',
        'Practice tactical puzzles',
        'Review chess fundamentals',
      ],
      confidence: 0.1,
      difficulty: 'beginner',
    };
  }

  private getTemplatedResponse(request: ExplanationRequest): ClaudeResponse {
    const templates = new FallbackTemplates();
    return templates.getResponse(request);
  }

  getSystemStatus(): {
    circuitOpen: boolean;
    failureCount: number;
    lastFailureTime: number;
    degradationMode: string;
    nextRetryTime?: number;
  } {
    return {
      circuitOpen: this.circuitOpen,
      failureCount: this.failureCount,
      lastFailureTime: this.lastFailureTime,
      degradationMode: this.config.degradationMode,
      nextRetryTime: this.circuitOpen ? this.lastFailureTime + this.config.circuitBreakerTimeout : undefined,
    };
  }

  updateConfig(newConfig: Partial<FallbackConfig>): void {
    this.config = { ...this.config, ...newConfig };
  }

  resetCircuitBreaker(): void {
    this.circuitOpen = false;
    this.failureCount = 0;
    this.lastFailureTime = 0;
  }
}

class BasicChessAnalyzer {
  async analyze(request: ExplanationRequest): Promise<{
    explanation: string;
    keyPoints: string[];
    suggestions: string[];
  } | null> {
    try {
      const { type, context, specificMove } = request;

      switch (type) {
        case 'move':
          return this.analyzeMoveBasic(specificMove!, context);
        case 'position':
          return this.analyzePositionBasic(context.currentPosition, context);
        case 'opening':
          return this.analyzeOpeningBasic(request.opening!, context);
        default:
          return null;
      }
    } catch (error) {
      console.error('Basic analysis error:', error);
      return null;
    }
  }

  private analyzeMoveBasic(move: ChessMove, context: any): {
    explanation: string;
    keyPoints: string[];
    suggestions: string[];
  } {
    const keyPoints: string[] = [];
    const suggestions: string[] = [];
    let explanation = `The move ${move.san} `;

    // Basic move categorization
    if (move.flags.includes('c')) {
      explanation += 'captures material, which is generally good. ';
      keyPoints.push('Material gain through capture');
      suggestions.push('Always calculate if captures are safe');
    }

    if (move.flags.includes('+')) {
      explanation += 'gives check, forcing the opponent to respond to the king threat. ';
      keyPoints.push('Forces opponent response with check');
      suggestions.push('Look for follow-up tactics after checks');
    }

    if (move.flags.includes('#')) {
      explanation += 'delivers checkmate! The game is won.';
      keyPoints.push('Checkmate - game winning move');
      suggestions.push('Study mating patterns to find these faster');
    }

    // Basic piece movement analysis
    const piece = move.piece.toLowerCase();
    switch (piece) {
      case 'p':
        keyPoints.push('Pawn moves are permanent - consider carefully');
        suggestions.push('Pawns support pieces and control squares');
        break;
      case 'n':
        keyPoints.push('Knights are effective in closed positions');
        suggestions.push('Knights work well on outposts');
        break;
      case 'b':
        keyPoints.push('Bishops need open diagonals to be effective');
        suggestions.push('Place bishops on long diagonals when possible');
        break;
      case 'r':
        keyPoints.push('Rooks belong on open files and ranks');
        suggestions.push('Connect rooks and place them actively');
        break;
      case 'q':
        keyPoints.push('The queen is powerful but also a target');
        suggestions.push('Develop other pieces before bringing out the queen');
        break;
      case 'k':
        keyPoints.push('King safety is crucial');
        suggestions.push('Castle early and keep the king protected');
        break;
    }

    if (!explanation.includes('delivers checkmate')) {
      explanation += 'Consider if this move improves your position and follows basic principles.';
    }

    return { explanation, keyPoints, suggestions };
  }

  private analyzePositionBasic(position: ChessPosition, context: any): {
    explanation: string;
    keyPoints: string[];
    suggestions: string[];
  } {
    const keyPoints: string[] = [
      'Evaluate material balance',
      'Look for tactical opportunities',
      'Consider king safety',
      'Assess piece activity',
    ];

    const suggestions: string[] = [
      'Calculate forcing moves first',
      'Improve your worst-placed piece',
      'Look for weak squares to exploit',
      'Create and execute a plan',
    ];

    let explanation = 'This position requires careful evaluation. ';

    // Basic game phase detection
    switch (context.gamePhase) {
      case 'opening':
        explanation += 'In the opening, focus on development, center control, and king safety.';
        keyPoints.unshift('Opening principle: develop pieces toward center');
        suggestions.unshift('Castle early for king safety');
        break;
      case 'middlegame':
        explanation += 'In the middlegame, create and execute plans while staying tactically alert.';
        keyPoints.unshift('Middlegame: plans and tactics are key');
        suggestions.unshift('Look for tactical patterns');
        break;
      case 'endgame':
        explanation += 'In the endgame, precision and technique become crucial.';
        keyPoints.unshift('Endgame: activate your king');
        suggestions.unshift('Study basic endgame principles');
        break;
    }

    return { explanation, keyPoints, suggestions };
  }

  private analyzeOpeningBasic(opening: Opening, context: any): {
    explanation: string;
    keyPoints: string[];
    suggestions: string[];
  } {
    return {
      explanation: `The ${opening.name} is a solid opening choice that follows basic opening principles.`,
      keyPoints: [
        'Follows opening principles',
        'Develops pieces toward center',
        'Prepares for middlegame plans',
      ],
      suggestions: [
        'Study typical pawn structures',
        'Learn common tactical motifs',
        'Practice resulting middlegame positions',
      ],
    };
  }
}

class FallbackTemplates {
  private templates: Map<string, any> = new Map();

  constructor() {
    this.initializeTemplates();
  }

  getResponse(request: ExplanationRequest): ClaudeResponse {
    const key = this.getTemplateKey(request);
    const template = this.templates.get(key) || this.templates.get('default');

    return {
      explanation: this.fillTemplate(template.explanation, request),
      keyPoints: template.keyPoints,
      suggestions: template.suggestions,
      confidence: 0.4, // Lower confidence for template responses
      difficulty: request.context.userLevel as 'beginner' | 'intermediate' | 'advanced',
    };
  }

  private getTemplateKey(request: ExplanationRequest): string {
    return `${request.type}_${request.context.userLevel}`;
  }

  private fillTemplate(template: string, request: ExplanationRequest): string {
    return template
      .replace('{move}', request.specificMove?.san || 'the move')
      .replace('{position}', 'this position')
      .replace('{phase}', request.context.gamePhase);
  }

  private initializeTemplates(): void {
    // Default template
    this.templates.set('default', {
      explanation: 'I cannot provide detailed analysis right now, but chess improvement comes from understanding patterns and principles.',
      keyPoints: [
        'Focus on fundamental principles',
        'Look for tactical patterns',
        'Develop a plan',
      ],
      suggestions: [
        'Study basic tactics',
        'Practice endgames',
        'Analyze master games',
      ],
    });

    // Move explanation templates
    this.templates.set('move_beginner', {
      explanation: 'Every move should have a purpose. {move} should follow basic chess principles like development, safety, and activity.',
      keyPoints: [
        'Consider what the move accomplishes',
        'Check if it follows opening principles',
        'Ensure it doesn\'t create weaknesses',
      ],
      suggestions: [
        'Always look for tactical opportunities',
        'Develop pieces before attacking',
        'Keep your king safe',
      ],
    });

    this.templates.set('move_intermediate', {
      explanation: '{move} needs to be evaluated based on positional and tactical factors in {phase} phase.',
      keyPoints: [
        'Evaluate tactical consequences',
        'Consider positional improvements',
        'Look at opponent\'s threats',
      ],
      suggestions: [
        'Calculate variations deeply',
        'Compare with alternatives',
        'Consider long-term plans',
      ],
    });

    // Position analysis templates
    this.templates.set('position_beginner', {
      explanation: 'When analyzing {position}, start with basic elements: material, piece activity, and king safety.',
      keyPoints: [
        'Count material advantage',
        'Look for active vs passive pieces',
        'Check both kings\' safety',
      ],
      suggestions: [
        'Improve your worst piece',
        'Look for simple tactics',
        'Follow basic principles',
      ],
    });

    // Add more templates as needed...
  }
}

export const getDefaultFallbackConfig = (): FallbackConfig => ({
  enableLocalFallbacks: true,
  enableTemplatedResponses: true,
  enableBasicAnalysis: true,
  maxRetries: 3,
  retryDelay: 1000,
  circuitBreakerThreshold: 5,
  circuitBreakerTimeout: 60000, // 1 minute
  degradationMode: 'graceful',
});