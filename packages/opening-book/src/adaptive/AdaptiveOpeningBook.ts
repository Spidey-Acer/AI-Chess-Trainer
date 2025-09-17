import { EventEmitter } from 'events';

export interface OpeningMove {
  san: string;
  uci: string;
  fen: string;
  popularity: number;
  winRate: number;
  drawRate: number;
  lossRate: number;
  averageRating: number;
  gamesPlayed: number;
  novelty: boolean;
  lastPlayed: Date;
  evaluationScore?: number;
  engineDepth?: number;
  theoreticalAssessment: 'excellent' | 'good' | 'equal' | 'slight_advantage' | 'disadvantage' | 'poor';
  categories: OpeningCategory[];
}

export interface OpeningVariation {
  id: string;
  name: string;
  eco: string;
  moves: string[];
  fen: string;
  popularity: number;
  successRate: number;
  difficulty: 'beginner' | 'intermediate' | 'advanced' | 'expert';
  characteristics: string[];
  typicalPieces: {
    whiteKing: string;
    blackKing: string;
    centerControl: number;
    development: number;
    kingSafety: number;
  };
  keyIdeas: string[];
  commonContinuations: OpeningMove[];
  masterGames: {
    white: string;
    black: string;
    result: string;
    year: number;
    event: string;
    moves: string[];
  }[];
}

export interface OpeningCategory {
  type: 'tactical' | 'positional' | 'sharp' | 'solid' | 'gambit' | 'hypermodern' | 'classical';
  strength: number;
  description?: string;
}

export interface PlayerOpeningPreferences {
  userId: string;
  playingStyle: 'aggressive' | 'positional' | 'tactical' | 'solid' | 'universal';
  preferredComplexity: 'simple' | 'moderate' | 'complex' | 'very_complex';
  riskTolerance: number; // 0-100
  timePreference: 'blitz' | 'rapid' | 'classical' | 'correspondence';
  strengthLevel: number; // 800-3000 rating range
  favoriteOpenings: string[];
  avoidedOpenings: string[];
  learningGoals: {
    goal: string;
    priority: number;
    targetDate?: Date;
  }[];
  recentPerformance: {
    opening: string;
    results: ('win' | 'draw' | 'loss')[];
    avgAccuracy: number;
    lastPlayed: Date;
  }[];
}

export interface OpeningRecommendation {
  move: OpeningMove;
  confidence: number;
  reasoning: string[];
  alternativeMoves: OpeningMove[];
  learningValue: number;
  adaptationScore: number;
  personalizedFactors: {
    styleMatch: number;
    successRate: number;
    noveltySurprise: number;
    preparation: number;
  };
}

export interface OpeningBookConfig {
  sources: ('lichess' | 'masters' | 'engines' | 'custom')[];
  minimumGames: number;
  minimumRating: number;
  timeControl: 'all' | 'blitz' | 'rapid' | 'classical';
  includeNoveltiesAfter: Date;
  adaptationStrength: number; // 0-100 how much to adapt to player
  explorationFactor: number; // 0-100 balance between known good moves and exploration
}

export class AdaptiveOpeningBook extends EventEmitter {
  private openingDatabase = new Map<string, OpeningVariation>();
  private positionDatabase = new Map<string, OpeningMove[]>();
  private playerPreferences = new Map<string, PlayerOpeningPreferences>();
  private bookConfig: OpeningBookConfig;
  private moveFrequency = new Map<string, Map<string, number>>();
  private personalizedBooks = new Map<string, Map<string, OpeningMove[]>>();

  constructor(config: OpeningBookConfig) {
    super();
    this.bookConfig = config;
    this.initializeDatabase();
  }

  private async initializeDatabase(): Promise<void> {
    await this.loadMasterDatabase();
    await this.loadLichessDatabase();
    await this.loadEngineEvaluations();
    this.emit('databaseInitialized');
  }

