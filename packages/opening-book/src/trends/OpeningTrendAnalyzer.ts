import { EventEmitter } from 'events';

export interface TrendData {
  opening: string;
  ecoCode: string;
  timeframe: 'daily' | 'weekly' | 'monthly' | 'yearly';
  startDate: Date;
  endDate: Date;

  usage: {
    gamesPlayed: number;
    popularityRank: number;
    popularityChange: number; // percentage change from previous period
    trendDirection: 'rising' | 'stable' | 'declining';
    momentumScore: number; // -100 to +100
  };

  performance: {
    winRate: number;
    drawRate: number;
    lossRate: number;
    averageRating: number;
    ratingTrend: number;
    performanceChange: number;
  };

  demographics: {
    byRatingBand: { min: number; max: number; usage: number; performance: number }[];
    byTimeControl: { timeControl: string; usage: number; performance: number }[];
    byRegion: { region: string; usage: number; performance: number }[];
    topPlayers: { name: string; rating: number; gamesPlayed: number; winRate: number }[];
  };

  innovations: {
    novelties: {
      move: string;
      fen: string;
      firstPlayed: Date;
      player: string;
      frequency: number;
      successRate: number;
    }[];
    theoreticalDevelopments: {
      variation: string;
      development: string;
      impact: 'low' | 'medium' | 'high';
      date: Date;
    }[];
  };
}

export interface MetaGameShift {
  id: string;
  type: 'popularity_surge' | 'performance_breakthrough' | 'theoretical_refutation' | 'style_shift';
  opening: string;
  description: string;
  magnitude: number; // 0-100 strength of shift
  timeframe: { start: Date; end: Date };
  catalysts: string[]; // What caused the shift
  implications: string[];
  confidence: number; // 0-100 confidence in the analysis
  relatedOpenings: string[]; // Other openings affected
}

export interface TrendPrediction {
  opening: string;
  predictionType: 'usage' | 'performance' | 'theoretical_status';
  timeframe: 'short_term' | 'medium_term' | 'long_term'; // 1 month, 6 months, 1 year
  prediction: {
    expectedChange: number; // percentage change
    confidence: number; // 0-100
    factors: string[]; // Contributing factors
    scenarios: {
      optimistic: number;
      realistic: number;
      pessimistic: number;
    };
  };
  recommendations: {
    forPlayers: string[];
    forCoaches: string[];
    forTheory: string[];
  };
}

export interface OpeningProfile {
  opening: string;
  ecoCode: string;
  currentStatus: {
    popularity: number;
    performance: number;
    theoreticalAssessment: string;
    trendMomentum: number;
  };
  historicalData: TrendData[];
  cyclicalPatterns: {
    seasonal: boolean;
    peakMonths: number[];
    cycleLength: number; // in months
    amplitudeScore: number;
  };
  influencingFactors: {
    topLevelPlay: number; // influence from 2700+ games
    onlinePopularity: number;
    streamingExposure: number;
    bookPublications: number;
    computerAnalysis: number;
  };
  competitiveViability: {
    byLevel: { level: string; viability: number; reasons: string[] }[];
    byTimeControl: { timeControl: string; viability: number }[];
    riskReward: { risk: number; reward: number; volatility: number };
  };
}

export class OpeningTrendAnalyzer extends EventEmitter {
  private trendDatabase = new Map<string, TrendData[]>();
  private metaGameShifts: MetaGameShift[] = [];
  private openingProfiles = new Map<string, OpeningProfile>();
  private predictionModels = new Map<string, TrendPrediction[]>();

  // Data sources and their weights
  private dataSources = {
    lichess: { weight: 0.4, reliability: 0.9 },
    chesscom: { weight: 0.3, reliability: 0.8 },
    twic: { weight: 0.2, reliability: 0.95 }, // The Week in Chess
    tournaments: { weight: 0.1, reliability: 0.98 }
  };

  constructor() {
    super();
    this.initializeAnalyzer();
  }

  private async initializeAnalyzer(): Promise<void> {
    await this.loadHistoricalData();
    await this.buildOpeningProfiles();
    await this.detectMetaGameShifts();
    this.startPeriodicAnalysis();
    this.emit('analyzerInitialized');
  }

