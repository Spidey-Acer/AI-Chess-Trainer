import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { ChessEngineService } from '@chessmind/chess-engine';
import * as Haptics from 'expo-haptics';
import { Audio } from 'expo-av';

export interface ChessMove {
  from: string;
  to: string;
  promotion?: string;
  san: string;
  uci: string;
  captured?: string;
  isCheck: boolean;
  isCheckmate: boolean;
  isStalemate: boolean;
  isDraw: boolean;
}

export interface ChessPosition {
  fen: string;
  turn: 'w' | 'b';
  castling: {
    whiteKingside: boolean;
    whiteQueenside: boolean;
    blackKingside: boolean;
    blackQueenside: boolean;
  };
  enPassant?: string;
  halfmove: number;
  fullmove: number;
  inCheck: boolean;
  isCheckmate: boolean;
  isStalemate: boolean;
  isDraw: boolean;
}

export interface ChessGame {
  id: string;
  position: ChessPosition;
  moves: ChessMove[];
  pgn: string;
  status: 'playing' | 'checkmate' | 'stalemate' | 'draw' | 'resigned' | 'timeout';
  result?: '1-0' | '0-1' | '1/2-1/2';
  startTime: Date;
  endTime?: Date;
  timeControl: {
    initial: number; // seconds
    increment: number; // seconds
  };
  players: {
    white: {
      id?: string;
      name: string;
      rating?: number;
      timeRemaining: number;
    };
    black: {
      id?: string;
      name: string;
      rating?: number;
      timeRemaining: number;
    };
  };
}

export interface AnalysisResult {
  score: {
    type: 'cp' | 'mate';
    value: number;
  };
  bestMove?: string;
  pv: string[]; // Principal variation
  depth: number;
  nodes: number;
  nps: number; // Nodes per second
  time: number; // Analysis time in ms
  classification: 'book' | 'best' | 'excellent' | 'good' | 'inaccuracy' | 'mistake' | 'blunder';
}

interface ChessEngineContextValue {
  currentGame: ChessGame | null;
  isAnalyzing: boolean;
  soundEnabled: boolean;
  hapticEnabled: boolean;

  // Game management
  createGame: (config: GameConfig) => Promise<ChessGame>;
  loadGame: (gameId: string) => Promise<void>;
  makeMove: (move: string) => Promise<ChessMove>;
  undoMove: () => Promise<void>;
  resignGame: () => Promise<void>;
  offerDraw: () => Promise<void>;

  // Position analysis
  analyzePosition: (fen?: string, depth?: number) => Promise<AnalysisResult>;
  getHint: () => Promise<string>;
  getLegalMoves: (square?: string) => string[];
  isLegalMove: (move: string) => boolean;

  // Engine management
  setBestMoveCallback: (callback: (move: string) => void) => void;
  setAnalysisCallback: (callback: (analysis: AnalysisResult) => void) => void;

  // Audio/Haptic feedback
  setSoundEnabled: (enabled: boolean) => void;
  setHapticEnabled: (enabled: boolean) => void;
  playMoveSound: (moveType: 'move' | 'capture' | 'check' | 'checkmate' | 'castling') => Promise<void>;
  triggerHaptic: (type: 'light' | 'medium' | 'heavy') => Promise<void>;

  // Utilities
  positionToFen: () => string;
  movesToPgn: () => string;
  validateFen: (fen: string) => boolean;
  getSquareColor: (square: string) => 'light' | 'dark';
  isSquareAttacked: (square: string, by: 'w' | 'b') => boolean;
}

export interface GameConfig {
  mode: 'analysis' | 'practice' | 'play';
  timeControl?: {
    initial: number;
    increment: number;
  };
  opponent?: {
    type: 'human' | 'engine' | 'ai';
    level?: number;
    name?: string;
  };
  startPosition?: string; // FEN
}

const ChessEngineContext = createContext<ChessEngineContextValue | undefined>(undefined);

// Sound files mapping
const SOUND_FILES = {
  move: require('../../assets/sounds/move.wav'),
  capture: require('../../assets/sounds/capture.wav'),
  check: require('../../assets/sounds/check.wav'),
  checkmate: require('../../assets/sounds/checkmate.wav'),
  castling: require('../../assets/sounds/castling.wav'),
} as const;

