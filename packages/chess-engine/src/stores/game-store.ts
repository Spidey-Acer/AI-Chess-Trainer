import { create } from "zustand";
import { devtools, persist } from "zustand/middleware";
import { immer } from "zustand/middleware/immer";
import { Square, Color } from "chess.js";
import { ChessBoard, ChessMove, GameState } from "../board";
import { StockfishEngine, EngineAnalysis, getEngine } from "../engine/stockfish-engine";
import { PGNGame, PGNParser } from "../formats/pgn-parser";
import { FENUtils } from "../formats/fen-utils";

export interface GameAnalysis {
  moveAnalysis: MoveAnalysis[];
  positionEvaluations: Record<number, number>;
  accuracy: {
    white: number;
    black: number;
    overall: number;
  };
  timeSpent: Record<number, number>;
  openingName?: string;
  openingECO?: string;
  gamePhase: "opening" | "middlegame" | "endgame";
  keyMoments: KeyMoment[];
}

export interface MoveAnalysis {
  moveIndex: number;
  move: ChessMove;
  evaluation: number;
  bestMove: string;
  bestEvaluation: number;
  accuracy: number;
  classification: "brilliant" | "great" | "good" | "inaccuracy" | "mistake" | "blunder";
  timeSpent: number;
  comment?: string;
}

export interface KeyMoment {
  moveIndex: number;
  type: "brilliant" | "blunder" | "tactical" | "positional" | "endgame";
  description: string;
  evaluation: number;
}

export interface AnalysisSettings {
  depth: number;
  multiPv: number;
  timePerMove: number;
  enableRealTime: boolean;
  showEvaluation: boolean;
  showBestMove: boolean;
}

export interface GameStoreState {
  // Core game state
  board: ChessBoard;
  gameState: GameState;
  isGameActive: boolean;
  currentMoveIndex: number;

  // Analysis state
  engine: StockfishEngine | null;
  isAnalyzing: boolean;
  currentAnalysis: EngineAnalysis | null;
  gameAnalysis: GameAnalysis | null;
  analysisSettings: AnalysisSettings;

  // UI state
  selectedSquare: Square | null;
  highlightedSquares: Square[];
  orientation: Color;
  showCoordinates: boolean;
  showLegalMoves: boolean;
  animationSpeed: number;

  // Training state
  puzzleMode: boolean;
  solutionMoves: string[];
  currentSolutionIndex: number;
  hintsUsed: number;

  // Performance tracking
  moveStartTime: number | null;
  totalThinkingTime: number;
  moveTimes: Record<number, number>;
}

export interface GameStoreActions {
  // Game actions
  makeMove: (move: string | { from: Square; to: Square; promotion?: string }) => ChessMove | null;
  undoMove: () => boolean;
  redoMove: () => boolean;
  goToMove: (index: number) => boolean;
  resetGame: (fen?: string) => void;
  loadPGN: (pgn: string) => boolean;
  loadFEN: (fen: string) => boolean;

  // Analysis actions
  startAnalysis: () => Promise<void>;
  stopAnalysis: () => void;
  analyzeCurrentPosition: () => Promise<EngineAnalysis | null>;
  analyzeGame: () => Promise<GameAnalysis>;
  updateAnalysisSettings: (settings: Partial<AnalysisSettings>) => void;

  // UI actions
  selectSquare: (square: Square | null) => void;
  setHighlights: (squares: Square[]) => void;
  setOrientation: (color: Color) => void;
  updateSettings: (settings: Partial<Omit<GameStoreState, keyof GameStoreActions>>) => void;

  // Training actions
  setPuzzleMode: (enabled: boolean, solution?: string[]) => void;
  checkSolution: () => boolean;
  getHint: () => string | null;
  resetPuzzle: () => void;

  // Performance tracking
  startMoveTimer: () => void;
  endMoveTimer: () => void;
  getAverageMoveTime: () => number;
}

type GameStore = GameStoreState & GameStoreActions;