  private async loadMasterDatabase(): Promise<void> {
    // Mock loading master games database
    const masterOpenings: OpeningVariation[] = [
      {
        id: 'italian_game',
        name: 'Italian Game',
        eco: 'C50',
        moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4'],
        fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3',
        popularity: 85,
        successRate: 52.3,
        difficulty: 'beginner',
        characteristics: ['open_game', 'quick_development', 'central_control'],
        typicalPieces: {
          whiteKing: 'g1',
          blackKing: 'g8',
          centerControl: 65,
          development: 70,
          kingSafety: 80
        },
        keyIdeas: [
          'Quick development of pieces',
          'Control of center with e4',
          'Bishop targets f7 weakness',
          'Castle kingside early'
        ],
        commonContinuations: [],
        masterGames: []
      },
      {
        id: 'sicilian_najdorf',
        name: 'Sicilian Defense: Najdorf Variation',
        eco: 'B90',
        moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6'],
        fen: 'rnbqkb1r/1p2pppp/p2p1n2/8/3NP3/2N5/PPP2PPP/R1BQKB1R w KQkq - 0 6',
        popularity: 78,
        successRate: 48.7,
        difficulty: 'expert',
        characteristics: ['semi_open', 'sharp', 'complex', 'tactical'],
        typicalPieces: {
          whiteKing: 'g1',
          blackKing: 'g8',
          centerControl: 55,
          development: 60,
          kingSafety: 45
        },
        keyIdeas: [
          'Control of d5 and b5 squares',
          'Kingside attack potential',
          'Complex pawn structure',
          'Rich tactical possibilities'
        ],
        commonContinuations: [],
        masterGames: []
      },
      {
        id: 'queens_gambit',
        name: 'Queen\'s Gambit Declined',
        eco: 'D30',
        moves: ['d4', 'd5', 'c4', 'e6'],
        fen: 'rnbqkbnr/ppp2ppp/4p3/3p4/2PP4/8/PP2PPPP/RNBQKBNR w KQkq - 0 3',
        popularity: 92,
        successRate: 54.1,
        difficulty: 'intermediate',
        characteristics: ['closed_game', 'positional', 'solid'],
        typicalPieces: {
          whiteKing: 'g1',
          blackKing: 'g8',
          centerControl: 75,
          development: 65,
          kingSafety: 85
        },
        keyIdeas: [
          'Central pawn tension',
          'Gradual piece development',
          'Long-term positional pressure',
          'Solid pawn structure'
        ],
        commonContinuations: [],
        masterGames: []
      }
    ];

    masterOpenings.forEach(opening => {
      this.openingDatabase.set(opening.id, opening);
    });
  }

  private async loadLichessDatabase(): Promise<void> {
    // Mock loading Lichess statistics
    console.log('Loading Lichess opening statistics...');
  }

  private async loadEngineEvaluations(): Promise<void> {
    // Mock loading engine evaluations
    console.log('Loading engine evaluations...');
  }

  async getRecommendation(
    userId: string,
    currentFen: string,
    gameContext?: {
      opponent?: {
        rating: number;
        style: string;
        recentOpenings: string[];
      };
      timeControl: string;
      importance: number;
    }
  ): Promise<OpeningRecommendation[]> {

    const preferences = this.playerPreferences.get(userId);
    if (!preferences) {
      return this.getGenericRecommendations(currentFen);
    }

    const availableMoves = await this.getMovesForPosition(currentFen);
    const personalizedBook = this.getPersonalizedBook(userId);

    const recommendations: OpeningRecommendation[] = [];

    for (const move of availableMoves) {
      const recommendation = await this.evaluateMove(
        move,
        preferences,
        gameContext,
        currentFen
      );

      if (recommendation.confidence > 30) { // Minimum confidence threshold
        recommendations.push(recommendation);
      }
    }

    // Sort by combined score of confidence and adaptation
    recommendations.sort((a, b) => {
      const scoreA = (a.confidence * 0.6) + (a.adaptationScore * 0.4);
      const scoreB = (b.confidence * 0.6) + (b.adaptationScore * 0.4);
      return scoreB - scoreA;
    });

    this.emit('recommendationGenerated', {
      userId,
      fen: currentFen,
      recommendations: recommendations.slice(0, 5)
    });

    return recommendations.slice(0, 5);
  }

