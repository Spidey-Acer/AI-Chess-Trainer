import { Chess, Square } from "chess.js";
import { ChessMove } from "../board";

export interface PGNHeader {
  event?: string;
  site?: string;
  date?: string;
  round?: string;
  white?: string;
  black?: string;
  result?: string;
  whiteElo?: string;
  blackElo?: string;
  timeControl?: string;
  eco?: string;
  opening?: string;
  variation?: string;
  fen?: string;
  [key: string]: string | undefined;
}

export interface PGNGame {
  headers: PGNHeader;
  moves: ChessMove[];
  comments: Record<number, string>;
  variations: Record<number, ChessMove[][]>;
  startFen?: string;
  endFen: string;
  result: string;
}

export interface PGNParseOptions {
  strict?: boolean;
  includeComments?: boolean;
  includeVariations?: boolean;
  maxGames?: number;
}

export interface PGNExportOptions {
  includeComments?: boolean;
  includeVariations?: boolean;
  lineWidth?: number;
  indent?: string;
  headers?: Partial<PGNHeader>;
}

export class PGNParser {
  private static readonly HEADER_REGEX = /\\[([A-Za-z0-9_]+)\\s+"([^"]*)"]\\s*/g;
  private static readonly MOVE_REGEX = /([0-9]+\\.(?:\\.\\.)?)\\s*([NBRQK]?[a-h]?[1-8]?x?[a-h][1-8](?:=[NBRQK])?[+#]?|O-O(?:-O)?[+#]?)(?:\\s*\\{([^}]*)\\})?(?:\\s*\\([^)]*\\))?/g;
  private static readonly NAG_REGEX = /\\$[0-9]+/g;
  private static readonly COMMENT_REGEX = /\\{([^}]*)\\}/g;
  private static readonly VARIATION_REGEX = /\\(([^)]+)\\)/g;

  /**\n   * Parse a single PGN string into a game object\n   */\n  public static parseGame(pgn: string, options: PGNParseOptions = {}): PGNGame {\n    const {\n      strict = false,\n      includeComments = true,\n      includeVariations = true,\n    } = options;\n\n    // Split headers and moves\n    const lines = pgn.trim().split('\\n');\n    let headerSection = '';\n    let moveSection = '';\n    let inHeaders = true;\n\n    for (const line of lines) {\n      const trimmed = line.trim();\n      if (inHeaders && trimmed.startsWith('[')) {\n        headerSection += trimmed + '\\n';\n      } else if (trimmed) {\n        inHeaders = false;\n        moveSection += trimmed + ' ';\n      }\n    }\n\n    // Parse headers\n    const headers = this.parseHeaders(headerSection);\n\n    // Parse moves\n    const chess = new Chess(headers.fen);\n    const startFen = chess.fen();\n    const moves: ChessMove[] = [];\n    const comments: Record<number, string> = {};\n    const variations: Record<number, ChessMove[][]> = {};\n\n    // Clean move section\n    let cleanMoves = moveSection\n      .replace(this.NAG_REGEX, '') // Remove NAGs\n      .replace(/\\s+/g, ' ') // Normalize whitespace\n      .trim();\n\n    // Extract and store comments if needed\n    if (includeComments) {\n      const commentMatches = Array.from(cleanMoves.matchAll(this.COMMENT_REGEX));\n      commentMatches.forEach((match, index) => {\n        comments[moves.length] = match[1].trim();\n      });\n      cleanMoves = cleanMoves.replace(this.COMMENT_REGEX, '');\n    }\n\n    // Extract and store variations if needed\n    if (includeVariations) {\n      const variationMatches = Array.from(cleanMoves.matchAll(this.VARIATION_REGEX));\n      variationMatches.forEach((match, index) => {\n        // Parse variation moves (simplified)\n        const variationMoves = this.parseSimpleMoves(match[1]);\n        if (!variations[moves.length]) {\n          variations[moves.length] = [];\n        }\n        variations[moves.length].push(variationMoves);\n      });\n      cleanMoves = cleanMoves.replace(this.VARIATION_REGEX, '');\n    }\n\n    // Parse main line moves\n    const moveMatches = Array.from(cleanMoves.matchAll(/[NBRQK]?[a-h]?[1-8]?x?[a-h][1-8](?:=[NBRQK])?[+#]?|O-O(?:-O)?[+#]?/g));\n    \n    for (const match of moveMatches) {\n      const moveStr = match[0];\n      \n      try {\n        const move = chess.move(moveStr);\n        if (move) {\n          const enhancedMove: ChessMove = {\n            ...move,\n            timestamp: Date.now(),\n          };\n          moves.push(enhancedMove);\n        }\n      } catch (error) {\n        if (strict) {\n          throw new Error(`Invalid move: ${moveStr}`);\n        }\n        console.warn(`Skipping invalid move: ${moveStr}`);\n      }\n    }\n\n    return {\n      headers,\n      moves,\n      comments,\n      variations,\n      startFen,\n      endFen: chess.fen(),\n      result: headers.result || '*',\n    };\n  }\n\n  /**\n   * Parse multiple PGN games from a string\n   */\n  public static parseMultiple(pgn: string, options: PGNParseOptions = {}): PGNGame[] {\n    const { maxGames = Infinity } = options;\n    const games: PGNGame[] = [];\n    \n    // Split by game boundaries (empty line followed by headers)\n    const gameStrings = pgn.split(/\\n\\s*\\n(?=\\[)/);\n    \n    for (let i = 0; i < Math.min(gameStrings.length, maxGames); i++) {\n      try {\n        const game = this.parseGame(gameStrings[i], options);\n        games.push(game);\n      } catch (error) {\n        console.warn(`Failed to parse game ${i + 1}:`, error);\n      }\n    }\n    \n    return games;\n  }\n\n  /**\n   * Export a game to PGN format\n   */\n  public static exportGame(game: PGNGame, options: PGNExportOptions = {}): string {\n    const {\n      includeComments = true,\n      includeVariations = false,\n      lineWidth = 80,\n      indent = '  ',\n      headers = {},\n    } = options;\n\n    let pgn = '';\n\n    // Merge provided headers with game headers\n    const allHeaders = { ...game.headers, ...headers };\n\n    // Add headers\n    const headerOrder = [\n      'Event', 'Site', 'Date', 'Round', 'White', 'Black', 'Result',\n      'WhiteElo', 'BlackElo', 'TimeControl', 'ECO', 'Opening', 'Variation', 'FEN'\n    ];\n\n    // Add standard headers first\n    for (const key of headerOrder) {\n      if (allHeaders[key]) {\n        pgn += `[${key} \"${allHeaders[key]}\"]\\n`;\n      }\n    }\n\n    // Add custom headers\n    for (const [key, value] of Object.entries(allHeaders)) {\n      if (!headerOrder.includes(key) && value) {\n        pgn += `[${key} \"${value}\"]\\n`;\n      }\n    }\n\n    pgn += '\\n';\n\n    // Add moves\n    let currentLine = '';\n    let moveNumber = 1;\n    let isWhiteMove = true;\n\n    for (let i = 0; i < game.moves.length; i++) {\n      const move = game.moves[i];\n      \n      // Add move number\n      if (isWhiteMove) {\n        const moveNum = `${moveNumber}.`;\n        if (currentLine.length + moveNum.length + 1 > lineWidth) {\n          pgn += currentLine + '\\n';\n          currentLine = moveNum;\n        } else {\n          if (currentLine) currentLine += ' ';\n          currentLine += moveNum;\n        }\n      } else if (i === 0) {\n        // Starting with black move\n        const moveNum = `${moveNumber}...`;\n        currentLine += moveNum;\n      }\n\n      // Add move\n      const moveStr = move.san;\n      if (currentLine.length + moveStr.length + 1 > lineWidth) {\n        pgn += currentLine + '\\n';\n        currentLine = moveStr;\n      } else {\n        if (currentLine) currentLine += ' ';\n        currentLine += moveStr;\n      }\n\n      // Add comment if present and requested\n      if (includeComments && game.comments[i]) {\n        const comment = ` {${game.comments[i]}}`;\n        if (currentLine.length + comment.length > lineWidth) {\n          pgn += currentLine + '\\n';\n          currentLine = comment;\n        } else {\n          currentLine += comment;\n        }\n      }\n\n      // Add variations if present and requested\n      if (includeVariations && game.variations[i]) {\n        for (const variation of game.variations[i]) {\n          const varStr = ` (${variation.map(m => m.san).join(' ')})`;\n          if (currentLine.length + varStr.length > lineWidth) {\n            pgn += currentLine + '\\n';\n            currentLine = varStr;\n          } else {\n            currentLine += varStr;\n          }\n        }\n      }\n\n      if (isWhiteMove) {\n        isWhiteMove = false;\n      } else {\n        isWhiteMove = true;\n        moveNumber++;\n      }\n    }\n\n    // Add result\n    const result = game.result || '*';\n    if (currentLine.length + result.length + 1 > lineWidth) {\n      pgn += currentLine + '\\n' + result;\n    } else {\n      if (currentLine) currentLine += ' ';\n      currentLine += result;\n    }\n\n    pgn += currentLine + '\\n';\n\n    return pgn;\n  }\n\n  /**\n   * Parse PGN headers from header section\n   */\n  private static parseHeaders(headerSection: string): PGNHeader {\n    const headers: PGNHeader = {};\n    const matches = Array.from(headerSection.matchAll(this.HEADER_REGEX));\n    \n    for (const match of matches) {\n      const key = match[1];\n      const value = match[2];\n      headers[key] = value;\n    }\n    \n    return headers;\n  }\n\n  /**\n   * Parse simple move sequence (for variations)\n   */\n  private static parseSimpleMoves(moveStr: string): ChessMove[] {\n    const moves: ChessMove[] = [];\n    const chess = new Chess();\n    \n    const moveMatches = Array.from(moveStr.matchAll(/[NBRQK]?[a-h]?[1-8]?x?[a-h][1-8](?:=[NBRQK])?[+#]?|O-O(?:-O)?[+#]?/g));\n    \n    for (const match of moveMatches) {\n      try {\n        const move = chess.move(match[0]);\n        if (move) {\n          moves.push({\n            ...move,\n            timestamp: Date.now(),\n          });\n        }\n      } catch (error) {\n        // Ignore invalid moves in variations\n        break;\n      }\n    }\n    \n    return moves;\n  }\n\n  /**\n   * Validate PGN format\n   */\n  public static validate(pgn: string): { valid: boolean; errors: string[] } {\n    const errors: string[] = [];\n    \n    try {\n      this.parseGame(pgn, { strict: true });\n      return { valid: true, errors: [] };\n    } catch (error) {\n      errors.push(error instanceof Error ? error.message : 'Unknown error');\n      return { valid: false, errors };\n    }\n  }\n\n  /**\n   * Extract game information without full parsing\n   */\n  public static getGameInfo(pgn: string): Partial<PGNHeader> {\n    const headerSection = pgn.split('\\n\\n')[0];\n    return this.parseHeaders(headerSection);\n  }\n\n  /**\n   * Clean and normalize PGN string\n   */\n  public static clean(pgn: string): string {\n    return pgn\n      .replace(/\\r\\n/g, '\\n') // Normalize line endings\n      .replace(/\\t/g, ' ') // Replace tabs with spaces\n      .replace(/  +/g, ' ') // Collapse multiple spaces\n      .replace(/\\n +/g, '\\n') // Remove leading spaces\n      .replace(/ +\\n/g, '\\n') // Remove trailing spaces\n      .trim();\n  }\n}