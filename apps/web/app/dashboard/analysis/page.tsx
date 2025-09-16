'use client';

import React, { useState } from 'react';
import { PositionEvaluation } from './components/position-evaluation';
import { EvaluationGraph } from './components/evaluation-graph';

interface GameMove {
  moveNumber: number;
  move: string;
  fen: string;
  evaluation?: number;
  mate?: number;
  bestMove?: string;
  comment?: string;
}

export default function AnalysisPage() {
  const [currentMoveIndex, setCurrentMoveIndex] = useState(0);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [selectedTab, setSelectedTab] = useState<'position' | 'graph' | 'moves' | 'annotations'>('position');

  // Mock game data
  const gameData: GameMove[] = [
    { moveNumber: 0, move: 'Starting Position', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', evaluation: 0.15 },
    { moveNumber: 1, move: 'e4', fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1', evaluation: 0.20 },
    { moveNumber: 2, move: 'e5', fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq e6 0 2', evaluation: 0.15 },
    { moveNumber: 3, move: 'Nf3', fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2', evaluation: 0.25 },
    { moveNumber: 4, move: 'Nc6', fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3', evaluation: 0.20 },
    { moveNumber: 5, move: 'Bb5', fen: 'r1bqkbnr/pppp1ppp/2n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3', evaluation: 0.30 },
    { moveNumber: 6, move: 'a6', fen: 'r1bqkbnr/1ppp1ppp/p1n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 4', evaluation: 0.25 },
    { moveNumber: 7, move: 'Ba4', fen: 'r1bqkbnr/1ppp1ppp/p1n5/4p3/B3P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 1 4', evaluation: 0.35 },
    { moveNumber: 8, move: 'Nf6', fen: 'r1bqkb1r/1ppp1ppp/p1n2n2/4p3/B3P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 2 5', evaluation: 0.20 },
    { moveNumber: 9, move: 'O-O', fen: 'r1bqkb1r/1ppp1ppp/p1n2n2/4p3/B3P3/5N2/PPPP1PPP/RNBQ1RK1 b kq - 3 5', evaluation: 0.25 },
  ];

  const evaluationPoints = gameData.map(move => ({
    moveNumber: move.moveNumber,
    evaluation: move.evaluation || 0,
    mate: move.mate,
    move: move.move,
    fen: move.fen,
  }));

  const tabs = [
    { id: 'position', label: 'Position Analysis', icon: '⚡' },
    { id: 'graph', label: 'Evaluation Graph', icon: '📈' },
    { id: 'moves', label: 'Move List', icon: '📝' },
    { id: 'annotations', label: 'Annotations', icon: '💭' },
  ];

  const handleMoveSelect = (moveIndex: number) => {
    setCurrentMoveIndex(moveIndex);
  };

  const toggleAnalysis = () => {
    setIsAnalyzing(!isAnalyzing);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Game Analysis</h1>
              <p className="text-gray-600">Deep position analysis with real-time evaluation</p>
            </div>
            <div className="flex items-center space-x-3">
              <button
                onClick={toggleAnalysis}
                className={`px-4 py-2 rounded-md transition-colors ${
                  isAnalyzing
                    ? 'bg-red-600 text-white hover:bg-red-700'
                    : 'bg-green-600 text-white hover:bg-green-700'
                }`}
              >
                {isAnalyzing ? '⏹️ Stop Analysis' : '▶️ Start Analysis'}
              </button>
              <button className="px-4 py-2 text-blue-600 border border-blue-600 rounded-md hover:bg-blue-50 transition-colors">
                📁 Load Game
              </button>
              <button className="px-4 py-2 text-purple-600 border border-purple-600 rounded-md hover:bg-purple-50 transition-colors">
                💾 Save Analysis
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Game Info */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center">
              <p className="text-sm text-gray-600">Current Move</p>
              <p className="text-lg font-semibold text-gray-900">
                {gameData[currentMoveIndex]?.move || 'N/A'}
              </p>
            </div>
            <div className="text-center">
              <p className="text-sm text-gray-600">Move Number</p>
              <p className="text-lg font-semibold text-blue-600">
                {Math.floor((gameData[currentMoveIndex]?.moveNumber || 0) / 2) + 1}
              </p>
            </div>
            <div className="text-center">
              <p className="text-sm text-gray-600">Evaluation</p>
              <p className={`text-lg font-semibold ${
                (gameData[currentMoveIndex]?.evaluation || 0) > 0 ? 'text-green-600' :
                (gameData[currentMoveIndex]?.evaluation || 0) < 0 ? 'text-red-600' : 'text-gray-600'
              }`}>
                {gameData[currentMoveIndex]?.evaluation
                  ? (gameData[currentMoveIndex].evaluation! > 0
                      ? `+${gameData[currentMoveIndex].evaluation!.toFixed(2)}`
                      : gameData[currentMoveIndex].evaluation!.toFixed(2))
                  : '0.00'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex space-x-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setSelectedTab(tab.id as any)}
                className={`flex items-center space-x-2 px-4 py-3 border-b-2 font-medium text-sm transition-colors ${
                  selectedTab === tab.id
                    ? 'text-blue-600 border-blue-500 bg-blue-50'
                    : 'text-gray-500 border-transparent hover:text-gray-700 hover:bg-gray-50'
                }`}
              >
                <span>{tab.icon}</span>
                <span>{tab.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2">
            {selectedTab === 'position' && (
              <div className="space-y-6">
                {/* Chess Board Placeholder */}
                <div className="bg-white rounded-lg shadow-sm border p-8">
                  <div className="aspect-square bg-amber-100 rounded-lg flex items-center justify-center border-2 border-amber-200">
                    <div className="text-center">
                      <div className="text-6xl mb-4">♟️</div>
                      <p className="text-lg font-medium text-amber-800">Interactive Chess Board</p>
                      <p className="text-amber-600">
                        FEN: {gameData[currentMoveIndex]?.fen.slice(0, 30)}...
                      </p>
                      <div className="mt-4 flex justify-center space-x-2">
                        <button
                          onClick={() => setCurrentMoveIndex(Math.max(0, currentMoveIndex - 1))}
                          disabled={currentMoveIndex === 0}
                          className="px-3 py-1 bg-amber-200 text-amber-800 rounded hover:bg-amber-300 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          ⬅️ Previous
                        </button>
                        <button
                          onClick={() => setCurrentMoveIndex(Math.min(gameData.length - 1, currentMoveIndex + 1))}
                          disabled={currentMoveIndex === gameData.length - 1}
                          className="px-3 py-1 bg-amber-200 text-amber-800 rounded hover:bg-amber-300 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          Next ➡️
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {selectedTab === 'graph' && (
              <EvaluationGraph
                evaluations={evaluationPoints}
                currentMoveIndex={currentMoveIndex}
                onMoveSelect={handleMoveSelect}
                height={300}
              />
            )}

            {selectedTab === 'moves' && (
              <div className="bg-white rounded-lg shadow-sm border">
                <div className="p-4 border-b">
                  <h3 className="text-lg font-semibold text-gray-900">Move History</h3>
                </div>
                <div className="p-4">
                  <div className="grid grid-cols-1 gap-2 max-h-96 overflow-y-auto">
                    {gameData.map((move, index) => (
                      <div
                        key={index}
                        className={`flex items-center justify-between p-3 rounded-lg cursor-pointer transition-colors ${
                          currentMoveIndex === index
                            ? 'bg-blue-100 border border-blue-300'
                            : 'bg-gray-50 hover:bg-gray-100'
                        }`}
                        onClick={() => setCurrentMoveIndex(index)}
                      >
                        <div className="flex items-center space-x-3">
                          <span className="text-sm font-medium text-gray-600 w-8">
                            {index === 0 ? '—' : Math.floor(move.moveNumber / 2) + 1}
                          </span>
                          <span className="font-medium text-gray-900">{move.move}</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          {move.evaluation !== undefined && (
                            <span className={`text-sm font-medium ${
                              move.evaluation > 0 ? 'text-green-600' :
                              move.evaluation < 0 ? 'text-red-600' : 'text-gray-600'
                            }`}>
                              {move.evaluation > 0 ? `+${move.evaluation.toFixed(2)}` : move.evaluation.toFixed(2)}
                            </span>
                          )}
                          {move.bestMove && (
                            <span className="text-xs text-blue-600 bg-blue-100 px-2 py-1 rounded">
                              {move.bestMove}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {selectedTab === 'annotations' && (
              <div className="bg-white rounded-lg shadow-sm border">
                <div className="p-4 border-b">
                  <h3 className="text-lg font-semibold text-gray-900">Move Annotations</h3>
                </div>
                <div className="p-4">
                  <div className="space-y-4">
                    <div className="flex items-start space-x-3">
                      <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-medium text-sm">
                        {Math.floor((gameData[currentMoveIndex]?.moveNumber || 0) / 2) + 1}
                      </div>
                      <div className="flex-1">
                        <h4 className="font-medium text-gray-900 mb-2">
                          {gameData[currentMoveIndex]?.move}
                        </h4>
                        <textarea
                          placeholder="Add your analysis and notes for this move..."
                          className="w-full h-32 border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                          defaultValue={gameData[currentMoveIndex]?.comment || ''}
                        />
                        <div className="mt-2 flex space-x-2">
                          <button className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700">
                            💾 Save Note
                          </button>
                          <button className="px-3 py-1 text-sm text-blue-600 border border-blue-600 rounded hover:bg-blue-50">
                            🤖 AI Analysis
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            <PositionEvaluation
              position={gameData[currentMoveIndex]?.fen || ''}
              isAnalyzing={isAnalyzing}
              onMoveSelect={(move) => console.log('Selected move:', move)}
              showMultiPV={true}
              engineDepth={20}
            />

            {/* Quick Navigation */}
            <div className="bg-white rounded-lg shadow-sm border p-4">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Navigation</h3>
              <div className="space-y-2">
                <button
                  onClick={() => setCurrentMoveIndex(0)}
                  className="w-full px-3 py-2 text-left text-sm bg-gray-100 hover:bg-gray-200 rounded transition-colors"
                >
                  ⏮️ Start of Game
                </button>
                <button
                  onClick={() => setCurrentMoveIndex(gameData.length - 1)}
                  className="w-full px-3 py-2 text-left text-sm bg-gray-100 hover:bg-gray-200 rounded transition-colors"
                >
                  ⏭️ End of Game
                </button>
                <button className="w-full px-3 py-2 text-left text-sm bg-yellow-100 hover:bg-yellow-200 text-yellow-800 rounded transition-colors">
                  ⚠️ Find Blunders
                </button>
                <button className="w-full px-3 py-2 text-left text-sm bg-green-100 hover:bg-green-200 text-green-800 rounded transition-colors">
                  💡 Best Moves
                </button>
              </div>
            </div>

            {/* Analysis Statistics */}
            <div className="bg-white rounded-lg shadow-sm border p-4">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Analysis Stats</h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Total Moves:</span>
                  <span className="text-sm font-medium">{gameData.length - 1}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Analyzed:</span>
                  <span className="text-sm font-medium text-green-600">
                    {gameData.filter(m => m.evaluation !== undefined).length}/{gameData.length}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Avg Evaluation:</span>
                  <span className="text-sm font-medium">
                    {(gameData.reduce((acc, move) => acc + (move.evaluation || 0), 0) / gameData.length).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Engine:</span>
                  <span className="text-sm font-medium">Stockfish 16</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}