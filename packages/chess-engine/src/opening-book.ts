// Chess opening book and ECO database
export interface Opening {
  name: string;
  eco: string;
  moves: string;
  fen: string;
  variation?: string;
  popularity: number; // 0-100
  difficulty: 'beginner' | 'intermediate' | 'advanced' | 'master';
  frequency: number; // How often played at master level
}

export interface OpeningMove {
  move: string;
  frequency: number;
  winRate: number;
  drawRate: number;
  popularity: number;
  opening?: Opening;
}

// Popular chess openings database
export const OPENINGS_DATABASE: Opening[] = [
  // Sicilian Defense
  {
    name: 'Sicilian Defense',
    eco: 'B20',
    moves: '1.e4 c5',
    fen: 'rnbqkbnr/pp1ppppp/8/2p5/4P3/8/PPPP1PPP/RNBQKBNR w KQkq c6 0 2',
    popularity: 95,
    difficulty: 'intermediate',
    frequency: 85,
  },
  {
    name: 'Sicilian Defense: Najdorf Variation',
    eco: 'B90',
    moves: '1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 a6',
    fen: 'rnbqkb1r/1p2pppp/p2p1n2/8/3NP3/2N5/PPP2PPP/R1BQKB1R w KQkq - 0 6',
    variation: 'Najdorf Variation',
    popularity: 90,
    difficulty: 'advanced',
    frequency: 75,
  },
  {
    name: 'Sicilian Defense: Dragon Variation',
    eco: 'B70',
    moves: '1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6',
    fen: 'rnbqkb1r/pp2pp1p/3p1np1/8/3NP3/2N5/PPP2PPP/R1BQKB1R w KQkq - 0 6',
    variation: 'Dragon Variation',
    popularity: 80,
    difficulty: 'advanced',
    frequency: 65,
  },

  // Spanish/Ruy Lopez
  {
    name: 'Ruy Lopez',
    eco: 'C60',
    moves: '1.e4 e5 2.Nf3 Nc6 3.Bb5',
    fen: 'r1bqkbnr/pppp1ppp/2n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3',
    popularity: 90,
    difficulty: 'intermediate',
    frequency: 80,
  },
  {
    name: 'Ruy Lopez: Berlin Defense',
    eco: 'C65',
    moves: '1.e4 e5 2.Nf3 Nc6 3.Bb5 Nf6',
    fen: 'r1bqkb1r/pppp1ppp/2n2n2/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4',
    variation: 'Berlin Defense',
    popularity: 85,
    difficulty: 'advanced',
    frequency: 70,
  },
  {
    name: 'Ruy Lopez: Morphy Defense',
    eco: 'C78',
    moves: '1.e4 e5 2.Nf3 Nc6 3.Bb5 a6 4.Ba4 Nf6 5.O-O Be7',
    fen: 'r1bqk2r/1pppbppp/p1n2n2/4p3/B3P3/5N2/PPPP1PPP/RNBQ1RK1 w kq - 5 6',
    variation: 'Morphy Defense',
    popularity: 88,
    difficulty: 'intermediate',
    frequency: 75,
  },

  // Italian Game
  {
    name: 'Italian Game',
    eco: 'C50',
    moves: '1.e4 e5 2.Nf3 Nc6 3.Bc4',
    fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3',
    popularity: 75,
    difficulty: 'beginner',
    frequency: 60,
  },
  {
    name: 'Italian Game: Two Knights Defense',
    eco: 'C55',
    moves: '1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6',
    fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4',
    variation: 'Two Knights Defense',
    popularity: 70,
    difficulty: 'intermediate',
    frequency: 55,
  },

  // French Defense
  {
    name: 'French Defense',
    eco: 'C00',
    moves: '1.e4 e6',
    fen: 'rnbqkbnr/pppp1ppp/4p3/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2',
    popularity: 80,
    difficulty: 'intermediate',
    frequency: 70,
  },
  {
    name: 'French Defense: Winawer Variation',
    eco: 'C15',
    moves: '1.e4 e6 2.d4 d5 3.Nc3 Bb4',
    fen: 'rnbqk1nr/ppp2ppp/4p3/3p4/1b1PP3/2N5/PPP2PPP/R1BQKBNR w KQkq - 2 4',
    variation: 'Winawer Variation',
    popularity: 75,
    difficulty: 'advanced',
    frequency: 65,
  },

  // Caro-Kann Defense
  {
    name: 'Caro-Kann Defense',
    eco: 'B10',
    moves: '1.e4 c6',
    fen: 'rnbqkbnr/pp1ppppp/2p5/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2',
    popularity: 70,
    difficulty: 'intermediate',
    frequency: 60,
  },

  // Queen's Gambit
  {
    name: "Queen's Gambit",
    eco: 'D06',
    moves: '1.d4 d5 2.c4',
    fen: 'rnbqkbnr/ppp1pppp/8/3p4/2PP4/8/PP2PPPP/RNBQKBNR b KQkq c3 0 2',
    popularity: 85,
    difficulty: 'intermediate',
    frequency: 75,
  },
  {
    name: "Queen's Gambit Declined",
    eco: 'D30',
    moves: '1.d4 d5 2.c4 e6',
    fen: 'rnbqkbnr/ppp2ppp/4p3/3p4/2PP4/8/PP2PPPP/RNBQKBNR w KQkq - 0 3',
    variation: 'Orthodox Defense',
    popularity: 80,
    difficulty: 'intermediate',
    frequency: 70,
  },
  {
    name: "Queen's Gambit Accepted",
    eco: 'D20',
    moves: '1.d4 d5 2.c4 dxc4',
    fen: 'rnbqkbnr/ppp1pppp/8/8/2pP4/8/PP2PPPP/RNBQKBNR w KQkq - 0 3',
    popularity: 65,
    difficulty: 'intermediate',
    frequency: 50,
  },

  // King's Indian Defense
  {
    name: "King's Indian Defense",
    eco: 'E60',
    moves: '1.d4 Nf6 2.c4 g6 3.Nc3 Bg7',
    fen: 'rnbqk2r/pppppbbp/5np1/8/2PP4/2N5/PP2PPPP/R1BQKBNR w KQkq - 3 4',
    popularity: 75,
    difficulty: 'advanced',
    frequency: 65,
  },

  // English Opening
  {
    name: 'English Opening',
    eco: 'A10',
    moves: '1.c4',
    fen: 'rnbqkbnr/pppppppp/8/8/2P5/8/PP1PPPPP/RNBQKBNR b KQkq c3 0 1',
    popularity: 70,
    difficulty: 'intermediate',
    frequency: 60,
  },

  // Nimzo-Indian Defense
  {
    name: 'Nimzo-Indian Defense',
    eco: 'E20',
    moves: '1.d4 Nf6 2.c4 e6 3.Nc3 Bb4',
    fen: 'rnbqk2r/pppp1ppp/4pn2/8/1bPP4/2N5/PP2PPPP/R1BQKBNR w KQkq - 2 4',
    popularity: 80,
    difficulty: 'advanced',
    frequency: 70,
  },
];

