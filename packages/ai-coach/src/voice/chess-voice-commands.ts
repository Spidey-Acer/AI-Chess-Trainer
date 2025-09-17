import { Chess, Move } from "chess.js";
import { VoiceCoach, VoiceCommand, VoiceResponse } from "./voice-coach";

export interface ChessVoiceContext {
  currentPosition: string; // FEN
  gameHistory: string[]; // PGN moves
  isAnalysisMode: boolean;
  selectedSquare?: string;
  availableMoves?: string[];
  onMoveExecuted?: (move: string) => void;
  onPositionSet?: (fen: string) => void;
  onAnalysisRequested?: (position: string) => void;
  onQuestionAsked?: (question: string) => void;
}

export interface ChessNotationParser {
  parseMove(spokenMove: string, position: string): string | null;
  parseSquare(spokenSquare: string): string | null;
  parsePiece(spokenPiece: string): string | null;
}

export class ChessVoiceCommands {
  private voiceCoach: VoiceCoach;
  private context: ChessVoiceContext;
  private parser: ChessNotationParser;
  private chess: Chess;

  // Chess piece name variations
  private readonly PIECE_NAMES = {
    king: ['king', 'k'],
    queen: ['queen', 'q'],
    rook: ['rook', 'castle', 'r'],
    bishop: ['bishop', 'b'],
    knight: ['knight', 'horse', 'n'],
    pawn: ['pawn', 'p']
  };

  // Square pronunciation variations
  private readonly SQUARE_PHONETICS = {
    a: ['a', 'alpha', 'ay'],
    b: ['b', 'bravo', 'bee'],
    c: ['c', 'charlie', 'see'],
    d: ['d', 'delta', 'dee'],
    e: ['e', 'echo', 'ee'],
    f: ['f', 'foxtrot', 'eff'],
    g: ['g', 'golf', 'gee'],
    h: ['h', 'hotel', 'aych']
  };

  private readonly RANK_PHONETICS = {
    1: ['1', 'one', 'first'],
    2: ['2', 'two', 'second'],
    3: ['3', 'three', 'third'],
    4: ['4', 'four', 'fourth'],
    5: ['5', 'five', 'fifth'],
    6: ['6', 'six', 'sixth'],
    7: ['7', 'seven', 'seventh'],
    8: ['8', 'eight', 'eighth']
  };

  constructor(voiceCoach: VoiceCoach, context: ChessVoiceContext) {
    this.voiceCoach = voiceCoach;
    this.context = context;
    this.chess = new Chess(context.currentPosition);
    this.parser = new DefaultChessNotationParser();
    this.setupChessCommands();
  }

  /**
   * Update the chess context
   */
  updateContext(context: Partial<ChessVoiceContext>): void {
    this.context = { ...this.context, ...context };

    if (context.currentPosition) {
      try {
        this.chess.load(context.currentPosition);
      } catch (error) {
        console.error('Invalid FEN position:', context.currentPosition);
      }
    }
  }

  /**
   * Setup chess-specific voice commands
   */
  private setupChessCommands(): void {
    // Move commands
    this.registerMoveCommands();

    // Analysis commands
    this.registerAnalysisCommands();

    // Navigation commands
    this.registerNavigationCommands();

    // Question commands
    this.registerQuestionCommands();

    // Setup commands
    this.registerSetupCommands();
  }

