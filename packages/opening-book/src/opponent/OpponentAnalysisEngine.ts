import { EventEmitter } from 'events';

export interface OpponentProfile {
  id: string;
  name: string;
  rating: number;
  title?: string;
  country: string;

  // Playing characteristics
  playingStyle: {
    primary: 'aggressive' | 'positional' | 'tactical' | 'solid' | 'universal';
    secondary?: string[];
    confidence: number; // 0-100% confidence in assessment
    evidence: string[]; // Supporting evidence for style classification
  };

  // Opening preferences
  openingRepertoire: {
    asWhite: {
      primary: string[];
      secondary: string[];
      avoided: string[];
      novelties: { opening: string; move: string; frequency: number }[];
    };
    asBlack: {
      vsE4: { primary: string[]; secondary: string[]; success: number };
      vsD4: { primary: string[]; secondary: string[]; success: number };
      vsOther: { response: string; frequency: number }[];
    };
    trends: {
      recentChanges: string[];
      seasonalPatterns: { period: string; preferences: string[] }[];
      adaptability: number; // How often they change repertoire
    };
  };

  // Performance patterns
  performance: {
    timeControls: {
      control: string;
      rating: number;
      games: number;
      trend: 'improving' | 'stable' | 'declining'
    }[];
    venues: {
      online: { rating: number; confidence: number };
      otb: { rating: number; confidence: number };
    };
    phases: {
      opening: { strength: number; accuracy: number };
      middlegame: { strength: number; accuracy: number };
      endgame: { strength: number; accuracy: number };
    };
    pressure: {
      inCriticalGames: number; // Performance under pressure
      againstStronger: number; // vs higher rated opponents
      againstWeaker: number; // vs lower rated opponents
    };
  };

  // Psychological profile
  psychology: {
    timeManagement: {
      average: number; // Seconds per move
      variability: number; // Standard deviation
      pressure: number; // How time pressure affects play
      endgameTime: number; // Time usage in endgames
    };
    resilience: {
      comeback: number; // Ability to recover from bad positions
      blunderRecovery: number; // Recovery after making mistakes
      streakHandling: number; // Performance during win/loss streaks
    };
    aggression: {
      sacrifice: number; // Willingness to sacrifice material
      initiative: number; // Preference for maintaining initiative
      riskTaking: number; // General risk tolerance
    };
    consistency: {
      moveQuality: number; // Consistency of move quality
      preparation: number; // How well-prepared they typically are
      emotional: number; // Emotional stability during games
    };
  };

  // Strengths and weaknesses
  analysis: {
    strengths: {
      tactical: string[];
      positional: string[];
      psychological: string[];
      practical: string[];
    };
    weaknesses: {
      tactical: string[];
      positional: string[];
      psychological: string[];
      practical: string[];
    };
    exploitable: {
      pattern: string;
      frequency: number;
      severity: 'minor' | 'moderate' | 'major';
      context: string;
      suggested_approach: string;
    }[];
  };

  // Recent form and trends
  currentForm: {
    recentGames: {
      date: Date;
      opponent: string;
      rating: number;
      result: 'win' | 'draw' | 'loss';
      opening: string;
      accuracy?: number;
      timeUsed?: number;
      notes: string[];
    }[];
    performanceRating: number;
    confidence: number; // Current confidence level
    trends: {
      rating: number; // Recent rating change
      accuracy: number; // Accuracy trend
      timeUsage: number; // Time management trend
      openings: string[]; // Recently adopted openings
    };
  };

  // Historical data
  history: {
    peakRating: { rating: number; date: Date };
    careerTrajectory: 'rising' | 'stable' | 'declining' | 'volatile';
    experienceLevel: number; // Years playing competitively
    majorResults: {
      tournament: string;
      date: Date;
      result: string;
      significance: string;
    }[];
  };

  // Last updated
  metadata: {
    lastUpdated: Date;
    gamesAnalyzed: number;
    dataQuality: number; // 0-100% confidence in profile accuracy
    sources: string[];
  };
}

export interface OpponentMatchup {
  playerId: string;
  opponentId: string;

  // Head-to-head record
  history: {
    totalGames: number;
    wins: number;
    draws: number;
    losses: number;
    winPercentage: number;
    trend: 'improving' | 'stable' | 'declining';
  };

