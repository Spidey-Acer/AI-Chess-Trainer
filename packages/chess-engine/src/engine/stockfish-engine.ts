import { ChessBoard } from "../board";

export interface EngineAnalysis {
  depth: number;
  score: {
    type: "cp" | "mate";
    value: number;
  };
  bestMove: string;
  pv: string[]; // Principal variation
  nodes: number;
  nps: number; // Nodes per second
  time: number; // Analysis time in milliseconds
  multiPv?: EngineVariation[];
}

export interface EngineVariation {
  depth: number;
  score: {
    type: "cp" | "mate";
    value: number;
  };
  pv: string[];
  nodes: number;
  time: number;
}

export interface EngineOptions {
  depth?: number;
  time?: number;
  nodes?: number;
  multiPv?: number;
  threads?: number;
  hash?: number; // Hash table size in MB
}

export interface EngineEvaluation {
  position: string; // FEN
  evaluation: number; // In centipawns from white's perspective
  bestMove: string;
  depth: number;
  mate?: number; // Mate in N moves
  pv: string[];
}

export class StockfishEngine {
  private worker: Worker | null = null;
  private isReady = false;
  private isAnalyzing = false;
  private commandQueue: string[] = [];
  private analysisCallbacks = new Map<number, (analysis: EngineAnalysis) => void>();
  private evaluationCallbacks = new Map<number, (evaluation: EngineEvaluation) => void>();
  private nextCallbackId = 0;
  private currentOptions: EngineOptions = {
    depth: 15,
    multiPv: 1,
    threads: 1,
    hash: 128,
  };

  constructor() {
    this.initWorker();
  }

  private async initWorker(): Promise<void> {
    try {
      // Create worker from the stockfish-worker.ts file
      this.worker = new Worker(
        new URL("../stockfish-worker.ts", import.meta.url),
        { type: "module" }
      );

      this.worker.onmessage = this.handleWorkerMessage.bind(this);
      this.worker.onerror = this.handleWorkerError.bind(this);

      // Wait for engine to be ready
      await this.waitForReady();

      // Configure engine with default options
      await this.configureEngine();

      console.log("Stockfish engine initialized and configured");
    } catch (error) {
      console.error("Failed to initialize Stockfish worker:", error);
    }
  }

  private handleWorkerMessage(event: MessageEvent): void {
    const message = event.data as string;

    if (message === "uciok") {
      this.sendCommand("isready");
    } else if (message === "readyok") {
      this.isReady = true;
      this.processCommandQueue();
    } else if (message.startsWith("info")) {
      this.parseAnalysisInfo(message);
    } else if (message.startsWith("bestmove")) {
      this.parseBestMove(message);
    }
  }

  private handleWorkerError(error: ErrorEvent): void {
    console.error("Stockfish worker error:", error);
  }

  private async waitForReady(): Promise<void> {
    return new Promise((resolve) => {
      const checkReady = () => {
        if (this.isReady) {
          resolve();
        } else {
          setTimeout(checkReady, 100);
        }
      };

      // Start UCI communication
      this.sendCommand("uci");
      checkReady();
    });
  }

  private async configureEngine(): Promise<void> {
    const options = [
      `setoption name Hash value ${this.currentOptions.hash}`,
      `setoption name Threads value ${this.currentOptions.threads}`,
      `setoption name MultiPV value ${this.currentOptions.multiPv}`,
    ];

    for (const option of options) {
      this.sendCommand(option);
    }

    this.sendCommand("isready");
  }

  private sendCommand(command: string): void {
    if (this.worker && this.isReady) {
      this.worker.postMessage(command);
    } else {
      this.commandQueue.push(command);
    }
  }

  private processCommandQueue(): void {
    while (this.commandQueue.length > 0) {
      const command = this.commandQueue.shift();
      if (command && this.worker) {
        this.worker.postMessage(command);
      }
    }
  }

  private parseAnalysisInfo(message: string): void {
    // Parse UCI info messages for analysis updates
    const parts = message.split(" ");
    const info: Partial<EngineAnalysis> = {
      depth: 0,
      score: { type: "cp", value: 0 },
      bestMove: "",
      pv: [],
      nodes: 0,
      nps: 0,
      time: 0,
    };

    for (let i = 0; i < parts.length; i++) {
      switch (parts[i]) {
        case "depth":
          info.depth = parseInt(parts[i + 1]);
          break;
        case "score":
          if (parts[i + 1] === "cp") {
            info.score = { type: "cp", value: parseInt(parts[i + 2]) };
          } else if (parts[i + 1] === "mate") {
            info.score = { type: "mate", value: parseInt(parts[i + 2]) };
          }
          break;
        case "nodes":
          info.nodes = parseInt(parts[i + 1]);
          break;
        case "nps":
          info.nps = parseInt(parts[i + 1]);
          break;
        case "time":
          info.time = parseInt(parts[i + 1]);
          break;
        case "pv":
          info.pv = parts.slice(i + 1);
          break;
      }
    }

    // Emit analysis update if we have meaningful data
    if (info.depth && info.depth > 0 && info.pv && info.pv.length > 0) {
      this.emitAnalysisUpdate(info as EngineAnalysis);
    }
  }