  private async getMovesForPosition(fen: string): Promise<OpeningMove[]> {
    // Mock implementation - in production would query actual opening database
    return [
      {
        san: 'e4',
        uci: 'e2e4',
        fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1',
        popularity: 95,
        winRate: 52.1,
        drawRate: 31.2,
        lossRate: 16.7,
        averageRating: 2150,
        gamesPlayed: 1250000,
        novelty: false,
        lastPlayed: new Date(),
        theoreticalAssessment: 'good',
        categories: [{ type: 'classical', strength: 90 }]
      },
      {
        san: 'd4',
        uci: 'd2d4',
        fen: 'rnbqkbnr/pppppppp/8/8/3P4/8/PPP1PPPP/RNBQKBNR b KQkq d3 0 1',
        popularity: 88,
        winRate: 53.8,
        drawRate: 32.1,
        lossRate: 14.1,
        averageRating: 2180,
        gamesPlayed: 980000,
        novelty: false,
        lastPlayed: new Date(),
        theoreticalAssessment: 'excellent',
        categories: [{ type: 'positional', strength: 85 }]
      },
      {
        san: 'Nf3',
        uci: 'g1f3',
        fen: 'rnbqkbnr/pppppppp/8/8/8/5N2/PPPPPPPP/RNBQKB1R b KQkq - 1 1',
        popularity: 78,
        winRate: 51.2,
        drawRate: 33.8,
        lossRate: 15.0,
        averageRating: 2090,
        gamesPlayed: 720000,
        novelty: false,
        lastPlayed: new Date(),
        theoreticalAssessment: 'good',
        categories: [{ type: 'hypermodern', strength: 75 }]
      }
    ];
  }

  private getPersonalizedBook(userId: string): Map<string, OpeningMove[]> {
    let personalizedBook = this.personalizedBooks.get(userId);

    if (!personalizedBook) {
      personalizedBook = new Map();
      this.personalizedBooks.set(userId, personalizedBook);
    }

    return personalizedBook;
  }

  private async evaluateMove(
    move: OpeningMove,
    preferences: PlayerOpeningPreferences,
    gameContext: any,
    currentFen: string
  ): Promise<OpeningRecommendation> {

    // Calculate base confidence from database statistics
    let confidence = this.calculateBaseConfidence(move);

    // Adjust for player preferences and style
    const styleMatch = this.calculateStyleMatch(move, preferences);
    const personalizedFactors = {
      styleMatch,
      successRate: this.calculatePersonalSuccessRate(move, preferences),
      noveltySurprise: this.calculateNoveltySurprise(move, gameContext),
      preparation: this.calculatePreparationLevel(move, preferences)
    };

    // Apply personalization adjustments
    confidence += (styleMatch - 50) * 0.3;
    confidence += (personalizedFactors.successRate - 50) * 0.4;
    confidence += personalizedFactors.noveltySurprise * 0.1;

    // Context adjustments
    if (gameContext?.opponent) {
      confidence += this.calculateOpponentAdjustment(move, gameContext.opponent);
    }

    // Calculate adaptation score
    const adaptationScore = this.calculateAdaptationScore(move, preferences, gameContext);

    // Generate reasoning
    const reasoning = this.generateReasoning(move, personalizedFactors, styleMatch);

    // Calculate learning value
    const learningValue = this.calculateLearningValue(move, preferences);

    return {
      move,
      confidence: Math.max(0, Math.min(100, confidence)),
      reasoning,
      alternativeMoves: [], // Would be populated with similar moves
      learningValue,
      adaptationScore,
      personalizedFactors
    };
  }

  private calculateBaseConfidence(move: OpeningMove): number {
    // Weight factors: popularity, success rate, games played
    const popularityScore = Math.min(100, move.popularity);
    const successScore = (move.winRate + move.drawRate * 0.5) * 100 / (move.winRate + move.drawRate + move.lossRate);
    const reliabilityScore = Math.min(100, Math.log10(move.gamesPlayed) * 15);

    return (popularityScore * 0.3) + (successScore * 0.5) + (reliabilityScore * 0.2);
  }

  private calculateStyleMatch(move: OpeningMove, preferences: PlayerOpeningPreferences): number {
    let styleMatch = 50; // Base neutral score

    // Analyze opening categories vs player style
    for (const category of move.categories) {
      switch (preferences.playingStyle) {
        case 'aggressive':
          if (category.type === 'tactical' || category.type === 'sharp' || category.type === 'gambit') {
            styleMatch += category.strength * 0.3;
          }
          break;
        case 'positional':
          if (category.type === 'positional' || category.type === 'solid') {
            styleMatch += category.strength * 0.4;
          }
          break;
        case 'tactical':
          if (category.type === 'tactical' || category.type === 'sharp') {
            styleMatch += category.strength * 0.4;
          }
          break;
        case 'solid':
          if (category.type === 'solid' || category.type === 'classical') {
            styleMatch += category.strength * 0.3;
          }
          break;
      }
    }

    // Risk tolerance adjustment
    const riskLevel = this.assessMoveRisk(move);
    const riskMatch = 100 - Math.abs(preferences.riskTolerance - riskLevel);
    styleMatch += (riskMatch - 50) * 0.2;

    return Math.max(0, Math.min(100, styleMatch));
  }