export class OpeningBook {
  private openings = new Map<string, Opening>();
  private positionBook = new Map<string, OpeningMove[]>();

  constructor() {
    this.initializeOpenings();
  }

  private initializeOpenings(): void {
    // Index openings by FEN and moves
    for (const opening of OPENINGS_DATABASE) {
      const key = this.normalizePosition(opening.fen);
      this.openings.set(key, opening);

      // Store moves sequence
      this.openings.set(opening.moves, opening);
    }

    // Build position book with common responses
    this.buildPositionBook();
  }

  private buildPositionBook(): void {
    // This would typically be loaded from a larger database
    // For demo purposes, we'll create some basic book moves
    const bookMoves = new Map<string, OpeningMove[]>();

    // Starting position
    bookMoves.set(
      'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
      [
        { move: 'e4', frequency: 35, winRate: 54, drawRate: 31, popularity: 90 },
        { move: 'd4', frequency: 30, winRate: 55, drawRate: 33, popularity: 85 },
        { move: 'Nf3', frequency: 15, winRate: 52, drawRate: 35, popularity: 70 },
        { move: 'c4', frequency: 12, winRate: 53, drawRate: 34, popularity: 65 },
        { move: 'g3', frequency: 5, winRate: 51, drawRate: 36, popularity: 40 },
      ]
    );

    // After 1.e4
    bookMoves.set(
      'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1',
      [
        { move: 'c5', frequency: 25, winRate: 46, drawRate: 31, popularity: 95 },
        { move: 'e5', frequency: 20, winRate: 45, drawRate: 32, popularity: 90 },
        { move: 'e6', frequency: 15, winRate: 47, drawRate: 33, popularity: 80 },
        { move: 'c6', frequency: 12, winRate: 48, drawRate: 32, popularity: 70 },
        { move: 'd6', frequency: 10, winRate: 44, drawRate: 30, popularity: 60 },
      ]
    );

    // After 1.d4
    bookMoves.set(
      'rnbqkbnr/pppppppp/8/8/3P4/8/PPP1PPPP/RNBQKBNR b KQkq d3 0 1',
      [
        { move: 'd5', frequency: 30, winRate: 45, drawRate: 35, popularity: 85 },
        { move: 'Nf6', frequency: 25, winRate: 46, drawRate: 34, popularity: 80 },
        { move: 'f5', frequency: 8, winRate: 43, drawRate: 32, popularity: 55 },
        { move: 'e6', frequency: 12, winRate: 47, drawRate: 33, popularity: 70 },
        { move: 'c5', frequency: 10, winRate: 44, drawRate: 31, popularity: 60 },
      ]
    );

    this.positionBook = bookMoves;
  }