const initialState: GameStoreState = {
  board: new ChessBoard(),
  gameState: new ChessBoard().getGameState(),
  isGameActive: true,
  currentMoveIndex: -1,

  engine: null,
  isAnalyzing: false,
  currentAnalysis: null,
  gameAnalysis: null,
  analysisSettings: {
    depth: 15,
    multiPv: 1,
    timePerMove: 1000,
    enableRealTime: true,
    showEvaluation: true,
    showBestMove: true,
  },

  selectedSquare: null,
  highlightedSquares: [],
  orientation: "w",
  showCoordinates: true,
  showLegalMoves: true,
  animationSpeed: 250,

  puzzleMode: false,
  solutionMoves: [],
  currentSolutionIndex: 0,
  hintsUsed: 0,

  moveStartTime: null,
  totalThinkingTime: 0,
  moveTimes: {},
};

export const useGameStore = create<GameStore>()(
  devtools(
    persist(
      immer((set, get) => ({
        ...initialState,

        // Game actions
        makeMove: (move) => {
          const state = get();
          const chessMove = state.board.makeMove(move);

          if (chessMove) {
            set((draft) => {
              draft.gameState = draft.board.getGameState();
              draft.currentMoveIndex = draft.gameState.currentMoveIndex;
              draft.selectedSquare = null;
              draft.highlightedSquares = [chessMove.from, chessMove.to];

              // End move timer
              if (draft.moveStartTime) {
                const moveTime = Date.now() - draft.moveStartTime;
                draft.moveTimes[draft.currentMoveIndex] = moveTime;
                draft.totalThinkingTime += moveTime;
                draft.moveStartTime = null;
              }

              // Check for game end
              if (draft.gameState.gameStatus !== "active") {
                draft.isGameActive = false;
              }

              // Puzzle mode checks
              if (draft.puzzleMode && draft.solutionMoves.length > 0) {
                const expectedMove = draft.solutionMoves[draft.currentSolutionIndex];
                if (chessMove.san === expectedMove || chessMove.lan === expectedMove) {
                  draft.currentSolutionIndex++;
                }
              }
            });

            // Start real-time analysis if enabled
            if (state.analysisSettings.enableRealTime && state.engine) {
              get().analyzeCurrentPosition();
            }
          }

          return chessMove;
        },

        undoMove: () => {
          const state = get();
          const move = state.board.undoMove();

          if (move) {
            set((draft) => {
              draft.gameState = draft.board.getGameState();
              draft.currentMoveIndex = draft.gameState.currentMoveIndex;
              draft.selectedSquare = null;
              draft.highlightedSquares = [];
              draft.isGameActive = true;
            });
            return true;
          }
          return false;
        },

        redoMove: () => {
          const state = get();
          const move = state.board.redoMove();

          if (move) {
            set((draft) => {
              draft.gameState = draft.board.getGameState();
              draft.currentMoveIndex = draft.gameState.currentMoveIndex;
              draft.highlightedSquares = [move.from, move.to];
            });
            return true;
          }
          return false;
        },

        goToMove: (index) => {
          const state = get();
          const success = state.board.goToMove(index);

          if (success) {
            set((draft) => {
              draft.gameState = draft.board.getGameState();
              draft.currentMoveIndex = index;

              if (index >= 0 && draft.gameState.moves[index]) {
                const move = draft.gameState.moves[index];
                draft.highlightedSquares = [move.from, move.to];
              } else {
                draft.highlightedSquares = [];
              }
            });
          }
          return success;
        },

        resetGame: (fen) => {
          set((draft) => {
            if (fen) {
              draft.board.loadFEN(fen);
            } else {
              draft.board.reset();
            }

            draft.gameState = draft.board.getGameState();
            draft.currentMoveIndex = -1;
            draft.isGameActive = true;
            draft.selectedSquare = null;
            draft.highlightedSquares = [];
            draft.currentAnalysis = null;
            draft.gameAnalysis = null;
            draft.moveTimes = {};
            draft.totalThinkingTime = 0;
            draft.moveStartTime = null;
          });
        },

        loadPGN: (pgn) => {
          try {
            const game = PGNParser.parseGame(pgn);
            const board = new ChessBoard(game.startFen);

            // Replay moves
            for (const move of game.moves) {
              board.makeMove(move.san);
            }

            set((draft) => {
              draft.board = board;
              draft.gameState = board.getGameState();
              draft.currentMoveIndex = draft.gameState.currentMoveIndex;
              draft.isGameActive = draft.gameState.gameStatus === "active";
              draft.selectedSquare = null;
              draft.highlightedSquares = [];
              draft.currentAnalysis = null;
              draft.gameAnalysis = null;
            });

            return true;
          } catch (error) {
            console.error("Failed to load PGN:", error);
            return false;
          }
        },

        loadFEN: (fen) => {
          const validation = FENUtils.validateFEN(fen);
          if (!validation.valid) {
            console.error("Invalid FEN:", validation.errors);
            return false;
          }

          set((draft) => {
            draft.board = new ChessBoard(fen);
            draft.gameState = draft.board.getGameState();
            draft.currentMoveIndex = -1;
            draft.isGameActive = draft.gameState.gameStatus === "active";
            draft.selectedSquare = null;
            draft.highlightedSquares = [];
            draft.currentAnalysis = null;
            draft.gameAnalysis = null;
          });

          return true;
        },

        // Analysis actions
        startAnalysis: async () => {
          set((draft) => {
            if (!draft.engine) {
              draft.engine = getEngine();
            }
            draft.isAnalyzing = true;
          });

          const state = get();
          if (state.engine) {
            try {
              const analysis = await state.engine.analyzePosition(
                state.board.getFEN(),
                state.analysisSettings,
                (progressAnalysis) => {
                  set((draft) => {
                    draft.currentAnalysis = progressAnalysis;
                  });
                }
              );

              set((draft) => {
                draft.currentAnalysis = analysis;
                draft.isAnalyzing = false;
              });
            } catch (error) {
              console.error("Analysis failed:", error);
              set((draft) => {
                draft.isAnalyzing = false;
              });
            }
          }
        },

        stopAnalysis: () => {
          const state = get();
          if (state.engine) {
            state.engine.stopAnalysis();
          }
          set((draft) => {
            draft.isAnalyzing = false;
          });
        },

        analyzeCurrentPosition: async () => {
          const state = get();
          if (!state.engine || state.isAnalyzing) {
            return null;
          }

          try {
            const analysis = await state.engine.analyzePosition(
              state.board.getFEN(),
              { depth: state.analysisSettings.depth }
            );

            set((draft) => {
              draft.currentAnalysis = analysis;
            });

            return analysis;
          } catch (error) {
            console.error("Position analysis failed:", error);
            return null;
          }
        },

        analyzeGame: async () => {
          const state = get();
          if (!state.engine) {
            throw new Error("Engine not available");
          }

          const moves = state.gameState.moves;
          const moveAnalysis: MoveAnalysis[] = [];
          const positionEvaluations: Record<number, number> = {};

          // Analyze each position
          for (let i = 0; i <= moves.length; i++) {
            state.board.goToMove(i - 1);
            const fen = state.board.getFEN();

            try {
              const analysis = await state.engine.analyzePosition(fen, {
                depth: state.analysisSettings.depth
              });

              positionEvaluations[i] = analysis.score.type === "mate"
                ? (analysis.score.value > 0 ? 10000 : -10000)
                : analysis.score.value;

              if (i > 0) {
                const move = moves[i - 1];
                const moveTime = state.moveTimes[i - 1] || 0;

                // Calculate move accuracy (simplified)
                const currentEval = positionEvaluations[i];
                const previousEval = positionEvaluations[i - 1] || 0;
                const evalDiff = Math.abs(currentEval - previousEval);

                let classification: MoveAnalysis["classification"] = "good";
                let accuracy = 100;

                if (evalDiff > 300) {
                  classification = "blunder";
                  accuracy = 0;
                } else if (evalDiff > 150) {
                  classification = "mistake";
                  accuracy = 25;
                } else if (evalDiff > 75) {
                  classification = "inaccuracy";
                  accuracy = 50;
                } else if (evalDiff < 25) {
                  classification = analysis.bestMove === move.san ? "brilliant" : "great";
                  accuracy = 100;
                }

                moveAnalysis.push({
                  moveIndex: i - 1,
                  move,
                  evaluation: currentEval,
                  bestMove: analysis.bestMove,
                  bestEvaluation: analysis.score.value,
                  accuracy,
                  classification,
                  timeSpent: moveTime,
                });
              }
            } catch (error) {
              console.error(`Failed to analyze position ${i}:`, error);
            }
          }

          // Calculate overall accuracy
          const whiteAccuracy = moveAnalysis
            .filter((_, i) => i % 2 === 0)
            .reduce((sum, m) => sum + m.accuracy, 0) / Math.max(moveAnalysis.filter((_, i) => i % 2 === 0).length, 1);

          const blackAccuracy = moveAnalysis
            .filter((_, i) => i % 2 === 1)
            .reduce((sum, m) => sum + m.accuracy, 0) / Math.max(moveAnalysis.filter((_, i) => i % 2 === 1).length, 1);

          const overallAccuracy = (whiteAccuracy + blackAccuracy) / 2;

          // Identify key moments
          const keyMoments: KeyMoment[] = moveAnalysis
            .filter(m => m.classification === "brilliant" || m.classification === "blunder")
            .map(m => ({
              moveIndex: m.moveIndex,
              type: m.classification === "brilliant" ? "brilliant" : "blunder",
              description: `${m.classification} move: ${m.move.san}`,
              evaluation: m.evaluation,
            }));

          const gameAnalysis: GameAnalysis = {
            moveAnalysis,
            positionEvaluations,
            accuracy: {
              white: whiteAccuracy,
              black: blackAccuracy,
              overall: overallAccuracy,
            },
            timeSpent: state.moveTimes,
            gamePhase: moves.length < 15 ? "opening" : moves.length < 40 ? "middlegame" : "endgame",
            keyMoments,
          };

          set((draft) => {
            draft.gameAnalysis = gameAnalysis;
          });

          return gameAnalysis;
        },

        updateAnalysisSettings: (settings) => {
          set((draft) => {
            Object.assign(draft.analysisSettings, settings);
          });
        },

        // UI actions
        selectSquare: (square) => {
          set((draft) => {
            draft.selectedSquare = square;

            if (square && draft.showLegalMoves) {
              const legalMoves = draft.board.getLegalMovesDetailed(square);
              draft.highlightedSquares = legalMoves.map(move => move.to);
            } else {
              draft.highlightedSquares = [];
            }
          });
        },

        setHighlights: (squares) => {
          set((draft) => {
            draft.highlightedSquares = squares;
          });
        },

        setOrientation: (color) => {
          set((draft) => {
            draft.orientation = color;
          });
        },

        updateSettings: (settings) => {
          set((draft) => {
            Object.assign(draft, settings);
          });
        },

        // Training actions
        setPuzzleMode: (enabled, solution = []) => {
          set((draft) => {
            draft.puzzleMode = enabled;
            draft.solutionMoves = solution;
            draft.currentSolutionIndex = 0;
            draft.hintsUsed = 0;
          });
        },

        checkSolution: () => {
          const state = get();
          if (!state.puzzleMode) return false;

          return state.currentSolutionIndex >= state.solutionMoves.length;
        },

        getHint: () => {
          const state = get();
          if (!state.puzzleMode || state.currentSolutionIndex >= state.solutionMoves.length) {
            return null;
          }

          set((draft) => {
            draft.hintsUsed++;
          });

          return state.solutionMoves[state.currentSolutionIndex];
        },

        resetPuzzle: () => {
          set((draft) => {
            draft.currentSolutionIndex = 0;
            draft.hintsUsed = 0;
          });
        },

        // Performance tracking
        startMoveTimer: () => {
          set((draft) => {
            draft.moveStartTime = Date.now();
          });
        },

        endMoveTimer: () => {
          const state = get();
          if (state.moveStartTime) {
            const moveTime = Date.now() - state.moveStartTime;
            set((draft) => {
              draft.moveTimes[draft.currentMoveIndex + 1] = moveTime;
              draft.totalThinkingTime += moveTime;
              draft.moveStartTime = null;
            });
          }
        },

        getAverageMoveTime: () => {
          const state = get();
          const times = Object.values(state.moveTimes);
          return times.length > 0 ? times.reduce((a, b) => a + b, 0) / times.length : 0;
        },
      })),
      {
        name: "game-store",
        partialize: (state) => ({
          // Only persist UI settings and analysis settings
          orientation: state.orientation,
          showCoordinates: state.showCoordinates,
          showLegalMoves: state.showLegalMoves,
          animationSpeed: state.animationSpeed,
          analysisSettings: state.analysisSettings,
        }),
      }
    ),
    { name: "ChessGameStore" }
  )
);