  private async loadHistoricalData(): Promise<void> {
    // Mock loading historical trend data
    const sampleOpenings = [
      'Sicilian Defense: Najdorf Variation',
      'Queen\'s Gambit Declined',
      'Italian Game',
      'French Defense',
      'Caro-Kann Defense',
      'English Opening',
      'Ruy Lopez',
      'King\'s Indian Defense'
    ];

    for (const opening of sampleOpenings) {
      const trends = await this.generateMockTrendData(opening);
      this.trendDatabase.set(opening, trends);
    }
  }

  private async generateMockTrendData(opening: string): Promise<TrendData[]> {
    const trends: TrendData[] = [];
    const now = new Date();

    // Generate last 12 months of data
    for (let i = 11; i >= 0; i--) {
      const endDate = new Date(now.getFullYear(), now.getMonth() - i, now.getDate());
      const startDate = new Date(endDate.getFullYear(), endDate.getMonth() - 1, endDate.getDate());

      const basePopularity = 20 + Math.random() * 60;
      const trend: TrendData = {
        opening,
        ecoCode: this.getECOCode(opening),
        timeframe: 'monthly',
        startDate,
        endDate,
        usage: {
          gamesPlayed: Math.floor(50000 + Math.random() * 200000),
          popularityRank: Math.floor(1 + Math.random() * 20),
          popularityChange: (Math.random() - 0.5) * 20,
          trendDirection: this.randomTrendDirection(),
          momentumScore: (Math.random() - 0.5) * 100
        },
        performance: {
          winRate: 45 + Math.random() * 20,
          drawRate: 25 + Math.random() * 20,
          lossRate: 30 + Math.random() * 20,
          averageRating: 1800 + Math.random() * 800,
          ratingTrend: (Math.random() - 0.5) * 100,
          performanceChange: (Math.random() - 0.5) * 10
        },
        demographics: {
          byRatingBand: this.generateRatingBandData(),
          byTimeControl: this.generateTimeControlData(),
          byRegion: this.generateRegionData(),
          topPlayers: this.generateTopPlayersData()
        },
        innovations: {
          novelties: this.generateNovelties(),
          theoreticalDevelopments: this.generateTheoreticalDevelopments()
        }
      };

      trends.push(trend);
    }

    return trends;
  }

  private getECOCode(opening: string): string {
    const ecoMap: { [key: string]: string } = {
      'Sicilian Defense: Najdorf Variation': 'B90',
      'Queen\'s Gambit Declined': 'D30',
      'Italian Game': 'C50',
      'French Defense': 'C02',
      'Caro-Kann Defense': 'B10',
      'English Opening': 'A20',
      'Ruy Lopez': 'C60',
      'King\'s Indian Defense': 'E60'
    };
    return ecoMap[opening] || 'A00';
  }

  private randomTrendDirection(): 'rising' | 'stable' | 'declining' {
    const rand = Math.random();
    if (rand < 0.3) return 'rising';
    if (rand < 0.6) return 'stable';
    return 'declining';
  }

  private generateRatingBandData(): TrendData['demographics']['byRatingBand'] {
    return [
      { min: 800, max: 1200, usage: Math.random() * 100, performance: 40 + Math.random() * 20 },
      { min: 1200, max: 1600, usage: Math.random() * 100, performance: 45 + Math.random() * 20 },
      { min: 1600, max: 2000, usage: Math.random() * 100, performance: 48 + Math.random() * 15 },
      { min: 2000, max: 2400, usage: Math.random() * 100, performance: 50 + Math.random() * 12 },
      { min: 2400, max: 3000, usage: Math.random() * 100, performance: 52 + Math.random() * 10 }
    ];
  }

  private generateTimeControlData(): TrendData['demographics']['byTimeControl'] {
    return [
      { timeControl: 'bullet', usage: Math.random() * 100, performance: 45 + Math.random() * 15 },
      { timeControl: 'blitz', usage: Math.random() * 100, performance: 48 + Math.random() * 12 },
      { timeControl: 'rapid', usage: Math.random() * 100, performance: 50 + Math.random() * 10 },
      { timeControl: 'classical', usage: Math.random() * 100, performance: 52 + Math.random() * 8 }
    ];
  }

  private generateRegionData(): TrendData['demographics']['byRegion'] {
    return [
      { region: 'North America', usage: Math.random() * 100, performance: 48 + Math.random() * 10 },
      { region: 'Europe', usage: Math.random() * 100, performance: 50 + Math.random() * 8 },
      { region: 'Asia', usage: Math.random() * 100, performance: 49 + Math.random() * 9 },
      { region: 'South America', usage: Math.random() * 100, performance: 47 + Math.random() * 11 }
    ];
  }