export function ChessEngineProvider({ children }: { children: React.ReactNode }) {
  const [currentGame, setCurrentGame] = useState<ChessGame | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [soundEnabled, setSoundEnabledState] = useState(true);
  const [hapticEnabled, setHapticEnabledState] = useState(true);
  const [soundObjects, setSoundObjects] = useState<Record<string, Audio.Sound>>({});
  const [engine] = useState(() => new ChessEngineService());

  // Initialize audio
  useEffect(() => {
    const loadSounds = async () => {
      try {
        const sounds: Record<string, Audio.Sound> = {};

        for (const [key, source] of Object.entries(SOUND_FILES)) {
          const { sound } = await Audio.Sound.createAsync(source);
          sounds[key] = sound;
        }

        setSoundObjects(sounds);
      } catch (error) {
        console.warn('Failed to load audio files:', error);
      }
    };

    loadSounds();

    // Cleanup
    return () => {
      Object.values(soundObjects).forEach(sound => {
        sound.unloadAsync().catch(console.warn);
      });
    };
  }, []);

  const createGame = useCallback(async (config: GameConfig): Promise<ChessGame> => {
    try {
      const game: ChessGame = {
        id: `game_${Date.now()}`,
        position: {
          fen: config.startPosition || 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
          turn: 'w',
          castling: {
            whiteKingside: true,
            whiteQueenside: true,
            blackKingside: true,
            blackQueenside: true,
          },
          halfmove: 0,
          fullmove: 1,
          inCheck: false,
          isCheckmate: false,
          isStalemate: false,
          isDraw: false,
        },
        moves: [],
        pgn: '',
        status: 'playing',
        startTime: new Date(),
        timeControl: config.timeControl || { initial: 600, increment: 0 },
        players: {
          white: {
            name: 'Player',
            timeRemaining: config.timeControl?.initial || 600,
          },
          black: {
            name: config.opponent?.name || 'Opponent',
            timeRemaining: config.timeControl?.initial || 600,
          },
        },
      };

      await engine.loadPosition(game.position.fen);
      setCurrentGame(game);
      return game;
    } catch (error) {
      console.error('Failed to create game:', error);
      throw error;
    }
  }, [engine]);

  const loadGame = useCallback(async (gameId: string) => {
    try {
      // In a real implementation, this would load from storage/API
      // For now, we'll create a new game
      await createGame({ mode: 'analysis' });
    } catch (error) {
      console.error('Failed to load game:', error);
      throw error;
    }
  }, [createGame]);

  const makeMove = useCallback(async (move: string): Promise<ChessMove> => {
    if (!currentGame) {
      throw new Error('No active game');
    }

    try {
      const chessMove = await engine.makeMove(move);
      const newPosition = await engine.getPosition();

      const updatedGame: ChessGame = {
        ...currentGame,
        position: {
          fen: newPosition.fen,
          turn: newPosition.turn,
          castling: newPosition.castling,
          enPassant: newPosition.enPassant,
          halfmove: newPosition.halfmove,
          fullmove: newPosition.fullmove,
          inCheck: newPosition.inCheck,
          isCheckmate: newPosition.isCheckmate,
          isStalemate: newPosition.isStalemate,
          isDraw: newPosition.isDraw,
        },
        moves: [...currentGame.moves, chessMove],
        pgn: await engine.getPgn(),
        status: newPosition.isCheckmate ? 'checkmate' :
                newPosition.isStalemate ? 'stalemate' :
                newPosition.isDraw ? 'draw' : 'playing',
        result: newPosition.isCheckmate ?
                (newPosition.turn === 'w' ? '0-1' : '1-0') :
                (newPosition.isStalemate || newPosition.isDraw) ? '1/2-1/2' : undefined,
      };

      setCurrentGame(updatedGame);

      // Play sound feedback
      if (soundEnabled) {
        if (chessMove.isCheckmate) {
          await playMoveSound('checkmate');
        } else if (chessMove.isCheck) {
          await playMoveSound('check');
        } else if (chessMove.captured) {
          await playMoveSound('capture');
        } else if (chessMove.san.includes('O-O')) {
          await playMoveSound('castling');
        } else {
          await playMoveSound('move');
        }
      }

      // Haptic feedback
      if (hapticEnabled) {
        if (chessMove.isCheckmate || chessMove.isCheck) {
          await triggerHaptic('heavy');
        } else if (chessMove.captured) {
          await triggerHaptic('medium');
        } else {
          await triggerHaptic('light');
        }
      }

      return chessMove;
    } catch (error) {
      console.error('Failed to make move:', error);
      throw error;
    }
  }, [currentGame, engine, soundEnabled, hapticEnabled]);

  const undoMove = useCallback(async () => {
    if (!currentGame || currentGame.moves.length === 0) {
      throw new Error('No moves to undo');
    }

    try {
      await engine.undoMove();
      const newPosition = await engine.getPosition();

      const updatedGame: ChessGame = {
        ...currentGame,
        position: {
          fen: newPosition.fen,
          turn: newPosition.turn,
          castling: newPosition.castling,
          enPassant: newPosition.enPassant,
          halfmove: newPosition.halfmove,
          fullmove: newPosition.fullmove,
          inCheck: newPosition.inCheck,
          isCheckmate: newPosition.isCheckmate,
          isStalemate: newPosition.isStalemate,
          isDraw: newPosition.isDraw,
        },
        moves: currentGame.moves.slice(0, -1),
        pgn: await engine.getPgn(),
        status: 'playing',
        result: undefined,
      };

      setCurrentGame(updatedGame);
    } catch (error) {
      console.error('Failed to undo move:', error);
      throw error;
    }
  }, [currentGame, engine]);

  const resignGame = useCallback(async () => {
    if (!currentGame) return;

    const updatedGame: ChessGame = {
      ...currentGame,
      status: 'resigned',
      result: currentGame.position.turn === 'w' ? '0-1' : '1-0',
      endTime: new Date(),
    };

    setCurrentGame(updatedGame);
  }, [currentGame]);

  const offerDraw = useCallback(async () => {
    if (!currentGame) return;

    // In a real implementation, this would send a draw offer
    // For now, we'll just accept it immediately
    const updatedGame: ChessGame = {
      ...currentGame,
      status: 'draw',
      result: '1/2-1/2',
      endTime: new Date(),
    };

    setCurrentGame(updatedGame);
  }, [currentGame]);

  const analyzePosition = useCallback(async (fen?: string, depth = 15): Promise<AnalysisResult> => {
    try {
      setIsAnalyzing(true);
      const positionFen = fen || currentGame?.position.fen;
      if (!positionFen) {
        throw new Error('No position to analyze');
      }

      const analysis = await engine.analyzePosition(positionFen, depth);
      return analysis;
    } catch (error) {
      console.error('Failed to analyze position:', error);
      throw error;
    } finally {
      setIsAnalyzing(false);
    }
  }, [currentGame, engine]);

  const getHint = useCallback(async (): Promise<string> => {
    if (!currentGame) {
      throw new Error('No active game');
    }

    try {
      const analysis = await analyzePosition(currentGame.position.fen, 10);
      return analysis.bestMove || 'No hint available';
    } catch (error) {
      console.error('Failed to get hint:', error);
      throw error;
    }
  }, [currentGame, analyzePosition]);

  const getLegalMoves = useCallback((square?: string): string[] => {
    if (!currentGame) return [];

    try {
      return engine.getLegalMoves(square);
    } catch (error) {
      console.error('Failed to get legal moves:', error);
      return [];
    }
  }, [currentGame, engine]);

  const isLegalMove = useCallback((move: string): boolean => {
    if (!currentGame) return false;

    try {
      return engine.isLegalMove(move);
    } catch (error) {
      console.error('Failed to validate move:', error);
      return false;
    }
  }, [currentGame, engine]);

  const setBestMoveCallback = useCallback((callback: (move: string) => void) => {
    engine.onBestMove(callback);
  }, [engine]);

  const setAnalysisCallback = useCallback((callback: (analysis: AnalysisResult) => void) => {
    engine.onAnalysis(callback);
  }, [engine]);

  const setSoundEnabled = useCallback((enabled: boolean) => {
    setSoundEnabledState(enabled);
  }, []);

  const setHapticEnabled = useCallback((enabled: boolean) => {
    setHapticEnabledState(enabled);
  }, []);

  const playMoveSound = useCallback(async (moveType: keyof typeof SOUND_FILES) => {
    if (!soundEnabled) return;

    try {
      const sound = soundObjects[moveType];
      if (sound) {
        await sound.replayAsync();
      }
    } catch (error) {
      console.warn('Failed to play sound:', error);
    }
  }, [soundEnabled, soundObjects]);

  const triggerHaptic = useCallback(async (type: 'light' | 'medium' | 'heavy') => {
    if (!hapticEnabled) return;

    try {
      switch (type) {
        case 'light':
          await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          break;
        case 'medium':
          await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          break;
        case 'heavy':
          await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
          break;
      }
    } catch (error) {
      console.warn('Failed to trigger haptic feedback:', error);
    }
  }, [hapticEnabled]);

  const positionToFen = useCallback((): string => {
    return currentGame?.position.fen || '';
  }, [currentGame]);

  const movesToPgn = useCallback((): string => {
    return currentGame?.pgn || '';
  }, [currentGame]);

  const validateFen = useCallback((fen: string): boolean => {
    try {
      return engine.validateFen(fen);
    } catch (error) {
      return false;
    }
  }, [engine]);

  const getSquareColor = useCallback((square: string): 'light' | 'dark' => {
    const file = square.charCodeAt(0) - 97; // a=0, b=1, etc.
    const rank = parseInt(square[1]) - 1;
    return (file + rank) % 2 === 0 ? 'dark' : 'light';
  }, []);

  const isSquareAttacked = useCallback((square: string, by: 'w' | 'b'): boolean => {
    if (!currentGame) return false;

    try {
      return engine.isSquareAttacked(square, by);
    } catch (error) {
      console.error('Failed to check square attack:', error);
      return false;
    }
  }, [currentGame, engine]);

  const value: ChessEngineContextValue = {
    currentGame,
    isAnalyzing,
    soundEnabled,
    hapticEnabled,
    createGame,
    loadGame,
    makeMove,
    undoMove,
    resignGame,
    offerDraw,
    analyzePosition,
    getHint,
    getLegalMoves,
    isLegalMove,
    setBestMoveCallback,
    setAnalysisCallback,
    setSoundEnabled,
    setHapticEnabled,
    playMoveSound,
    triggerHaptic,
    positionToFen,
    movesToPgn,
    validateFen,
    getSquareColor,
    isSquareAttacked,
  };

  return (
    <ChessEngineContext.Provider value={value}>
      {children}
    </ChessEngineContext.Provider>
  );
}

export function useChessEngine(): ChessEngineContextValue {
  const context = useContext(ChessEngineContext);
  if (context === undefined) {
    throw new Error('useChessEngine must be used within a ChessEngineProvider');
  }
  return context;
}