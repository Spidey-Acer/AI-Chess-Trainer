import { EventEmitter } from 'events';
import { AdaptiveOpeningBook, OpeningVariation, PlayerOpeningPreferences } from '../adaptive/AdaptiveOpeningBook';

export interface RepertoireStructure {
  id: string;
  userId: string;
  name: string;
  color: 'white' | 'black' | 'both';
  created: Date;
  lastUpdated: Date;
  completeness: number; // 0-100%
  coherence: number; // How well moves fit together
  totalVariations: number;
  studiedVariations: number;
  masteredVariations: number;

  mainLines: RepertoireNode[];
  alternatives: RepertoireNode[];
  problemAreas: {
    fen: string;
    issue: string;
    priority: 'low' | 'medium' | 'high' | 'critical';
    recommendations: string[];
  }[];

  statistics: {
    avgDepth: number;
    coverageByECO: { eco: string; variations: number }[];
    styleConsistency: number;
    difficultyDistribution: { level: string; count: number }[];
  };

  learningPlan: {
    phase: 'foundation' | 'expansion' | 'refinement' | 'mastery';
    nextVariations: string[];
    estimatedStudyTime: number;
    priorities: { variation: string; reason: string; urgency: number }[];
  };
}

export interface RepertoireNode {
  id: string;
  fen: string;
  move: string;
  evaluation: number;
  depth: number;
  isMainLine: boolean;
  transpositions: string[];
  children: RepertoireNode[];
  parent?: string;

  // Learning metadata
  studyLevel: 'untouched' | 'introduced' | 'familiar' | 'confident' | 'mastered';
  lastStudied?: Date;
  testResults: {
    correct: number;
    total: number;
    avgResponseTime: number;
  };

  // Strategic information
  themes: string[];
  keyIdeas: string[];
  commonMistakes: string[];
  criticalMoments: boolean;

  // Statistical data
  popularityAtLevel: { rating: number; frequency: number }[];
  recentTrends: { period: string; usage: number; success: number }[];
  masterGamesCount: number;

  // Opponent preparation
  effectiveAgainst: string[]; // opponent styles
  strugglesAgainst: string[];
  surpriseValue: number;
}

export interface RepertoireGap {
  position: string;
  fen: string;
  severity: 'minor' | 'moderate' | 'major' | 'critical';
  description: string;
  impact: string;
  solutions: {
    move: string;
    evaluation: string;
    difficulty: string;
    studyRequired: number; // hours
  }[];
}

export interface RepertoireValidation {
  isComplete: boolean;
  gaps: RepertoireGap[];
  redundancies: {
    positions: string[];
    reason: string;
    recommendation: string;
  }[];
  inconsistencies: {
    position: string;
    issue: string;
    severity: string;
  }[];
  recommendations: {
    action: string;
    priority: number;
    expectedBenefit: string;
  }[];
}

export class RepertoireBuilder extends EventEmitter {
  private repertoires = new Map<string, RepertoireStructure>();
  private openingBook: AdaptiveOpeningBook;
  private templates = new Map<string, RepertoireStructure>();

  constructor(openingBook: AdaptiveOpeningBook) {
    super();
    this.openingBook = openingBook;
    this.initializeTemplates();
  }

  private initializeTemplates(): void {
    // Create standard repertoire templates
    const templates: Partial<RepertoireStructure>[] = [
      {
        id: 'e4_aggressive',
        name: 'Aggressive 1.e4 Repertoire',
        color: 'white',
        mainLines: [], // Would be populated with Italian Game, Ruy Lopez, etc.
      },
      {
        id: 'd4_positional',
        name: 'Positional 1.d4 System',
        color: 'white',
        mainLines: [], // Queen's Gambit, London System, etc.
      },
      {
        id: 'sicilian_defense',
        name: 'Sicilian Defense Repertoire',
        color: 'black',
        mainLines: [], // Najdorf, Dragon, Accelerated Dragon
      }
    ];

    templates.forEach(template => {
      if (template.id) {
        this.templates.set(template.id, template as RepertoireStructure);
      }
    });
  }

