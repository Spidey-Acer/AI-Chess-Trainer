// Chess board logic and game state management
import { Chess, Square, PieceSymbol, Color, Move } from 'chess.js';

export interface ChessPosition {
  fen: string;
  turn: Color;
  castling: string;
  enPassant: Square | null;
  halfmove: number;
  fullmove: number;
}

export interface ChessPiece {
  type: PieceSymbol;
  color: Color;
  square: Square;
}

export interface ChessMove extends Move {
  timestamp?: number;
  evaluation?: number;
  comment?: string;
}

export interface GameState {
  position: ChessPosition;
  moves: ChessMove[];
  currentMoveIndex: number;
  gameStatus: 'active' | 'checkmate' | 'stalemate' | 'draw' | 'resigned';
  result?: '1-0' | '0-1' | '1/2-1/2';
  winner?: Color | null;
}

export class ChessBoard {
  private chess: Chess;
  private moveHistory: ChessMove[] = [];
  private currentMoveIndex = -1;
  private startPosition: string;

  // Event callbacks
  public onMove?: (move: ChessMove, gameState: GameState) => void;
  public onGameEnd?: (result: string, gameState: GameState) => void;
  public onPositionChange?: (position: ChessPosition) => void;

  constructor(fen?: string) {
    this.chess = new Chess(fen);
    this.startPosition = this.chess.fen();
    this.updateCallbacks();
  }

  // Core move methods
  makeMove(move: string | { from: Square; to: Square; promotion?: PieceSymbol }): ChessMove | null {
    try {
      const chessMove = this.chess.move(move);
      if (chessMove) {
        const enhancedMove: ChessMove = {
          ...chessMove,
          timestamp: Date.now(),
        };

        // If we're not at the end of history, truncate future moves
        if (this.currentMoveIndex < this.moveHistory.length - 1) {
          this.moveHistory = this.moveHistory.slice(0, this.currentMoveIndex + 1);
        }

        this.moveHistory.push(enhancedMove);
        this.currentMoveIndex = this.moveHistory.length - 1;

        this.updateCallbacks();
        this.checkGameEnd();

        return enhancedMove;
      }
    } catch (error) {
      console.warn('Invalid move:', move, error);
    }
    return null;
  }

  undoMove(): ChessMove | null {
    if (this.currentMoveIndex >= 0) {
      const move = this.moveHistory[this.currentMoveIndex];
      this.chess.undo();
      this.currentMoveIndex--;
      this.updateCallbacks();
      return move;
    }
    return null;
  }

  redoMove(): ChessMove | null {
    if (this.currentMoveIndex < this.moveHistory.length - 1) {
      this.currentMoveIndex++;
      const move = this.moveHistory[this.currentMoveIndex];
      this.chess.move(move);
      this.updateCallbacks();
      return move;
    }
    return null;
  }

  goToMove(moveIndex: number): boolean {
    if (moveIndex < -1 || moveIndex >= this.moveHistory.length) {
      return false;
    }

    // Reset to start position
    this.chess.load(this.startPosition);

    // Replay moves up to the target index
    for (let i = 0; i <= moveIndex; i++) {
      this.chess.move(this.moveHistory[i]);
    }

    this.currentMoveIndex = moveIndex;
    this.updateCallbacks();
    return true;
  }

  // Position analysis
  getLegalMoves(square?: Square): string[] {
    if (square) {
      return this.chess.moves({ square, verbose: false });
    }
    return this.chess.moves();
  }

  getLegalMovesDetailed(square?: Square): Move[] {
    if (square) {
      return this.chess.moves({ square, verbose: true });
    }
    return this.chess.moves({ verbose: true });
  }

  isSquareAttacked(square: Square, byColor: Color): boolean {
    return this.chess.isAttacked(square, byColor);
  }

  isInCheck(): boolean {
    return this.chess.inCheck();
  }

  isCheckmate(): boolean {
    return this.chess.isCheckmate();
  }

  isStalemate(): boolean {
    return this.chess.isStalemate();
  }

  isDraw(): boolean {
    return this.chess.isDraw();
  }

  isThreefoldRepetition(): boolean {
    return this.chess.isThreefoldRepetition();
  }

  isInsufficientMaterial(): boolean {
    return this.chess.isInsufficientMaterial();
  }

  // Position information
  getCurrentPosition(): ChessPosition {
    const fen = this.chess.fen();
    const parts = fen.split(' ');

    return {
      fen,
      turn: this.chess.turn(),
      castling: parts[2],
      enPassant: parts[3] === '-' ? null : (parts[3] as Square),
      halfmove: parseInt(parts[4]),
      fullmove: parseInt(parts[5]),
    };
  }

  getPiece(square: Square): ChessPiece | null {
    const piece = this.chess.get(square);
    if (piece) {
      return {
        type: piece.type,
        color: piece.color,
        square,
      };
    }
    return null;
  }

  getAllPieces(): ChessPiece[] {
    const pieces: ChessPiece[] = [];
    const board = this.chess.board();

    for (let rank = 0; rank < 8; rank++) {
      for (let file = 0; file < 8; file++) {
        const piece = board[rank][file];
        if (piece) {
          const square = `${String.fromCharCode(97 + file)}${8 - rank}` as Square;
          pieces.push({
            type: piece.type,
            color: piece.color,
            square,
          });
        }
      }
    }

    return pieces;
  }

