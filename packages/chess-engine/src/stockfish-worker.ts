// Stockfish WebAssembly worker
import { Stockfish } from 'stockfish';

declare const self: DedicatedWorkerGlobalScope;

let stockfish: any = null;

// Initialize Stockfish WASM
async function initStockfish() {
  try {
    // Use dynamic import to load Stockfish WASM
    const StockfishModule = await import('stockfish.wasm');

    stockfish = await StockfishModule.default();

    // Set up message handling
    stockfish.addMessageListener((message: string) => {
      self.postMessage(message);
    });

    console.log('Stockfish WASM initialized in worker');
  } catch (error) {
    console.error('Failed to initialize Stockfish WASM:', error);

    // Fallback to JavaScript version
    try {
      const StockfishJS = await import('stockfish');
      stockfish = StockfishJS.default();

      stockfish.addMessageListener((message: string) => {
        self.postMessage(message);
      });

      console.log('Stockfish JS initialized in worker as fallback');
    } catch (jsError) {
      console.error('Failed to initialize Stockfish JS fallback:', jsError);
      self.postMessage('error: Failed to initialize chess engine');
    }
  }
}

// Handle messages from main thread
self.onmessage = (event: MessageEvent) => {
  const command = event.data;

  if (!stockfish) {
    // Queue the command if engine not ready
    initStockfish().then(() => {
      if (stockfish) {
        stockfish.postMessage(command);
      }
    });
  } else {
    stockfish.postMessage(command);
  }
};

// Initialize on worker startup
initStockfish();