  private registerMoveCommands(): void {
    // Standard algebraic notation moves
    this.voiceCoach.registerCommand({
      command: 'move',
      patterns: [
        'move (.+)',
        'play (.+)',
        'go (.+)',
        '(.+) to (.+)',
        '(\\w+) (\\w+\\d+)' // piece to square
      ],
      handler: async (params: string[]) => {
        const moveInput = params.join(' ').trim();
        const move = this.parser.parseMove(moveInput, this.chess.fen());

        if (move) {
          await this.executeMove(move);
        } else {
          await this.voiceCoach.speak({
            text: `I couldn't understand that move. Please try again with clear notation like "pawn to e4" or "knight to f3".`,
            priority: "medium",
            interruptible: true
          });
        }
      },
      description: 'Execute a chess move',
      examples: ['Move pawn to e4', 'Knight to f3', 'Castle kingside']
    });

    // Castling commands
    this.voiceCoach.registerCommand({
      command: 'castle',
      patterns: [
        'castle (kingside|queenside|short|long)',
        'castle (king side|queen side)',
        'short castle',
        'long castle',
        'o o',
        'o o o'
      ],
      handler: async (params: string[]) => {
        const castleType = params[0]?.toLowerCase();
        let move: string;

        if (['kingside', 'short', 'king'].includes(castleType) || params.join('').includes('oo')) {
          move = 'O-O';
        } else {
          move = 'O-O-O';
        }

        await this.executeMove(move);
      },
      description: 'Castle kingside or queenside',
      examples: ['Castle kingside', 'Castle queenside', 'Short castle']
    });

    // Capture commands
    this.voiceCoach.registerCommand({
      command: 'capture',
      patterns: [
        '(.+) takes (.+)',
        '(.+) captures (.+)',
        'take (.+) with (.+)',
        'capture on (.+)'
      ],
      handler: async (params: string[]) => {
        // Parse capture notation
        const captureInput = params.join(' ');
        const move = this.parser.parseMove(captureInput, this.chess.fen());

        if (move) {
          await this.executeMove(move);
        } else {
          await this.voiceCoach.speak({
            text: "I couldn't understand that capture. Try saying 'pawn takes e5' or 'queen captures on d4'.",
            priority: "medium",
            interruptible: true
          });
        }
      },
      description: 'Execute a capture move',
      examples: ['Pawn takes e5', 'Queen captures d4', 'Take on f7']
    });

    // Promotion commands
    this.voiceCoach.registerCommand({
      command: 'promote',
      patterns: [
        '(.+) promotes? to (queen|rook|bishop|knight)',
        '(.+) equals (queen|rook|bishop|knight)',
        'promote to (queen|rook|bishop|knight)'
      ],
      handler: async (params: string[]) => {
        const pieceType = params[params.length - 1];
        const move = this.parsePromotionMove(params, pieceType);

        if (move) {
          await this.executeMove(move);
        } else {
          await this.voiceCoach.speak({
            text: "I couldn't understand that promotion. Try saying 'pawn to e8 promotes to queen'.",
            priority: "medium",
            interruptible: true
          });
        }
      },
      description: 'Promote a pawn',
      examples: ['Pawn to e8 promotes to queen', 'Promote to knight']
    });
  }

  private registerAnalysisCommands(): void {
    this.voiceCoach.registerCommand({
      command: 'analyze',
      patterns: [
        'analyze (this )?position',
        'what do you think',
        'evaluate (this )?position',
        'analysis'
      ],
      handler: async () => {
        if (this.context.onAnalysisRequested) {
          this.context.onAnalysisRequested(this.chess.fen());
        }

        await this.voiceCoach.speak({
          text: "Analyzing the current position...",
          priority: "medium",
          interruptible: true
        });
      },
      description: 'Analyze the current position',
      examples: ['Analyze position', 'What do you think', 'Analysis']
    });

    this.voiceCoach.registerCommand({
      command: 'best_move',
      patterns: [
        'what.?s the best move',
        'best move',
        'what should I play',
        'recommend a move'
      ],
      handler: async () => {
        if (this.context.onAnalysisRequested) {
          this.context.onAnalysisRequested(this.chess.fen());
        }

        await this.voiceCoach.speak({
          text: "Let me find the best move for this position...",
          priority: "medium",
          interruptible: true
        });
      },
      description: 'Find the best move in the current position',
      examples: ['What\'s the best move', 'Best move', 'What should I play']
    });

    this.voiceCoach.registerCommand({
      command: 'legal_moves',
      patterns: [
        'what moves can I (play|make)',
        'legal moves',
        'available moves',
        'possible moves'
      ],
      handler: async () => {
        const moves = this.chess.moves({ verbose: true });
        const moveList = moves.slice(0, 10).map(m => m.san).join(', ');

        await this.voiceCoach.speak({
          text: `You have ${moves.length} legal moves. Some options include: ${moveList}`,
          priority: "medium",
          interruptible: true
        });
      },
      description: 'List available legal moves',
      examples: ['What moves can I play', 'Legal moves', 'Available moves']
    });
  }

