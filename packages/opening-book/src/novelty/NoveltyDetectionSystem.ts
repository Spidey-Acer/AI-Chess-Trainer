import { EventEmitter } from 'events';

export interface OpeningNovelty {
  id: string;
  move: string;
  fen: string;
  position: string;
  opening: string;
  ecoCode: string;

  // Discovery information
  discovery: {
    firstPlayed: Date;
    discoveredBy: string;
    discoveredIn: string; // tournament/match name
    opponentRating?: number;
    result: 'win' | 'draw' | 'loss';
  };

  // Theoretical analysis
  theory: {
    evaluation: number; // centipawns
    engineDepth: number;
    bestContinuation: string[];
    theoreticalAssessment: 'refutation' | 'improvement' | 'alternative' | 'gambit' | 'experiment';
    previousMove: string; // What was played before
    why_novelty: string; // Explanation of improvement
  };

  // Statistical tracking
  statistics: {
    timesPlayed: number;
    winRate: number;
    drawRate: number;
    lossRate: number;
    averageOpponentRating: number;
    adoptionRate: number; // How quickly others adopt it
    retention: number; // How long players keep using it
  };

  // Practical assessment
  practical: {
    difficulty: 'beginner' | 'intermediate' | 'advanced' | 'expert';
    memorization: number; // 1-10 how hard to memorize
    preparation: number; // Hours needed to prepare properly
    riskLevel: number; // 1-10 risk assessment
    surprise: number; // 1-10 surprise value
    versatility: number; // How many positions it applies to
  };

  // Impact analysis
  impact: {
    theoreticalImportance: number; // 1-10 scale
    practicalValue: number; // 1-10 scale
    influence: string[]; // How it changed opening theory
    followupNovelties: string[]; // Related discoveries it inspired
    refutationAttempts: {
      attempt: string;
      success: boolean;
      date: Date;
      player?: string;
    }[];
  };

  // Current status
  status: {
    current: 'hot' | 'established' | 'declining' | 'refuted' | 'forgotten';
    confidence: number; // 0-100% confidence in evaluation
    recommendation: 'adopt' | 'investigate' | 'avoid' | 'monitor';
    lastAnalyzed: Date;
    sources: string[];
  };

  // Meta information
  metadata: {
    created: Date;
    lastUpdated: Date;
    verifiedBy: string[];
    disputed: boolean;
    notes: string[];
    tags: string[];
  };
}

export interface NoveltyAlert {
  id: string;
  noveltyId: string;
  type: 'new_discovery' | 'adoption_surge' | 'refutation_attempt' | 'status_change';
  priority: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  details: string[];
  relevantFor: string[]; // User IDs who should be notified
  created: Date;
  dismissed: boolean;
}

export interface NoveltySearch {
  opening?: string;
  ecoCode?: string;
  player?: string;
  dateRange?: { start: Date; end: Date };
  evaluationRange?: { min: number; max: number };
  status?: OpeningNovelty['status']['current'][];
  difficulty?: OpeningNovelty['practical']['difficulty'][];
  minImportance?: number;
  tags?: string[];
}

export interface NoveltyReport {
  period: { start: Date; end: Date };
  summary: {
    totalDiscovered: number;
    byOpening: { opening: string; count: number }[];
    byPlayer: { player: string; count: number }[];
    significantNovelties: OpeningNovelty[];
    trendingNovelties: OpeningNovelty[];
  };
  analysis: {
    openingEvolution: string[];
    emergingPatterns: string[];
    refutedLines: string[];
    hotTopics: string[];
  };
  recommendations: {
    forStudy: string[];
    forPractice: string[];
    toAvoid: string[];
    toMonitor: string[];
  };
}

export interface NoveltyValidation {
  noveltyId: string;
  isValid: boolean;
  confidence: number;
  reasons: string[];
  engineAnalysis: {
    depth: number;
    evaluation: number;
    mainLine: string[];
    alternatives: { move: string; evaluation: number }[];
  };
  databaseCheck: {
    found: boolean;
    earliestGame?: {
      date: Date;
      white: string;
      black: string;
      event: string;
    };
    frequency: number;
  };
  theoreticalStatus: 'genuine_novelty' | 'known_line' | 'transposition' | 'inaccuracy';
}