  private assessMoveRisk(move: OpeningMove): number {
    let riskLevel = 50; // Base moderate risk

    for (const category of move.categories) {
      switch (category.type) {
        case 'gambit':
          riskLevel += 25;
          break;
        case 'sharp':
          riskLevel += 15;
          break;
        case 'tactical':
          riskLevel += 10;
          break;
        case 'solid':
          riskLevel -= 15;
          break;
        case 'classical':
          riskLevel -= 10;
          break;
      }
    }

    return Math.max(0, Math.min(100, riskLevel));
  }

  private calculatePersonalSuccessRate(move: OpeningMove, preferences: PlayerOpeningPreferences): number {
    // Look for personal history with this opening
    const personalHistory = preferences.recentPerformance.find(perf =>
      this.moveMatchesOpening(move, perf.opening)
    );

    if (!personalHistory || personalHistory.results.length < 3) {
      // Not enough personal data, use adjusted database stats
      const adjustedWinRate = this.adjustWinRateForRating(move.winRate, move.averageRating, preferences.strengthLevel);
      return adjustedWinRate + (move.drawRate * 0.3); // Draws count as partial success
    }

    // Calculate from personal games
    const wins = personalHistory.results.filter(r => r === 'win').length;
    const draws = personalHistory.results.filter(r => r === 'draw').length;
    const total = personalHistory.results.length;

    return ((wins + draws * 0.5) / total) * 100;
  }

  private adjustWinRateForRating(baseWinRate: number, averageRating: number, playerRating: number): number {
    const ratingDiff = playerRating - averageRating;
    const adjustment = ratingDiff * 0.01; // 1% per 100 rating points

    return Math.max(5, Math.min(95, baseWinRate + adjustment));
  }

  private moveMatchesOpening(move: OpeningMove, openingName: string): boolean {
    // Simple matching logic - in production would be more sophisticated
    return openingName.toLowerCase().includes(move.san.toLowerCase());
  }

  private calculateNoveltySurprise(move: OpeningMove, gameContext: any): number {
    if (!move.novelty) return 0;

    let surpriseValue = 30; // Base novelty value

    // Higher surprise value against specific opponents who haven't seen it
    if (gameContext?.opponent?.recentOpenings) {
      const opponentSeen = gameContext.opponent.recentOpenings.some((opening: string) =>
        this.moveMatchesOpening(move, opening)
      );
      if (!opponentSeen) {
        surpriseValue += 20;
      }
    }

    // Adjust for move recency
    const daysSinceLastPlayed = (Date.now() - move.lastPlayed.getTime()) / (1000 * 60 * 60 * 24);
    if (daysSinceLastPlayed < 30) { // Very recent novelty
      surpriseValue += 15;
    }

    return Math.min(50, surpriseValue);
  }

  private calculatePreparationLevel(move: OpeningMove, preferences: PlayerOpeningPreferences): number {
    // Check if this opening is in player's favorites or recently studied
    if (preferences.favoriteOpenings.some(fav => this.moveMatchesOpening(move, fav))) {
      return 90;
    }

    // Check recent performance (indicates preparation)
    const recentPerf = preferences.recentPerformance.find(perf =>
      this.moveMatchesOpening(move, perf.opening)
    );

    if (recentPerf) {
      const daysSince = (Date.now() - recentPerf.lastPlayed.getTime()) / (1000 * 60 * 60 * 24);
      if (daysSince < 30) {
        return Math.max(60, recentPerf.avgAccuracy);
      }
    }

    return 30; // Low preparation for unfamiliar openings
  }

