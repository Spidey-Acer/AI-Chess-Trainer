'use client';

import React from 'react';
import { ChessBoard, PositionEvaluation } from '@chessmind/ui';
import { useGameStore } from '@chessmind/chess-engine';

export default function ChessPage() {
  const {
    gameState,
    flipBoard,
    resetGame,
    undoMove,
    redoMove,
    exportPGN,
    loadFEN,
    toggleAnalysis,
    showAnalysis,
  } = useGameStore();

  const handleExportPGN = () => {
    const pgn = exportPGN();
    const blob = new Blob([pgn], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'game.pgn';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleLoadPosition = () => {
    // Load a famous position: Kasparov vs Deep Blue, 1997
    const fen = 'r2qkb1r/pb1n1ppp/1p2pn2/3p4/2PP4/1QN1PN2/PP3PPP/R1B1K2R b KQkq - 0 9';
    loadFEN(fen);
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Chess Board Demo
          </h1>
          <p className="text-gray-600">
            Session 4: Chess Board Implementation - Interactive chess board with engine analysis
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Chess Board */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow-sm border p-6">
              <div className="flex justify-center">
                <ChessBoard
                  width={480}
                  height={480}
                  showCoordinates={true}
                  showLastMove={true}
                />
              </div>

              {/* Game Controls */}
              <div className="mt-6 flex flex-wrap gap-2 justify-center">
                <button
                  onClick={resetGame}
                  className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
                >
                  New Game
                </button>
                <button
                  onClick={undoMove}
                  className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700 transition-colors"
                  disabled={gameState.currentMoveIndex < 0}
                >
                  Undo
                </button>
                <button
                  onClick={redoMove}
                  className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700 transition-colors"
                  disabled={gameState.currentMoveIndex >= gameState.moves.length - 1}
                >
                  Redo
                </button>
                <button
                  onClick={flipBoard}
                  className="px-4 py-2 bg-purple-600 text-white rounded hover:bg-purple-700 transition-colors"
                >
                  Flip Board
                </button>
                <button
                  onClick={handleLoadPosition}
                  className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 transition-colors"
                >
                  Load Position
                </button>
                <button
                  onClick={handleExportPGN}
                  className="px-4 py-2 bg-orange-600 text-white rounded hover:bg-orange-700 transition-colors"
                >
                  Export PGN
                </button>
              </div>

              {/* Game Status */}
              <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-600">Status:</span>
                    <span className="ml-2 font-medium capitalize">
                      {gameState.gameStatus.replace('_', ' ')}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-600">Turn:</span>
                    <span className="ml-2 font-medium">
                      {gameState.position.turn === 'w' ? 'White' : 'Black'}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-600">Moves:</span>
                    <span className="ml-2 font-medium">
                      {gameState.moves.length}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-600">Half-moves:</span>
                    <span className="ml-2 font-medium">
                      {gameState.position.halfmove}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Analysis Panel */}
          <div className="space-y-6">
            <PositionEvaluation
              showDetails={true}
              orientation="vertical"
            />

            {/* Move History */}
            <div className="bg-white rounded-lg shadow-sm border">
              <div className="p-3 border-b bg-gray-50 rounded-t-lg">
                <h3 className="font-medium text-gray-900">Move History</h3>
              </div>
              <div className="p-3">
                <div className="max-h-64 overflow-y-auto">
                  {gameState.moves.length === 0 ? (
                    <p className="text-gray-500 text-sm italic">No moves yet</p>
                  ) : (
                    <div className="space-y-1">
                      {gameState.moves.map((move, index) => (
                        <div
                          key={index}
                          className={`flex items-center justify-between px-2 py-1 rounded text-sm ${
                            index === gameState.currentMoveIndex
                              ? 'bg-blue-100 text-blue-900'
                              : 'hover:bg-gray-50'
                          }`}
                        >
                          <span>
                            {Math.floor(index / 2) + 1}
                            {index % 2 === 0 ? '.' : '...'} {move.san}
                          </span>
                          {move.flags.includes('c') && (
                            <span className="text-red-600 text-xs">×</span>
                          )}
                          {move.flags.includes('+') && (
                            <span className="text-orange-600 text-xs">+</span>
                          )}
                          {move.flags.includes('#') && (
                            <span className="text-red-600 text-xs">#</span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Session Info */}
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <h3 className="font-medium text-green-800 mb-2">
                ✅ Session 4 Complete
              </h3>
              <ul className="text-green-700 text-sm space-y-1">
                <li>• Interactive chess board with drag & drop</li>
                <li>• Real-time Stockfish engine analysis</li>
                <li>• Move validation and legal move highlighting</li>
                <li>• PGN import/export functionality</li>
                <li>• Opening book integration</li>
                <li>• Position evaluation display</li>
                <li>• Game state management with Zustand</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}