  // Opening analysis
  openingPatterns: {
    whenPlayerWhite: {
      playerChoices: { opening: string; frequency: number; success: number }[];
      opponentResponses: { response: string; frequency: number; success: number }[];
      recommendations: string[];
    };
    whenPlayerBlack: {
      opponentChoices: { opening: string; frequency: number; success: number }[];
      playerResponses: { response: string; frequency: number; success: number }[];
      recommendations: string[];
    };
  };

  // Strategic insights
  insights: {
    playerAdvantages: string[];
    opponentAdvantages: string[];
    keyBattlegrounds: string[]; // Where games are typically decided
    timeControlFactor: string;
    psychologicalEdge: 'player' | 'opponent' | 'neutral';
  };

  // Preparation recommendations
  preparation: {
    asWhite: {
      recommended: string[];
      avoid: string[];
      surprises: { opening: string; novelty: string; success_chance: number }[];
    };
    asBlack: {
      expected: string[];
      responses: { to_opening: string; recommended_response: string; reason: string }[];
      preparation_depth: 'light' | 'moderate' | 'deep';
    };
    general: {
      focus_areas: string[];
      time_allocation: number; // Hours recommended
      practice_positions: string[];
    };
  };
}

export interface OpponentSearch {
  name?: string;
  ratingRange?: { min: number; max: number };
  country?: string;
  title?: string;
  playingStyle?: string;
  recentActivity?: { days: number };
  minGames?: number;
}

export interface PreparationReport {
  opponentId: string;
  playerId: string;
  generatedAt: Date;

  executive_summary: {
    key_points: string[];
    overall_assessment: string;
    confidence_level: number;
    preparation_priority: 'low' | 'medium' | 'high' | 'critical';
  };

  tactical_plan: {
    as_white: {
      opening_strategy: string;
      key_variations: string[];
      psychological_approach: string;
      time_allocation: string;
    };
    as_black: {
      expected_openings: string[];
      response_strategy: string;
      defensive_setup: string;
      counterplay_plans: string[];
    };
  };

  risk_assessment: {
    high_risk_areas: string[];
    moderate_risks: string[];
    contingency_plans: string[];
  };

  practice_recommendations: {
    specific_positions: string[];
    time_control_practice: string;
    tactical_themes: string[];
    endgame_preparation: string[];
  };
}

export class OpponentAnalysisEngine extends EventEmitter {
  private opponentProfiles = new Map<string, OpponentProfile>();
  private matchupAnalyses = new Map<string, OpponentMatchup>();
  private gameDatabase: any; // Would connect to games database
  private ratingHistory = new Map<string, { date: Date; rating: number }[]>();

  constructor() {
    super();
    this.initializeEngine();
  }

  private async initializeEngine(): Promise<void> {
    // Initialize connection to game databases
    await this.connectToGameSources();
    this.emit('engineInitialized');
  }

  private async connectToGameSources(): Promise<void> {
    // Mock connection to various game databases
    console.log('Connected to game databases: Lichess, Chess.com, TWIC, FIDE');
  }

  async analyzeOpponent(
    opponentId: string,
    analysisDepth: 'quick' | 'standard' | 'deep' = 'standard'
  ): Promise<OpponentProfile> {

    let profile = this.opponentProfiles.get(opponentId);

    if (!profile || this.needsUpdate(profile)) {
      profile = await this.buildOpponentProfile(opponentId, analysisDepth);
      this.opponentProfiles.set(opponentId, profile);
    }

    this.emit('opponentAnalyzed', { opponentId, profile });
    return profile;
  }

  private needsUpdate(profile: OpponentProfile): boolean {
    const daysSinceUpdate = (Date.now() - profile.metadata.lastUpdated.getTime()) / (24 * 60 * 60 * 1000);
    return daysSinceUpdate > 7; // Update weekly
  }

  private async buildOpponentProfile(
    opponentId: string,
    depth: 'quick' | 'standard' | 'deep'
  ): Promise<OpponentProfile> {

    // Mock opponent data - in production would fetch from databases
    const basicInfo = await this.fetchBasicInfo(opponentId);
    const games = await this.fetchRecentGames(opponentId, this.getGameLimit(depth));

    const profile: OpponentProfile = {
      id: opponentId,
      name: basicInfo.name || `Player ${opponentId}`,
      rating: basicInfo.rating || 1500,
      title: basicInfo.title,
      country: basicInfo.country || 'Unknown',

      playingStyle: await this.analyzePlayingStyle(games),
      openingRepertoire: await this.analyzeOpeningRepertoire(games),
      performance: await this.analyzePerformancePatterns(games),
      psychology: await this.analyzePsychologicalProfile(games),
      analysis: await this.identifyStrengthsWeaknesses(games),
      currentForm: await this.analyzeCurrentForm(games),
      history: await this.buildHistoricalProfile(opponentId),

      metadata: {
        lastUpdated: new Date(),
        gamesAnalyzed: games.length,
        dataQuality: this.assessDataQuality(games),
        sources: ['Lichess', 'Chess.com', 'Tournament DB']
      }
    };

    return profile;
  }