  private calculateOpponentAdjustment(move: OpeningMove, opponent: any): number {
    let adjustment = 0;

    // Rating difference adjustment
    const ratingDiff = opponent.rating - 1500; // Assume player rating around 1500
    if (ratingDiff > 200) {
      // Against stronger opponents, prefer solid moves
      if (move.categories.some(cat => cat.type === 'solid' || cat.type === 'classical')) {
        adjustment += 10;
      }
    } else if (ratingDiff < -200) {
      // Against weaker opponents, can play more aggressively
      if (move.categories.some(cat => cat.type === 'tactical' || cat.type === 'sharp')) {
        adjustment += 8;
      }
    }

    // Style counter-adjustment
    if (opponent.style === 'aggressive' && move.categories.some(cat => cat.type === 'solid')) {
      adjustment += 5;
    } else if (opponent.style === 'positional' && move.categories.some(cat => cat.type === 'tactical')) {
      adjustment += 5;
    }

    return adjustment;
  }

  private calculateAdaptationScore(move: OpeningMove, preferences: PlayerOpeningPreferences, gameContext: any): number {
    let adaptationScore = 50;

    // Learning goals alignment
    for (const goal of preferences.learningGoals) {
      if (this.moveSupportsLearningGoal(move, goal.goal)) {
        adaptationScore += goal.priority * 0.3;
      }
    }

    // Complexity preference matching
    const moveComplexity = this.assessMoveComplexity(move);
    const complexityMatch = this.matchComplexityPreference(moveComplexity, preferences.preferredComplexity);
    adaptationScore += (complexityMatch - 50) * 0.4;

    // Time control suitability
    const timeControlMatch = this.assessTimeControlSuitability(move, preferences.timePreference);
    adaptationScore += (timeControlMatch - 50) * 0.2;

    return Math.max(0, Math.min(100, adaptationScore));
  }

  private moveSupportsLearningGoal(move: OpeningMove, goal: string): boolean {
    const goalKeywords = goal.toLowerCase().split(' ');
    const moveCharacteristics = move.categories.map(cat => cat.type).join(' ').toLowerCase();

    return goalKeywords.some(keyword => moveCharacteristics.includes(keyword));
  }

  private assessMoveComplexity(move: OpeningMove): 'simple' | 'moderate' | 'complex' | 'very_complex' {
    let complexityScore = 0;

    for (const category of move.categories) {
      switch (category.type) {
        case 'tactical':
        case 'sharp':
          complexityScore += 2;
          break;
        case 'gambit':
          complexityScore += 3;
          break;
        case 'positional':
          complexityScore += 1;
          break;
        case 'solid':
        case 'classical':
          complexityScore += 0;
          break;
      }
    }

    if (complexityScore <= 1) return 'simple';
    if (complexityScore <= 3) return 'moderate';
    if (complexityScore <= 5) return 'complex';
    return 'very_complex';
  }

  private matchComplexityPreference(moveComplexity: string, preferredComplexity: string): number {
    const complexityLevels = ['simple', 'moderate', 'complex', 'very_complex'];
    const moveLevel = complexityLevels.indexOf(moveComplexity);
    const prefLevel = complexityLevels.indexOf(preferredComplexity);

    const distance = Math.abs(moveLevel - prefLevel);
    return Math.max(0, 100 - (distance * 25));
  }

  private assessTimeControlSuitability(move: OpeningMove, timePreference: string): number {
    let suitability = 50;

    const isComplex = move.categories.some(cat =>
      cat.type === 'tactical' || cat.type === 'sharp' || cat.type === 'gambit'
    );

    switch (timePreference) {
      case 'blitz':
        if (!isComplex && move.categories.some(cat => cat.type === 'solid' || cat.type === 'classical')) {
          suitability += 20;
        }
        break;
      case 'rapid':
        suitability += 10; // Most moves work well in rapid
        break;
      case 'classical':
        if (isComplex || move.categories.some(cat => cat.type === 'positional')) {
          suitability += 15;
        }
        break;
      case 'correspondence':
        if (isComplex) {
          suitability += 25; // Complex lines shine in correspondence
        }
        break;
    }

    return Math.max(0, Math.min(100, suitability));
  }

