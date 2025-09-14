// Advanced prompt engineering system for chess coaching contexts
import { CoachingContext, ExplanationRequest } from './claude-client';
import { ChessMove, Opening, EngineEvaluation } from '@chessmind/chess-engine';

export interface PromptTemplate {
  id: string;
  name: string;
  category: 'explanation' | 'analysis' | 'teaching' | 'feedback';
  template: string;
  variables: string[];
  level: 'beginner' | 'intermediate' | 'advanced' | 'any';
  examples: PromptExample[];
}

export interface PromptExample {
  input: string;
  expectedOutput: string;
  context: string;
}

export interface PromptConfig {
  maxLength: number;
  includeContext: boolean;
  includeHistory: boolean;
  adaptToLevel: boolean;
  includeVisualization: boolean;
}

// Template categories and registry
export class ChessPromptRegistry {
  private templates = new Map<string, PromptTemplate>();

  constructor() {
    this.initializeTemplates();
  }

  getTemplate(id: string): PromptTemplate | null {
    return this.templates.get(id) || null;
  }

  getTemplatesByCategory(category: PromptTemplate['category']): PromptTemplate[] {
    return Array.from(this.templates.values()).filter(t => t.category === category);
  }

  getTemplatesByLevel(level: PromptTemplate['level']): PromptTemplate[] {
    return Array.from(this.templates.values()).filter(t => t.level === level || t.level === 'any');
  }

  private initializeTemplates() {
    // Move explanation templates
    this.templates.set('move-basic', {
      id: 'move-basic',
      name: 'Basic Move Explanation',
      category: 'explanation',
      template: TEMPLATES.MOVE_EXPLANATION_BASIC,
      variables: ['move', 'position', 'gamePhase', 'purpose'],
      level: 'beginner',
      examples: [{
        input: 'Nf3 in the opening',
        expectedOutput: 'This move develops the knight to a central square, controlling important squares and preparing for castling.',
        context: 'Opening development'
      }]
    });

    this.templates.set('move-advanced', {
      id: 'move-advanced',
      name: 'Advanced Move Analysis',
      category: 'analysis',
      template: TEMPLATES.MOVE_EXPLANATION_ADVANCED,
      variables: ['move', 'position', 'alternatives', 'evaluation', 'variations'],
      level: 'advanced',
      examples: [{
        input: 'Rxf7 tactical shot',
        expectedOutput: 'This rook sacrifice exploits the exposed king position, leading to forced mate in 6 moves.',
        context: 'Tactical combination'
      }]
    });

    // Position analysis templates
    this.templates.set('position-strategic', {
      id: 'position-strategic',
      name: 'Strategic Position Analysis',
      category: 'analysis',
      template: TEMPLATES.POSITION_ANALYSIS_STRATEGIC,
      variables: ['position', 'strengths', 'weaknesses', 'plans', 'evaluation'],
      level: 'intermediate',
      examples: [{
        input: 'Closed Sicilian structure',
        expectedOutput: 'White has space advantage on the kingside with attacking chances, while Black seeks counterplay on the queenside.',
        context: 'Middlegame strategy'
      }]
    });

    // Opening explanation templates
    this.templates.set('opening-principles', {
      id: 'opening-principles',
      name: 'Opening Principles Teaching',
      category: 'teaching',
      template: TEMPLATES.OPENING_PRINCIPLES,
      variables: ['opening', 'principles', 'commonMistakes', 'keyIdeas'],
      level: 'beginner',
      examples: [{
        input: 'Italian Game principles',
        expectedOutput: 'The Italian Game focuses on rapid development, central control, and quick castling to safety.',
        context: 'Opening education'
      }]
    });

    // Mistake analysis templates
    this.templates.set('mistake-constructive', {
      id: 'mistake-constructive',
      name: 'Constructive Mistake Analysis',
      category: 'feedback',
      template: TEMPLATES.MISTAKE_ANALYSIS_CONSTRUCTIVE,
      variables: ['mistake', 'betterMove', 'reasoning', 'pattern', 'prevention'],
      level: 'any',
      examples: [{
        input: 'Blunder leading to piece loss',
        expectedOutput: 'This happens when we move too quickly. The better move protects our pieces while maintaining our position.',
        context: 'Learning from errors'
      }]
    });

    // Endgame teaching templates
    this.templates.set('endgame-technique', {
      id: 'endgame-technique',
      name: 'Endgame Technique Explanation',
      category: 'teaching',
      template: TEMPLATES.ENDGAME_TECHNIQUE,
      variables: ['endgameType', 'technique', 'keySquares', 'method'],
      level: 'intermediate',
      examples: [{
        input: 'King and pawn vs King',
        expectedOutput: 'The key is opposition and the square rule. Control the key squares to promote your pawn.',
        context: 'Basic endgame mastery'
      }]
    });

    // Tactical pattern templates
    this.templates.set('tactical-pattern', {
      id: 'tactical-pattern',
      name: 'Tactical Pattern Recognition',
      category: 'teaching',
      template: TEMPLATES.TACTICAL_PATTERN,
      variables: ['pattern', 'setup', 'execution', 'variations'],
      level: 'intermediate',
      examples: [{
        input: 'Pin tactical motif',
        expectedOutput: 'A pin restricts piece movement because moving would expose a more valuable piece to attack.',
        context: 'Tactical training'
      }]
    });
  }
}

