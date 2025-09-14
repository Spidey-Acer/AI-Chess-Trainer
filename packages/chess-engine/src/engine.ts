// Chess engine interface and Stockfish integration
import { Chess, Square } from 'chess.js';

export interface EngineEvaluation {
  score: number; // In centipawns
  mate?: number; // Mate in X moves (positive for winning, negative for losing)
  depth: number;
  nodes: number;
  time: number;
  pv: string[]; // Principal variation (best line)
  multipv?: EngineEvaluation[]; // Multi-PV analysis
}

export interface EngineBestMove {
  move: string;
  ponder?: string;
  evaluation: EngineEvaluation;
}

export interface EngineOptions {
  depth?: number;
  time?: number; // Time in milliseconds
  multiPV?: number;
  threads?: number;
  hash?: number; // Hash table size in MB
}

export class ChessEngine {
  private worker: Worker | null = null;
  private engineReady = false;
  private pendingCommands: Array<{
    command: string;
    resolve: (value: any) => void;
    reject: (error: Error) => void;
  }> = [];

  private currentPosition = '';
  private isAnalyzing = false;

  constructor() {
    this.initializeEngine();
  }

  private async initializeEngine(): Promise<void> {
    try {
      // Use dynamic import to load Stockfish worker
      const StockfishWorker = await import('./stockfish-worker?worker');
      this.worker = new StockfishWorker.default();

      this.worker.onmessage = (event) => {
        this.handleEngineMessage(event.data);
      };

      this.worker.onerror = (error) => {
        console.error('Stockfish worker error:', error);
      };

      // Initialize engine
      await this.sendCommand('uci');
      await this.sendCommand('ucinewgame');
      await this.sendCommand('isready');

      this.engineReady = true;
      console.log('Chess engine initialized successfully');
    } catch (error) {
      console.error('Failed to initialize chess engine:', error);
      throw new Error('Chess engine initialization failed');
    }
  }

  private handleEngineMessage(message: string): void {
    const lines = message.split('\n');

    for (const line of lines) {
      if (line.trim() === '') continue;

      if (line.includes('uciok') || line.includes('readyok')) {
        this.resolvePendingCommand(line);
      } else if (line.startsWith('bestmove')) {
        this.handleBestMove(line);
      } else if (line.startsWith('info')) {
        this.handleInfoLine(line);
      }
    }
  }

  private resolvePendingCommand(response: string): void {
    const pending = this.pendingCommands.shift();
    if (pending) {
      pending.resolve(response);
    }
  }

  private handleBestMove(line: string): void {
    const parts = line.split(' ');
    const move = parts[1];
    const ponder = parts[3]; // Optional ponder move

    // Find the evaluation from the last info line
    const evaluation: EngineEvaluation = {
      score: 0,
      depth: 0,
      nodes: 0,
      time: 0,
      pv: [move],
    };

    this.resolvePendingCommand({ move, ponder, evaluation });
  }

  private handleInfoLine(line: string): void {
    // Parse engine analysis information
    const info = this.parseInfoLine(line);

    // Emit analysis update event
    if (info && this.isAnalyzing) {
      this.onAnalysisUpdate?.(info);
    }
  }

  private parseInfoLine(line: string): EngineEvaluation | null {
    const parts = line.split(' ');
    const evaluation: Partial<EngineEvaluation> = {};

    for (let i = 0; i < parts.length; i++) {
      switch (parts[i]) {
        case 'depth':
          evaluation.depth = parseInt(parts[i + 1]);
          break;
        case 'score':
          if (parts[i + 1] === 'cp') {
            evaluation.score = parseInt(parts[i + 2]);
          } else if (parts[i + 1] === 'mate') {
            evaluation.mate = parseInt(parts[i + 2]);
          }
          break;
        case 'nodes':
          evaluation.nodes = parseInt(parts[i + 1]);
          break;
        case 'time':
          evaluation.time = parseInt(parts[i + 1]);
          break;
        case 'pv':
          evaluation.pv = parts.slice(i + 1);
          break;
      }
    }

    if (evaluation.depth && evaluation.score !== undefined) {
      return evaluation as EngineEvaluation;
    }

    return null;
  }

  private async sendCommand(command: string): Promise<any> {
    if (!this.worker) {
      throw new Error('Engine not initialized');
    }

    return new Promise((resolve, reject) => {
      this.pendingCommands.push({ command, resolve, reject });
      this.worker!.postMessage(command);
    });
  }

