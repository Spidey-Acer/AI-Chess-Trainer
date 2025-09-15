'use client';

import React, { useMemo } from 'react';
import { GameState } from '@chessmind/chess-engine';

interface GameAnalysisPanelProps {
  gameState: GameState;
  selectedMove: number | null;
  isAnalyzing: boolean;
}

export function GameAnalysisPanel({ gameState, selectedMove, isAnalyzing }: GameAnalysisPanelProps) {
  // Simulate analysis results based on game state
  const analysisResults = useMemo(() => {
    if (gameState.moves.length === 0) {
      return null;
    }

    // Mock analysis data - in production this would come from your analysis engine
    const mockAnalysis = {
      accuracy: {
        white: Math.floor(85 + Math.random() * 10),
        black: Math.floor(80 + Math.random() * 15),
      },
      centipawnLoss: {
        white: Math.floor(15 + Math.random() * 20),
        black: Math.floor(20 + Math.random() * 25),
      },
      blunders: Math.floor(Math.random() * 3),
      mistakes: Math.floor(1 + Math.random() * 4),
      inaccuracies: Math.floor(2 + Math.random() * 6),
      gamePhases: {
        opening: { moves: Math.min(gameState.moves.length, 12), evaluation: 'Good' },
        middlegame: { moves: Math.max(0, Math.min(gameState.moves.length - 12, 20)), evaluation: 'Excellent' },
        endgame: { moves: Math.max(0, gameState.moves.length - 32), evaluation: 'Poor' },
      },
      keyMoments: [
        { move: 14, type: 'blunder', description: 'Hanging the queen to a tactical shot' },
        { move: 23, type: 'brilliant', description: 'Beautiful sacrifice leading to mate' },
        { move: 35, type: 'mistake', description: 'Missed winning endgame technique' },
      ].filter(moment => moment.move < gameState.moves.length),
    };

    return mockAnalysis;
  }, [gameState.moves.length]);

  if (isAnalyzing) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Analyzing game with Stockfish engine...</p>
          <p className="text-sm text-gray-500 mt-2">This may take a few moments</p>
        </div>
      </div>
    );
  }

  if (!analysisResults) {
    return (
      <div className="text-center py-12">
        <div className="text-4xl mb-4">🔍</div>
        <h3 className="text-lg font-medium text-gray-900 mb-2">No Game Loaded</h3>
        <p className="text-gray-600">Upload a PGN file or load a demo game to start analysis</p>
      </div>
    );
  }

  const getAccuracyColor = (accuracy: number) => {
    if (accuracy >= 90) return 'text-green-600';
    if (accuracy >= 80) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getEvaluationColor = (evaluation: string) => {
    switch (evaluation.toLowerCase()) {
      case 'excellent': return 'text-green-600 bg-green-50';
      case 'good': return 'text-blue-600 bg-blue-50';
      case 'average': return 'text-yellow-600 bg-yellow-50';
      case 'poor': return 'text-red-600 bg-red-50';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  return (
    <div className="space-y-6">
      {/* Overall Game Statistics */}
      <div>
        <h3 className="text-lg font-medium text-gray-900 mb-4">Game Overview</h3>

        <div className="grid grid-cols-2 gap-4 mb-6">
          {/* White Stats */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h4 className="font-medium text-gray-900 mb-3">White Performance</h4>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-600">Accuracy:</span>
                <span className={`font-medium ${getAccuracyColor(analysisResults.accuracy.white)}`}>
                  {analysisResults.accuracy.white}%
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Avg. Centipawn Loss:</span>
                <span className="font-medium">{analysisResults.centipawnLoss.white}</span>
              </div>
            </div>
          </div>

          {/* Black Stats */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h4 className="font-medium text-gray-900 mb-3">Black Performance</h4>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-600">Accuracy:</span>
                <span className={`font-medium ${getAccuracyColor(analysisResults.accuracy.black)}`}>
                  {analysisResults.accuracy.black}%
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Avg. Centipawn Loss:</span>
                <span className="font-medium">{analysisResults.centipawnLoss.black}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Move Quality Summary */}
        <div className="bg-gray-50 rounded-lg p-4">
          <h4 className="font-medium text-gray-900 mb-3">Move Quality</h4>
          <div className="flex justify-between items-center">
            <div className="text-center">
              <div className="text-2xl font-bold text-red-600">{analysisResults.blunders}</div>
              <div className="text-sm text-gray-600">Blunders</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600">{analysisResults.mistakes}</div>
              <div className="text-sm text-gray-600">Mistakes</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-yellow-600">{analysisResults.inaccuracies}</div>
              <div className="text-sm text-gray-600">Inaccuracies</div>
            </div>
          </div>
        </div>
      </div>

      {/* Game Phases Analysis */}
      <div>
        <h3 className="text-lg font-medium text-gray-900 mb-4">Game Phases</h3>
        <div className="space-y-3">
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <div>
              <span className="font-medium">Opening</span>
              <span className="text-gray-600 ml-2">({analysisResults.gamePhases.opening.moves} moves)</span>
            </div>
            <span className={`px-2 py-1 rounded-md text-sm font-medium ${getEvaluationColor(analysisResults.gamePhases.opening.evaluation)}`}>
              {analysisResults.gamePhases.opening.evaluation}
            </span>
          </div>

          {analysisResults.gamePhases.middlegame.moves > 0 && (
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div>
                <span className="font-medium">Middlegame</span>
                <span className="text-gray-600 ml-2">({analysisResults.gamePhases.middlegame.moves} moves)</span>
              </div>
              <span className={`px-2 py-1 rounded-md text-sm font-medium ${getEvaluationColor(analysisResults.gamePhases.middlegame.evaluation)}`}>
                {analysisResults.gamePhases.middlegame.evaluation}
              </span>
            </div>
          )}

          {analysisResults.gamePhases.endgame.moves > 0 && (
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div>
                <span className="font-medium">Endgame</span>
                <span className="text-gray-600 ml-2">({analysisResults.gamePhases.endgame.moves} moves)</span>
              </div>
              <span className={`px-2 py-1 rounded-md text-sm font-medium ${getEvaluationColor(analysisResults.gamePhases.endgame.evaluation)}`}>
                {analysisResults.gamePhases.endgame.evaluation}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Key Moments */}
      {analysisResults.keyMoments.length > 0 && (
        <div>
          <h3 className="text-lg font-medium text-gray-900 mb-4">Key Moments</h3>
          <div className="space-y-3">
            {analysisResults.keyMoments.map((moment, index) => {
              const getTypeColor = (type: string) => {
                switch (type) {
                  case 'blunder': return 'bg-red-50 text-red-700 border-red-200';
                  case 'mistake': return 'bg-orange-50 text-orange-700 border-orange-200';
                  case 'brilliant': return 'bg-green-50 text-green-700 border-green-200';
                  default: return 'bg-gray-50 text-gray-700 border-gray-200';
                }
              };

              const getTypeIcon = (type: string) => {
                switch (type) {
                  case 'blunder': return '💥';
                  case 'mistake': return '⚠️';
                  case 'brilliant': return '✨';
                  default: return '📝';
                }
              };

              return (
                <div key={index} className={`border rounded-lg p-3 ${getTypeColor(moment.type)}`}>
                  <div className="flex items-start space-x-3">
                    <span className="text-lg">{getTypeIcon(moment.type)}</span>
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-1">
                        <span className="font-medium">Move {moment.move}</span>
                        <span className="text-sm capitalize bg-white px-2 py-1 rounded">
                          {moment.type}
                        </span>
                      </div>
                      <p className="text-sm">{moment.description}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Selected Move Analysis */}
      {selectedMove !== null && (
        <div>
          <h3 className="text-lg font-medium text-gray-900 mb-4">Move {selectedMove + 1} Analysis</h3>
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-center space-x-2 mb-2">
              <span className="font-medium">
                {gameState.moves[selectedMove]?.san || 'Invalid move'}
              </span>
              <span className="text-sm text-blue-600 bg-blue-100 px-2 py-1 rounded">
                {selectedMove % 2 === 0 ? 'White' : 'Black'} to move
              </span>
            </div>
            <p className="text-sm text-gray-700">
              This move maintains the position with good central control.
              Consider alternative plans involving pawn breaks or piece repositioning.
            </p>
            <div className="mt-3 text-sm">
              <span className="text-gray-600">Engine evaluation:</span>
              <span className="font-medium ml-2">+0.25 (slightly better for White)</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}