  private getGameLimit(depth: string): number {
    switch (depth) {
      case 'quick': return 50;
      case 'standard': return 200;
      case 'deep': return 500;
      default: return 200;
    }
  }

  private async fetchBasicInfo(opponentId: string): Promise<any> {
    // Mock basic player information
    return {
      name: `Player ${opponentId}`,
      rating: 1500 + Math.floor(Math.random() * 1000),
      country: 'USA',
      title: Math.random() > 0.9 ? 'FM' : undefined
    };
  }

  private async fetchRecentGames(opponentId: string, limit: number): Promise<any[]> {
    // Mock game data
    const games = [];
    for (let i = 0; i < limit; i++) {
      games.push({
        id: `game_${i}`,
        date: new Date(Date.now() - Math.random() * 90 * 24 * 60 * 60 * 1000),
        white: Math.random() > 0.5 ? opponentId : 'other_player',
        black: Math.random() > 0.5 ? opponentId : 'other_player',
        result: ['1-0', '0-1', '1/2-1/2'][Math.floor(Math.random() * 3)],
        opening: ['Sicilian Defense', 'Queen\'s Gambit', 'Italian Game'][Math.floor(Math.random() * 3)],
        timeControl: '180+2',
        moves: ['e4', 'e5', 'Nf3'], // Simplified
        accuracy: 70 + Math.random() * 25,
        timeUsage: 150 + Math.random() * 50
      });
    }
    return games;
  }

  private async analyzePlayingStyle(games: any[]): Promise<OpponentProfile['playingStyle']> {
    // Analyze games to determine playing style
    let aggressiveIndicators = 0;
    let positionalIndicators = 0;
    let tacticalIndicators = 0;
    let solidIndicators = 0;

    for (const game of games) {
      // Mock analysis - in production would analyze actual moves
      const randomStyle = Math.random();
      if (randomStyle < 0.25) aggressiveIndicators++;
      else if (randomStyle < 0.5) positionalIndicators++;
      else if (randomStyle < 0.75) tacticalIndicators++;
      else solidIndicators++;
    }

    const maxIndicators = Math.max(aggressiveIndicators, positionalIndicators, tacticalIndicators, solidIndicators);
    let primary: OpponentProfile['playingStyle']['primary'];

    if (maxIndicators === aggressiveIndicators) primary = 'aggressive';
    else if (maxIndicators === positionalIndicators) primary = 'positional';
    else if (maxIndicators === tacticalIndicators) primary = 'tactical';
    else primary = 'solid';

    return {
      primary,
      secondary: ['universal'], // Additional style characteristics
      confidence: 75,
      evidence: [`Analysis of ${games.length} recent games`, 'Move pattern recognition', 'Game outcome analysis']
    };
  }

  private async analyzeOpeningRepertoire(games: any[]): Promise<OpponentProfile['openingRepertoire']> {
    const whiteOpenings = new Map<string, number>();
    const blackVsE4 = new Map<string, number>();
    const blackVsD4 = new Map<string, number>();

    for (const game of games) {
      // Mock opening analysis
      if (game.white === game.playerId) {
        whiteOpenings.set(game.opening, (whiteOpenings.get(game.opening) || 0) + 1);
      } else {
        // Determine if facing e4 or d4
        if (Math.random() > 0.5) {
          blackVsE4.set(game.opening, (blackVsE4.get(game.opening) || 0) + 1);
        } else {
          blackVsD4.set(game.opening, (blackVsD4.get(game.opening) || 0) + 1);
        }
      }
    }

    return {
      asWhite: {
        primary: Array.from(whiteOpenings.entries()).slice(0, 3).map(([opening]) => opening),
        secondary: Array.from(whiteOpenings.entries()).slice(3, 6).map(([opening]) => opening),
        avoided: ['King\'s Gambit'], // Rare openings they avoid
        novelties: [
          { opening: 'Sicilian Najdorf', move: '12...h5', frequency: 0.1 }
        ]
      },
      asBlack: {
        vsE4: {
          primary: Array.from(blackVsE4.entries()).slice(0, 2).map(([opening]) => opening),
          secondary: Array.from(blackVsE4.entries()).slice(2, 4).map(([opening]) => opening),
          success: 65
        },
        vsD4: {
          primary: Array.from(blackVsD4.entries()).slice(0, 2).map(([opening]) => opening),
          secondary: Array.from(blackVsD4.entries()).slice(2, 4).map(([opening]) => opening),
          success: 58
        },
        vsOther: [
          { response: 'Nimzo-Larsen Attack response', frequency: 0.8 }
        ]
      },
      trends: {
        recentChanges: ['Added Caro-Kann to repertoire', 'Dropped King\'s Indian'],
        seasonalPatterns: [
          { period: 'Tournament season', preferences: ['Solid openings', 'Prepared lines'] }
        ],
        adaptability: 6 // Scale 1-10
      }
    };
  }

