import { EventEmitter } from 'events';

export interface MoveAnnotation {
  id: string;
  move: string;
  fen: string;
  position: string;

  // Core explanations
  explanation: {
    primary: string; // Main reason for the move
    secondary?: string[]; // Additional considerations
    alternatives?: {
      move: string;
      reason: string;
      evaluation: 'better' | 'equal' | 'inferior' | 'interesting';
    }[];
  };

  // Strategic elements
  strategy: {
    immediate: string[]; // What this move accomplishes now
    longTerm: string[]; // Future plans enabled
    prevents: string[]; // What opponent plans are thwarted
    themes: string[]; // Opening themes (development, center control, etc.)
  };

  // Tactical considerations
  tactics: {
    threats: string[]; // Threats created
    defends: string[]; // What this move defends
    calculations: {
      line: string;
      evaluation: string;
      depth: number;
    }[];
  };

  // Educational content
  educational: {
    level: 'beginner' | 'intermediate' | 'advanced' | 'expert';
    keyPrinciples: string[];
    commonMistakes: string[];
    testingQuestions: string[];
    mnemonics?: string;
  };

  // Historical and theoretical context
  theory: {
    novelty: boolean;
    firstPlayed?: {
      date: Date;
      player: string;
      opponent: string;
      event: string;
    };
    popularity: {
      current: number;
      trend: 'rising' | 'stable' | 'declining';
      reasons: string[];
    };
    theoreticalStatus: 'established' | 'developing' | 'experimental' | 'refuted';
    masterGames: {
      white: string;
      black: string;
      year: number;
      result: string;
      significance: string;
    }[];
  };

  // Visual aids
  visualAids: {
    arrows: { from: string; to: string; color: string; explanation: string }[];
    highlights: { square: string; color: string; explanation: string }[];
    diagrams?: {
      type: 'before' | 'after' | 'variation' | 'idea';
      fen: string;
      caption: string;
    }[];
  };

  // Metadata
  metadata: {
    created: Date;
    lastUpdated: Date;
    author: string;
    verified: boolean;
    sources: string[];
    difficulty: number; // 1-10 scale
    importance: number; // 1-10 scale for the opening
  };
}

export interface AnnotationTemplate {
  id: string;
  name: string;
  description: string;
  targetAudience: string[];
  structure: {
    sections: string[];
    requiredFields: string[];
    optionalFields: string[];
  };
  examples: Partial<MoveAnnotation>[];
}

export interface AnnotationQuery {
  opening?: string;
  eco?: string;
  move?: string;
  fen?: string;
  level?: MoveAnnotation['educational']['level'];
  themes?: string[];
  minImportance?: number;
  includeNoveltiesAfter?: Date;
}

export interface AnnotationGeneration {
  mode: 'automatic' | 'human' | 'hybrid';
  sources: ('engine' | 'database' | 'books' | 'masters' | 'community')[];
  depth: number;
  includeVariations: boolean;
  pedagogicalFocus: boolean;
}

export class MoveAnnotationSystem extends EventEmitter {
  private annotations = new Map<string, MoveAnnotation>();
  private templates = new Map<string, AnnotationTemplate>();
  private positionIndex = new Map<string, string[]>(); // FEN -> annotation IDs
  private openingIndex = new Map<string, string[]>(); // Opening name -> annotation IDs

  // AI/Engine components for automatic annotation
  private engineInterface: any; // Would connect to Stockfish or similar
  private databaseInterface: any; // Opening database connection
  private masterGamesDB: any; // Master games database

  constructor() {
    super();
    this.initializeSystem();
  }

  private async initializeSystem(): Promise<void> {
    await this.initializeTemplates();
    await this.loadExistingAnnotations();
    await this.buildIndices();
    this.emit('systemInitialized');
  }