  private generateTopPlayersData(): TrendData['demographics']['topPlayers'] {
    const players = ['Magnus Carlsen', 'Fabiano Caruana', 'Ding Liren', 'Ian Nepomniachtchi', 'Maxime Vachier-Lagrave'];
    return players.slice(0, 3).map(name => ({
      name,
      rating: 2700 + Math.random() * 200,
      gamesPlayed: Math.floor(5 + Math.random() * 20),
      winRate: 40 + Math.random() * 30
    }));
  }

  private generateNovelties(): TrendData['innovations']['novelties'] {
    const novelties = [];
    const count = Math.floor(Math.random() * 3);

    for (let i = 0; i < count; i++) {
      novelties.push({
        move: `${Math.floor(10 + Math.random() * 20)}. ${'Nxe4 Qh5+ Kd7'.split(' ')[i % 3]}`,
        fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
        firstPlayed: new Date(Date.now() - Math.random() * 90 * 24 * 60 * 60 * 1000),
        player: ['Carlsen', 'Caruana', 'Nakamura', 'Aronian'][Math.floor(Math.random() * 4)],
        frequency: Math.floor(1 + Math.random() * 10),
        successRate: 40 + Math.random() * 40
      });
    }

    return novelties;
  }

  private generateTheoreticalDevelopments(): TrendData['innovations']['theoreticalDevelopments'] {
    const developments = [];
    const count = Math.floor(Math.random() * 2);

    for (let i = 0; i < count; i++) {
      developments.push({
        variation: 'Main Line',
        development: 'New theoretical improvement discovered',
        impact: ['low', 'medium', 'high'][Math.floor(Math.random() * 3)] as 'low' | 'medium' | 'high',
        date: new Date(Date.now() - Math.random() * 60 * 24 * 60 * 60 * 1000)
      });
    }

    return developments;
  }

  private async buildOpeningProfiles(): Promise<void> {
    for (const [opening, trends] of this.trendDatabase.entries()) {
      const profile = await this.createOpeningProfile(opening, trends);
      this.openingProfiles.set(opening, profile);
    }
  }

  private async createOpeningProfile(opening: string, trends: TrendData[]): Promise<OpeningProfile> {
    const latestTrend = trends[trends.length - 1];

    return {
      opening,
      ecoCode: latestTrend.ecoCode,
      currentStatus: {
        popularity: latestTrend.usage.popularityRank,
        performance: latestTrend.performance.winRate,
        theoreticalAssessment: this.assessTheoreticalStatus(trends),
        trendMomentum: latestTrend.usage.momentumScore
      },
      historicalData: trends,
      cyclicalPatterns: this.detectCyclicalPatterns(trends),
      influencingFactors: this.analyzeInfluencingFactors(trends),
      competitiveViability: this.assessCompetitiveViability(trends)
    };
  }

  private assessTheoreticalStatus(trends: TrendData[]): string {
    const recent = trends.slice(-3);
    const avgPerformance = recent.reduce((sum, t) => sum + t.performance.winRate, 0) / recent.length;

    if (avgPerformance >= 55) return 'theoretically_sound';
    if (avgPerformance >= 48) return 'playable';
    if (avgPerformance >= 42) return 'challenging';
    return 'questionable';
  }

  private detectCyclicalPatterns(trends: TrendData[]): OpeningProfile['cyclicalPatterns'] {
    // Simple pattern detection - in production would use more sophisticated analysis
    const monthlyUsage = trends.map(t => ({ month: t.endDate.getMonth(), usage: t.usage.gamesPlayed }));

    const usageByMonth = new Array(12).fill(0);
    const countByMonth = new Array(12).fill(0);

    for (const data of monthlyUsage) {
      usageByMonth[data.month] += data.usage;
      countByMonth[data.month]++;
    }

    // Calculate averages and find peaks
    const averages = usageByMonth.map((total, i) => countByMonth[i] > 0 ? total / countByMonth[i] : 0);
    const overallAvg = averages.reduce((sum, val) => sum + val, 0) / 12;
    const peakMonths = averages
      .map((val, i) => ({ month: i, val }))
      .filter(item => item.val > overallAvg * 1.1)
      .map(item => item.month);

    return {
      seasonal: peakMonths.length > 0 && peakMonths.length < 6,
      peakMonths,
      cycleLength: 12, // Assuming yearly cycles
      amplitudeScore: peakMonths.length * 10
    };
  }