  getKingSquare(color: Color): Square | null {
    const pieces = this.getAllPieces();
    const king = pieces.find(p => p.type === 'k' && p.color === color);
    return king?.square || null;
  }

  // Game state
  getGameState(): GameState {
    const position = this.getCurrentPosition();
    let gameStatus: GameState['gameStatus'] = 'active';
    let result: GameState['result'];
    let winner: Color | null = null;

    if (this.isCheckmate()) {
      gameStatus = 'checkmate';
      winner = position.turn === 'w' ? 'b' : 'w'; // Opposite of current turn
      result = winner === 'w' ? '1-0' : '0-1';
    } else if (this.isStalemate()) {
      gameStatus = 'stalemate';
      result = '1/2-1/2';
    } else if (this.isDraw()) {
      gameStatus = 'draw';
      result = '1/2-1/2';
    }

    return {
      position,
      moves: this.moveHistory,
      currentMoveIndex: this.currentMoveIndex,
      gameStatus,
      result,
      winner,
    };
  }

  // PGN operations
  getPGN(options?: { maxWidth?: number; newline?: string }): string {
    return this.chess.pgn(options);
  }

  loadPGN(pgn: string): boolean {
    try {
      const newChess = new Chess();
      const success = newChess.loadPgn(pgn);

      if (success) {
        this.chess = newChess;
        this.rebuildMoveHistory();
        this.updateCallbacks();
        return true;
      }
    } catch (error) {
      console.error('Failed to load PGN:', error);
    }
    return false;
  }

  // FEN operations
  getFEN(): string {
    return this.chess.fen();
  }

  loadFEN(fen: string): boolean {
    try {
      const success = this.chess.load(fen);
      if (success) {
        this.startPosition = fen;
        this.moveHistory = [];
        this.currentMoveIndex = -1;
        this.updateCallbacks();
        return true;
      }
    } catch (error) {
      console.error('Failed to load FEN:', error);
    }
    return false;
  }

  // Utility methods
  reset(): void {
    this.chess.reset();
    this.startPosition = this.chess.fen();
    this.moveHistory = [];
    this.currentMoveIndex = -1;
    this.updateCallbacks();
  }

  clone(): ChessBoard {
    const cloned = new ChessBoard(this.getFEN());
    cloned.moveHistory = [...this.moveHistory];
    cloned.currentMoveIndex = this.currentMoveIndex;
    return cloned;
  }

  // Square utilities
  static isValidSquare(square: string): square is Square {
    return /^[a-h][1-8]$/.test(square);
  }

  static getSquareColor(square: Square): 'light' | 'dark' {
    const file = square.charCodeAt(0) - 97; // a-h to 0-7
    const rank = parseInt(square[1]) - 1; // 1-8 to 0-7
    return (file + rank) % 2 === 0 ? 'dark' : 'light';
  }

  static getSquareDistance(square1: Square, square2: Square): number {
    const file1 = square1.charCodeAt(0) - 97;
    const rank1 = parseInt(square1[1]) - 1;
    const file2 = square2.charCodeAt(0) - 97;
    const rank2 = parseInt(square2[1]) - 1;

    return Math.max(Math.abs(file1 - file2), Math.abs(rank1 - rank2));
  }

  // Private methods
  private rebuildMoveHistory(): void {
    const history = this.chess.history({ verbose: true });
    this.moveHistory = history.map((move, index) => ({
      ...move,
      timestamp: Date.now() - (history.length - index) * 1000,
    }));
    this.currentMoveIndex = this.moveHistory.length - 1;
  }

  private updateCallbacks(): void {
    const position = this.getCurrentPosition();
    this.onPositionChange?.(position);

    if (this.currentMoveIndex >= 0) {
      const lastMove = this.moveHistory[this.currentMoveIndex];
      this.onMove?.(lastMove, this.getGameState());
    }
  }

  private checkGameEnd(): void {
    const gameState = this.getGameState();
    if (gameState.gameStatus !== 'active') {
      this.onGameEnd?.(gameState.result || '1/2-1/2', gameState);
    }
  }
}

// Move validation utilities
export function isValidMove(from: Square, to: Square, board: ChessBoard): boolean {
  const moves = board.getLegalMoves(from);
  return moves.includes(to);
}

export function formatMove(move: ChessMove): string {
  let notation = move.san;

  if (move.flags.includes('c')) {
    notation = notation.replace('x', '×'); // Use multiplication sign for captures
  }

  if (move.flags.includes('k') || move.flags.includes('q')) {
    notation = move.flags.includes('k') ? 'O-O' : 'O-O-O';
  }

  return notation;
}

export function getMoveDescription(move: ChessMove): string {
  const piece = move.piece.toUpperCase();
  const from = move.from.toUpperCase();
  const to = move.to.toUpperCase();

  let description = `${piece} from ${from} to ${to}`;

  if (move.flags.includes('c')) {
    description += ` (captures ${move.captured?.toUpperCase()})`;
  }

  if (move.flags.includes('p')) {
    description += ` (promotes to ${move.promotion?.toUpperCase()})`;
  }

  if (move.flags.includes('e')) {
    description += ' (en passant)';
  }

  if (move.flags.includes('k') || move.flags.includes('q')) {
    description = move.flags.includes('k') ? 'Kingside castling' : 'Queenside castling';
  }

  return description;
}