// Prompt template strings
const TEMPLATES = {
  MOVE_EXPLANATION_BASIC: `
Explain this chess move in simple terms:

Move: {move}
Position: {position}
Game Phase: {gamePhase}

Focus on:
- Why this move makes sense
- What it accomplishes
- How it follows chess principles
- What to watch for next

Keep the explanation clear and encouraging for a learning player.
`,

  MOVE_EXPLANATION_ADVANCED: `
Provide a detailed analysis of this chess move:

Move: {move}
Position: {position}
Engine Evaluation: {evaluation}
Alternative Moves: {alternatives}

Analyze:
- Tactical and positional merits
- Concrete variations (3-5 moves deep)
- Comparison with alternatives
- Long-term strategic implications
- Risk assessment

Include specific variations and precise evaluation.
`,

  POSITION_ANALYSIS_STRATEGIC: `
Analyze the strategic elements of this position:

Position: {position}
Key Features: {strengths} vs {weaknesses}
Current Plans: {plans}

Evaluate:
- Pawn structure advantages/disadvantages
- Piece coordination and activity
- King safety considerations
- Space and territory control
- Typical plans for both sides
- Critical squares and pieces

Provide concrete strategic guidance.
`,

  OPENING_PRINCIPLES: `
Teach the key principles of this chess opening:

Opening: {opening}
Main Principles: {principles}
Common Mistakes: {commonMistakes}

Explain:
- Why these moves are played
- What each side is trying to achieve
- Important move order considerations
- Typical pawn structures that arise
- Key strategic and tactical themes

Make it educational and memorable for students.
`,

  MISTAKE_ANALYSIS_CONSTRUCTIVE: `
Provide constructive feedback on this chess mistake:

Move Played: {mistake}
Better Move: {betterMove}
Pattern: {pattern}

Address:
- What went wrong in the thought process
- Why the better move is superior
- How to recognize this pattern in future
- Positive aspects of their thinking
- Specific improvement suggestions

Be encouraging while being educational. Focus on growth mindset.
`,

  ENDGAME_TECHNIQUE: `
Explain this essential endgame technique:

Endgame Type: {endgameType}
Key Technique: {technique}
Critical Squares: {keySquares}

Teach:
- Step-by-step method
- Key principles to remember
- Common mistakes to avoid
- How to practice this technique
- When this knowledge applies

Make it practical and actionable for improvement.
`,

  TACTICAL_PATTERN: `
Explain this important tactical pattern:

Pattern: {pattern}
Setup Requirements: {setup}
Execution Method: {execution}

Cover:
- How to recognize the pattern
- Prerequisites for the tactic to work
- Step-by-step execution
- Common variations and defenses
- How to create similar opportunities

Help students develop pattern recognition skills.
`
};

// Advanced prompt builder with context adaptation
export class ChessPromptBuilder {
  private registry: ChessPromptRegistry;

  constructor() {
    this.registry = new ChessPromptRegistry();
  }