  private async analyzePerformancePatterns(games: any[]): Promise<OpponentProfile['performance']> {
    return {
      timeControls: [
        { control: 'blitz', rating: 1650, games: 120, trend: 'improving' },
        { control: 'rapid', rating: 1680, games: 80, trend: 'stable' },
        { control: 'classical', rating: 1620, games: 25, trend: 'declining' }
      ],
      venues: {
        online: { rating: 1670, confidence: 90 },
        otb: { rating: 1590, confidence: 60 }
      },
      phases: {
        opening: { strength: 75, accuracy: 88 },
        middlegame: { strength: 70, accuracy: 82 },
        endgame: { strength: 65, accuracy: 75 }
      },
      pressure: {
        inCriticalGames: 85,
        againstStronger: 78,
        againstWeaker: 92
      }
    };
  }

  private async analyzePsychologicalProfile(games: any[]): Promise<OpponentProfile['psychology']> {
    return {
      timeManagement: {
        average: 45, // seconds per move
        variability: 25,
        pressure: 65, // How well they handle time pressure
        endgameTime: 35
      },
      resilience: {
        comeback: 70,
        blunderRecovery: 60,
        streakHandling: 75
      },
      aggression: {
        sacrifice: 40,
        initiative: 75,
        riskTaking: 55
      },
      consistency: {
        moveQuality: 80,
        preparation: 85,
        emotional: 70
      }
    };
  }

  private async identifyStrengthsWeaknesses(games: any[]): Promise<OpponentProfile['analysis']> {
    return {
      strengths: {
        tactical: ['Pattern recognition', 'Tactical vision in complex positions'],
        positional: ['Endgame technique', 'Pawn structure understanding'],
        psychological: ['Pressure handling', 'Consistent preparation'],
        practical: ['Time management', 'Opening preparation']
      },
      weaknesses: {
        tactical: ['Calculation under time pressure'],
        positional: ['Long-term planning', 'Weak square assessment'],
        psychological: ['Recovery from blunders'],
        practical: ['Endgame time management']
      },
      exploitable: [
        {
          pattern: 'Struggles in time scrambles',
          frequency: 0.3,
          severity: 'moderate',
          context: 'When under 2 minutes in rapid games',
          suggested_approach: 'Create complex positions requiring time'
        },
        {
          pattern: 'Weak against early queen development',
          frequency: 0.2,
          severity: 'minor',
          context: 'In opening phase',
          suggested_approach: 'Consider early queen activity in appropriate openings'
        }
      ]
    };
  }

  private async analyzeCurrentForm(games: any[]): Promise<OpponentProfile['currentForm']> {
    const recentGames = games.slice(0, 20).map(game => ({
      date: game.date,
      opponent: 'Unknown',
      rating: 1600,
      result: game.result === '1-0' ? 'win' : game.result === '0-1' ? 'loss' : 'draw',
      opening: game.opening,
      accuracy: game.accuracy,
      timeUsed: game.timeUsage,
      notes: ['Standard game']
    }));

    const wins = recentGames.filter(g => g.result === 'win').length;
    const performanceRating = 1600 + (wins - 10) * 20; // Rough calculation

    return {
      recentGames,
      performanceRating,
      confidence: 75,
      trends: {
        rating: +15, // Recent rating change
        accuracy: +2,
        timeUsage: -5,
        openings: ['Caro-Kann Defense', 'Queen\'s Gambit']
      }
    };
  }