  private async initializeTemplates(): Promise<void> {
    const templates: AnnotationTemplate[] = [
      {
        id: 'beginner_friendly',
        name: 'Beginner-Friendly Annotations',
        description: 'Clear, simple explanations focusing on fundamental principles',
        targetAudience: ['beginners', 'coaches'],
        structure: {
          sections: ['explanation', 'strategy', 'educational'],
          requiredFields: ['explanation.primary', 'strategy.immediate', 'educational.keyPrinciples'],
          optionalFields: ['tactics', 'theory', 'visualAids']
        },
        examples: []
      },
      {
        id: 'theoretical_deep_dive',
        name: 'Theoretical Deep Dive',
        description: 'Comprehensive theoretical analysis with variations and historical context',
        targetAudience: ['advanced_players', 'theorists'],
        structure: {
          sections: ['explanation', 'strategy', 'tactics', 'theory'],
          requiredFields: ['explanation.primary', 'explanation.alternatives', 'theory.theoreticalStatus'],
          optionalFields: ['visualAids', 'educational']
        },
        examples: []
      },
      {
        id: 'coaching_focused',
        name: 'Coaching-Focused Annotations',
        description: 'Pedagogical annotations designed for teaching and training',
        targetAudience: ['coaches', 'instructors'],
        structure: {
          sections: ['explanation', 'educational', 'strategy'],
          requiredFields: ['explanation.primary', 'educational.keyPrinciples', 'educational.testingQuestions'],
          optionalFields: ['tactics', 'theory', 'visualAids']
        },
        examples: []
      }
    ];

    templates.forEach(template => {
      this.templates.set(template.id, template);
    });
  }

  private async loadExistingAnnotations(): Promise<void> {
    // Load pre-existing annotations from database
    // This would typically connect to a persistent storage system
    await this.generateSampleAnnotations();
  }

  private async generateSampleAnnotations(): Promise<void> {
    const sampleAnnotations: MoveAnnotation[] = [
      {
        id: 'e4_opening',
        move: 'e4',
        fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1',
        position: 'Starting position',
        explanation: {
          primary: 'Controls the center and opens lines for the bishop and queen',
          secondary: [
            'Follows the fundamental principle of controlling central squares',
            'Enables quick development of kingside pieces'
          ],
          alternatives: [
            { move: 'd4', reason: 'Also controls center, leads to more positional games', evaluation: 'equal' },
            { move: 'Nf3', reason: 'Develops a piece while controlling center', evaluation: 'equal' },
            { move: 'c4', reason: 'English Opening, controls d5 square', evaluation: 'equal' }
          ]
        },
        strategy: {
          immediate: ['Controls d5 and f5 squares', 'Opens diagonal for Bf1'],
          longTerm: ['Enables kingside castling', 'Supports central pawn advances', 'Allows rapid piece development'],
          prevents: ['Black from easily playing d5', 'Black from controlling key central squares'],
          themes: ['center_control', 'piece_development', 'king_safety_preparation']
        },
        tactics: {
          threats: [],
          defends: [],
          calculations: []
        },
        educational: {
          level: 'beginner',
          keyPrinciples: [
            'Control the center with pawns',
            'Develop pieces toward the center',
            'Prepare for castling'
          ],
          commonMistakes: [
            'Moving the same piece multiple times in the opening',
            'Neglecting king safety',
            'Ignoring opponent\'s central control'
          ],
          testingQuestions: [
            'Why is controlling the center important?',
            'What pieces can develop after 1.e4?',
            'How does this move help with king safety?'
          ]
        },
        theory: {
          novelty: false,
          popularity: {
            current: 95,
            trend: 'stable',
            reasons: ['Most popular first move', 'Leads to tactical games', 'Easy to understand']
          },
          theoreticalStatus: 'established',
          masterGames: [
            {
              white: 'Morphy',
              black: 'Anderssen',
              year: 1858,
              result: '1-0',
              significance: 'Classic example of open game tactics'
            }
          ]
        },
        visualAids: {
          arrows: [
            { from: 'e4', to: 'd5', color: 'blue', explanation: 'Controls key central square' },
            { from: 'e4', to: 'f5', color: 'blue', explanation: 'Controls key central square' }
          ],
          highlights: [
            { square: 'd5', color: 'yellow', explanation: 'Important central square under white\'s influence' },
            { square: 'f5', color: 'yellow', explanation: 'Important central square under white\'s influence' }
          ]
        },
        metadata: {
          created: new Date(),
          lastUpdated: new Date(),
          author: 'System',
          verified: true,
          sources: ['Opening Principles', 'Master Games Database'],
          difficulty: 1,
          importance: 10
        }
      }
    ];

    sampleAnnotations.forEach(annotation => {
      this.annotations.set(annotation.id, annotation);
    });
  }

