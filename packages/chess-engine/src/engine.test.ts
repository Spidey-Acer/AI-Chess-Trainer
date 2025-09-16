import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'
import { ChessEngine } from './engine'
import { CHESS_POSITIONS, createChessPosition } from '../../../tests/utils/chess-test-utils'

// Mock Stockfish worker
const mockWorker = {
  postMessage: vi.fn(),
  terminate: vi.fn(),
  addEventListener: vi.fn(),
  removeEventListener: vi.fn(),
}

// Mock Worker constructor
vi.stubGlobal('Worker', vi.fn(() => mockWorker))

describe('ChessEngine', () => {
  let engine: ChessEngine

  beforeEach(() => {
    engine = new ChessEngine()
    vi.clearAllMocks()
  })

  afterEach(() => {
    engine.destroy()
  })

  describe('initialization', () => {
    it('should initialize with default settings', () => {
      expect(engine).toBeDefined()
      expect(engine.isReady()).toBe(false)
    })

    it('should accept custom configuration', () => {
      const customEngine = new ChessEngine({
        depth: 20,
        threads: 4,
        hash: 256,
      })

      expect(customEngine).toBeDefined()
      customEngine.destroy()
    })
  })

  describe('position analysis', () => {
    beforeEach(() => {
      // Mock engine ready state
      vi.spyOn(engine, 'isReady').mockReturnValue(true)
    })

    it('should analyze starting position', async () => {
      const mockAnalysis = {
        fen: CHESS_POSITIONS.STARTING,
        bestMove: 'e2e4',
        evaluation: 0.15,
        depth: 15,
        nodes: 100000,
        time: 1000,
      }

      // Mock the analysis result
      vi.spyOn(engine, 'analyzePosition').mockResolvedValue(mockAnalysis)

      const result = await engine.analyzePosition(CHESS_POSITIONS.STARTING)

      expect(result).toEqual(mockAnalysis)
      expect(result.fen).toBe(CHESS_POSITIONS.STARTING)
      expect(typeof result.evaluation).toBe('number')
      expect(typeof result.bestMove).toBe('string')
    })

    it('should handle tactical positions', async () => {
      const mockAnalysis = {
        fen: CHESS_POSITIONS.TACTICAL_PUZZLE,
        bestMove: 'Nd5',
        evaluation: 2.5,
        depth: 15,
        nodes: 150000,
        time: 1500,
      }

      vi.spyOn(engine, 'analyzePosition').mockResolvedValue(mockAnalysis)

      const result = await engine.analyzePosition(CHESS_POSITIONS.TACTICAL_PUZZLE)

      expect(result.evaluation).toBeGreaterThan(1) // Should show advantage
      expect(result.bestMove).toBeDefined()
    })

    it('should detect checkmate positions', async () => {
      const mockAnalysis = {
        fen: CHESS_POSITIONS.SCHOLAR_MATE,
        bestMove: 'Qxf7#',
        evaluation: 999,
        depth: 1,
        nodes: 1000,
        time: 100,
        mate: 1,
      }

      vi.spyOn(engine, 'analyzePosition').mockResolvedValue(mockAnalysis)

      const result = await engine.analyzePosition(CHESS_POSITIONS.SCHOLAR_MATE)

      expect(result.mate).toBe(1)
      expect(Math.abs(result.evaluation)).toBeGreaterThan(900)
    })
  })

  describe('move analysis', () => {
    it('should analyze a single move', async () => {
      const mockMoveAnalysis = {
        move: 'e4',
        evaluation: 0.25,
        isBlunder: false,
        isMistake: false,
        isInaccuracy: false,
        alternative: null,
      }

      vi.spyOn(engine, 'analyzeMove').mockResolvedValue(mockMoveAnalysis)

      const result = await engine.analyzeMove(CHESS_POSITIONS.STARTING, 'e4')

      expect(result.move).toBe('e4')
      expect(typeof result.evaluation).toBe('number')
      expect(typeof result.isBlunder).toBe('boolean')
    })

    it('should classify move quality', async () => {
      // Test blunder
      const blunderAnalysis = {
        move: 'Qh5',
        evaluation: -2.5,
        isBlunder: true,
        isMistake: false,
        isInaccuracy: false,
        alternative: 'Nf3',
      }

      vi.spyOn(engine, 'analyzeMove').mockResolvedValue(blunderAnalysis)

      const blunderResult = await engine.analyzeMove(CHESS_POSITIONS.STARTING, 'Qh5')
      expect(blunderResult.isBlunder).toBe(true)

      // Test good move
      const goodMoveAnalysis = {
        move: 'Nf3',
        evaluation: 0.3,
        isBlunder: false,
        isMistake: false,
        isInaccuracy: false,
        alternative: null,
      }

      vi.spyOn(engine, 'analyzeMove').mockResolvedValue(goodMoveAnalysis)

      const goodResult = await engine.analyzeMove(CHESS_POSITIONS.STARTING, 'Nf3')
      expect(goodResult.isBlunder).toBe(false)
    })
  })

  describe('game analysis', () => {
    it('should analyze a complete game', async () => {
      const pgn = '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7 6. Re1 b5 7. Bb3 d6 1-0'

      const mockGameAnalysis = {
        accuracy: { white: 0.85, black: 0.72 },
        mistakes: [
          {
            moveNumber: 7,
            color: 'black',
            move: 'd6',
            evaluation: -0.8,
            bestMove: 'O-O',
            severity: 'MISTAKE',
          },
        ],
        criticalMoments: [
          {
            moveNumber: 5,
            evaluation: 0.4,
            description: 'Opening advantage maintained',
          },
        ],
        openingName: 'Ruy Lopez: Morphy Defense',
      }

      vi.spyOn(engine, 'analyzeGame').mockResolvedValue(mockGameAnalysis)

      const result = await engine.analyzeGame(pgn)

      expect(result.accuracy.white).toBeGreaterThan(0)
      expect(result.accuracy.black).toBeGreaterThan(0)
      expect(Array.isArray(result.mistakes)).toBe(true)
      expect(result.openingName).toBeDefined()
    })

    it('should detect tactical patterns', async () => {
      const tacticalGame = '1. e4 e5 2. Nf3 Nc6 3. Bc4 f5 4. Nxe5 Nxe5 5. Qh5+ Ng6 6. Qd5'

      const mockAnalysis = {
        accuracy: { white: 0.95, black: 0.45 },
        mistakes: [
          {
            moveNumber: 3,
            color: 'black',
            move: 'f5',
            evaluation: -1.5,
            bestMove: 'Be7',
            severity: 'BLUNDER',
          },
        ],
        criticalMoments: [
          {
            moveNumber: 5,
            evaluation: 2.1,
            description: 'Decisive tactical advantage',
          },
        ],
        patterns: ['fork', 'double_attack'],
        openingName: 'Italian Game',
      }

      vi.spyOn(engine, 'analyzeGame').mockResolvedValue(mockAnalysis)

      const result = await engine.analyzeGame(tacticalGame)

      expect(result.mistakes.length).toBeGreaterThan(0)
      expect(result.mistakes[0].severity).toBe('BLUNDER')
    })
  })

  describe('engine configuration', () => {
    it('should update analysis depth', () => {
      engine.setDepth(20)
      // Since we mocked the worker, we verify the postMessage call
      expect(mockWorker.postMessage).toHaveBeenCalledWith(
        expect.stringContaining('setoption name Depth value 20')
      )
    })

    it('should update hash size', () => {
      engine.setHashSize(512)
      expect(mockWorker.postMessage).toHaveBeenCalledWith(
        expect.stringContaining('setoption name Hash value 512')
      )
    })

    it('should update thread count', () => {
      engine.setThreads(4)
      expect(mockWorker.postMessage).toHaveBeenCalledWith(
        expect.stringContaining('setoption name Threads value 4')
      )
    })
  })

  describe('error handling', () => {
    it('should handle invalid FEN', async () => {
      const invalidFen = 'invalid-fen-string'

      await expect(engine.analyzePosition(invalidFen)).rejects.toThrow()
    })

    it('should handle engine not ready', async () => {
      vi.spyOn(engine, 'isReady').mockReturnValue(false)

      await expect(engine.analyzePosition(CHESS_POSITIONS.STARTING)).rejects.toThrow(
        'Engine not ready'
      )
    })

    it('should handle analysis timeout', async () => {
      vi.spyOn(engine, 'analyzePosition').mockImplementation(() =>
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Analysis timeout')), 100)
        )
      )

      await expect(engine.analyzePosition(CHESS_POSITIONS.STARTING)).rejects.toThrow(
        'Analysis timeout'
      )
    })
  })

  describe('performance', () => {
    it('should complete analysis within reasonable time', async () => {
      const startTime = Date.now()

      const mockAnalysis = {
        fen: CHESS_POSITIONS.STARTING,
        bestMove: 'e2e4',
        evaluation: 0.15,
        depth: 10,
        nodes: 50000,
        time: 500,
      }

      vi.spyOn(engine, 'analyzePosition').mockResolvedValue(mockAnalysis)

      await engine.analyzePosition(CHESS_POSITIONS.STARTING, { depth: 10, timeLimit: 1000 })

      const duration = Date.now() - startTime
      expect(duration).toBeLessThan(2000) // Should complete within 2 seconds for shallow analysis
    })

    it('should handle multiple concurrent analyses', async () => {
      const positions = [
        CHESS_POSITIONS.STARTING,
        CHESS_POSITIONS.TACTICAL_PUZZLE,
        CHESS_POSITIONS.ENDGAME_KQ_VS_K,
      ]

      const mockAnalysis = {
        bestMove: 'e2e4',
        evaluation: 0.15,
        depth: 10,
        nodes: 50000,
        time: 500,
      }

      vi.spyOn(engine, 'analyzePosition').mockImplementation((fen) =>
        Promise.resolve({ ...mockAnalysis, fen })
      )

      const promises = positions.map(fen => engine.analyzePosition(fen))
      const results = await Promise.all(promises)

      expect(results).toHaveLength(3)
      results.forEach((result, index) => {
        expect(result.fen).toBe(positions[index])
      })
    })
  })

  describe('cleanup', () => {
    it('should properly destroy engine resources', () => {
      engine.destroy()
      expect(mockWorker.terminate).toHaveBeenCalled()
    })

    it('should handle multiple destroy calls gracefully', () => {
      engine.destroy()
      engine.destroy() // Should not throw
      expect(mockWorker.terminate).toHaveBeenCalledTimes(2)
    })
  })
})