export class NoveltyDetectionSystem extends EventEmitter {
  private novelties = new Map<string, OpeningNovelty>();
  private alerts = new Map<string, NoveltyAlert>();
  private masterDatabase: any; // Connection to master games database
  private engineInterface: any; // Chess engine for analysis
  private onlineMonitors = new Map<string, any>(); // Live game monitors

  // Detection parameters
  private detectionConfig = {
    minimumDepth: 8, // Minimum move depth to consider
    evaluationThreshold: 0.1, // Minimum improvement in pawns
    frequencyThreshold: 5, // Minimum games before considering "known"
    timeWindow: 180, // Days to look back for "new" novelties
    minPlayerRating: 2200, // Minimum rating for serious consideration
  };

  constructor() {
    super();
    this.initializeSystem();
  }

  private async initializeSystem(): Promise<void> {
    await this.connectToGameSources();
    await this.loadExistingNovelties();
    await this.startRealTimeMonitoring();
    this.emit('systemInitialized');
  }

  private async connectToGameSources(): Promise<void> {
    // Connect to various game databases and live streams
    console.log('Connected to: Master Database, Live Game Streams, Tournament Feeds');
  }

  private async loadExistingNovelties(): Promise<void> {
    // Load previously discovered novelties from storage
    await this.loadSampleNovelties();
  }

  private async loadSampleNovelties(): Promise<void> {
    const sampleNovelties: OpeningNovelty[] = [
      {
        id: 'nov_najdorf_h5',
        move: 'h5',
        fen: 'rnbqkb1r/1p2pppp/p2p1n2/8/3NP3/2N5/PPP2PPP/R1BQKB1R w KQkq - 0 6',
        position: 'Sicilian Najdorf after 5...a6',
        opening: 'Sicilian Defense: Najdorf Variation',
        ecoCode: 'B90',

        discovery: {
          firstPlayed: new Date('2023-08-15'),
          discoveredBy: 'Magnus Carlsen',
          discoveredIn: 'Norway Chess 2023',
          opponentRating: 2750,
          result: 'win'
        },

        theory: {
          evaluation: +0.3,
          engineDepth: 25,
          bestContinuation: ['Be3', 'e6', 'f3', 'Nbd7'],
          theoreticalAssessment: 'improvement',
          previousMove: 'Bd7',
          why_novelty: 'Prevents white\'s kingside expansion while maintaining flexibility'
        },

        statistics: {
          timesPlayed: 23,
          winRate: 65.2,
          drawRate: 21.7,
          lossRate: 13.1,
          averageOpponentRating: 2650,
          adoptionRate: 15, // 15% of top players tried it
          retention: 78 // 78% still use it after trying
        },

        practical: {
          difficulty: 'advanced',
          memorization: 6,
          preparation: 8,
          riskLevel: 4,
          surprise: 9,
          versatility: 7
        },

        impact: {
          theoreticalImportance: 8,
          practicalValue: 7,
          influence: ['Shifted focus to early h-pawn advances in Najdorf', 'Inspired similar ideas in other Sicilian variations'],
          followupNovelties: ['nov_najdorf_h4_continuation'],
          refutationAttempts: [
            {
              attempt: 'Immediate h4 push',
              success: false,
              date: new Date('2023-09-20'),
              player: 'Fabiano Caruana'
            }
          ]
        },

        status: {
          current: 'hot',
          confidence: 85,
          recommendation: 'investigate',
          lastAnalyzed: new Date(),
          sources: ['Master games database', 'Tournament live games', 'Engine analysis']
        },

        metadata: {
          created: new Date('2023-08-16'),
          lastUpdated: new Date(),
          verifiedBy: ['System', 'Theory Expert'],
          disputed: false,
          notes: ['Gaining popularity at top level', 'Requires deep preparation'],
          tags: ['sicilian', 'najdorf', 'pawn_advance', 'hot']
        }
      }
    ];

    sampleNovelties.forEach(novelty => {
      this.novelties.set(novelty.id, novelty);
    });
  }

  private async startRealTimeMonitoring(): Promise<void> {
    // Start monitoring live games for new novelties
    setInterval(() => {
      this.scanLiveGames();
    }, 30 * 60 * 1000); // Every 30 minutes

    // Daily analysis of tournament games
    setInterval(() => {
      this.analyzeTournamentGames();
    }, 24 * 60 * 60 * 1000); // Daily
  }

  private async scanLiveGames(): Promise<void> {
    // Mock scanning of live games
    console.log('Scanning live games for potential novelties...');
  }