  async createRepertoire(
    userId: string,
    name: string,
    color: 'white' | 'black' | 'both',
    baseTemplate?: string,
    preferences?: {
      style: 'aggressive' | 'positional' | 'tactical' | 'solid' | 'balanced';
      complexity: 'simple' | 'moderate' | 'complex';
      timeCommitment: number; // hours per week
      specificOpenings?: string[];
      avoidedOpenings?: string[];
    }
  ): Promise<RepertoireStructure> {

    const repertoireId = `repertoire_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    const repertoire: RepertoireStructure = {
      id: repertoireId,
      userId,
      name,
      color,
      created: new Date(),
      lastUpdated: new Date(),
      completeness: 0,
      coherence: 0,
      totalVariations: 0,
      studiedVariations: 0,
      masteredVariations: 0,
      mainLines: [],
      alternatives: [],
      problemAreas: [],
      statistics: {
        avgDepth: 0,
        coverageByECO: [],
        styleConsistency: 0,
        difficultyDistribution: []
      },
      learningPlan: {
        phase: 'foundation',
        nextVariations: [],
        estimatedStudyTime: 0,
        priorities: []
      }
    };

    // Apply template if specified
    if (baseTemplate && this.templates.has(baseTemplate)) {
      const template = this.templates.get(baseTemplate)!;
      repertoire.mainLines = [...template.mainLines];
      repertoire.alternatives = [...template.alternatives];
    }

    // Customize based on preferences and player profile
    await this.customizeRepertoire(repertoire, preferences);

    this.repertoires.set(repertoireId, repertoire);
    this.emit('repertoireCreated', repertoire);

    return repertoire;
  }

  private async customizeRepertoire(
    repertoire: RepertoireStructure,
    preferences?: {
      style: string;
      complexity: string;
      timeCommitment: number;
      specificOpenings?: string[];
      avoidedOpenings?: string[];
    }
  ): Promise<void> {

    const playerPrefs = this.openingBook.getPlayerPreferences(repertoire.userId);

    // Generate main lines based on style and preferences
    if (repertoire.color === 'white' || repertoire.color === 'both') {
      await this.generateWhiteRepertoire(repertoire, preferences, playerPrefs);
    }

    if (repertoire.color === 'black' || repertoire.color === 'both') {
      await this.generateBlackRepertoire(repertoire, preferences, playerPrefs);
    }

    // Calculate initial statistics
    await this.updateRepertoireStatistics(repertoire);
  }

  private async generateWhiteRepertoire(
    repertoire: RepertoireStructure,
    preferences: any,
    playerPrefs: PlayerOpeningPreferences | null
  ): Promise<void> {

    const startingPosition = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

    // Get recommendations for opening moves
    const recommendations = await this.openingBook.getRecommendation(repertoire.userId, startingPosition);

    // Select primary opening move
    let primaryMove = recommendations[0]?.move;

    // Override with preferences if specified
    if (preferences?.specificOpenings?.length > 0) {
      const preferredOpening = preferences.specificOpenings[0];
      if (preferredOpening.startsWith('1.e4')) {
        primaryMove = recommendations.find(r => r.move.san === 'e4')?.move || primaryMove;
      } else if (preferredOpening.startsWith('1.d4')) {
        primaryMove = recommendations.find(r => r.move.san === 'd4')?.move || primaryMove;
      }
    }

    if (primaryMove) {
      const mainLine = await this.buildRepertoireTree(
        primaryMove.fen,
        primaryMove.san,
        0,
        15, // max depth
        true // is main line
      );
      repertoire.mainLines.push(mainLine);
    }

    // Add alternative first moves
    const alternatives = recommendations.slice(1, 3);
    for (const alt of alternatives) {
      const altLine = await this.buildRepertoireTree(
        alt.move.fen,
        alt.move.san,
        0,
        10, // shorter depth for alternatives
        false
      );
      repertoire.alternatives.push(altLine);
    }
  }

  private async generateBlackRepertoire(
    repertoire: RepertoireStructure,
    preferences: any,
    playerPrefs: PlayerOpeningPreferences | null
  ): Promise<void> {

    // Handle responses to 1.e4
    const afterE4 = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1';
    const e4Responses = await this.openingBook.getRecommendation(repertoire.userId, afterE4);

    if (e4Responses.length > 0) {
      const mainResponse = e4Responses[0];
      const responseTree = await this.buildRepertoireTree(
        mainResponse.move.fen,
        mainResponse.move.san,
        0,
        12,
        true
      );
      repertoire.mainLines.push(responseTree);
    }

    // Handle responses to 1.d4
    const afterD4 = 'rnbqkbnr/pppppppp/8/8/3P4/8/PPP1PPPP/RNBQKBNR b KQkq d3 0 1';
    const d4Responses = await this.openingBook.getRecommendation(repertoire.userId, afterD4);

    if (d4Responses.length > 0) {
      const mainResponse = d4Responses[0];
      const responseTree = await this.buildRepertoireTree(
        mainResponse.move.fen,
        mainResponse.move.san,
        0,
        12,
        true
      );
      repertoire.mainLines.push(responseTree);
    }
  }

  private async buildRepertoireTree(
    fen: string,
    move: string,
    currentDepth: number,
    maxDepth: number,
    isMainLine: boolean
  ): Promise<RepertoireNode> {

    const node: RepertoireNode = {
      id: `node_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      fen,
      move,
      evaluation: 0, // Would be set by engine evaluation
      depth: currentDepth,
      isMainLine,
      transpositions: [],
      children: [],
      studyLevel: 'untouched',
      testResults: {
        correct: 0,
        total: 0,
        avgResponseTime: 0
      },
      themes: [],
      keyIdeas: [],
      commonMistakes: [],
      criticalMoments: false,
      popularityAtLevel: [],
      recentTrends: [],
      masterGamesCount: 0,
      effectiveAgainst: [],
      strugglesAgainst: [],
      surpriseValue: 0
    };