  private async buildHistoricalProfile(opponentId: string): Promise<OpponentProfile['history']> {
    return {
      peakRating: { rating: 1750, date: new Date('2023-06-15') },
      careerTrajectory: 'rising',
      experienceLevel: 5, // years
      majorResults: [
        {
          tournament: 'State Championship',
          date: new Date('2023-03-15'),
          result: '5th place',
          significance: 'Best tournament result'
        }
      ]
    };
  }

  private assessDataQuality(games: any[]): number {
    // Assess quality based on number of games and recency
    if (games.length < 20) return 40;
    if (games.length < 50) return 60;
    if (games.length < 100) return 80;
    return 95;
  }

  async analyzeMatchup(
    playerId: string,
    opponentId: string,
    includeHeadToHead = true
  ): Promise<OpponentMatchup> {

    const matchupKey = `${playerId}_vs_${opponentId}`;
    let matchup = this.matchupAnalyses.get(matchupKey);

    if (!matchup || this.matchupNeedsUpdate(matchup)) {
      matchup = await this.buildMatchupAnalysis(playerId, opponentId, includeHeadToHead);
      this.matchupAnalyses.set(matchupKey, matchup);
    }

    this.emit('matchupAnalyzed', { playerId, opponentId, matchup });
    return matchup;
  }

  private matchupNeedsUpdate(matchup: OpponentMatchup): boolean {
    // Update matchup analysis if either player has played recent games
    return false; // Simplified for mock
  }

  private async buildMatchupAnalysis(
    playerId: string,
    opponentId: string,
    includeHeadToHead: boolean
  ): Promise<OpponentMatchup> {

    const playerProfile = await this.getPlayerProfile(playerId);
    const opponentProfile = this.opponentProfiles.get(opponentId);

    if (!opponentProfile) {
      throw new Error(`Opponent profile not found for ${opponentId}`);
    }

    // Build head-to-head record
    const history = includeHeadToHead ?
      await this.getHeadToHeadRecord(playerId, opponentId) :
      { totalGames: 0, wins: 0, draws: 0, losses: 0, winPercentage: 50, trend: 'stable' as const };

    // Analyze opening patterns
    const openingPatterns = await this.analyzeOpeningPatterns(playerProfile, opponentProfile);

    // Generate strategic insights
    const insights = await this.generateStrategicInsights(playerProfile, opponentProfile, history);

    // Create preparation recommendations
    const preparation = await this.generatePreparationRecommendations(playerProfile, opponentProfile);

    return {
      playerId,
      opponentId,
      history,
      openingPatterns,
      insights,
      preparation
    };
  }

  private async getPlayerProfile(playerId: string): Promise<any> {
    // Mock player profile - in production would fetch actual profile
    return {
      playingStyle: { primary: 'positional' },
      openingRepertoire: {
        asWhite: { primary: ['Queen\'s Gambit', 'English Opening'] },
        asBlack: {
          vsE4: { primary: ['Sicilian Defense', 'French Defense'] },
          vsD4: { primary: ['Queen\'s Gambit Declined', 'Nimzo-Indian'] }
        }
      },
      performance: {
        phases: {
          opening: { strength: 80 },
          middlegame: { strength: 75 },
          endgame: { strength: 70 }
        }
      }
    };
  }

  private async getHeadToHeadRecord(playerId: string, opponentId: string): Promise<OpponentMatchup['history']> {
    // Mock head-to-head record
    return {
      totalGames: 3,
      wins: 1,
      draws: 1,
      losses: 1,
      winPercentage: 50,
      trend: 'stable'
    };
  }

  private async analyzeOpeningPatterns(
    playerProfile: any,
    opponentProfile: OpponentProfile
  ): Promise<OpponentMatchup['openingPatterns']> {

    return {
      whenPlayerWhite: {
        playerChoices: [
          { opening: 'Queen\'s Gambit', frequency: 0.6, success: 65 },
          { opening: 'English Opening', frequency: 0.4, success: 58 }
        ],
        opponentResponses: [
          { response: 'Queen\'s Gambit Declined', frequency: 0.7, success: 45 },
          { response: 'Slav Defense', frequency: 0.3, success: 60 }
        ],
        recommendations: [
          'Prepare Queen\'s Gambit deeply',
          'Consider English Opening for surprise value'
        ]
      },
      whenPlayerBlack: {
        opponentChoices: [
          { opening: 'Italian Game', frequency: 0.5, success: 55 },
          { opening: 'Ruy Lopez', frequency: 0.3, success: 62 }
        ],
        playerResponses: [
          { response: 'Two Knights Defense', frequency: 0.6, success: 48 },
          { response: 'Berlin Defense', frequency: 0.4, success: 52 }
        ],
        recommendations: [
          'Prepare solid defenses against 1.e4',
          'Consider Petroff Defense as alternative'
        ]
      }
    };
  }