  private analyzeInfluencingFactors(trends: TrendData[]): OpeningProfile['influencingFactors'] {
    // Mock analysis of what influences opening popularity
    return {
      topLevelPlay: Math.random() * 100,
      onlinePopularity: Math.random() * 100,
      streamingExposure: Math.random() * 100,
      bookPublications: Math.random() * 100,
      computerAnalysis: Math.random() * 100
    };
  }

  private assessCompetitiveViability(trends: TrendData[]): OpeningProfile['competitiveViability'] {
    const latestTrend = trends[trends.length - 1];

    return {
      byLevel: [
        { level: 'beginner', viability: 70 + Math.random() * 20, reasons: ['Simple development', 'Clear plans'] },
        { level: 'intermediate', viability: 60 + Math.random() * 25, reasons: ['Good learning value', 'Balanced positions'] },
        { level: 'advanced', viability: 50 + Math.random() * 30, reasons: ['Complex theory', 'Sharp variations'] },
        { level: 'expert', viability: 45 + Math.random() * 35, reasons: ['Deep preparation needed', 'Theoretical battles'] }
      ],
      byTimeControl: latestTrend.demographics.byTimeControl.map(tc => ({
        timeControl: tc.timeControl,
        viability: tc.performance + Math.random() * 10
      })),
      riskReward: {
        risk: Math.random() * 100,
        reward: Math.random() * 100,
        volatility: Math.random() * 100
      }
    };
  }

  private async detectMetaGameShifts(): Promise<void> {
    const shifts: MetaGameShift[] = [];

    for (const [opening, trends] of this.trendDatabase.entries()) {
      const shift = this.analyzeForShifts(opening, trends);
      if (shift) {
        shifts.push(shift);
      }
    }

    this.metaGameShifts = shifts.sort((a, b) => b.magnitude - a.magnitude);
  }