  private generateReasoning(move: OpeningMove, personalizedFactors: any, styleMatch: number): string[] {
    const reasoning: string[] = [];

    // Statistical reasoning
    if (move.popularity > 80) {
      reasoning.push(`Highly popular choice (${move.popularity}% of games)`);
    }

    if (move.winRate > 55) {
      reasoning.push(`Strong winning percentage (${move.winRate.toFixed(1)}%)`);
    }

    // Style reasoning
    if (styleMatch > 70) {
      reasoning.push('Excellent match for your playing style');
    } else if (styleMatch < 40) {
      reasoning.push('May challenge your comfort zone - good for growth');
    }

    // Personal success reasoning
    if (personalizedFactors.successRate > 60) {
      reasoning.push('You have shown good results with similar positions');
    }

    // Novelty reasoning
    if (personalizedFactors.noveltySurprise > 20) {
      reasoning.push('Contains surprise value against typical opponents');
    }

    // Preparation reasoning
    if (personalizedFactors.preparation > 70) {
      reasoning.push('Well within your current preparation');
    } else if (personalizedFactors.preparation < 40) {
      reasoning.push('Would require additional study to master');
    }

    // Theoretical reasoning
    switch (move.theoreticalAssessment) {
      case 'excellent':
        reasoning.push('Theoretically sound with excellent prospects');
        break;
      case 'good':
        reasoning.push('Solid theoretical foundation');
        break;
      case 'equal':
        reasoning.push('Leads to balanced positions');
        break;
      case 'disadvantage':
        reasoning.push('Requires precise play to maintain equality');
        break;
    }

    return reasoning;
  }

  private calculateLearningValue(move: OpeningMove, preferences: PlayerOpeningPreferences): number {
    let learningValue = 30; // Base learning value

    // Higher value for moves that address learning goals
    for (const goal of preferences.learningGoals) {
      if (this.moveSupportsLearningGoal(move, goal.goal)) {
        learningValue += goal.priority * 0.4;
      }
    }

    // Value for exploring new territory
    const isNewToPlayer = !preferences.recentPerformance.some(perf =>
      this.moveMatchesOpening(move, perf.opening)
    );

    if (isNewToPlayer) {
      learningValue += 20;
    }

    // Theoretical richness
    if (move.categories.some(cat => cat.type === 'tactical' || cat.type === 'positional')) {
      learningValue += 15;
    }

    return Math.max(0, Math.min(100, learningValue));
  }

  private getGenericRecommendations(currentFen: string): OpeningRecommendation[] {
    // Fallback recommendations for users without profiles
    return [
      {
        move: {
          san: 'e4',
          uci: 'e2e4',
          fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1',
          popularity: 95,
          winRate: 52.1,
          drawRate: 31.2,
          lossRate: 16.7,
          averageRating: 2150,
          gamesPlayed: 1250000,
          novelty: false,
          lastPlayed: new Date(),
          theoreticalAssessment: 'good',
          categories: [{ type: 'classical', strength: 90 }]
        },
        confidence: 80,
        reasoning: ['Most popular opening move', 'Sound theoretical foundation', 'Good for all levels'],
        alternativeMoves: [],
        learningValue: 70,
        adaptationScore: 50,
        personalizedFactors: {
          styleMatch: 50,
          successRate: 52,
          noveltySurprise: 0,
          preparation: 30
        }
      }
    ];
  }

  updatePlayerPreferences(userId: string, preferences: PlayerOpeningPreferences): void {
    this.playerPreferences.set(userId, preferences);
    this.regeneratePersonalizedBook(userId);
    this.emit('preferencesUpdated', { userId, preferences });
  }

  private regeneratePersonalizedBook(userId: string): void {
    const preferences = this.playerPreferences.get(userId);
    if (!preferences) return;

    const personalizedBook = new Map<string, OpeningMove[]>();

    // Generate personalized move recommendations for common positions
    // This would be expanded to cover many more positions
    const commonPositions = [
      'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', // Starting position
      'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1', // After 1.e4
      'rnbqkbnr/pppppppp/8/8/3P4/8/PPP1PPPP/RNBQKBNR b KQkq d3 0 1', // After 1.d4
    ];

    for (const fen of commonPositions) {
      this.getRecommendation(userId, fen).then(recommendations => {
        personalizedBook.set(fen, recommendations.map(rec => rec.move));
      });
    }

    this.personalizedBooks.set(userId, personalizedBook);
  }

  getPlayerPreferences(userId: string): PlayerOpeningPreferences | null {
    return this.playerPreferences.get(userId) || null;
  }

  getOpeningVariation(openingId: string): OpeningVariation | null {
    return this.openingDatabase.get(openingId) || null;
  }