  private registerNavigationCommands(): void {
    this.voiceCoach.registerCommand({
      command: 'undo',
      patterns: [
        'undo',
        'take back',
        'go back',
        'previous move'
      ],
      handler: async () => {
        if (this.chess.history().length > 0) {
          this.chess.undo();

          if (this.context.onPositionSet) {
            this.context.onPositionSet(this.chess.fen());
          }

          await this.voiceCoach.speak({
            text: "Move undone",
            priority: "medium",
            interruptible: true
          });
        } else {
          await this.voiceCoach.speak({
            text: "No moves to undo",
            priority: "medium",
            interruptible: true
          });
        }
      },
      description: 'Undo the last move',
      examples: ['Undo', 'Take back', 'Go back']
    });

    this.voiceCoach.registerCommand({
      command: 'reset',
      patterns: [
        'reset board',
        'new game',
        'start over',
        'clear board'
      ],
      handler: async () => {
        this.chess.reset();

        if (this.context.onPositionSet) {
          this.context.onPositionSet(this.chess.fen());
        }

        await this.voiceCoach.speak({
          text: "Board reset to starting position",
          priority: "medium",
          interruptible: true
        });
      },
      description: 'Reset the board to starting position',
      examples: ['Reset board', 'New game', 'Start over']
    });
  }

  private registerQuestionCommands(): void {
    this.voiceCoach.registerCommand({
      command: 'question',
      patterns: [
        'why (.+)',
        'how (.+)',
        'what (.+)',
        'explain (.+)',
        'tell me about (.+)'
      ],
      handler: async (params: string[]) => {
        const question = params.join(' ');

        if (this.context.onQuestionAsked) {
          this.context.onQuestionAsked(question);
        }

        await this.voiceCoach.speak({
          text: "Let me explain that for you...",
          priority: "medium",
          interruptible: true
        });
      },
      description: 'Ask a question about chess',
      examples: ['Why is this move good', 'How do I improve', 'What is a fork']
    });

    this.voiceCoach.registerCommand({
      command: 'hint',
      patterns: [
        'give me a hint',
        'hint please',
        'help me',
        'I need help'
      ],
      handler: async () => {
        const hints = this.generateHints();
        const hint = hints[Math.floor(Math.random() * hints.length)];

        await this.voiceCoach.speak({
          text: hint,
          priority: "medium",
          interruptible: true
        });
      },
      description: 'Get a hint for the current position',
      examples: ['Give me a hint', 'Hint please', 'Help me']
    });
  }

  private registerSetupCommands(): void {
    this.voiceCoach.registerCommand({
      command: 'flip_board',
      patterns: [
        'flip board',
        'flip the board',
        'turn board around',
        'reverse board'
      ],
      handler: async () => {
        // This would need to be handled by the UI component
        await this.voiceCoach.speak({
          text: "Board flipped",
          priority: "medium",
          interruptible: true
        });
      },
      description: 'Flip the board orientation',
      examples: ['Flip board', 'Turn board around']
    });

    this.voiceCoach.registerCommand({
      command: 'coordinates',
      patterns: [
        'show coordinates',
        'hide coordinates',
        'toggle coordinates'
      ],
      handler: async (params: string[]) => {
        const action = params[0];
        await this.voiceCoach.speak({
          text: `Coordinates ${action === 'hide' ? 'hidden' : 'shown'}`,
          priority: "medium",
          interruptible: true
        });
      },
      description: 'Toggle board coordinates',
      examples: ['Show coordinates', 'Hide coordinates']
    });
  }

  private async executeMove(moveNotation: string): Promise<void> {
    try {
      const move = this.chess.move(moveNotation);

      if (move) {
        if (this.context.onMoveExecuted) {
          this.context.onMoveExecuted(move.san);
        }

        // Provide feedback about the move
        const feedback = this.generateMoveFeedback(move);

        await this.voiceCoach.speak({
          text: feedback,
          priority: "medium",
          interruptible: true
        });
      }
    } catch (error) {
      await this.voiceCoach.speak({
        text: "That move is not legal in this position. Please try a different move.",
        priority: "medium",
        interruptible: true
      });
    }
  }

  private parsePromotionMove(params: string[], pieceType: string): string | null {
    // This would parse promotion moves like "e8=Q"
    // Implementation depends on the specific input format
    return null; // Placeholder
  }

  private generateMoveFeedback(move: Move): string {
    const feedback = [`${move.san} played`];

    if (move.flags.includes('c')) {
      feedback.push('capturing');
    }

    if (move.flags.includes('k') || move.flags.includes('q')) {
      feedback.push('castling');
    }

    if (move.flags.includes('p')) {
      feedback.push('with promotion');
    }

    if (this.chess.inCheck()) {
      feedback.push('check');
    }

    if (this.chess.isCheckmate()) {
      feedback.push('checkmate');
    }

    if (this.chess.isStalemate()) {
      feedback.push('stalemate');
    }

    return feedback.join(', ');
  }