  private analyzeForShifts(opening: string, trends: TrendData[]): MetaGameShift | null {
    if (trends.length < 6) return null;

    const recent = trends.slice(-3);
    const older = trends.slice(-6, -3);

    const recentAvgPopularity = recent.reduce((sum, t) => sum + t.usage.gamesPlayed, 0) / 3;
    const olderAvgPopularity = older.reduce((sum, t) => sum + t.usage.gamesPlayed, 0) / 3;

    const popularityChange = ((recentAvgPopularity - olderAvgPopularity) / olderAvgPopularity) * 100;

    if (Math.abs(popularityChange) > 25) { // 25% change threshold
      const type = popularityChange > 0 ? 'popularity_surge' :
                   popularityChange < -50 ? 'theoretical_refutation' : 'style_shift';

      return {
        id: `shift_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
        type,
        opening,
        description: `${Math.abs(popularityChange).toFixed(1)}% ${popularityChange > 0 ? 'increase' : 'decrease'} in popularity`,
        magnitude: Math.min(100, Math.abs(popularityChange)),
        timeframe: {
          start: older[0].startDate,
          end: recent[recent.length - 1].endDate
        },
        catalysts: this.identifyShiftCatalysts(type, trends),
        implications: this.generateShiftImplications(type, opening),
        confidence: this.calculateShiftConfidence(trends, popularityChange),
        relatedOpenings: this.findRelatedOpenings(opening)
      };
    }

    return null;
  }

  private identifyShiftCatalysts(type: MetaGameShift['type'], trends: TrendData[]): string[] {
    switch (type) {
      case 'popularity_surge':
        return ['High-profile tournament usage', 'Streaming exposure', 'New theoretical improvements'];
      case 'theoretical_refutation':
        return ['Computer analysis findings', 'Failed in critical games', 'Better alternatives discovered'];
      case 'style_shift':
        return ['Meta-game evolution', 'Player preference changes', 'Time control adaptations'];
      default:
        return ['Multiple factors'];
    }
  }

  private generateShiftImplications(type: MetaGameShift['type'], opening: string): string[] {
    const implications: string[] = [];

    switch (type) {
      case 'popularity_surge':
        implications.push('Increased preparation required');
        implications.push('More opponent familiarity expected');
        implications.push('Deeper theoretical knowledge needed');
        break;
      case 'theoretical_refutation':
        implications.push('Consider alternative openings');
        implications.push('Requires additional study to remain viable');
        implications.push('May become obsolete at higher levels');
        break;
      case 'style_shift':
        implications.push('Playing style preferences evolving');
        implications.push('Adaptation to current meta required');
        break;
    }

    return implications;
  }

  private calculateShiftConfidence(trends: TrendData[], change: number): number {
    // Base confidence on data consistency and magnitude
    let confidence = 50;

    // Higher magnitude = higher confidence
    confidence += Math.min(30, Math.abs(change) * 0.5);

    // More data points = higher confidence
    confidence += Math.min(20, trends.length * 2);

    return Math.min(100, confidence);
  }

  private findRelatedOpenings(opening: string): string[] {
    // Simple implementation - in production would use more sophisticated similarity analysis
    const relatedMap: { [key: string]: string[] } = {
      'Sicilian Defense: Najdorf Variation': ['Sicilian Defense: Dragon Variation', 'Sicilian Defense: Accelerated Dragon'],
      'Queen\'s Gambit Declined': ['Queen\'s Gambit Accepted', 'Slav Defense'],
      'Italian Game': ['Ruy Lopez', 'Scotch Game']
    };

    return relatedMap[opening] || [];
  }

  private startPeriodicAnalysis(): void {
    // Update trends daily
    setInterval(() => {
      this.updateTrends();
    }, 24 * 60 * 60 * 1000); // Daily updates

    // Detect shifts weekly
    setInterval(() => {
      this.detectMetaGameShifts();
    }, 7 * 24 * 60 * 60 * 1000); // Weekly shift detection
  }

  private async updateTrends(): Promise<void> {
    // Mock daily trend updates
    for (const [opening, trends] of this.trendDatabase.entries()) {
      const latestTrend = await this.generateMockTrendData(opening);
      trends.push(...latestTrend.slice(-1)); // Add latest data point

      // Keep only last 12 months
      if (trends.length > 12) {
        trends.splice(0, trends.length - 12);
      }
    }

    await this.buildOpeningProfiles();
    this.emit('trendsUpdated');
  }

  // Public API methods
  getOpeningTrends(
    opening: string,
    timeframe: 'weekly' | 'monthly' | 'yearly' = 'monthly',
    limit = 12
  ): TrendData[] {
    const trends = this.trendDatabase.get(opening) || [];
    return trends
      .filter(trend => trend.timeframe === timeframe)
      .slice(-limit);
  }

  getMetaGameShifts(
    filters?: {
      type?: MetaGameShift['type'];
      minMagnitude?: number;
      timeframe?: { start: Date; end: Date };
    }
  ): MetaGameShift[] {
    let shifts = [...this.metaGameShifts];

    if (filters) {
      if (filters.type) {
        shifts = shifts.filter(shift => shift.type === filters.type);
      }

      if (filters.minMagnitude) {
        shifts = shifts.filter(shift => shift.magnitude >= filters.minMagnitude);
      }

      if (filters.timeframe) {
        shifts = shifts.filter(shift =>
          shift.timeframe.start >= filters.timeframe!.start &&
          shift.timeframe.end <= filters.timeframe!.end
        );
      }
    }

    return shifts;
  }

  getOpeningProfile(opening: string): OpeningProfile | null {
    return this.openingProfiles.get(opening) || null;
  }

  async generatePredictions(
    opening: string,
    timeframes: TrendPrediction['timeframe'][] = ['short_term', 'medium_term', 'long_term']
  ): Promise<TrendPrediction[]> {
    const trends = this.trendDatabase.get(opening);
    if (!trends || trends.length < 6) {
      return [];
    }

    const predictions: TrendPrediction[] = [];

    for (const timeframe of timeframes) {
      // Usage prediction
      const usagePrediction = await this.predictUsageTrend(opening, trends, timeframe);
      predictions.push(usagePrediction);

      // Performance prediction
      const performancePrediction = await this.predictPerformanceTrend(opening, trends, timeframe);
      predictions.push(performancePrediction);
    }

    // Cache predictions
    this.predictionModels.set(opening, predictions);

    return predictions;
  }

  private async predictUsageTrend(
    opening: string,
    trends: TrendData[],
    timeframe: TrendPrediction['timeframe']
  ): Promise<TrendPrediction> {

    // Simple linear regression for trend prediction
    const recentTrends = trends.slice(-6);
    const usageValues = recentTrends.map(t => t.usage.gamesPlayed);

    // Calculate trend slope
    const n = usageValues.length;
    const sumX = (n - 1) * n / 2;
    const sumY = usageValues.reduce((sum, val) => sum + val, 0);
    const sumXY = usageValues.reduce((sum, val, i) => sum + val * i, 0);
    const sumXX = usageValues.reduce((sum, _, i) => sum + i * i, 0);

    const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
    const intercept = sumY / n - slope * sumX / n;

    // Project forward based on timeframe
    const periodsForward = timeframe === 'short_term' ? 1 : timeframe === 'medium_term' ? 6 : 12;
    const futureValue = intercept + slope * (n + periodsForward - 1);
    const currentValue = usageValues[usageValues.length - 1];

    const expectedChange = ((futureValue - currentValue) / currentValue) * 100;

    return {
      opening,
      predictionType: 'usage',
      timeframe,
      prediction: {
        expectedChange,
        confidence: this.calculatePredictionConfidence(trends, slope),
        factors: this.identifyUsageFactors(opening, trends),
        scenarios: {
          optimistic: expectedChange * 1.3,
          realistic: expectedChange,
          pessimistic: expectedChange * 0.7
        }
      },
      recommendations: {
        forPlayers: this.generatePlayerRecommendations(expectedChange, 'usage'),
        forCoaches: this.generateCoachRecommendations(expectedChange, 'usage'),
        forTheory: this.generateTheoryRecommendations(expectedChange, 'usage')
      }
    };
  }

  private async predictPerformanceTrend(
    opening: string,
    trends: TrendData[],
    timeframe: TrendPrediction['timeframe']
  ): Promise<TrendPrediction> {

    const recentTrends = trends.slice(-6);
    const performanceValues = recentTrends.map(t => t.performance.winRate);

    // Simple moving average for performance prediction
    const avgPerformance = performanceValues.reduce((sum, val) => sum + val, 0) / performanceValues.length;
    const currentPerformance = performanceValues[performanceValues.length - 1];

    const expectedChange = ((avgPerformance - currentPerformance) / currentPerformance) * 100;

    return {
      opening,
      predictionType: 'performance',
      timeframe,
      prediction: {
        expectedChange,
        confidence: this.calculatePredictionConfidence(trends, 0),
        factors: this.identifyPerformanceFactors(opening, trends),
        scenarios: {
          optimistic: expectedChange * 1.2,
          realistic: expectedChange,
          pessimistic: expectedChange * 0.8
        }
      },
      recommendations: {
        forPlayers: this.generatePlayerRecommendations(expectedChange, 'performance'),
        forCoaches: this.generateCoachRecommendations(expectedChange, 'performance'),
        forTheory: this.generateTheoryRecommendations(expectedChange, 'performance')
      }
    };
  }

  private calculatePredictionConfidence(trends: TrendData[], slope: number): number {
    let confidence = 60; // Base confidence

    // More data = higher confidence
    confidence += Math.min(20, trends.length * 2);

    // Consistent trend = higher confidence
    if (Math.abs(slope) > 1000) confidence += 10;

    // Recent novelties reduce confidence
    const recentNovelties = trends.slice(-3).reduce((sum, t) => sum + t.innovations.novelties.length, 0);
    confidence -= recentNovelties * 5;

    return Math.max(30, Math.min(95, confidence));
  }

  private identifyUsageFactors(opening: string, trends: TrendData[]): string[] {
    const factors: string[] = [];

    const latestTrend = trends[trends.length - 1];

    if (latestTrend.innovations.novelties.length > 0) {
      factors.push('Recent theoretical innovations');
    }

    if (latestTrend.demographics.topPlayers.length > 0) {
      factors.push('Top-level player adoption');
    }

    if (latestTrend.usage.momentumScore > 20) {
      factors.push('Positive momentum in community');
    }

    factors.push('Seasonal patterns', 'Online platform preferences');

    return factors;
  }

  private identifyPerformanceFactors(opening: string, trends: TrendData[]): string[] {
    const factors: string[] = [];

    factors.push('Theoretical developments');
    factors.push('Computer analysis improvements');
    factors.push('Player skill adaptation');
    factors.push('Meta-game shifts');

    return factors;
  }

  private generatePlayerRecommendations(change: number, type: 'usage' | 'performance'): string[] {
    const recommendations: string[] = [];

    if (type === 'usage') {
      if (change > 10) {
        recommendations.push('Study this opening as it\'s gaining popularity');
        recommendations.push('Prepare counter-strategies as you\'ll face it more often');
      } else if (change < -10) {
        recommendations.push('Consider alternatives as popularity is declining');
        recommendations.push('May offer surprise value due to reduced preparation');
      }
    } else { // performance
      if (change > 5) {
        recommendations.push('Good time to add this opening to repertoire');
        recommendations.push('Performance improvements make it more viable');
      } else if (change < -5) {
        recommendations.push('Review and update your understanding');
        recommendations.push('Consider if this opening still fits your style');
      }
    }

    return recommendations;
  }

  private generateCoachRecommendations(change: number, type: 'usage' | 'performance'): string[] {
    const recommendations: string[] = [];

    if (type === 'usage') {
      recommendations.push('Update training materials to reflect current trends');
      recommendations.push('Adjust lesson plans based on popularity changes');
    } else {
      recommendations.push('Review theoretical assessments');
      recommendations.push('Update evaluation of opening viability for students');
    }

    return recommendations;
  }

  private generateTheoryRecommendations(change: number, type: 'usage' | 'performance'): string[] {
    const recommendations: string[] = [];

    if (type === 'usage') {
      if (change > 15) {
        recommendations.push('Investigate causes of popularity surge');
        recommendations.push('Update theoretical assessments');
      }
    } else {
      if (Math.abs(change) > 5) {
        recommendations.push('Re-evaluate theoretical status');
        recommendations.push('Investigation needed for performance changes');
      }
    }

    return recommendations;
  }

  searchTrendsByPattern(pattern: {
    trendDirection?: 'rising' | 'stable' | 'declining';
    performanceThreshold?: number;
    popularityThreshold?: number;
    noveltyActivity?: boolean;
  }): { opening: string; trends: TrendData[] }[] {
    const results: { opening: string; trends: TrendData[] }[] = [];

    for (const [opening, trends] of this.trendDatabase.entries()) {
      const latestTrend = trends[trends.length - 1];
      let matches = true;

      if (pattern.trendDirection && latestTrend.usage.trendDirection !== pattern.trendDirection) {
        matches = false;
      }

      if (pattern.performanceThreshold && latestTrend.performance.winRate < pattern.performanceThreshold) {
        matches = false;
      }

      if (pattern.popularityThreshold && latestTrend.usage.popularityRank > pattern.popularityThreshold) {
        matches = false;
      }

      if (pattern.noveltyActivity && latestTrend.innovations.novelties.length === 0) {
        matches = false;
      }

      if (matches) {
        results.push({ opening, trends });
      }
    }

    return results;
  }

  getMarketShare(): { opening: string; share: number; trend: number }[] {
    const totalGames = Array.from(this.trendDatabase.values())
      .reduce((sum, trends) => {
        const latest = trends[trends.length - 1];
        return sum + latest.usage.gamesPlayed;
      }, 0);

    const shares = Array.from(this.trendDatabase.entries())
      .map(([opening, trends]) => {
        const latest = trends[trends.length - 1];
        return {
          opening,
          share: (latest.usage.gamesPlayed / totalGames) * 100,
          trend: latest.usage.momentumScore
        };
      })
      .sort((a, b) => b.share - a.share);

    return shares;
  }

  exportTrendReport(
    openings?: string[],
    timeframe = 'monthly',
    format: 'json' | 'csv' = 'json'
  ): string {
    const openingsToExport = openings || Array.from(this.trendDatabase.keys());
    const data = {};

    for (const opening of openingsToExport) {
      const trends = this.getOpeningTrends(opening, timeframe as any);
      data[opening] = {
        trends,
        profile: this.getOpeningProfile(opening),
        predictions: this.predictionModels.get(opening) || []
      };
    }

    if (format === 'json') {
      return JSON.stringify(data, null, 2);
    } else {
      // Convert to CSV format
      const csvRows: string[] = [];
      csvRows.push('Opening,Date,Games,Popularity_Rank,Win_Rate,Trend_Direction');

      for (const [opening, openingData] of Object.entries(data)) {
        for (const trend of (openingData as any).trends) {
          csvRows.push([
            opening,
            trend.endDate.toISOString().split('T')[0],
            trend.usage.gamesPlayed,
            trend.usage.popularityRank,
            trend.performance.winRate.toFixed(2),
            trend.usage.trendDirection
          ].join(','));
        }
      }

      return csvRows.join('\n');
    }
  }
}