  buildExplanationPrompt(
    request: ExplanationRequest,
    config: PromptConfig = this.getDefaultConfig()
  ): string {
    const template = this.selectBestTemplate(request);
    if (!template) {
      return this.buildFallbackPrompt(request);
    }

    let prompt = template.template;

    // Replace template variables
    prompt = this.replaceVariables(prompt, request);

    // Adapt to user level
    if (config.adaptToLevel) {
      prompt = this.adaptToUserLevel(prompt, request.context);
    }

    // Add context if needed
    if (config.includeContext) {
      prompt = this.addContextualInformation(prompt, request.context);
    }

    // Add move history
    if (config.includeHistory) {
      prompt = this.addMoveHistory(prompt, request.context);
    }

    // Add visualization hints
    if (config.includeVisualization) {
      prompt = this.addVisualizationHints(prompt, request);
    }

    // Ensure length limits
    if (prompt.length > config.maxLength) {
      prompt = this.truncatePrompt(prompt, config.maxLength);
    }

    return prompt;
  }

  private selectBestTemplate(request: ExplanationRequest): PromptTemplate | null {
    const { type, context } = request;

    // Select based on request type and user level
    let templateId: string;

    switch (type) {
      case 'move':
        templateId = context.userLevel === 'beginner' ? 'move-basic' : 'move-advanced';
        break;
      case 'position':
        templateId = 'position-strategic';
        break;
      case 'opening':
        templateId = 'opening-principles';
        break;
      case 'tactical':
        templateId = 'tactical-pattern';
        break;
      case 'endgame':
        templateId = 'endgame-technique';
        break;
      default:
        templateId = 'move-basic';
    }

    return this.registry.getTemplate(templateId);
  }

  private replaceVariables(template: string, request: ExplanationRequest): string {
    let prompt = template;

    // Basic replacements
    const replacements: Record<string, string> = {
      '{move}': request.specificMove?.san || 'N/A',
      '{position}': request.context.currentPosition.fen,
      '{gamePhase}': request.context.gamePhase,
      '{opening}': request.opening?.name || 'Unknown',
      '{userLevel}': request.context.userLevel,
      '{userRating}': request.context.userRating.toString(),
    };

    // Advanced replacements based on context
    if (request.specificMove) {
      replacements['{from}'] = request.specificMove.from;
      replacements['{to}'] = request.specificMove.to;
      replacements['{piece}'] = request.specificMove.piece.toUpperCase();
    }

    if (request.opening) {
      replacements['{eco}'] = request.opening.eco;
      replacements['{moves}'] = request.opening.moves;
      replacements['{popularity}'] = request.opening.popularity.toString();
    }

    // Apply replacements
    Object.entries(replacements).forEach(([key, value]) => {
      prompt = prompt.replace(new RegExp(key, 'g'), value);
    });

    return prompt;
  }

  private adaptToUserLevel(prompt: string, context: CoachingContext): string {
    const levelAdaptations = {
      beginner: {
        prefix: 'Explain in simple terms: ',
        suffix: ' Use basic chess language and focus on fundamental principles.',
        complexity: 'low',
      },
      intermediate: {
        prefix: 'Provide a clear explanation: ',
        suffix: ' Include some analysis but keep it accessible.',
        complexity: 'medium',
      },
      advanced: {
        prefix: 'Give a detailed analysis: ',
        suffix: ' Include variations and advanced concepts.',
        complexity: 'high',
      },
      expert: {
        prefix: 'Provide master-level analysis: ',
        suffix: ' Use precise chess language and deep variations.',
        complexity: 'very high',
      },
    };

    const adaptation = levelAdaptations[context.userLevel];
    if (!adaptation) return prompt;

    return `${adaptation.prefix}${prompt}${adaptation.suffix}`;
  }

  private addContextualInformation(prompt: string, context: CoachingContext): string {
    const contextInfo = `

CURRENT CONTEXT:
- Player Rating: ${context.userRating}
- Game Phase: ${context.gamePhase}
- Turn: ${context.currentPosition.turn === 'w' ? 'White' : 'Black'}
- Move Number: ${context.currentPosition.fullmove}
- Recent Mistakes: ${context.mistakes || 0}
- Time Spent: ${context.timeSpent ? `${context.timeSpent}s` : 'Unknown'}

`;

    return prompt + contextInfo;
  }