    // Build children if not at max depth
    if (currentDepth < maxDepth) {
      const childMoves = await this.openingBook.getRecommendation('', fen); // Use empty userId for general recommendations

      // Limit children based on line importance
      const childLimit = isMainLine ? 3 : (currentDepth < 5 ? 2 : 1);
      const selectedChildren = childMoves.slice(0, childLimit);

      for (const childRec of selectedChildren) {
        const childNode = await this.buildRepertoireTree(
          childRec.move.fen,
          childRec.move.san,
          currentDepth + 1,
          maxDepth,
          isMainLine && childRec === childMoves[0] // Only first child remains main line
        );
        childNode.parent = node.id;
        node.children.push(childNode);
      }
    }

    return node;
  }

  private async updateRepertoireStatistics(repertoire: RepertoireStructure): Promise<void> {
    const allNodes = this.getAllNodes(repertoire);

    repertoire.totalVariations = allNodes.length;
    repertoire.studiedVariations = allNodes.filter(n => n.studyLevel !== 'untouched').length;
    repertoire.masteredVariations = allNodes.filter(n => n.studyLevel === 'mastered').length;

    // Calculate average depth
    const depths = allNodes.map(n => n.depth);
    repertoire.statistics.avgDepth = depths.reduce((sum, d) => sum + d, 0) / depths.length;

    // Calculate completeness (rough estimate)
    repertoire.completeness = Math.min(100, (repertoire.studiedVariations / Math.max(1, repertoire.totalVariations)) * 100);

    // Update last modified
    repertoire.lastUpdated = new Date();

    this.emit('statisticsUpdated', repertoire);
  }

  private getAllNodes(repertoire: RepertoireStructure): RepertoireNode[] {
    const nodes: RepertoireNode[] = [];

    const traverse = (nodeList: RepertoireNode[]) => {
      for (const node of nodeList) {
        nodes.push(node);
        traverse(node.children);
      }
    };

    traverse(repertoire.mainLines);
    traverse(repertoire.alternatives);

    return nodes;
  }

  async validateRepertoire(repertoireId: string): Promise<RepertoireValidation> {
    const repertoire = this.repertoires.get(repertoireId);
    if (!repertoire) {
      throw new Error(`Repertoire ${repertoireId} not found`);
    }

    const validation: RepertoireValidation = {
      isComplete: false,
      gaps: [],
      redundancies: [],
      inconsistencies: [],
      recommendations: []
    };

    // Find gaps in coverage
    validation.gaps = await this.findRepertoireGaps(repertoire);

    // Check for redundancies
    validation.redundancies = this.findRedundancies(repertoire);

    // Look for inconsistencies
    validation.inconsistencies = this.findInconsistencies(repertoire);

    // Generate recommendations
    validation.recommendations = this.generateValidationRecommendations(validation);

    // Determine if complete
    validation.isComplete = validation.gaps.filter(g => g.severity === 'critical' || g.severity === 'major').length === 0;

    this.emit('repertoireValidated', { repertoireId, validation });
    return validation;
  }

  private async findRepertoireGaps(repertoire: RepertoireStructure): Promise<RepertoireGap[]> {
    const gaps: RepertoireGap[] = [];

    // Check for common opening systems not covered
    const commonOpenings = [
      { name: 'Sicilian Defense', fen: 'rnbqkbnr/pp1ppppp/8/2p5/4P3/8/PPPP1PPP/RNBQKBNR w KQkq c6 0 2' },
      { name: 'French Defense', fen: 'rnbqkbnr/ppp2ppp/4p3/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 3' },
      { name: 'Caro-Kann Defense', fen: 'rnbqkbnr/pp2pppp/2p5/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 3' }
    ];

    for (const opening of commonOpenings) {
      if (!this.hasResponseInRepertoire(repertoire, opening.fen)) {
        gaps.push({
          position: opening.name,
          fen: opening.fen,
          severity: 'major',
          description: `No prepared response to ${opening.name}`,
          impact: 'Will struggle against popular opening choice',
          solutions: await this.getSolutionsForPosition(opening.fen)
        });
      }
    }

    return gaps;
  }

  private hasResponseInRepertoire(repertoire: RepertoireStructure, fen: string): boolean {
    const allNodes = this.getAllNodes(repertoire);
    return allNodes.some(node => node.fen === fen);
  }

  private async getSolutionsForPosition(fen: string): Promise<RepertoireGap['solutions']> {
    const recommendations = await this.openingBook.getRecommendation('', fen);

    return recommendations.slice(0, 3).map(rec => ({
      move: rec.move.san,
      evaluation: rec.move.theoreticalAssessment,
      difficulty: this.assessMoveDifficulty(rec.move),
      studyRequired: this.estimateStudyTime(rec.move)
    }));
  }

  private assessMoveDifficulty(move: any): string {
    const complexityFactors = move.categories?.filter((cat: any) =>
      cat.type === 'tactical' || cat.type === 'sharp' || cat.type === 'gambit'
    ).length || 0;

    if (complexityFactors >= 2) return 'Advanced';
    if (complexityFactors === 1) return 'Intermediate';
    return 'Beginner';
  }

  private estimateStudyTime(move: any): number {
    // Estimate study time in hours based on move complexity
    const baseTime = 2;
    const complexityMultiplier = move.categories?.length || 1;
    return baseTime * complexityMultiplier;
  }

  private findRedundancies(repertoire: RepertoireStructure): RepertoireValidation['redundancies'] {
    const redundancies: RepertoireValidation['redundancies'] = [];
    const allNodes = this.getAllNodes(repertoire);

    // Find transpositions that lead to same positions
    const positionMap = new Map<string, RepertoireNode[]>();

    for (const node of allNodes) {
      const existing = positionMap.get(node.fen) || [];
      existing.push(node);
      positionMap.set(node.fen, existing);
    }

    for (const [fen, nodes] of positionMap.entries()) {
      if (nodes.length > 1) {
        redundancies.push({
          positions: nodes.map(n => `${n.depth}. ${n.move}`),
          reason: 'Multiple paths lead to same position',
          recommendation: 'Consider consolidating or choosing preferred route'
        });
      }
    }

    return redundancies;
  }

  private findInconsistencies(repertoire: RepertoireStructure): RepertoireValidation['inconsistencies'] {
    const inconsistencies: RepertoireValidation['inconsistencies'] = [];

    // Check for style inconsistencies
    const allNodes = this.getAllNodes(repertoire);
    const styles = new Map<string, number>();

    for (const node of allNodes) {
      for (const theme of node.themes) {
        styles.set(theme, (styles.get(theme) || 0) + 1);
      }
    }

    // If multiple conflicting styles are present
    const aggressiveCount = styles.get('aggressive') || 0;
    const positionalCount = styles.get('positional') || 0;

    if (aggressiveCount > 0 && positionalCount > 0 &&
        Math.abs(aggressiveCount - positionalCount) < allNodes.length * 0.1) {
      inconsistencies.push({
        position: 'Overall repertoire',
        issue: 'Mixed aggressive and positional styles without clear pattern',
        severity: 'moderate'
      });
    }

    return inconsistencies;
  }

  private generateValidationRecommendations(validation: RepertoireValidation): RepertoireValidation['recommendations'] {
    const recommendations: RepertoireValidation['recommendations'] = [];

    // Recommendations based on gaps
    const criticalGaps = validation.gaps.filter(g => g.severity === 'critical');
    if (criticalGaps.length > 0) {
      recommendations.push({
        action: `Address ${criticalGaps.length} critical gaps in repertoire`,
        priority: 10,
        expectedBenefit: 'Prevent major weaknesses in tournament play'
      });
    }

    const majorGaps = validation.gaps.filter(g => g.severity === 'major');
    if (majorGaps.length > 0) {
      recommendations.push({
        action: `Study responses to ${majorGaps.length} popular opening systems`,
        priority: 8,
        expectedBenefit: 'Improve preparation against common opponents'
      });
    }

    // Recommendations based on redundancies
    if (validation.redundancies.length > 3) {
      recommendations.push({
        action: 'Simplify repertoire by resolving transpositions',
        priority: 6,
        expectedBenefit: 'Reduce study load and improve recall'
      });
    }

    // Recommendations based on inconsistencies
    const styleIssues = validation.inconsistencies.filter(inc =>
      inc.issue.includes('style')
    );
    if (styleIssues.length > 0) {
      recommendations.push({
        action: 'Clarify repertoire style and remove contradictory lines',
        priority: 5,
        expectedBenefit: 'Create coherent playing approach'
      });
    }

    return recommendations.sort((a, b) => b.priority - a.priority);
  }

  async generateLearningPlan(repertoireId: string): Promise<RepertoireStructure['learningPlan']> {
    const repertoire = this.repertoires.get(repertoireId);
    if (!repertoire) {
      throw new Error(`Repertoire ${repertoireId} not found`);
    }

    const validation = await this.validateRepertoire(repertoireId);
    const allNodes = this.getAllNodes(repertoire);

    // Determine current phase
    let phase: 'foundation' | 'expansion' | 'refinement' | 'mastery';

    if (repertoire.completeness < 30) {
      phase = 'foundation';
    } else if (repertoire.completeness < 70) {
      phase = 'expansion';
    } else if (repertoire.masteredVariations / repertoire.totalVariations < 0.5) {
      phase = 'refinement';
    } else {
      phase = 'mastery';
    }

    // Generate priority list
    const priorities: { variation: string; reason: string; urgency: number }[] = [];

    // Critical gaps get highest priority
    for (const gap of validation.gaps.filter(g => g.severity === 'critical')) {
      priorities.push({
        variation: gap.position,
        reason: gap.description,
        urgency: 10
      });
    }

    // Major gaps get high priority
    for (const gap of validation.gaps.filter(g => g.severity === 'major')) {
      priorities.push({
        variation: gap.position,
        reason: gap.description,
        urgency: 8
      });
    }

    // Unstudied main line nodes get medium-high priority
    const unstudiedMainLine = allNodes.filter(n =>
      n.isMainLine && n.studyLevel === 'untouched' && n.depth < 10
    );

    for (const node of unstudiedMainLine) {
      priorities.push({
        variation: `${node.depth}. ${node.move}`,
        reason: 'Core main line variation',
        urgency: 7
      });
    }

    // Sort by urgency
    priorities.sort((a, b) => b.urgency - a.urgency);

    // Select next variations to study
    const nextVariations = priorities.slice(0, 10).map(p => p.variation);

    // Estimate study time
    const estimatedHours = priorities.slice(0, 5).reduce((total, p) => {
      return total + (p.urgency * 2); // 2 hours per urgency point
    }, 0);

    const learningPlan: RepertoireStructure['learningPlan'] = {
      phase,
      nextVariations,
      estimatedStudyTime: estimatedHours,
      priorities: priorities.slice(0, 15)
    };

    repertoire.learningPlan = learningPlan;
    this.repertoires.set(repertoireId, repertoire);

    this.emit('learningPlanGenerated', { repertoireId, learningPlan });
    return learningPlan;
  }

  updateStudyProgress(
    repertoireId: string,
    nodeId: string,
    newLevel: RepertoireNode['studyLevel'],
    testResult?: { correct: boolean; responseTime: number }
  ): void {
    const repertoire = this.repertoires.get(repertoireId);
    if (!repertoire) return;

    const node = this.findNodeById(repertoire, nodeId);
    if (!node) return;

    node.studyLevel = newLevel;
    node.lastStudied = new Date();

    if (testResult) {
      node.testResults.total++;
      if (testResult.correct) {
        node.testResults.correct++;
      }

      // Update average response time
      const currentAvg = node.testResults.avgResponseTime;
      const total = node.testResults.total;
      node.testResults.avgResponseTime =
        (currentAvg * (total - 1) + testResult.responseTime) / total;
    }

    // Update repertoire statistics
    this.updateRepertoireStatistics(repertoire);

    this.emit('studyProgressUpdated', {
      repertoireId,
      nodeId,
      newLevel,
      testResult
    });
  }

  private findNodeById(repertoire: RepertoireStructure, nodeId: string): RepertoireNode | null {
    const allNodes = this.getAllNodes(repertoire);
    return allNodes.find(node => node.id === nodeId) || null;
  }

  getRepertoire(repertoireId: string): RepertoireStructure | null {
    return this.repertoires.get(repertoireId) || null;
  }

  getUserRepertoires(userId: string): RepertoireStructure[] {
    return Array.from(this.repertoires.values())
      .filter(rep => rep.userId === userId)
      .sort((a, b) => b.lastUpdated.getTime() - a.lastUpdated.getTime());
  }

  deleteRepertoire(repertoireId: string): boolean {
    const deleted = this.repertoires.delete(repertoireId);
    if (deleted) {
      this.emit('repertoireDeleted', { repertoireId });
    }
    return deleted;
  }

  async exportRepertoire(
    repertoireId: string,
    format: 'json' | 'pgn' | 'study_plan' = 'json'
  ): Promise<string> {
    const repertoire = this.repertoires.get(repertoireId);
    if (!repertoire) {
      throw new Error(`Repertoire ${repertoireId} not found`);
    }

    switch (format) {
      case 'json':
        return JSON.stringify(repertoire, null, 2);

      case 'pgn':
        return this.convertToPGN(repertoire);

      case 'study_plan':
        return this.generateStudyPlanDocument(repertoire);

      default:
        throw new Error(`Unsupported format: ${format}`);
    }
  }

  private convertToPGN(repertoire: RepertoireStructure): string {
    let pgn = `[Event "${repertoire.name}"]\n`;
    pgn += `[Site "AI Chess Trainer"]\n`;
    pgn += `[Date "${repertoire.created.toISOString().split('T')[0]}"]\n`;
    pgn += `[White "${repertoire.color === 'white' ? 'User' : 'Opponent'}"]\n`;
    pgn += `[Black "${repertoire.color === 'black' ? 'User' : 'Opponent'}"]\n`;
    pgn += `[Result "*"]\n\n`;

    // Convert main lines to PGN notation
    for (let i = 0; i < repertoire.mainLines.length; i++) {
      pgn += `{Main Line ${i + 1}}\n`;
      pgn += this.nodeTreeToPGN(repertoire.mainLines[i], 1);
      pgn += '\n\n';
    }

    // Add alternatives
    for (let i = 0; i < repertoire.alternatives.length; i++) {
      pgn += `{Alternative ${i + 1}}\n`;
      pgn += this.nodeTreeToPGN(repertoire.alternatives[i], 1);
      pgn += '\n\n';
    }

    return pgn;
  }

  private nodeTreeToPGN(node: RepertoireNode, moveNumber: number): string {
    let pgn = '';

    if (moveNumber % 2 === 1) {
      pgn += `${Math.ceil(moveNumber / 2)}. `;
    }

    pgn += `${node.move} `;

    // Add variations for children
    if (node.children.length > 0) {
      pgn += this.nodeTreeToPGN(node.children[0], moveNumber + 1);

      // Add alternative variations in parentheses
      for (let i = 1; i < node.children.length; i++) {
        pgn += ` (${this.nodeTreeToPGN(node.children[i], moveNumber + 1)})`;
      }
    }

    return pgn;
  }

  private generateStudyPlanDocument(repertoire: RepertoireStructure): string {
    let doc = `# Study Plan: ${repertoire.name}\n\n`;

    doc += `**Created:** ${repertoire.created.toDateString()}\n`;
    doc += `**Completeness:** ${repertoire.completeness.toFixed(1)}%\n`;
    doc += `**Total Variations:** ${repertoire.totalVariations}\n`;
    doc += `**Studied:** ${repertoire.studiedVariations} (${((repertoire.studiedVariations / repertoire.totalVariations) * 100).toFixed(1)}%)\n\n`;

    // Learning plan
    doc += `## Current Phase: ${repertoire.learningPlan.phase.toUpperCase()}\n\n`;
    doc += `**Estimated Study Time:** ${repertoire.learningPlan.estimatedStudyTime} hours\n\n`;

    // Priorities
    doc += `## Study Priorities\n\n`;
    for (const priority of repertoire.learningPlan.priorities.slice(0, 10)) {
      doc += `${priority.urgency}/10 - **${priority.variation}**: ${priority.reason}\n`;
    }

    // Problem areas
    if (repertoire.problemAreas.length > 0) {
      doc += `\n## Problem Areas\n\n`;
      for (const problem of repertoire.problemAreas) {
        doc += `**${problem.priority.toUpperCase()}**: ${problem.issue}\n`;
        for (const rec of problem.recommendations) {
          doc += `  - ${rec}\n`;
        }
        doc += '\n';
      }
    }

    return doc;
  }

  async cloneRepertoire(
    sourceRepertoireId: string,
    userId: string,
    newName: string
  ): Promise<RepertoireStructure> {
    const sourceRepertoire = this.repertoires.get(sourceRepertoireId);
    if (!sourceRepertoire) {
      throw new Error(`Source repertoire ${sourceRepertoireId} not found`);
    }

    const cloned: RepertoireStructure = {
      ...JSON.parse(JSON.stringify(sourceRepertoire)), // Deep clone
      id: `repertoire_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      userId,
      name: newName,
      created: new Date(),
      lastUpdated: new Date(),
      studiedVariations: 0,
      masteredVariations: 0
    };

    // Reset study progress in cloned repertoire
    const resetStudyLevel = (nodes: RepertoireNode[]) => {
      for (const node of nodes) {
        node.studyLevel = 'untouched';
        node.lastStudied = undefined;
        node.testResults = { correct: 0, total: 0, avgResponseTime: 0 };
        resetStudyLevel(node.children);
      }
    };

    resetStudyLevel(cloned.mainLines);
    resetStudyLevel(cloned.alternatives);

    this.repertoires.set(cloned.id, cloned);
    this.emit('repertoireCloned', { sourceId: sourceRepertoireId, clonedId: cloned.id });

    return cloned;
  }
}