  private generateHints(): string[] {
    const hints = [];

    if (this.chess.inCheck()) {
      hints.push("Your king is in check. You must move out of check, block the attack, or capture the attacking piece.");
    }

    const moves = this.chess.moves({ verbose: true });
    const captures = moves.filter(m => m.flags.includes('c'));

    if (captures.length > 0) {
      hints.push(`There are ${captures.length} possible captures available.`);
    }

    const castlingMoves = moves.filter(m => m.flags.includes('k') || m.flags.includes('q'));
    if (castlingMoves.length > 0) {
      hints.push("You can castle to improve king safety.");
    }

    // Add more strategic hints based on position
    hints.push("Look for tactics like forks, pins, and skewers.");
    hints.push("Consider piece development and center control.");
    hints.push("Check for back rank threats and king safety.");

    return hints;
  }
}

class DefaultChessNotationParser implements ChessNotationParser {
  private readonly PIECE_LETTERS = {
    king: 'K', queen: 'Q', rook: 'R',
    bishop: 'B', knight: 'N', pawn: ''
  };

  parseMove(spokenMove: string, position: string): string | null {
    const chess = new Chess(position);
    const cleanInput = spokenMove.toLowerCase().trim();

    // Try direct SAN notation first
    try {
      const move = chess.move(cleanInput);
      if (move) {
        chess.undo();
        return cleanInput;
      }
    } catch {
      // Continue with parsing
    }

    // Parse natural language moves
    const patterns = [
      // Piece to square: "knight to f3"
      /(\w+)\s+to\s+([a-h][1-8])/,
      // Piece square: "knight f3"
      /(\w+)\s+([a-h][1-8])/,
      // Takes pattern: "pawn takes e5"
      /(\w+)\s+takes\s+([a-h][1-8])/,
      // Square to square: "e2 to e4"
      /([a-h][1-8])\s+to\s+([a-h][1-8])/
    ];

    for (const pattern of patterns) {
      const match = cleanInput.match(pattern);
      if (match) {
        const move = this.constructMove(match, chess);
        if (move) return move;
      }
    }

    return null;
  }

  parseSquare(spokenSquare: string): string | null {
    const clean = spokenSquare.toLowerCase().trim();

    // Handle phonetic variations
    for (const [file, variations] of Object.entries({
      a: ['a', 'alpha', 'ay'], b: ['b', 'bravo', 'bee'],
      c: ['c', 'charlie', 'see'], d: ['d', 'delta', 'dee'],
      e: ['e', 'echo', 'ee'], f: ['f', 'foxtrot', 'eff'],
      g: ['g', 'golf', 'gee'], h: ['h', 'hotel', 'aych']
    })) {
      for (const variant of variations) {
        if (clean.includes(variant)) {
          // Extract rank
          const rankMatch = clean.match(/([1-8]|one|two|three|four|five|six|seven|eight)/);
          if (rankMatch) {
            const rank = this.parseRank(rankMatch[1]);
            if (rank) {
              return file + rank;
            }
          }
        }
      }
    }

    return null;
  }

  parsePiece(spokenPiece: string): string | null {
    const clean = spokenPiece.toLowerCase().trim();

    const pieceMap = {
      king: 'K', queen: 'Q', rook: 'R',
      bishop: 'B', knight: 'N', horse: 'N',
      castle: 'R', pawn: ''
    };

    return pieceMap[clean as keyof typeof pieceMap] || null;
  }

  private constructMove(match: RegExpMatchArray, chess: Chess): string | null {
    // This would construct a valid chess move from the parsed components
    // Implementation would depend on the specific pattern matched
    return null; // Placeholder
  }

  private parseRank(rankInput: string): string | null {
    const rankMap: Record<string, string> = {
      '1': '1', 'one': '1', 'first': '1',
      '2': '2', 'two': '2', 'second': '2',
      '3': '3', 'three': '3', 'third': '3',
      '4': '4', 'four': '4', 'fourth': '4',
      '5': '5', 'five': '5', 'fifth': '5',
      '6': '6', 'six': '6', 'sixth': '6',
      '7': '7', 'seven': '7', 'seventh': '7',
      '8': '8', 'eight': '8', 'eighth': '8'
    };

    return rankMap[rankInput.toLowerCase()] || null;
  }
}