  // Public API methods
  async getBestMove(
    fen: string,
    options: EngineOptions = {}
  ): Promise<EngineBestMove> {
    if (!this.engineReady) {
      throw new Error('Engine not ready');
    }

    const { depth = 15, time = 1000, multiPV = 1 } = options;

    await this.setPosition(fen);

    if (multiPV > 1) {
      await this.sendCommand(`setoption name MultiPV value ${multiPV}`);
    }

    const command = time
      ? `go movetime ${time}`
      : `go depth ${depth}`;

    return this.sendCommand(command);
  }

  async analyzePosition(
    fen: string,
    options: EngineOptions = {}
  ): Promise<void> {
    if (!this.engineReady) {
      throw new Error('Engine not ready');
    }

    const { depth = 20, multiPV = 1 } = options;

    this.isAnalyzing = true;
    await this.setPosition(fen);

    if (multiPV > 1) {
      await this.sendCommand(`setoption name MultiPV value ${multiPV}`);
    }

    await this.sendCommand(`go depth ${depth}`);
  }

  async stopAnalysis(): Promise<void> {
    if (this.isAnalyzing) {
      await this.sendCommand('stop');
      this.isAnalyzing = false;
    }
  }

  private async setPosition(fen: string): Promise<void> {
    if (this.currentPosition === fen) {
      return; // Position already set
    }

    await this.sendCommand(`position fen ${fen}`);
    this.currentPosition = fen;
  }

  async evaluatePosition(fen: string, depth = 15): Promise<EngineEvaluation> {
    const bestMove = await this.getBestMove(fen, { depth });
    return bestMove.evaluation;
  }

  // Callback for analysis updates
  onAnalysisUpdate?: (evaluation: EngineEvaluation) => void;

  async destroy(): Promise<void> {
    if (this.worker) {
      await this.sendCommand('quit');
      this.worker.terminate();
      this.worker = null;
    }
    this.engineReady = false;
  }
}

// Utility functions for chess evaluation
export function scoreToString(evaluation: EngineEvaluation): string {
  if (evaluation.mate !== undefined) {
    return evaluation.mate > 0 ? `M${evaluation.mate}` : `M${Math.abs(evaluation.mate)}`;
  }

  const score = evaluation.score / 100; // Convert centipawns to pawns
  return score >= 0 ? `+${score.toFixed(1)}` : score.toFixed(1);
}

export function getPositionAdvantage(evaluation: EngineEvaluation): 'white' | 'black' | 'equal' {
  if (evaluation.mate !== undefined) {
    return evaluation.mate > 0 ? 'white' : 'black';
  }

  if (Math.abs(evaluation.score) < 15) { // Less than 0.15 pawns
    return 'equal';
  }

  return evaluation.score > 0 ? 'white' : 'black';
}

export function getEvaluationBar(evaluation: EngineEvaluation): number {
  if (evaluation.mate !== undefined) {
    return evaluation.mate > 0 ? 100 : 0;
  }

  // Convert centipawns to percentage (roughly)
  const pawns = evaluation.score / 100;
  const clamped = Math.max(-5, Math.min(5, pawns)); // Clamp between -5 and +5 pawns
  return (clamped + 5) * 10; // Convert to 0-100 percentage
}

// Engine manager for multiple instances
export class EngineManager {
  private engines = new Map<string, ChessEngine>();
  private maxEngines = 2; // Limit concurrent engines

  async getEngine(id = 'main'): Promise<ChessEngine> {
    if (this.engines.has(id)) {
      return this.engines.get(id)!;
    }

    if (this.engines.size >= this.maxEngines) {
      // Remove oldest engine
      const oldestId = this.engines.keys().next().value;
      const oldEngine = this.engines.get(oldestId);
      if (oldEngine) {
        await oldEngine.destroy();
        this.engines.delete(oldestId);
      }
    }

    const engine = new ChessEngine();
    this.engines.set(id, engine);
    return engine;
  }

  async destroyEngine(id: string): Promise<void> {
    const engine = this.engines.get(id);
    if (engine) {
      await engine.destroy();
      this.engines.delete(id);
    }
  }

  async destroyAll(): Promise<void> {
    const promises = Array.from(this.engines.values()).map(engine => engine.destroy());
    await Promise.all(promises);
    this.engines.clear();
  }
}

// Global engine manager instance
export const engineManager = new EngineManager();