  private async generateStrategicInsights(
    playerProfile: any,
    opponentProfile: OpponentProfile,
    history: OpponentMatchup['history']
  ): Promise<OpponentMatchup['insights']> {

    const playerAdvantages: string[] = [];
    const opponentAdvantages: string[] = [];
    const keyBattlegrounds: string[] = [];

    // Compare playing styles
    if (playerProfile.playingStyle.primary === 'positional' &&
        opponentProfile.playingStyle.primary === 'aggressive') {
      playerAdvantages.push('Style mismatch favors controlled positions');
      opponentAdvantages.push('Tactical complications could be dangerous');
      keyBattlegrounds.push('Early middlegame tactical skirmishes');
    }

    // Compare phase strengths
    if (playerProfile.performance.phases.endgame.strength >
        opponentProfile.performance.phases.endgame.strength) {
      playerAdvantages.push('Endgame technique advantage');
      keyBattlegrounds.push('Simplified endgame positions');
    }

    // Psychological edge based on recent form
    let psychologicalEdge: 'player' | 'opponent' | 'neutral' = 'neutral';
    if (history.winPercentage > 60) {
      psychologicalEdge = 'player';
    } else if (history.winPercentage < 40) {
      psychologicalEdge = 'opponent';
    }

    return {
      playerAdvantages,
      opponentAdvantages,
      keyBattlegrounds,
      timeControlFactor: 'Favor longer time controls for positional advantage',
      psychologicalEdge
    };
  }

  private async generatePreparationRecommendations(
    playerProfile: any,
    opponentProfile: OpponentProfile
  ): Promise<OpponentMatchup['preparation']> {

    return {
      asWhite: {
        recommended: ['Queen\'s Gambit', 'English Opening'],
        avoid: ['King\'s Gambit', 'Vienna Game'],
        surprises: [
          {
            opening: 'Catalan Opening',
            novelty: '7.Qc2',
            success_chance: 70
          }
        ]
      },
      asBlack: {
        expected: opponentProfile.openingRepertoire.asWhite.primary,
        responses: [
          {
            to_opening: 'Italian Game',
            recommended_response: 'Two Knights Defense',
            reason: 'Leads to sharp tactical play where preparation matters'
          }
        ],
        preparation_depth: 'moderate'
      },
      general: {
        focus_areas: [
          'Opening preparation depth',
          'Tactical pattern recognition',
          'Endgame technique'
        ],
        time_allocation: 4, // hours
        practice_positions: [
          'Queen\'s Gambit pawn structures',
          'Italian Game tactical themes',
          'Rook endgames'
        ]
      }
    };
  }