  private addMoveHistory(prompt: string, context: CoachingContext): string {
    if (context.previousMoves.length === 0) return prompt;

    const recentMoves = context.previousMoves.slice(-8);
    const moveHistory = `

RECENT MOVES:
${recentMoves.map((move, i) => `${Math.floor(i/2) + 1}${i % 2 === 0 ? '.' : '...'} ${move.san}`).join(' ')}

`;

    return prompt + moveHistory;
  }

  private addVisualizationHints(prompt: string, request: ExplanationRequest): string {
    if (!request.specificMove) return prompt;

    const visualHints = `

VISUALIZATION AIDS:
- Focus on squares: ${request.specificMove.from}, ${request.specificMove.to}
- Piece movement: ${request.specificMove.piece.toUpperCase()} from ${request.specificMove.from} to ${request.specificMove.to}
${request.specificMove.flags.includes('c') ? `- Captures: ${request.specificMove.captured?.toUpperCase()}` : ''}
${request.specificMove.flags.includes('+') ? '- Gives check to the enemy king' : ''}

`;

    return prompt + visualHints;
  }

  private truncatePrompt(prompt: string, maxLength: number): string {
    if (prompt.length <= maxLength) return prompt;

    // Intelligent truncation - try to keep complete sentences
    const truncated = prompt.substring(0, maxLength);
    const lastSentence = truncated.lastIndexOf('.');

    if (lastSentence > maxLength * 0.8) {
      return truncated.substring(0, lastSentence + 1);
    }

    return truncated + '...';
  }

  private buildFallbackPrompt(request: ExplanationRequest): string {
    return `Please explain this chess position or move:

Position: ${request.context.currentPosition.fen}
${request.specificMove ? `Move: ${request.specificMove.san}` : ''}
${request.question ? `Question: ${request.question}` : ''}

Adapt your explanation to a ${request.context.userLevel} player with rating ${request.context.userRating}.
Focus on education and improvement.`;
  }

  private getDefaultConfig(): PromptConfig {
    return {
      maxLength: 2000,
      includeContext: true,
      includeHistory: true,
      adaptToLevel: true,
      includeVisualization: false,
    };
  }
}

// Specialized prompt builders for different scenarios
export class OpeningPromptBuilder extends ChessPromptBuilder {
  buildOpeningLessonPrompt(opening: Opening, userLevel: string): string {
    return `Create a comprehensive lesson about the ${opening.name}:

OPENING DETAILS:
- Name: ${opening.name} ${opening.variation ? `(${opening.variation})` : ''}
- ECO: ${opening.eco}
- Moves: ${opening.moves}
- Difficulty: ${opening.difficulty}
- Popularity: ${opening.popularity}%

TARGET AUDIENCE: ${userLevel} players

LESSON STRUCTURE:
1. Introduction and key concepts
2. Main strategic ideas
3. Common variations (2-3 most important)
4. Typical plans for both sides
5. Common mistakes to avoid
6. Practice recommendations

Make it educational, structured, and appropriate for the skill level.`;
  }
}

export class TacticalPromptBuilder extends ChessPromptBuilder {
  buildTacticalPuzzlePrompt(
    position: string,
    solution: string[],
    theme: string,
    difficulty: string
  ): string {
    return `Create a tactical puzzle explanation:

POSITION: ${position}
THEME: ${theme}
DIFFICULTY: ${difficulty}
SOLUTION: ${solution.join(' ')}

EXPLANATION SHOULD INCLUDE:
1. What tactical pattern to look for
2. Key pieces and squares involved
3. Step-by-step solution
4. Why other moves don't work
5. Similar patterns to practice

Focus on pattern recognition and learning, not just the solution.`;
  }
}

// Export the global instances
export const promptBuilder = new ChessPromptBuilder();
export const openingPromptBuilder = new OpeningPromptBuilder();
export const tacticalPromptBuilder = new TacticalPromptBuilder();
export const promptRegistry = new ChessPromptRegistry();