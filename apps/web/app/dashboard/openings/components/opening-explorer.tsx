'use client';

import React, { useState } from 'react';

interface OpeningMove {
  move: string;
  san: string;
  frequency: number;
  winRate: number;
  drawRate: number;
  lossRate: number;
  games: number;
  avgRating: number;
  evaluation?: number;
}

interface OpeningExplorerProps {
  onOpeningSelect?: (opening: string) => void;
  selectedOpening?: string | null;
}

export function OpeningExplorer({ onOpeningSelect, selectedOpening }: OpeningExplorerProps) {
  const [currentPosition, setCurrentPosition] = useState('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
  const [moveHistory, setMoveHistory] = useState<string[]>([]);
  const [selectedDatabase, setSelectedDatabase] = useState<'master' | 'lichess' | 'player'>('master');
  const [ratingRange, setRatingRange] = useState({ min: 2000, max: 3000 });
  const [timeControl, setTimeControl] = useState<'all' | 'blitz' | 'rapid' | 'classical'>('all');

  // Mock opening moves data
  const openingMoves: OpeningMove[] = [
    {
      move: 'e2e4',
      san: 'e4',
      frequency: 35.2,
      winRate: 54.1,
      drawRate: 31.8,
      lossRate: 14.1,
      games: 2456789,
      avgRating: 2285,
      evaluation: 0.2,
    },
    {
      move: 'd2d4',
      san: 'd4',
      frequency: 31.7,
      winRate: 53.8,
      drawRate: 32.9,
      lossRate: 13.3,
      games: 2213456,
      avgRating: 2292,
      evaluation: 0.15,
    },
    {
      move: 'g1f3',
      san: 'Nf3',
      frequency: 16.4,
      winRate: 52.3,
      drawRate: 33.2,
      lossRate: 14.5,
      games: 1145678,
      avgRating: 2278,
      evaluation: 0.18,
    },
    {
      move: 'c2c4',
      san: 'c4',
      frequency: 8.9,
      winRate: 54.7,
      drawRate: 30.1,
      lossRate: 15.2,
      games: 621234,
      avgRating: 2305,
      evaluation: 0.22,
    },
    {
      move: 'b1c3',
      san: 'Nc3',
      frequency: 3.2,
      winRate: 51.8,
      drawRate: 34.5,
      lossRate: 13.7,
      games: 223456,
      avgRating: 2267,
      evaluation: 0.1,
    },
    {
      move: 'f2f4',
      san: 'f4',
      frequency: 1.8,
      winRate: 49.2,
      drawRate: 28.9,
      lossRate: 21.9,
      games: 125678,
      avgRating: 2156,
      evaluation: -0.05,
    },
  ];

  const formatPercentage = (value: number) => `${value.toFixed(1)}%`;
  const formatNumber = (value: number) => value.toLocaleString();

  const getWinRateColor = (winRate: number) => {
    if (winRate >= 55) return 'text-green-600';
    if (winRate >= 50) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getEvaluationColor = (eval?: number) => {
    if (!eval) return 'text-gray-600';
    if (eval > 0.3) return 'text-green-600';
    if (eval > 0.1) return 'text-green-500';
    if (eval > -0.1) return 'text-gray-600';
    if (eval > -0.3) return 'text-red-500';
    return 'text-red-600';
  };

  const handleMoveClick = (move: OpeningMove) => {
    setMoveHistory([...moveHistory, move.san]);
    onOpeningSelect?.(move.san);
  };

  const resetPosition = () => {
    setCurrentPosition('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
    setMoveHistory([]);
  };

  const undoMove = () => {
    if (moveHistory.length > 0) {
      setMoveHistory(moveHistory.slice(0, -1));
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Chess Board */}
      <div className="lg:col-span-2">
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-gray-900">Position Explorer</h3>
            <div className="flex items-center space-x-2">
              <button
                onClick={undoMove}
                disabled={moveHistory.length === 0}
                className="px-3 py-1 text-sm text-gray-600 border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                ↶ Undo
              </button>
              <button
                onClick={resetPosition}
                className="px-3 py-1 text-sm text-gray-600 border border-gray-300 rounded hover:bg-gray-50"
              >
                🔄 Reset
              </button>
            </div>
          </div>

          {/* Chess Board Placeholder */}
          <div className="aspect-square bg-amber-100 rounded-lg flex items-center justify-center border-2 border-amber-200 mb-6">
            <div className="text-center">
              <div className="text-6xl mb-4">♟️</div>
              <p className="text-lg font-medium text-amber-800">Interactive Chess Board</p>
              <p className="text-amber-600 text-sm mb-4">
                FEN: {currentPosition.slice(0, 30)}...
              </p>
              {moveHistory.length > 0 && (
                <div className="flex flex-wrap justify-center gap-1 mt-4">
                  {moveHistory.map((move, index) => (
                    <span
                      key={index}
                      className="px-2 py-1 bg-amber-200 text-amber-800 rounded text-sm"
                    >
                      {Math.floor(index / 2) + 1}{index % 2 === 0 ? '.' : '...'} {move}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Position Information */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center p-4 bg-blue-50 rounded-lg">
              <div className="text-2xl font-bold text-blue-600">
                {openingMoves.reduce((total, move) => total + move.games, 0).toLocaleString()}
              </div>
              <div className="text-sm text-gray-600">Total Games</div>
            </div>
            <div className="text-center p-4 bg-green-50 rounded-lg">
              <div className="text-2xl font-bold text-green-600">
                {((openingMoves.reduce((total, move) => total + (move.winRate * move.games), 0) /
                   openingMoves.reduce((total, move) => total + move.games, 0)) || 0).toFixed(1)}%
              </div>
              <div className="text-sm text-gray-600">Avg Win Rate</div>
            </div>
            <div className="text-center p-4 bg-purple-50 rounded-lg">
              <div className="text-2xl font-bold text-purple-600">
                {Math.round(openingMoves.reduce((total, move) => total + (move.avgRating * move.games), 0) /
                           openingMoves.reduce((total, move) => total + move.games, 0)) || 0}
              </div>
              <div className="text-sm text-gray-600">Avg Rating</div>
            </div>
          </div>
        </div>
      </div>

      {/* Move List and Filters */}
      <div className="space-y-6">
        {/* Filters */}
        <div className="bg-white rounded-lg shadow-sm border p-4">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Filters</h3>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Database</label>
              <select
                value={selectedDatabase}
                onChange={(e) => setSelectedDatabase(e.target.value as any)}
                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-1 focus:ring-blue-500"
              >
                <option value="master">Master Games</option>
                <option value="lichess">Lichess Database</option>
                <option value="player">Player Games</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Rating Range</label>
              <div className="flex space-x-2">
                <input
                  type="number"
                  value={ratingRange.min}
                  onChange={(e) => setRatingRange(prev => ({ ...prev, min: parseInt(e.target.value) || 0 }))}
                  className="flex-1 border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-1 focus:ring-blue-500"
                  placeholder="Min"
                />
                <input
                  type="number"
                  value={ratingRange.max}
                  onChange={(e) => setRatingRange(prev => ({ ...prev, max: parseInt(e.target.value) || 3000 }))}
                  className="flex-1 border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-1 focus:ring-blue-500"
                  placeholder="Max"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Time Control</label>
              <select
                value={timeControl}
                onChange={(e) => setTimeControl(e.target.value as any)}
                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-1 focus:ring-blue-500"
              >
                <option value="all">All Time Controls</option>
                <option value="blitz">Blitz (≤5 min)</option>
                <option value="rapid">Rapid (5-15 min)</option>
                <option value="classical">Classical (≥15 min)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Move Statistics */}
        <div className="bg-white rounded-lg shadow-sm border">
          <div className="p-4 border-b">
            <h3 className="text-lg font-semibold text-gray-900">Popular Moves</h3>
          </div>

          <div className="divide-y">
            {openingMoves.map((move, index) => (
              <div
                key={index}
                className="p-4 hover:bg-gray-50 cursor-pointer transition-colors"
                onClick={() => handleMoveClick(move)}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center space-x-3">
                    <span className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-medium text-sm">
                      {index + 1}
                    </span>
                    <div>
                      <span className="font-semibold text-gray-900 text-lg">{move.san}</span>
                      <div className="text-xs text-gray-500">{move.move}</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-medium text-gray-900">
                      {formatPercentage(move.frequency)}
                    </div>
                    <div className="text-xs text-gray-500">
                      {formatNumber(move.games)} games
                    </div>
                  </div>
                </div>

                {/* Statistics Bar */}
                <div className="mb-3">
                  <div className="flex h-2 rounded-full overflow-hidden bg-gray-200">
                    <div
                      className="bg-green-500"
                      style={{ width: `${move.winRate}%` }}
                      title={`White wins: ${formatPercentage(move.winRate)}`}
                    ></div>
                    <div
                      className="bg-gray-400"
                      style={{ width: `${move.drawRate}%` }}
                      title={`Draws: ${formatPercentage(move.drawRate)}`}
                    ></div>
                    <div
                      className="bg-red-500"
                      style={{ width: `${move.lossRate}%` }}
                      title={`Black wins: ${formatPercentage(move.lossRate)}`}
                    ></div>
                  </div>
                  <div className="flex justify-between text-xs text-gray-500 mt-1">
                    <span className={`${getWinRateColor(move.winRate)}`}>
                      W: {formatPercentage(move.winRate)}
                    </span>
                    <span>D: {formatPercentage(move.drawRate)}</span>
                    <span>L: {formatPercentage(move.lossRate)}</span>
                  </div>
                </div>

                {/* Additional Info */}
                <div className="flex justify-between items-center text-xs">
                  <span className="text-gray-600">
                    Avg Rating: {move.avgRating}
                  </span>
                  {move.evaluation !== undefined && (
                    <span className={`font-medium ${getEvaluationColor(move.evaluation)}`}>
                      Eval: {move.evaluation > 0 ? '+' : ''}{move.evaluation.toFixed(2)}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Opening Name */}
        {moveHistory.length > 0 && (
          <div className="bg-white rounded-lg shadow-sm border p-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Opening Classification</h3>
            <div className="space-y-2">
              <div>
                <span className="text-sm text-gray-600">ECO Code:</span>
                <span className="ml-2 font-medium">B00</span>
              </div>
              <div>
                <span className="text-sm text-gray-600">Opening:</span>
                <span className="ml-2 font-medium">King's Pawn Opening</span>
              </div>
              <div>
                <span className="text-sm text-gray-600">Variation:</span>
                <span className="ml-2 font-medium">Standard</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}