  async generatePreparationReport(
    playerId: string,
    opponentId: string,
    gameContext?: {
      tournament?: string;
      round?: number;
      importance?: 'low' | 'medium' | 'high' | 'critical';
      timeControl?: string;
    }
  ): Promise<PreparationReport> {

    const matchup = await this.analyzeMatchup(playerId, opponentId);
    const opponentProfile = this.opponentProfiles.get(opponentId);

    if (!opponentProfile) {
      throw new Error(`Opponent profile not found for ${opponentId}`);
    }

    const report: PreparationReport = {
      opponentId,
      playerId,
      generatedAt: new Date(),

      executive_summary: {
        key_points: [
          `Opponent plays ${opponentProfile.playingStyle.primary} style`,
          `Current rating: ${opponentProfile.rating}`,
          `Recent form: ${opponentProfile.currentForm.performanceRating > opponentProfile.rating ? 'improving' : 'stable'}`,
          `Head-to-head: ${matchup.history.winPercentage}% for you`
        ],
        overall_assessment: this.generateOverallAssessment(matchup, opponentProfile, gameContext),
        confidence_level: Math.min(opponentProfile.metadata.dataQuality, 85),
        preparation_priority: this.assessPreparationPriority(opponentProfile, gameContext)
      },

      tactical_plan: {
        as_white: {
          opening_strategy: matchup.preparation.asWhite.recommended[0] || 'Flexible approach',
          key_variations: ['Main line preparation', 'Anti-preparation sidelines'],
          psychological_approach: this.generatePsychologicalApproach(opponentProfile, 'white'),
          time_allocation: 'Standard opening pace, save time for middlegame'
        },
        as_black: {
          expected_openings: matchup.preparation.asBlack.expected,
          response_strategy: 'Solid defense transitioning to counterplay',
          defensive_setup: this.generateDefensiveSetup(opponentProfile),
          counterplay_plans: this.generateCounterplayPlans(opponentProfile)
        }
      },

      risk_assessment: {
        high_risk_areas: this.identifyHighRiskAreas(opponentProfile),
        moderate_risks: this.identifyModerateRisks(opponentProfile),
        contingency_plans: this.generateContingencyPlans(opponentProfile)
      },

      practice_recommendations: {
        specific_positions: matchup.preparation.general.practice_positions,
        time_control_practice: this.recommendTimeControlPractice(opponentProfile, gameContext),
        tactical_themes: this.recommendTacticalThemes(opponentProfile),
        endgame_preparation: this.recommendEndgamePreparation(opponentProfile)
      }
    };

    this.emit('preparationReportGenerated', report);
    return report;
  }

  private generateOverallAssessment(
    matchup: OpponentMatchup,
    opponentProfile: OpponentProfile,
    gameContext?: any
  ): string {
    let assessment = '';

    if (matchup.history.winPercentage > 60) {
      assessment = 'Favorable matchup based on head-to-head record. ';
    } else if (matchup.history.winPercentage < 40) {
      assessment = 'Challenging matchup requiring careful preparation. ';
    } else {
      assessment = 'Even matchup where preparation will be key. ';
    }

    if (opponentProfile.currentForm.performanceRating > opponentProfile.rating + 50) {
      assessment += 'Opponent is in excellent recent form. ';
    }

    assessment += `Focus on ${matchup.insights.playerAdvantages[0] || 'maintaining your style'}.`;

    return assessment;
  }

  private assessPreparationPriority(
    opponentProfile: OpponentProfile,
    gameContext?: any
  ): 'low' | 'medium' | 'high' | 'critical' {
    if (gameContext?.importance === 'critical') return 'critical';
    if (opponentProfile.rating > 2000) return 'high';
    if (opponentProfile.rating > 1700) return 'medium';
    return 'low';
  }

  private generatePsychologicalApproach(opponentProfile: OpponentProfile, color: 'white' | 'black'): string {
    if (opponentProfile.psychology.timeManagement.pressure < 50) {
      return 'Create time pressure through complex positions';
    }
    if (opponentProfile.psychology.resilience.comeback < 60) {
      return 'Maintain pressure once advantage is gained';
    }
    return 'Play your natural style with confidence';
  }

  private generateDefensiveSetup(opponentProfile: OpponentProfile): string {
    if (opponentProfile.playingStyle.primary === 'aggressive') {
      return 'Solid defensive setup, avoid early confrontations';
    }
    return 'Active defense with quick development';
  }

  private generateCounterplayPlans(opponentProfile: OpponentProfile): string[] {
    const plans: string[] = [];

    if (opponentProfile.analysis.weaknesses.positional.includes('Long-term planning')) {
      plans.push('Build long-term positional pressure');
    }

    if (opponentProfile.performance.phases.endgame.strength < 70) {
      plans.push('Steer toward favorable endgames');
    }

    plans.push('Create imbalances in your favor');

    return plans;
  }

  private identifyHighRiskAreas(opponentProfile: OpponentProfile): string[] {
    const risks: string[] = [];

    opponentProfile.analysis.exploitable.forEach(exploit => {
      if (exploit.severity === 'major') {
        risks.push(`Vulnerable to ${exploit.pattern}`);
      }
    });

    if (opponentProfile.analysis.strengths.tactical.length > 2) {
      risks.push('Strong tactical player - avoid complex calculations');
    }

    return risks;
  }

  private identifyModerateRisks(opponentProfile: OpponentProfile): string[] {
    return [
      'Well-prepared in main openings',
      'Consistent middlegame play',
      'Good time management'
    ];
  }

  private generateContingencyPlans(opponentProfile: OpponentProfile): string[] {
    return [
      'Have backup opening choices ready',
      'Prepare for early deviations from theory',
      'Practice time management under pressure',
      'Plan for different pawn structures'
    ];
  }