  searchOpenings(query: string, filters?: {
    eco?: string;
    popularity?: { min: number; max: number };
    difficulty?: string[];
    categories?: string[];
  }): OpeningVariation[] {
    const results: OpeningVariation[] = [];

    for (const opening of this.openingDatabase.values()) {
      let matches = true;

      // Text search
      if (query && !opening.name.toLowerCase().includes(query.toLowerCase()) &&
          !opening.eco.toLowerCase().includes(query.toLowerCase())) {
        matches = false;
      }

      // Filters
      if (filters) {
        if (filters.eco && !opening.eco.startsWith(filters.eco)) {
          matches = false;
        }

        if (filters.popularity &&
            (opening.popularity < filters.popularity.min ||
             opening.popularity > filters.popularity.max)) {
          matches = false;
        }

        if (filters.difficulty && !filters.difficulty.includes(opening.difficulty)) {
          matches = false;
        }

        if (filters.categories &&
            !filters.categories.some(cat =>
              opening.characteristics.includes(cat))) {
          matches = false;
        }
      }

      if (matches) {
        results.push(opening);
      }
    }

    return results.sort((a, b) => b.popularity - a.popularity);
  }

  recordGameResult(
    userId: string,
    opening: string,
    result: 'win' | 'draw' | 'loss',
    accuracy: number,
    moves: string[]
  ): void {
    const preferences = this.playerPreferences.get(userId);
    if (!preferences) return;

    // Update recent performance
    const existingPerf = preferences.recentPerformance.find(perf => perf.opening === opening);

    if (existingPerf) {
      existingPerf.results.push(result);
      existingPerf.avgAccuracy = (existingPerf.avgAccuracy + accuracy) / 2;
      existingPerf.lastPlayed = new Date();

      // Keep only last 20 results
      if (existingPerf.results.length > 20) {
        existingPerf.results = existingPerf.results.slice(-20);
      }
    } else {
      preferences.recentPerformance.push({
        opening,
        results: [result],
        avgAccuracy: accuracy,
        lastPlayed: new Date()
      });
    }

    // Update preferences if this was a very successful game
    if (result === 'win' && accuracy > 85) {
      if (!preferences.favoriteOpenings.includes(opening)) {
        preferences.favoriteOpenings.push(opening);

        // Keep only top 10 favorites
        if (preferences.favoriteOpenings.length > 10) {
          preferences.favoriteOpenings.shift();
        }
      }
    }

    this.playerPreferences.set(userId, preferences);
    this.emit('gameResultRecorded', { userId, opening, result, accuracy });
  }

  getBookStatistics(): {
    totalOpenings: number;
    totalPositions: number;
    mostPopularOpenings: { name: string; popularity: number }[];
    coverageByEco: { eco: string; count: number }[];
  } {
    const totalOpenings = this.openingDatabase.size;
    const totalPositions = this.positionDatabase.size;

    const openings = Array.from(this.openingDatabase.values());
    const mostPopular = openings
      .sort((a, b) => b.popularity - a.popularity)
      .slice(0, 10)
      .map(opening => ({ name: opening.name, popularity: opening.popularity }));

    const ecoMap = new Map<string, number>();
    for (const opening of openings) {
      const ecoPrefix = opening.eco.substring(0, 1);
      ecoMap.set(ecoPrefix, (ecoMap.get(ecoPrefix) || 0) + 1);
    }

    const coverageByEco = Array.from(ecoMap.entries())
      .map(([eco, count]) => ({ eco, count }))
      .sort((a, b) => b.count - a.count);

    return {
      totalOpenings,
      totalPositions,
      mostPopularOpenings: mostPopular,
      coverageByEco
    };
  }

  exportPersonalizedBook(userId: string, format: 'pgn' | 'json' = 'json'): string {
    const personalizedBook = this.personalizedBooks.get(userId);
    if (!personalizedBook) {
      throw new Error(`No personalized book found for user ${userId}`);
    }

    if (format === 'json') {
      const bookData = {};
      for (const [fen, moves] of personalizedBook.entries()) {
        bookData[fen] = moves;
      }
      return JSON.stringify(bookData, null, 2);
    } else {
      // Convert to PGN format
      let pgn = `[Event "Personalized Opening Book"]\n[White "AI Chess Trainer"]\n[Black "User ${userId}"]\n\n`;

      for (const [fen, moves] of personalizedBook.entries()) {
        pgn += `{ Position: ${fen} }\n`;
        moves.forEach((move, index) => {
          pgn += `${index + 1}. ${move.san} `;
        });
        pgn += '\n\n';
      }

      return pgn;
    }
  }
}