  private buildIndices(): void {
    // Build search indices
    for (const [id, annotation] of this.annotations) {
      // Position index
      let positionAnnotations = this.positionIndex.get(annotation.fen) || [];
      positionAnnotations.push(id);
      this.positionIndex.set(annotation.fen, positionAnnotations);

      // Opening index (would be derived from position/ECO)
      const opening = this.deriveOpeningName(annotation);
      let openingAnnotations = this.openingIndex.get(opening) || [];
      openingAnnotations.push(id);
      this.openingIndex.set(opening, openingAnnotations);
    }
  }

  private deriveOpeningName(annotation: MoveAnnotation): string {
    // Simple derivation - in production would use ECO codes and position analysis
    if (annotation.position === 'Starting position') {
      return 'Opening Moves';
    }
    return 'General Opening';
  }

  async generateAnnotation(
    move: string,
    fen: string,
    options: AnnotationGeneration
  ): Promise<MoveAnnotation> {

    const annotationId = `ann_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;

    const annotation: MoveAnnotation = {
      id: annotationId,
      move,
      fen,
      position: await this.identifyPosition(fen),
      explanation: await this.generateExplanation(move, fen, options),
      strategy: await this.generateStrategyAnalysis(move, fen, options),
      tactics: await this.generateTacticalAnalysis(move, fen, options),
      educational: await this.generateEducationalContent(move, fen, options),
      theory: await this.generateTheoreticalContext(move, fen, options),
      visualAids: await this.generateVisualAids(move, fen, options),
      metadata: {
        created: new Date(),
        lastUpdated: new Date(),
        author: options.mode === 'automatic' ? 'AI System' : 'Human Annotator',
        verified: options.mode !== 'automatic',
        sources: options.sources.map(s => s.charAt(0).toUpperCase() + s.slice(1)),
        difficulty: await this.assessDifficulty(move, fen),
        importance: await this.assessImportance(move, fen)
      }
    };

    this.annotations.set(annotationId, annotation);
    this.updateIndices(annotation);
    this.emit('annotationGenerated', annotation);

    return annotation;
  }

  private async identifyPosition(fen: string): Promise<string> {
    // Analyze FEN to identify the position name/type
    if (fen === 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1') {
      return 'Starting position';
    }

    // Would use opening database to identify specific positions
    return 'Opening position';
  }

  private async generateExplanation(
    move: string,
    fen: string,
    options: AnnotationGeneration
  ): Promise<MoveAnnotation['explanation']> {

    const explanation: MoveAnnotation['explanation'] = {
      primary: await this.getPrimaryExplanation(move, fen),
      secondary: await this.getSecondaryReasons(move, fen),
      alternatives: await this.getAlternativeMoves(move, fen, options.includeVariations)
    };

    return explanation;
  }

  private async getPrimaryExplanation(move: string, fen: string): Promise<string> {
    // Analyze the move's main purpose
    const explanations: { [key: string]: string } = {
      'e4': 'Controls the center and opens lines for piece development',
      'd4': 'Controls central squares and prepares piece development',
      'Nf3': 'Develops a piece while controlling central squares',
      'Nc3': 'Develops the knight and supports central control',
      'Bc4': 'Develops the bishop to an active square, eyeing f7',
      'Be2': 'Develops the bishop and prepares kingside castling'
    };

    return explanations[move] || 'Continues the opening development plan';
  }

  private async getSecondaryReasons(move: string, fen: string): Promise<string[]> {
    const reasons: string[] = [];

    // Analyze for common secondary purposes
    if (this.moveControlsCenter(move)) {
      reasons.push('Reinforces central control');
    }

    if (this.moveImprovesPieceDevelopment(move)) {
      reasons.push('Improves piece coordination');
    }

    if (this.moveImprovesKingSafety(move)) {
      reasons.push('Enhances king safety preparation');
    }

    return reasons;
  }

  private async getAlternativeMoves(
    move: string,
    fen: string,
    includeVariations: boolean
  ): Promise<MoveAnnotation['explanation']['alternatives']> {

    if (!includeVariations) return [];

    // Mock alternative moves analysis
    const alternatives: MoveAnnotation['explanation']['alternatives'] = [
      {
        move: 'd4',
        reason: 'More positional approach to center control',
        evaluation: 'equal'
      },
      {
        move: 'Nf3',
        reason: 'Piece development first approach',
        evaluation: 'equal'
      }
    ];

    return alternatives;
  }

  private async generateStrategyAnalysis(
    move: string,
    fen: string,
    options: AnnotationGeneration
  ): Promise<MoveAnnotation['strategy']> {

    return {
      immediate: await this.analyzeImmediateGoals(move, fen),
      longTerm: await this.analyzeLongTermPlans(move, fen),
      prevents: await this.analyzePreventedPlans(move, fen),
      themes: await this.identifyStrategicThemes(move, fen)
    };
  }

  private async analyzeImmediateGoals(move: string, fen: string): Promise<string[]> {
    const goals: string[] = [];

    if (this.moveControlsCenter(move)) {
      goals.push('Establishes central presence');
    }

    if (this.moveDevelopspiece(move)) {
      goals.push('Activates a piece');
    }

    return goals;
  }

  private async analyzeLongTermPlans(move: string, fen: string): Promise<string[]> {
    return [
      'Prepares for middle game piece coordination',
      'Sets up potential pawn advances',
      'Creates foundation for king safety'
    ];
  }

  private async analyzePreventedPlans(move: string, fen: string): Promise<string[]> {
    return [
      'Limits opponent\'s central control options',
      'Reduces opponent\'s piece development squares'
    ];
  }

  private async identifyStrategicThemes(move: string, fen: string): Promise<string[]> {
    const themes: string[] = [];

    if (this.moveControlsCenter(move)) themes.push('center_control');
    if (this.moveDevelopspiece(move)) themes.push('piece_development');
    if (this.moveImprovesKingSafety(move)) themes.push('king_safety');

    return themes;
  }

  private async generateTacticalAnalysis(
    move: string,
    fen: string,
    options: AnnotationGeneration
  ): Promise<MoveAnnotation['tactics']> {

    return {
      threats: await this.identifyThreats(move, fen),
      defends: await this.identifyDefenses(move, fen),
      calculations: await this.generateCalculations(move, fen, options.depth)
    };
  }

  private async identifyThreats(move: string, fen: string): Promise<string[]> {
    // Analyze for tactical threats created by the move
    return [];
  }

  private async identifyDefenses(move: string, fen: string): Promise<string[]> {
    // Analyze what the move defends
    return [];
  }

  private async generateCalculations(
    move: string,
    fen: string,
    depth: number
  ): Promise<MoveAnnotation['tactics']['calculations']> {

    // Would use engine analysis for deep calculations
    return [];
  }

  private async generateEducationalContent(
    move: string,
    fen: string,
    options: AnnotationGeneration
  ): Promise<MoveAnnotation['educational']> {

    return {
      level: await this.assessEducationalLevel(move, fen),
      keyPrinciples: await this.extractKeyPrinciples(move, fen),
      commonMistakes: await this.identifyCommonMistakes(move, fen),
      testingQuestions: await this.generateTestingQuestions(move, fen),
      mnemonics: await this.generateMnemonics(move, fen)
    };
  }

  private async assessEducationalLevel(move: string, fen: string): Promise<MoveAnnotation['educational']['level']> {
    // Simple heuristic - would be more sophisticated in production
    if (move.length <= 3 && /^[a-h1-8KQRBN]/.test(move)) {
      return 'beginner';
    }
    return 'intermediate';
  }

  private async extractKeyPrinciples(move: string, fen: string): Promise<string[]> {
    const principles: string[] = [];

    if (this.moveControlsCenter(move)) {
      principles.push('Control the center with pieces and pawns');
    }

    if (this.moveDevelopspiece(move)) {
      principles.push('Develop pieces toward the center');
    }

    return principles;
  }

  private async identifyCommonMistakes(move: string, fen: string): Promise<string[]> {
    return [
      'Moving the same piece multiple times in opening',
      'Neglecting king safety for quick attacks',
      'Ignoring opponent\'s threats'
    ];
  }

  private async generateTestingQuestions(move: string, fen: string): Promise<string[]> {
    return [
      `Why is ${move} a good choice in this position?`,
      'What are the main ideas behind this move?',
      'What would happen if we played a different move instead?'
    ];
  }

  private async generateMnemonics(move: string, fen: string): Promise<string | undefined> {
    // Generate memory aids for complex concepts
    if (move === 'e4') {
      return 'Every Expert Executes Effectively - e4 controls center effectively';
    }
    return undefined;
  }

  private async generateTheoreticalContext(
    move: string,
    fen: string,
    options: AnnotationGeneration
  ): Promise<MoveAnnotation['theory']> {

    return {
      novelty: await this.checkIfNovelty(move, fen),
      firstPlayed: await this.findFirstGame(move, fen),
      popularity: await this.analyzePopularity(move, fen),
      theoreticalStatus: await this.assessTheoreticalStatus(move, fen),
      masterGames: await this.findMasterGames(move, fen)
    };
  }

  private async checkIfNovelty(move: string, fen: string): Promise<boolean> {
    // Check if this is a theoretical novelty
    return false; // Most moves won't be novelties
  }

  private async findFirstGame(move: string, fen: string): Promise<MoveAnnotation['theory']['firstPlayed']> {
    // Would query master games database
    return undefined;
  }

  private async analyzePopularity(move: string, fen: string): Promise<MoveAnnotation['theory']['popularity']> {
    return {
      current: Math.random() * 100,
      trend: ['rising', 'stable', 'declining'][Math.floor(Math.random() * 3)] as any,
      reasons: ['Popular at top level', 'Good practical results', 'Easy to understand']
    };
  }

  private async assessTheoreticalStatus(move: string, fen: string): Promise<MoveAnnotation['theory']['theoreticalStatus']> {
    return 'established'; // Most opening moves have established theory
  }

  private async findMasterGames(move: string, fen: string): Promise<MoveAnnotation['theory']['masterGames']> {
    return []; // Would query games database
  }

  private async generateVisualAids(
    move: string,
    fen: string,
    options: AnnotationGeneration
  ): Promise<MoveAnnotation['visualAids']> {

    return {
      arrows: await this.generateArrows(move, fen),
      highlights: await this.generateHighlights(move, fen),
      diagrams: await this.generateDiagrams(move, fen)
    };
  }

  private async generateArrows(move: string, fen: string): Promise<MoveAnnotation['visualAids']['arrows']> {
    const arrows: MoveAnnotation['visualAids']['arrows'] = [];

    // Example: if e4, show control arrows
    if (move === 'e4') {
      arrows.push(
        { from: 'e4', to: 'd5', color: 'blue', explanation: 'Controls important central square' },
        { from: 'e4', to: 'f5', color: 'blue', explanation: 'Controls important central square' }
      );
    }

    return arrows;
  }

  private async generateHighlights(move: string, fen: string): Promise<MoveAnnotation['visualAids']['highlights']> {
    const highlights: MoveAnnotation['visualAids']['highlights'] = [];

    if (move === 'e4') {
      highlights.push(
        { square: 'd5', color: 'yellow', explanation: 'Key square under white\'s control' },
        { square: 'f5', color: 'yellow', explanation: 'Key square under white\'s control' }
      );
    }

    return highlights;
  }

  private async generateDiagrams(move: string, fen: string): Promise<MoveAnnotation['visualAids']['diagrams']> {
    return []; // Would generate instructional diagrams
  }

  private async assessDifficulty(move: string, fen: string): Promise<number> {
    // Rate difficulty from 1-10
    if (move.length <= 3) return 1;
    if (move.includes('x')) return 5;
    if (move.includes('+')) return 6;
    if (move.includes('#')) return 8;
    return 3;
  }

  private async assessImportance(move: string, fen: string): Promise<number> {
    // Rate importance from 1-10
    if (fen === 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1') {
      return 10; // First move is very important
    }
    return 5; // Default moderate importance
  }

  // Helper methods for move analysis
  private moveControlsCenter(move: string): boolean {
    return ['e4', 'd4', 'e5', 'd5'].includes(move);
  }

  private moveDevelopspiece(move: string): boolean {
    return /^[NBRQ]/.test(move) && !move.includes('x');
  }

  private moveImprovesKingSafety(move: string): boolean {
    return ['Be2', 'Nf3', 'g3', 'h3', 'O-O'].includes(move);
  }

  private updateIndices(annotation: MoveAnnotation): void {
    // Update position index
    let positionAnnotations = this.positionIndex.get(annotation.fen) || [];
    positionAnnotations.push(annotation.id);
    this.positionIndex.set(annotation.fen, positionAnnotations);

    // Update opening index
    const opening = this.deriveOpeningName(annotation);
    let openingAnnotations = this.openingIndex.get(opening) || [];
    openingAnnotations.push(annotation.id);
    this.openingIndex.set(opening, openingAnnotations);
  }

  // Public API methods
  getAnnotation(annotationId: string): MoveAnnotation | null {
    return this.annotations.get(annotationId) || null;
  }

  searchAnnotations(query: AnnotationQuery): MoveAnnotation[] {
    let results: MoveAnnotation[] = [];

    // Start with all annotations or filter by specific criteria
    if (query.fen) {
      const annotationIds = this.positionIndex.get(query.fen) || [];
      results = annotationIds.map(id => this.annotations.get(id)!).filter(Boolean);
    } else if (query.opening) {
      const annotationIds = this.openingIndex.get(query.opening) || [];
      results = annotationIds.map(id => this.annotations.get(id)!).filter(Boolean);
    } else {
      results = Array.from(this.annotations.values());
    }

    // Apply additional filters
    if (query.level) {
      results = results.filter(ann => ann.educational.level === query.level);
    }

    if (query.move) {
      results = results.filter(ann => ann.move === query.move);
    }

    if (query.themes && query.themes.length > 0) {
      results = results.filter(ann =>
        query.themes!.some(theme => ann.strategy.themes.includes(theme))
      );
    }

    if (query.minImportance) {
      results = results.filter(ann => ann.metadata.importance >= query.minImportance!);
    }

    if (query.includeNoveltiesAfter) {
      results = results.filter(ann =>
        !ann.theory.novelty ||
        (ann.theory.firstPlayed && ann.theory.firstPlayed.date >= query.includeNoveltiesAfter!)
      );
    }

    return results.sort((a, b) => b.metadata.importance - a.metadata.importance);
  }

  async batchGenerateAnnotations(
    positions: { move: string; fen: string }[],
    template: string,
    options: AnnotationGeneration
  ): Promise<MoveAnnotation[]> {

    const templateData = this.templates.get(template);
    if (!templateData) {
      throw new Error(`Template ${template} not found`);
    }

    const annotations: MoveAnnotation[] = [];

    for (const position of positions) {
      try {
        const annotation = await this.generateAnnotation(position.move, position.fen, options);

        // Apply template-specific modifications
        this.applyTemplate(annotation, templateData);

        annotations.push(annotation);
      } catch (error) {
        console.error(`Failed to generate annotation for ${position.move}:`, error);
      }
    }

    this.emit('batchAnnotationsGenerated', { count: annotations.length, template });
    return annotations;
  }

  private applyTemplate(annotation: MoveAnnotation, template: AnnotationTemplate): void {
    // Modify annotation based on template requirements
    if (template.id === 'beginner_friendly') {
      // Simplify language and focus on basics
      annotation.explanation.primary = this.simplifyLanguage(annotation.explanation.primary);
      annotation.educational.level = 'beginner';
    } else if (template.id === 'theoretical_deep_dive') {
      // Ensure comprehensive theoretical content
      annotation.metadata.importance = Math.max(annotation.metadata.importance, 7);
    }
  }

  private simplifyLanguage(text: string): string {
    // Simplify complex chess terminology for beginners
    return text
      .replace(/\b(centralizes?|centralization)\b/gi, 'controls the center')
      .replace(/\b(coordinates?|coordination)\b/gi, 'works together')
      .replace(/\binitiative\b/gi, 'attacking chances');
  }

  updateAnnotation(annotationId: string, updates: Partial<MoveAnnotation>): boolean {
    const annotation = this.annotations.get(annotationId);
    if (!annotation) return false;

    // Merge updates
    Object.assign(annotation, updates);
    annotation.metadata.lastUpdated = new Date();

    this.emit('annotationUpdated', annotation);
    return true;
  }

  deleteAnnotation(annotationId: string): boolean {
    const annotation = this.annotations.get(annotationId);
    if (!annotation) return false;

    // Remove from indices
    const positionAnnotations = this.positionIndex.get(annotation.fen) || [];
    const updatedPositions = positionAnnotations.filter(id => id !== annotationId);
    if (updatedPositions.length > 0) {
      this.positionIndex.set(annotation.fen, updatedPositions);
    } else {
      this.positionIndex.delete(annotation.fen);
    }

    const opening = this.deriveOpeningName(annotation);
    const openingAnnotations = this.openingIndex.get(opening) || [];
    const updatedOpenings = openingAnnotations.filter(id => id !== annotationId);
    if (updatedOpenings.length > 0) {
      this.openingIndex.set(opening, updatedOpenings);
    } else {
      this.openingIndex.delete(opening);
    }

    // Remove annotation
    const deleted = this.annotations.delete(annotationId);

    if (deleted) {
      this.emit('annotationDeleted', { annotationId });
    }

    return deleted;
  }

  getTemplate(templateId: string): AnnotationTemplate | null {
    return this.templates.get(templateId) || null;
  }

  getAllTemplates(): AnnotationTemplate[] {
    return Array.from(this.templates.values());
  }

  exportAnnotations(
    query?: AnnotationQuery,
    format: 'json' | 'pgn' | 'html' = 'json'
  ): string {
    const annotations = query ? this.searchAnnotations(query) : Array.from(this.annotations.values());

    switch (format) {
      case 'json':
        return JSON.stringify(annotations, null, 2);

      case 'pgn':
        return this.convertAnnotationsToPGN(annotations);

      case 'html':
        return this.convertAnnotationsToHTML(annotations);

      default:
        throw new Error(`Unsupported format: ${format}`);
    }
  }

  private convertAnnotationsToPGN(annotations: MoveAnnotation[]): string {
    let pgn = '';

    for (const annotation of annotations) {
      pgn += `[Event "Annotated Opening"]\n`;
      pgn += `[Site "AI Chess Trainer"]\n`;
      pgn += `[Date "${annotation.metadata.created.toISOString().split('T')[0]}"]\n`;
      pgn += `[White "Study"]\n[Black "Study"]\n[Result "*"]\n\n`;

      pgn += `{${annotation.explanation.primary}} `;
      pgn += `${annotation.move} `;

      if (annotation.explanation.secondary && annotation.explanation.secondary.length > 0) {
        pgn += `{${annotation.explanation.secondary.join('; ')}} `;
      }

      pgn += '*\n\n';
    }

    return pgn;
  }

  private convertAnnotationsToHTML(annotations: MoveAnnotation[]): string {
    let html = '<html><head><title>Opening Annotations</title></head><body>';
    html += '<h1>Opening Annotations</h1>';

    for (const annotation of annotations) {
      html += `<div class="annotation">`;
      html += `<h3>${annotation.move} - ${annotation.position}</h3>`;
      html += `<p><strong>Explanation:</strong> ${annotation.explanation.primary}</p>`;

      if (annotation.strategy.immediate.length > 0) {
        html += `<p><strong>Immediate goals:</strong> ${annotation.strategy.immediate.join(', ')}</p>`;
      }

      if (annotation.educational.keyPrinciples.length > 0) {
        html += `<p><strong>Key principles:</strong> ${annotation.educational.keyPrinciples.join(', ')}</p>`;
      }

      html += `</div><hr>`;
    }

    html += '</body></html>';
    return html;
  }

  getStatistics(): {
    totalAnnotations: number;
    byLevel: { level: string; count: number }[];
    byImportance: { importance: number; count: number }[];
    topThemes: { theme: string; count: number }[];
    verificationStatus: { verified: number; unverified: number };
  } {
    const annotations = Array.from(this.annotations.values());

    // By level
    const levelCounts = new Map<string, number>();
    annotations.forEach(ann => {
      levelCounts.set(ann.educational.level, (levelCounts.get(ann.educational.level) || 0) + 1);
    });

    // By importance
    const importanceCounts = new Map<number, number>();
    annotations.forEach(ann => {
      importanceCounts.set(ann.metadata.importance, (importanceCounts.get(ann.metadata.importance) || 0) + 1);
    });

    // Top themes
    const themeCounts = new Map<string, number>();
    annotations.forEach(ann => {
      ann.strategy.themes.forEach(theme => {
        themeCounts.set(theme, (themeCounts.get(theme) || 0) + 1);
      });
    });

    // Verification status
    const verified = annotations.filter(ann => ann.metadata.verified).length;
    const unverified = annotations.length - verified;

    return {
      totalAnnotations: annotations.length,
      byLevel: Array.from(levelCounts.entries()).map(([level, count]) => ({ level, count })),
      byImportance: Array.from(importanceCounts.entries()).map(([importance, count]) => ({ importance, count })),
      topThemes: Array.from(themeCounts.entries())
        .map(([theme, count]) => ({ theme, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10),
      verificationStatus: { verified, unverified }
    };
  }
}