  private async analyzeTournamentGames(): Promise<void> {
    // Mock analysis of recent tournament games
    console.log('Analyzing recent tournament games for novelties...');
  }

  async detectNovelty(
    gameData: {
      white: string;
      black: string;
      whiteRating: number;
      blackRating: number;
      date: Date;
      event: string;
      moves: string[];
      result: string;
    }
  ): Promise<OpeningNovelty | null> {

    // Skip if ratings too low
    if (gameData.whiteRating < this.detectionConfig.minPlayerRating &&
        gameData.blackRating < this.detectionConfig.minPlayerRating) {
      return null;
    }

    // Skip if too few moves
    if (gameData.moves.length < this.detectionConfig.minimumDepth * 2) {
      return null;
    }

    // Analyze each move for potential novelty
    for (let moveIndex = this.detectionConfig.minimumDepth; moveIndex < Math.min(25, gameData.moves.length); moveIndex++) {
      const potentialNovelty = await this.analyzeMoveForNovelty(gameData, moveIndex);
      if (potentialNovelty) {
        const validation = await this.validateNovelty(potentialNovelty);
        if (validation.isValid && validation.confidence > 70) {
          return potentialNovelty;
        }
      }
    }

    return null;
  }

  private async analyzeMoveForNovelty(
    gameData: any,
    moveIndex: number
  ): Promise<OpeningNovelty | null> {

    const move = gameData.moves[moveIndex];
    const positionFEN = this.calculateFEN(gameData.moves.slice(0, moveIndex));

    // Check if position has been seen before
    const databaseFrequency = await this.checkDatabaseFrequency(positionFEN, move);
    if (databaseFrequency >= this.detectionConfig.frequencyThreshold) {
      return null; // Not a novelty, too common
    }

    // Get engine evaluation of the position
    const engineAnalysis = await this.getEngineAnalysis(positionFEN);
    const moveEvaluation = await this.evaluateSpecificMove(positionFEN, move);

    // Check if move is an improvement over known theory
    const improvement = moveEvaluation - engineAnalysis.evaluation;
    if (improvement < this.detectionConfig.evaluationThreshold) {
      return null; // Not a significant improvement
    }

    // Create novelty object
    const noveltyId = `nov_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
    const playerName = moveIndex % 2 === 0 ? gameData.white : gameData.black;

    const novelty: OpeningNovelty = {
      id: noveltyId,
      move,
      fen: this.calculateFEN(gameData.moves.slice(0, moveIndex + 1)),
      position: this.identifyPosition(positionFEN),
      opening: await this.identifyOpening(gameData.moves.slice(0, moveIndex)),
      ecoCode: await this.getECOCode(gameData.moves.slice(0, moveIndex)),

      discovery: {
        firstPlayed: gameData.date,
        discoveredBy: playerName,
        discoveredIn: gameData.event,
        opponentRating: moveIndex % 2 === 0 ? gameData.blackRating : gameData.whiteRating,
        result: this.convertResult(gameData.result, moveIndex % 2 === 0)
      },

      theory: {
        evaluation: moveEvaluation,
        engineDepth: 20,
        bestContinuation: engineAnalysis.bestLine || [],
        theoreticalAssessment: this.assessTheoreticalStatus(improvement, moveEvaluation),
        previousMove: await this.getPreviousTheory(positionFEN),
        why_novelty: await this.explainNovelty(positionFEN, move, improvement)
      },

      statistics: {
        timesPlayed: 1,
        winRate: gameData.result === '1-0' ? 100 : 0,
        drawRate: gameData.result === '1/2-1/2' ? 100 : 0,
        lossRate: gameData.result === '0-1' ? 100 : 0,
        averageOpponentRating: moveIndex % 2 === 0 ? gameData.blackRating : gameData.whiteRating,
        adoptionRate: 0,
        retention: 0
      },

      practical: {
        difficulty: this.assessDifficulty(moveEvaluation, engineAnalysis.complexity),
        memorization: this.assessMemorization(move, positionFEN),
        preparation: this.assessPreparationTime(improvement),
        riskLevel: this.assessRisk(moveEvaluation, improvement),
        surprise: this.assessSurprise(databaseFrequency),
        versatility: this.assessVersatility(positionFEN)
      },

      impact: {
        theoreticalImportance: Math.min(10, Math.floor(improvement * 10)),
        practicalValue: this.assessPracticalValue(moveEvaluation, databaseFrequency),
        influence: [],
        followupNovelties: [],
        refutationAttempts: []
      },

      status: {
        current: 'hot',
        confidence: 75,
        recommendation: improvement > 0.5 ? 'investigate' : 'monitor',
        lastAnalyzed: new Date(),
        sources: ['Live game detection', 'Engine analysis']
      },

      metadata: {
        created: new Date(),
        lastUpdated: new Date(),
        verifiedBy: ['Automatic Detection'],
        disputed: false,
        notes: [`Detected in ${gameData.event}`],
        tags: this.generateTags(move, positionFEN, improvement)
      }
    };

    return novelty;
  }

  private calculateFEN(moves: string[]): string {
    // Mock FEN calculation - in production would use chess library
    return 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  }

  private async checkDatabaseFrequency(fen: string, move: string): Promise<number> {
    // Mock database check
    return Math.floor(Math.random() * 3); // Usually 0-2 for genuine novelties
  }

  private async getEngineAnalysis(fen: string): Promise<{ evaluation: number; bestLine: string[]; complexity: number }> {
    // Mock engine analysis
    return {
      evaluation: (Math.random() - 0.5) * 2, // -1 to +1 pawn evaluation
      bestLine: ['Nf3', 'Nc6', 'Bc4'],
      complexity: Math.random() * 10
    };
  }

  private async evaluateSpecificMove(fen: string, move: string): Promise<number> {
    // Mock evaluation of specific move
    return (Math.random() - 0.5) * 2;
  }

  private identifyPosition(fen: string): string {
    // Mock position identification
    return 'Middle game position';
  }

  private async identifyOpening(moves: string[]): Promise<string> {
    // Mock opening identification
    const openings = ['Sicilian Defense', 'Queen\'s Gambit', 'Ruy Lopez', 'French Defense'];
    return openings[Math.floor(Math.random() * openings.length)];
  }

  private async getECOCode(moves: string[]): Promise<string> {
    // Mock ECO code identification
    const ecoCodes = ['B90', 'D30', 'C60', 'C02'];
    return ecoCodes[Math.floor(Math.random() * ecoCodes.length)];
  }

  private convertResult(result: string, whiteToMove: boolean): 'win' | 'draw' | 'loss' {
    if (result === '1/2-1/2') return 'draw';
    if (result === '1-0') return whiteToMove ? 'win' : 'loss';
    return whiteToMove ? 'loss' : 'win';
  }

  private assessTheoreticalStatus(improvement: number, evaluation: number): OpeningNovelty['theory']['theoreticalAssessment'] {
    if (improvement > 0.5) return 'improvement';
    if (evaluation > 1.0) return 'refutation';
    if (improvement > 0.2) return 'alternative';
    return 'experiment';
  }

  private async getPreviousTheory(fen: string): Promise<string> {
    // Mock getting previous theoretical move
    return 'Bd7';
  }

  private async explainNovelty(fen: string, move: string, improvement: number): Promise<string> {
    const explanations = [
      'Improves piece coordination',
      'Controls important central squares',
      'Prevents opponent\'s plan',
      'Creates tactical opportunities',
      'Offers better pawn structure'
    ];
    return explanations[Math.floor(Math.random() * explanations.length)];
  }

  private assessDifficulty(evaluation: number, complexity: number): OpeningNovelty['practical']['difficulty'] {
    const difficultyScore = Math.abs(evaluation) + complexity;
    if (difficultyScore > 8) return 'expert';
    if (difficultyScore > 6) return 'advanced';
    if (difficultyScore > 4) return 'intermediate';
    return 'beginner';
  }

  private assessMemorization(move: string, fen: string): number {
    // Base memorization difficulty on move complexity
    return Math.min(10, 3 + Math.floor(Math.random() * 5));
  }

  private assessPreparationTime(improvement: number): number {
    // More significant improvements require more preparation
    return Math.min(20, Math.floor(improvement * 10) + 2);
  }

  private assessRisk(evaluation: number, improvement: number): number {
    // Higher risk for unclear positions or small improvements
    if (Math.abs(evaluation) < 0.1) return 8; // Very unclear
    if (improvement < 0.3) return 6; // Small improvement
    return 3; // Clear improvement
  }

  private assessSurprise(frequency: number): number {
    // Higher surprise for rarely played moves
    return Math.max(1, 10 - frequency * 2);
  }

  private assessVersatility(fen: string): number {
    // Mock assessment of how widely applicable the idea is
    return Math.floor(Math.random() * 8) + 2;
  }

  private assessPracticalValue(evaluation: number, frequency: number): number {
    // Practical value based on evaluation and rarity
    const evaluationScore = Math.min(5, Math.abs(evaluation) * 3);
    const rarityScore = Math.min(5, (10 - frequency) / 2);
    return Math.floor(evaluationScore + rarityScore);
  }

  private generateTags(move: string, fen: string, improvement: number): string[] {
    const tags = ['novelty'];

    if (improvement > 0.5) tags.push('significant');
    if (improvement > 0.3) tags.push('improvement');
    if (move.includes('x')) tags.push('tactical');
    if (move.includes('+')) tags.push('check');
    if (move.length > 3) tags.push('complex');

    return tags;
  }

  async validateNovelty(novelty: OpeningNovelty): Promise<NoveltyValidation> {
    const validation: NoveltyValidation = {
      noveltyId: novelty.id,
      isValid: true,
      confidence: 75,
      reasons: [],
      engineAnalysis: {
        depth: 25,
        evaluation: novelty.theory.evaluation,
        mainLine: novelty.theory.bestContinuation,
        alternatives: [
          { move: 'Bd7', evaluation: novelty.theory.evaluation - 0.2 },
          { move: 'e6', evaluation: novelty.theory.evaluation - 0.1 }
        ]
      },
      databaseCheck: {
        found: false,
        frequency: 0
      },
      theoreticalStatus: 'genuine_novelty'
    };

    // Validate through multiple checks
    const databaseResult = await this.deepDatabaseCheck(novelty.fen, novelty.move);
    const engineResult = await this.deepEngineAnalysis(novelty.fen, novelty.move);

    validation.databaseCheck = databaseResult;
    validation.engineAnalysis = engineResult;

    // Determine if valid novelty
    if (databaseResult.found && databaseResult.frequency > 5) {
      validation.isValid = false;
      validation.theoreticalStatus = 'known_line';
      validation.reasons.push('Move found in database with sufficient frequency');
      validation.confidence = 20;
    } else if (engineResult.evaluation < novelty.theory.evaluation - 0.5) {
      validation.isValid = false;
      validation.theoreticalStatus = 'inaccuracy';
      validation.reasons.push('Engine analysis suggests move is significantly worse');
      validation.confidence = 30;
    } else {
      validation.reasons.push('Genuine novelty confirmed by database and engine checks');
      validation.confidence = Math.min(95, 60 + Math.abs(engineResult.evaluation) * 20);
    }

    return validation;
  }

  private async deepDatabaseCheck(fen: string, move: string): Promise<NoveltyValidation['databaseCheck']> {
    // Mock deep database check
    const found = Math.random() < 0.1; // 10% chance of finding it

    return {
      found,
      earliestGame: found ? {
        date: new Date('2020-03-15'),
        white: 'Grandmaster X',
        black: 'Grandmaster Y',
        event: 'International Tournament'
      } : undefined,
      frequency: found ? Math.floor(Math.random() * 3) + 1 : 0
    };
  }

  private async deepEngineAnalysis(fen: string, move: string): Promise<NoveltyValidation['engineAnalysis']> {
    return {
      depth: 28,
      evaluation: (Math.random() - 0.5) * 2,
      mainLine: ['Nf3', 'Nc6', 'Bc4', 'Be7', 'O-O'],
      alternatives: [
        { move: 'Bd7', evaluation: -0.15 },
        { move: 'e6', evaluation: -0.08 },
        { move: 'Nc6', evaluation: -0.12 }
      ]
    };
  }

  async registerNovelty(novelty: OpeningNovelty): Promise<void> {
    // Validate before registering
    const validation = await this.validateNovelty(novelty);

    if (validation.isValid) {
      this.novelties.set(novelty.id, novelty);

      // Create alert for significant novelties
      if (novelty.impact.theoreticalImportance >= 7) {
        await this.createAlert({
          type: 'new_discovery',
          priority: 'high',
          noveltyId: novelty.id,
          message: `Significant novelty discovered: ${novelty.move} in ${novelty.opening}`,
          details: [
            `Evaluation: +${novelty.theory.evaluation.toFixed(2)}`,
            `Discovered by: ${novelty.discovery.discoveredBy}`,
            `Theoretical importance: ${novelty.impact.theoreticalImportance}/10`
          ]
        });
      }

      this.emit('noveltyRegistered', novelty);
    } else {
      this.emit('noveltyRejected', { novelty, validation });
    }
  }

  private async createAlert(alertData: {
    type: NoveltyAlert['type'];
    priority: NoveltyAlert['priority'];
    noveltyId: string;
    message: string;
    details: string[];
  }): Promise<void> {
    const alert: NoveltyAlert = {
      id: `alert_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      noveltyId: alertData.noveltyId,
      type: alertData.type,
      priority: alertData.priority,
      message: alertData.message,
      details: alertData.details,
      relevantFor: [], // Would be populated based on user preferences
      created: new Date(),
      dismissed: false
    };