  // Get opening information for a position
  getOpeningByFEN(fen: string): Opening | null {
    const key = this.normalizePosition(fen);
    return this.openings.get(key) || null;
  }

  // Get opening by move sequence
  getOpeningByMoves(moves: string): Opening | null {
    return this.openings.get(moves) || null;
  }

  // Get all openings matching a pattern
  searchOpenings(query: string): Opening[] {
    const results: Opening[] = [];
    const searchTerm = query.toLowerCase();

    for (const opening of OPENINGS_DATABASE) {
      if (
        opening.name.toLowerCase().includes(searchTerm) ||
        opening.eco.toLowerCase().includes(searchTerm) ||
        opening.variation?.toLowerCase().includes(searchTerm)
      ) {
        results.push(opening);
      }
    }

    return results.sort((a, b) => b.popularity - a.popularity);
  }

  // Get book moves for a position
  getBookMoves(fen: string): OpeningMove[] {
    const key = this.normalizePosition(fen);
    return this.positionBook.get(key) || [];
  }

  // Get popular openings by difficulty
  getOpeningsByDifficulty(difficulty: Opening['difficulty']): Opening[] {
    return OPENINGS_DATABASE
      .filter(opening => opening.difficulty === difficulty)
      .sort((a, b) => b.popularity - a.popularity);
  }

  // Get opening statistics
  getOpeningStats(eco: string): Opening | null {
    return OPENINGS_DATABASE.find(opening => opening.eco === eco) || null;
  }