  private recommendTimeControlPractice(opponentProfile: OpponentProfile, gameContext?: any): string {
    const timeControl = gameContext?.timeControl || 'standard';
    return `Practice ${timeControl} time control, focus on opponent's time management patterns`;
  }

  private recommendTacticalThemes(opponentProfile: OpponentProfile): string[] {
    const themes = ['Pin and fork patterns', 'Discovery attacks'];

    if (opponentProfile.playingStyle.primary === 'tactical') {
      themes.push('Complex tactical calculations', 'Defensive tactical resources');
    }

    return themes;
  }

  private recommendEndgamePreparation(opponentProfile: OpponentProfile): string[] {
    const endgames = ['Basic piece endings'];

    if (opponentProfile.performance.phases.endgame.strength < 70) {
      endgames.push('Technical winning positions', 'Defensive endgame techniques');
    }

    return endgames;
  }

  // Public API methods
  searchOpponents(criteria: OpponentSearch): OpponentProfile[] {
    const results: OpponentProfile[] = [];

    for (const profile of this.opponentProfiles.values()) {
      let matches = true;

      if (criteria.name && !profile.name.toLowerCase().includes(criteria.name.toLowerCase())) {
        matches = false;
      }

      if (criteria.ratingRange &&
          (profile.rating < criteria.ratingRange.min || profile.rating > criteria.ratingRange.max)) {
        matches = false;
      }

      if (criteria.country && profile.country !== criteria.country) {
        matches = false;
      }

      if (criteria.playingStyle && profile.playingStyle.primary !== criteria.playingStyle) {
        matches = false;
      }

      if (matches) {
        results.push(profile);
      }
    }

    return results.sort((a, b) => b.rating - a.rating);
  }

  getOpponentProfile(opponentId: string): OpponentProfile | null {
    return this.opponentProfiles.get(opponentId) || null;
  }

  getMatchupAnalysis(playerId: string, opponentId: string): OpponentMatchup | null {
    return this.matchupAnalyses.get(`${playerId}_vs_${opponentId}`) || null;
  }

  async updateOpponentProfile(
    opponentId: string,
    updates: Partial<OpponentProfile>
  ): Promise<OpponentProfile> {
    const profile = this.opponentProfiles.get(opponentId);
    if (!profile) {
      throw new Error(`Opponent profile ${opponentId} not found`);
    }

    Object.assign(profile, updates);
    profile.metadata.lastUpdated = new Date();

    this.emit('profileUpdated', { opponentId, profile });
    return profile;
  }

  exportOpponentDatabase(format: 'json' | 'csv' = 'json'): string {
    const profiles = Array.from(this.opponentProfiles.values());

    if (format === 'json') {
      return JSON.stringify(profiles, null, 2);
    } else {
      // Convert to CSV
      const headers = ['ID', 'Name', 'Rating', 'Country', 'Playing Style', 'Last Updated'];
      const rows = [headers.join(',')];

      profiles.forEach(profile => {
        rows.push([
          profile.id,
          profile.name,
          profile.rating.toString(),
          profile.country,
          profile.playingStyle.primary,
          profile.metadata.lastUpdated.toISOString()
        ].join(','));
      });

      return rows.join('\n');
    }
  }

  getStatistics(): {
    totalProfiles: number;
    averageRating: number;
    styleDistribution: { style: string; count: number }[];
    dataQualityAverage: number;
    recentlyUpdated: number;
  } {
    const profiles = Array.from(this.opponentProfiles.values());

    const averageRating = profiles.reduce((sum, p) => sum + p.rating, 0) / profiles.length;

    const styleMap = new Map<string, number>();
    profiles.forEach(p => {
      styleMap.set(p.playingStyle.primary, (styleMap.get(p.playingStyle.primary) || 0) + 1);
    });

    const styleDistribution = Array.from(styleMap.entries())
      .map(([style, count]) => ({ style, count }));

    const dataQualityAverage = profiles.reduce((sum, p) => sum + p.metadata.dataQuality, 0) / profiles.length;

    const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const recentlyUpdated = profiles.filter(p => p.metadata.lastUpdated > oneWeekAgo).length;

    return {
      totalProfiles: profiles.length,
      averageRating,
      styleDistribution,
      dataQualityAverage,
      recentlyUpdated
    };
  }
}