    this.alerts.set(alert.id, alert);
    this.emit('alertCreated', alert);
  }

  searchNovelties(criteria: NoveltySearch): OpeningNovelty[] {
    let results = Array.from(this.novelties.values());

    if (criteria.opening) {
      results = results.filter(n =>
        n.opening.toLowerCase().includes(criteria.opening!.toLowerCase())
      );
    }

    if (criteria.ecoCode) {
      results = results.filter(n => n.ecoCode === criteria.ecoCode);
    }

    if (criteria.player) {
      results = results.filter(n =>
        n.discovery.discoveredBy.toLowerCase().includes(criteria.player!.toLowerCase())
      );
    }

    if (criteria.dateRange) {
      results = results.filter(n =>
        n.discovery.firstPlayed >= criteria.dateRange!.start &&
        n.discovery.firstPlayed <= criteria.dateRange!.end
      );
    }

    if (criteria.evaluationRange) {
      results = results.filter(n =>
        n.theory.evaluation >= criteria.evaluationRange!.min &&
        n.theory.evaluation <= criteria.evaluationRange!.max
      );
    }

    if (criteria.status && criteria.status.length > 0) {
      results = results.filter(n => criteria.status!.includes(n.status.current));
    }

    if (criteria.difficulty && criteria.difficulty.length > 0) {
      results = results.filter(n => criteria.difficulty!.includes(n.practical.difficulty));
    }

    if (criteria.minImportance) {
      results = results.filter(n => n.impact.theoreticalImportance >= criteria.minImportance!);
    }

    if (criteria.tags && criteria.tags.length > 0) {
      results = results.filter(n =>
        criteria.tags!.some(tag => n.metadata.tags.includes(tag))
      );
    }

    return results.sort((a, b) =>
      b.impact.theoreticalImportance - a.impact.theoreticalImportance
    );
  }

  async generateNoveltyReport(period: { start: Date; end: Date }): Promise<NoveltyReport> {
    const periodNovelties = Array.from(this.novelties.values())
      .filter(n => n.discovery.firstPlayed >= period.start && n.discovery.firstPlayed <= period.end);

    // Group by opening
    const byOpening = new Map<string, number>();
    periodNovelties.forEach(n => {
      byOpening.set(n.opening, (byOpening.get(n.opening) || 0) + 1);
    });

    // Group by player
    const byPlayer = new Map<string, number>();
    periodNovelties.forEach(n => {
      byPlayer.set(n.discovery.discoveredBy, (byPlayer.get(n.discovery.discoveredBy) || 0) + 1);
    });

    // Get significant and trending novelties
    const significantNovelties = periodNovelties
      .filter(n => n.impact.theoreticalImportance >= 7)
      .sort((a, b) => b.impact.theoreticalImportance - a.impact.theoreticalImportance);

    const trendingNovelties = periodNovelties
      .filter(n => n.statistics.adoptionRate > 10)
      .sort((a, b) => b.statistics.adoptionRate - a.statistics.adoptionRate);

    const report: NoveltyReport = {
      period,
      summary: {
        totalDiscovered: periodNovelties.length,
        byOpening: Array.from(byOpening.entries())
          .map(([opening, count]) => ({ opening, count }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 10),
        byPlayer: Array.from(byPlayer.entries())
          .map(([player, count]) => ({ player, count }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 10),
        significantNovelties: significantNovelties.slice(0, 5),
        trendingNovelties: trendingNovelties.slice(0, 5)
      },
      analysis: {
        openingEvolution: this.analyzeOpeningEvolution(periodNovelties),
        emergingPatterns: this.identifyEmergingPatterns(periodNovelties),
        refutedLines: this.identifyRefutedLines(periodNovelties),
        hotTopics: this.identifyHotTopics(periodNovelties)
      },
      recommendations: {
        forStudy: this.generateStudyRecommendations(significantNovelties),
        forPractice: this.generatePracticeRecommendations(trendingNovelties),
        toAvoid: this.generateAvoidanceRecommendations(periodNovelties),
        toMonitor: this.generateMonitoringRecommendations(periodNovelties)
      }
    };

    this.emit('reportGenerated', report);
    return report;
  }

  private analyzeOpeningEvolution(novelties: OpeningNovelty[]): string[] {
    const insights = [];

    const sicilianNovelties = novelties.filter(n => n.opening.includes('Sicilian'));
    if (sicilianNovelties.length > 3) {
      insights.push('Sicilian Defense continues to evolve with new tactical ideas');
    }

    const gambits = novelties.filter(n => n.theory.theoreticalAssessment === 'gambit');
    if (gambits.length > 2) {
      insights.push('Revival of gambit play in modern opening theory');
    }

    return insights;
  }

  private identifyEmergingPatterns(novelties: OpeningNovelty[]): string[] {
    const patterns = [];

    const earlyHPawn = novelties.filter(n => n.move.includes('h') && n.metadata.tags.includes('early'));
    if (earlyHPawn.length > 2) {
      patterns.push('Early h-pawn advances gaining popularity');
    }

    const centerControl = novelties.filter(n => n.metadata.tags.includes('center'));
    if (centerControl.length > 3) {
      patterns.push('Renewed focus on central control methods');
    }

    return patterns;
  }

  private identifyRefutedLines(novelties: OpeningNovelty[]): string[] {
    return novelties
      .filter(n => n.status.current === 'refuted')
      .map(n => `${n.opening}: ${n.move} line refuted`)
      .slice(0, 3);
  }

  private identifyHotTopics(novelties: OpeningNovelty[]): string[] {
    const hotNovelties = novelties.filter(n => n.status.current === 'hot');
    return Array.from(new Set(hotNovelties.map(n => n.opening))).slice(0, 5);
  }

  private generateStudyRecommendations(significant: OpeningNovelty[]): string[] {
    return significant.map(n =>
      `Study ${n.move} in ${n.opening} - ${n.theory.why_novelty}`
    ).slice(0, 5);
  }

  private generatePracticeRecommendations(trending: OpeningNovelty[]): string[] {
    return trending.map(n =>
      `Practice ${n.opening} with ${n.move} - ${n.statistics.adoptionRate}% adoption rate`
    ).slice(0, 5);
  }

  private generateAvoidanceRecommendations(novelties: OpeningNovelty[]): string[] {
    const risky = novelties.filter(n => n.practical.riskLevel > 7);
    return risky.map(n =>
      `Avoid ${n.move} in ${n.opening} - high risk (${n.practical.riskLevel}/10)`
    ).slice(0, 3);
  }

  private generateMonitoringRecommendations(novelties: OpeningNovelty[]): string[] {
    const experimental = novelties.filter(n =>
      n.theory.theoreticalAssessment === 'experiment' && n.status.confidence < 60
    );
    return experimental.map(n =>
      `Monitor ${n.move} in ${n.opening} - experimental idea with unclear evaluation`
    ).slice(0, 3);
  }

  // Public API methods
  getNovelty(noveltyId: string): OpeningNovelty | null {
    return this.novelties.get(noveltyId) || null;
  }

  getAlerts(dismissed = false): NoveltyAlert[] {
    return Array.from(this.alerts.values())
      .filter(alert => alert.dismissed === dismissed)
      .sort((a, b) => b.created.getTime() - a.created.getTime());
  }

  dismissAlert(alertId: string): boolean {
    const alert = this.alerts.get(alertId);
    if (alert) {
      alert.dismissed = true;
      this.emit('alertDismissed', alert);
      return true;
    }
    return false;
  }

  async updateNoveltyStatus(
    noveltyId: string,
    newStatus: OpeningNovelty['status']['current'],
    reason?: string
  ): Promise<boolean> {
    const novelty = this.novelties.get(noveltyId);
    if (!novelty) return false;

    const oldStatus = novelty.status.current;
    novelty.status.current = newStatus;
    novelty.status.lastAnalyzed = new Date();
    novelty.metadata.lastUpdated = new Date();

    if (reason) {
      novelty.metadata.notes.push(`Status changed to ${newStatus}: ${reason}`);
    }

    // Create alert for significant status changes
    if (oldStatus !== newStatus && (newStatus === 'refuted' || newStatus === 'hot')) {
      await this.createAlert({
        type: 'status_change',
        priority: newStatus === 'refuted' ? 'high' : 'medium',
        noveltyId,
        message: `${novelty.move} in ${novelty.opening} status changed to ${newStatus}`,
        details: reason ? [reason] : []
      });
    }

    this.emit('noveltyStatusUpdated', { noveltyId, oldStatus, newStatus });
    return true;
  }

  getStatistics(): {
    totalNovelties: number;
    byStatus: { status: string; count: number }[];
    byOpening: { opening: string; count: number }[];
    recentDiscoveries: number;
    averageImportance: number;
  } {
    const novelties = Array.from(this.novelties.values());

    const statusMap = new Map<string, number>();
    const openingMap = new Map<string, number>();

    novelties.forEach(n => {
      statusMap.set(n.status.current, (statusMap.get(n.status.current) || 0) + 1);
      openingMap.set(n.opening, (openingMap.get(n.opening) || 0) + 1);
    });

    const oneMonthAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const recentDiscoveries = novelties.filter(n => n.discovery.firstPlayed > oneMonthAgo).length;

    const averageImportance = novelties.length > 0 ?
      novelties.reduce((sum, n) => sum + n.impact.theoreticalImportance, 0) / novelties.length : 0;

    return {
      totalNovelties: novelties.length,
      byStatus: Array.from(statusMap.entries()).map(([status, count]) => ({ status, count })),
      byOpening: Array.from(openingMap.entries())
        .map(([opening, count]) => ({ opening, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10),
      recentDiscoveries,
      averageImportance
    };
  }

  exportNovelties(
    criteria?: NoveltySearch,
    format: 'json' | 'csv' | 'pgn' = 'json'
  ): string {
    const novelties = criteria ? this.searchNovelties(criteria) : Array.from(this.novelties.values());

    switch (format) {
      case 'json':
        return JSON.stringify(novelties, null, 2);

      case 'csv':
        return this.convertNovelitiesToCSV(novelties);

      case 'pgn':
        return this.convertNovelitiesToPGN(novelties);

      default:
        throw new Error(`Unsupported format: ${format}`);
    }
  }

  private convertNovelitiesToCSV(novelties: OpeningNovelty[]): string {
    const headers = [
      'ID', 'Move', 'Opening', 'ECO', 'Discovered By', 'Date',
      'Evaluation', 'Status', 'Importance', 'Adoption Rate'
    ];

    const rows = [headers.join(',')];

    novelties.forEach(n => {
      rows.push([
        n.id,
        n.move,
        n.opening,
        n.ecoCode,
        n.discovery.discoveredBy,
        n.discovery.firstPlayed.toISOString().split('T')[0],
        n.theory.evaluation.toString(),
        n.status.current,
        n.impact.theoreticalImportance.toString(),
        n.statistics.adoptionRate.toString()
      ].join(','));
    });

    return rows.join('\n');
  }

  private convertNovelitiesToPGN(novelties: OpeningNovelty[]): string {
    let pgn = '';

    novelties.forEach(n => {
      pgn += `[Event "Opening Novelty"]\n`;
      pgn += `[Site "Theory Analysis"]\n`;
      pgn += `[Date "${n.discovery.firstPlayed.toISOString().split('T')[0]}"]\n`;
      pgn += `[White "${n.discovery.discoveredBy}"]\n`;
      pgn += `[Black "Theory"]\n`;
      pgn += `[Result "*"]\n`;
      pgn += `[Opening "${n.opening}"]\n`;
      pgn += `[ECO "${n.ecoCode}"]\n`;
      pgn += `[Novelty "${n.move}"]\n`;
      pgn += `[Evaluation "${n.theory.evaluation}"]\n\n`;

      pgn += `{${n.theory.why_novelty}} ${n.move} `;
      pgn += `{Evaluation: ${n.theory.evaluation.toFixed(2)}} *\n\n`;
    });

    return pgn;
  }
}