  // Get random opening by criteria
  getRandomOpening(criteria?: {
    difficulty?: Opening['difficulty'];
    minPopularity?: number;
    maxDepth?: number;
  }): Opening {
    let candidates = OPENINGS_DATABASE;

    if (criteria?.difficulty) {
      candidates = candidates.filter(o => o.difficulty === criteria.difficulty);
    }

    if (criteria?.minPopularity) {
      candidates = candidates.filter(o => o.popularity >= criteria.minPopularity);
    }

    if (criteria?.maxDepth) {
      const maxMoves = criteria.maxDepth * 2; // Convert moves to plies
      candidates = candidates.filter(o => o.moves.split(' ').length <= maxMoves);
    }

    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  // Analyze opening performance
  analyzeOpening(eco: string): {
    opening: Opening | null;
    winRate: number;
    drawRate: number;
    lossRate: number;
    averageGameLength: number;
    commonContinuations: string[];
  } | null {
    const opening = this.getOpeningStats(eco);
    if (!opening) return null;

    // Mock analysis data (in real app, this would come from game database)
    const winRate = 45 + Math.random() * 10; // 45-55%
    const drawRate = 30 + Math.random() * 10; // 30-40%
    const lossRate = 100 - winRate - drawRate;

    return {
      opening,
      winRate: Math.round(winRate),
      drawRate: Math.round(drawRate),
      lossRate: Math.round(lossRate),
      averageGameLength: Math.round(35 + Math.random() * 20), // 35-55 moves
      commonContinuations: [
        'Most common continuation 1',
        'Most common continuation 2',
        'Most common continuation 3',
      ],
    };
  }

  // Build opening repertoire suggestions
  buildRepertoire(
    color: 'white' | 'black',
    style: 'aggressive' | 'positional' | 'tactical' | 'solid'
  ): Opening[] {
    const repertoire: Opening[] = [];

    if (color === 'white') {
      // Main opening choice
      if (style === 'aggressive') {
        repertoire.push(...OPENINGS_DATABASE.filter(o => o.eco.startsWith('C') || o.eco.startsWith('B')));
      } else if (style === 'positional') {
        repertoire.push(...OPENINGS_DATABASE.filter(o => o.eco.startsWith('D') || o.eco.startsWith('A')));
      } else if (style === 'tactical') {
        repertoire.push(...OPENINGS_DATABASE.filter(o => o.name.includes('Sicilian') || o.name.includes('King')));
      } else {
        repertoire.push(...OPENINGS_DATABASE.filter(o => o.difficulty === 'beginner' || o.difficulty === 'intermediate'));
      }
    } else {
      // Black responses
      if (style === 'aggressive') {
        repertoire.push(...OPENINGS_DATABASE.filter(o =>
          o.name.includes('Sicilian') || o.name.includes('French') || o.name.includes('Alekhine')
        ));
      } else if (style === 'positional') {
        repertoire.push(...OPENINGS_DATABASE.filter(o =>
          o.name.includes('Caro-Kann') || o.name.includes('Queen\'s Gambit Declined')
        ));
      } else {
        repertoire.push(...OPENINGS_DATABASE.filter(o => o.difficulty !== 'master'));
      }
    }

    return repertoire
      .sort((a, b) => b.popularity - a.popularity)
      .slice(0, 10); // Top 10 suggestions
  }

  private normalizePosition(fen: string): string {
    // Remove half-move and full-move counters for position matching
    const parts = fen.split(' ');
    return parts.slice(0, 4).join(' ');
  }
}

// Global opening book instance
export const openingBook = new OpeningBook();

// Utility functions
export function getOpeningDepth(moves: string): number {
  return Math.ceil(moves.split(' ').length / 2);
}

export function isInOpeningBook(fen: string): boolean {
  return openingBook.getOpeningByFEN(fen) !== null || openingBook.getBookMoves(fen).length > 0;
}

export function getOpeningAdvice(opening: Opening): string[] {
  const advice: string[] = [];

  switch (opening.difficulty) {
    case 'beginner':
      advice.push('Focus on basic opening principles: control the center, develop pieces, castle early');
      break;
    case 'intermediate':
      advice.push('Learn the main variations and typical pawn structures');
      break;
    case 'advanced':
      advice.push('Study master games and understand the strategic ideas behind each move');
      break;
    case 'master':
      advice.push('Deep theoretical knowledge and precise move order is crucial');
      break;
  }

  if (opening.name.includes('Sicilian')) {
    advice.push('Black aims for counterplay on the queenside and center');
  } else if (opening.name.includes('French')) {
    advice.push('Focus on the central pawn break with ...f6 or ...c5');
  } else if (opening.name.includes('Italian')) {
    advice.push('Rapid development and central control are key themes');
  }

  return advice;
}