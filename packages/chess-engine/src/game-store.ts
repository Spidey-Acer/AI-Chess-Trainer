// Game state management with Zustand
import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import { Square, Color } from 'chess.js';
import { ChessBoard, ChessMove, ChessPosition, GameState, ChessPiece } from './board';
import { ChessEngine, EngineEvaluation, engineManager } from './engine';

export interface GameStore {
  // Board state
  board: ChessBoard;
  gameState: GameState;
  selectedSquare: Square | null;
  legalMoves: string[];
  lastMove: ChessMove | null;
  premoves: ChessMove[];

  // Engine state
  engine: ChessEngine | null;
  isAnalyzing: boolean;
  currentEvaluation: EngineEvaluation | null;
  engineDepth: number;
  showAnalysis: boolean;

  // UI state
  orientation: Color;
  showCoordinates: boolean;
  highlightLastMove: boolean;
  animationDuration: number;
  theme: 'wood' | 'marble' | 'glass' | 'neon';
  pieceSet: 'standard' | 'classic' | 'modern';

  // Game settings
  timeControl: {
    initial: number; // seconds
    increment: number; // seconds
    enabled: boolean;
  };
  playerTimes: {
    white: number;
    black: number;
  };
  isGamePaused: boolean;

  // Actions
  makeMove: (move: string | { from: Square; to: Square; promotion?: string }) => boolean;
  selectSquare: (square: Square | null) => void;
  undoMove: () => void;
  redoMove: () => void;
  goToMove: (moveIndex: number) => void;
  resetGame: () => void;

  // Engine actions
  initializeEngine: () => Promise<void>;
  startAnalysis: () => Promise<void>;
  stopAnalysis: () => Promise<void>;
  getBestMove: (depth?: number) => Promise<ChessMove | null>;
  setEngineDepth: (depth: number) => void;
  toggleAnalysis: () => void;

  // UI actions
  flipBoard: () => void;
  setTheme: (theme: string) => void;
  setPieceSet: (pieceSet: string) => void;
  toggleCoordinates: () => void;
  setAnimationDuration: (duration: number) => void;

  // Game management
  loadPGN: (pgn: string) => boolean;
  loadFEN: (fen: string) => boolean;
  exportPGN: () => string;
  startNewGame: (fen?: string) => void;

  // Time management
  setTimeControl: (timeControl: any) => void;
  updatePlayerTime: (color: Color, time: number) => void;
  pauseGame: () => void;
  resumeGame: () => void;
}