  private parseBestMove(message: string): void {
    const parts = message.split(" ");
    const bestMove = parts[1];

    if (bestMove && bestMove !== "(none)") {
      this.isAnalyzing = false;
      // Emit final analysis result
      this.emitAnalysisComplete(bestMove);
    }
  }

  private emitAnalysisUpdate(analysis: EngineAnalysis): void {
    // Notify all active analysis callbacks
    this.analysisCallbacks.forEach((callback) => {
      callback(analysis);
    });
  }

  private emitAnalysisComplete(bestMove: string): void {
    // Handle analysis completion
    console.log("Analysis complete, best move:", bestMove);
  }

  // Public API methods

  public async analyzePosition(
    fen: string,
    options: EngineOptions = {},
    onProgress?: (analysis: EngineAnalysis) => void
  ): Promise<EngineAnalysis> {
    return new Promise((resolve, reject) => {
      if (!this.isReady) {
        reject(new Error("Engine not ready"));
        return;
      }

      if (this.isAnalyzing) {
        this.stopAnalysis();
      }

      const callbackId = this.nextCallbackId++;
      const mergedOptions = { ...this.currentOptions, ...options };

      // Set up progress callback
      if (onProgress) {
        this.analysisCallbacks.set(callbackId, onProgress);
      }

      // Set up completion callback
      let finalAnalysis: EngineAnalysis | null = null;
      const progressCallback = (analysis: EngineAnalysis) => {
        finalAnalysis = analysis;
        onProgress?.(analysis);

        // Resolve when we reach target depth or time
        if (
          (mergedOptions.depth && analysis.depth >= mergedOptions.depth) ||
          (mergedOptions.time && analysis.time >= mergedOptions.time)
        ) {
          this.analysisCallbacks.delete(callbackId);
          resolve(analysis);
        }
      };

      this.analysisCallbacks.set(callbackId, progressCallback);

      // Start analysis
      this.isAnalyzing = true;
      this.sendCommand(`position fen ${fen}`);

      if (mergedOptions.time) {
        this.sendCommand(`go movetime ${mergedOptions.time}`);
      } else if (mergedOptions.depth) {
        this.sendCommand(`go depth ${mergedOptions.depth}`);
      } else if (mergedOptions.nodes) {
        this.sendCommand(`go nodes ${mergedOptions.nodes}`);
      } else {
        this.sendCommand(`go depth ${mergedOptions.depth || 15}`);
      }

      // Set timeout for analysis
      setTimeout(() => {
        this.analysisCallbacks.delete(callbackId);
        if (finalAnalysis) {
          resolve(finalAnalysis);
        } else {
          reject(new Error("Analysis timeout"));
        }
      }, (mergedOptions.time || 30000) + 5000);
    });
  }

  public async getBestMove(fen: string, depth = 15): Promise<string> {
    const analysis = await this.analyzePosition(fen, { depth });
    return analysis.bestMove;
  }

  public async evaluatePosition(fen: string, depth = 15): Promise<EngineEvaluation> {
    const analysis = await this.analyzePosition(fen, { depth });

    return {
      position: fen,
      evaluation: analysis.score.type === "mate"
        ? (analysis.score.value > 0 ? 10000 : -10000)
        : analysis.score.value,
      bestMove: analysis.bestMove,
      depth: analysis.depth,
      mate: analysis.score.type === "mate" ? analysis.score.value : undefined,
      pv: analysis.pv,
    };
  }

  public stopAnalysis(): void {
    if (this.isAnalyzing) {
      this.sendCommand("stop");
      this.isAnalyzing = false;
      this.analysisCallbacks.clear();
    }
  }

  public setOption(name: string, value: string | number): void {
    this.sendCommand(`setoption name ${name} value ${value}`);
  }

  public updateOptions(options: Partial<EngineOptions>): void {
    this.currentOptions = { ...this.currentOptions, ...options };

    // Apply options that can be changed on the fly
    if (options.hash !== undefined) {
      this.setOption("Hash", options.hash);
    }
    if (options.threads !== undefined) {
      this.setOption("Threads", options.threads);
    }
    if (options.multiPv !== undefined) {
      this.setOption("MultiPV", options.multiPv);
    }
  }

  public isEngineReady(): boolean {
    return this.isReady;
  }

  public isEngineAnalyzing(): boolean {
    return this.isAnalyzing;
  }

  public quit(): void {
    if (this.worker) {
      this.sendCommand("quit");
      this.worker.terminate();
      this.worker = null;
      this.isReady = false;
      this.isAnalyzing = false;
    }
  }
}

// Singleton instance for application-wide use
let engineInstance: StockfishEngine | null = null;

export function getEngine(): StockfishEngine {
  if (!engineInstance) {
    engineInstance = new StockfishEngine();
  }
  return engineInstance;
}

export function createEngine(): StockfishEngine {
  return new StockfishEngine();
}