export const useGameStore = create<GameStore>()(
  subscribeWithSelector((set, get) => ({
    // Initial state
    board: new ChessBoard(),
    gameState: {
      position: {
        fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
        turn: 'w',
        castling: 'KQkq',
        enPassant: null,
        halfmove: 0,
        fullmove: 1,
      },
      moves: [],
      currentMoveIndex: -1,
      gameStatus: 'active',
    },
    selectedSquare: null,
    legalMoves: [],
    lastMove: null,
    premoves: [],

    engine: null,
    isAnalyzing: false,
    currentEvaluation: null,
    engineDepth: 15,
    showAnalysis: true,

    orientation: 'w',
    showCoordinates: true,
    highlightLastMove: true,
    animationDuration: 200,
    theme: 'wood',
    pieceSet: 'standard',

    timeControl: {
      initial: 600, // 10 minutes
      increment: 0,
      enabled: false,
    },
    playerTimes: {
      white: 600,
      black: 600,
    },
    isGamePaused: false,

    // Board actions
    makeMove: (move) => {
      const { board } = get();
      const chessMove = board.makeMove(move);

      if (chessMove) {
        set({
          gameState: board.getGameState(),
          lastMove: chessMove,
          selectedSquare: null,
          legalMoves: [],
        });

        // Update time if time control is enabled
        const state = get();
        if (state.timeControl.enabled && !state.isGamePaused) {
          const currentPlayer = board.getCurrentPosition().turn;
          const otherPlayer = currentPlayer === 'w' ? 'b' : 'w';

          set((state) => ({
            playerTimes: {
              ...state.playerTimes,
              [otherPlayer]: state.playerTimes[otherPlayer] + state.timeControl.increment,
            },
          }));
        }

        return true;
      }

      return false;
    },

    selectSquare: (square) => {
      const { board, selectedSquare } = get();

      if (square === selectedSquare) {
        // Deselect
        set({ selectedSquare: null, legalMoves: [] });
        return;
      }

      if (selectedSquare && square) {
        // Try to make move
        const moveResult = get().makeMove({ from: selectedSquare, to: square });
        if (moveResult) {
          return; // Move was successful
        }
      }

      // Select new square
      const piece = board.getPiece(square);
      const currentTurn = board.getCurrentPosition().turn;

      if (piece && piece.color === currentTurn) {
        const legalMoves = board.getLegalMoves(square);
        set({ selectedSquare: square, legalMoves });
      } else {
        set({ selectedSquare: null, legalMoves: [] });
      }
    },

    undoMove: () => {
      const { board } = get();
      const undoneMove = board.undoMove();

      if (undoneMove) {
        set({
          gameState: board.getGameState(),
          lastMove: board.moveHistory[board.currentMoveIndex] || null,
          selectedSquare: null,
          legalMoves: [],
        });
      }
    },

    redoMove: () => {
      const { board } = get();
      const redoneMove = board.redoMove();

      if (redoneMove) {
        set({
          gameState: board.getGameState(),
          lastMove: redoneMove,
          selectedSquare: null,
          legalMoves: [],
        });
      }
    },

    goToMove: (moveIndex) => {
      const { board } = get();
      if (board.goToMove(moveIndex)) {
        const gameState = board.getGameState();
        set({
          gameState,
          lastMove: gameState.moves[moveIndex] || null,
          selectedSquare: null,
          legalMoves: [],
        });
      }
    },

    resetGame: () => {
      const { board } = get();
      board.reset();
      set({
        gameState: board.getGameState(),
        lastMove: null,
        selectedSquare: null,
        legalMoves: [],
        playerTimes: {
          white: get().timeControl.initial,
          black: get().timeControl.initial,
        },
        isGamePaused: false,
      });
    },

    // Engine actions
    initializeEngine: async () => {
      try {
        const engine = await engineManager.getEngine();

        // Set up evaluation callback
        engine.onAnalysisUpdate = (evaluation) => {
          set({ currentEvaluation: evaluation });
        };

        set({ engine });
      } catch (error) {
        console.error('Failed to initialize engine:', error);
      }
    },

    startAnalysis: async () => {
      const { engine, board, engineDepth } = get();
      if (!engine) return;

      set({ isAnalyzing: true });

      try {
        await engine.analyzePosition(board.getFEN(), {
          depth: engineDepth,
          multiPV: 3,
        });
      } catch (error) {
        console.error('Analysis failed:', error);
        set({ isAnalyzing: false });
      }
    },

    stopAnalysis: async () => {
      const { engine } = get();
      if (!engine) return;

      try {
        await engine.stopAnalysis();
        set({ isAnalyzing: false });
      } catch (error) {
        console.error('Failed to stop analysis:', error);
      }
    },

    getBestMove: async (depth = 15) => {
      const { engine, board } = get();
      if (!engine) return null;

      try {
        const bestMove = await engine.getBestMove(board.getFEN(), { depth });

        // Convert engine move to ChessMove format
        const chessMove = board.makeMove(bestMove.move);
        if (chessMove) {
          board.undoMove(); // Undo the move, just testing validity
          return { ...chessMove, evaluation: bestMove.evaluation.score };
        }
      } catch (error) {
        console.error('Failed to get best move:', error);
      }

      return null;
    },

    setEngineDepth: (depth) => {
      set({ engineDepth: depth });
    },

    toggleAnalysis: () => {
      const { showAnalysis } = get();
      set({ showAnalysis: !showAnalysis });

      if (!showAnalysis) {
        get().startAnalysis();
      } else {
        get().stopAnalysis();
      }
    },

    // UI actions
    flipBoard: () => {
      const { orientation } = get();
      set({ orientation: orientation === 'w' ? 'b' : 'w' });
    },

    setTheme: (theme) => {
      set({ theme: theme as any });
    },

    setPieceSet: (pieceSet) => {
      set({ pieceSet: pieceSet as any });
    },

    toggleCoordinates: () => {
      const { showCoordinates } = get();
      set({ showCoordinates: !showCoordinates });
    },

    setAnimationDuration: (duration) => {
      set({ animationDuration: duration });
    },

    // Game management
    loadPGN: (pgn) => {
      const { board } = get();
      const success = board.loadPGN(pgn);

      if (success) {
        set({
          gameState: board.getGameState(),
          lastMove: board.moveHistory[board.currentMoveIndex] || null,
          selectedSquare: null,
          legalMoves: [],
        });
      }

      return success;
    },

    loadFEN: (fen) => {
      const { board } = get();
      const success = board.loadFEN(fen);

      if (success) {
        set({
          gameState: board.getGameState(),
          lastMove: null,
          selectedSquare: null,
          legalMoves: [],
        });
      }

      return success;
    },

    exportPGN: () => {
      const { board } = get();
      return board.getPGN();
    },

    startNewGame: (fen) => {
      const newBoard = new ChessBoard(fen);

      set({
        board: newBoard,
        gameState: newBoard.getGameState(),
        lastMove: null,
        selectedSquare: null,
        legalMoves: [],
        playerTimes: {
          white: get().timeControl.initial,
          black: get().timeControl.initial,
        },
        isGamePaused: false,
      });
    },

    // Time management
    setTimeControl: (timeControl) => {
      set({
        timeControl,
        playerTimes: {
          white: timeControl.initial,
          black: timeControl.initial,
        },
      });
    },

    updatePlayerTime: (color, time) => {
      set((state) => ({
        playerTimes: {
          ...state.playerTimes,
          [color]: time,
        },
      }));
    },

    pauseGame: () => {
      set({ isGamePaused: true });
    },

    resumeGame: () => {
      set({ isGamePaused: false });
    },
  }))
);

// Selectors for derived state
export const selectCurrentPosition = (state: GameStore) => state.gameState.position;
export const selectIsWhiteTurn = (state: GameStore) => state.gameState.position.turn === 'w';
export const selectIsGameOver = (state: GameStore) => state.gameState.gameStatus !== 'active';
export const selectCanUndo = (state: GameStore) => state.gameState.currentMoveIndex >= 0;
export const selectCanRedo = (state: GameStore) =>
  state.gameState.currentMoveIndex < state.gameState.moves.length - 1;

// Subscriptions for side effects
useGameStore.subscribe(
  (state) => state.gameState.position,
  (position, previousPosition) => {
    // Auto-analyze when position changes
    const state = useGameStore.getState();
    if (state.showAnalysis && state.engine && !state.isAnalyzing) {
      state.startAnalysis();
    }
  }
);

// Initialize engine on store creation
useGameStore.getState().initializeEngine();