'use client';

import React, { useMemo } from 'react';
import { GameState } from '@chessmind/chess-engine';

interface MistakeAnalysisProps {
  gameState: GameState;
  onMoveSelect: (moveIndex: number) => void;
}

interface MistakeData {
  moveIndex: number;
  move: string;
  type: 'blunder' | 'mistake' | 'inaccuracy';
  centipawnLoss: number;
  bestMove: string;
  explanation: string;
  playerColor: 'white' | 'black';
}

export function MistakeAnalysis({ gameState, onMoveSelect }: MistakeAnalysisProps) {
  const mistakes = useMemo(() => {
    if (gameState.moves.length === 0) return [];

    // Mock mistake data - in production this would come from your analysis engine
    const mockMistakes: MistakeData[] = [
      {
        moveIndex: 12,
        move: 'Bxh7+??',
        type: 'blunder',
        centipawnLoss: 450,
        bestMove: 'Nf3',
        explanation: 'This bishop sacrifice is unsound. After Kxh7, Black can simply return the piece and maintain material advantage.',
        playerColor: 'white',
      },
      {
        moveIndex: 18,
        move: 'Qd2?',
        type: 'mistake',
        centipawnLoss: 125,
        bestMove: 'Qe2',
        explanation: 'The queen is poorly placed on d2. Qe2 would support the center and prepare potential kingside play.',
        playerColor: 'black',
      },
      {
        moveIndex: 25,
        move: 'h6?!',
        type: 'inaccuracy',
        centipawnLoss: 45,
        bestMove: 'Rd8',
        explanation: 'Creating weaknesses in front of the king. Centralizing the rook with Rd8 would be more principled.',
        playerColor: 'white',
      },
      {
        moveIndex: 34,
        move: 'Rxf7??',
        type: 'blunder',
        centipawnLoss: 520,
        bestMove: 'Rd7',
        explanation: 'This rook sacrifice leads to a lost position. The quiet Rd7 maintains pressure without giving up material.',
        playerColor: 'black',
      },
      {
        moveIndex: 41,
        move: 'Kg3?',
        type: 'mistake',
        centipawnLoss: 95,
        bestMove: 'Kh3',
        explanation: 'The king steps into a potential fork. Kh3 keeps the king safer while maintaining winning chances.',
        playerColor: 'white',
      },
    ].filter(mistake => mistake.moveIndex < gameState.moves.length);

    return mockMistakes;
  }, [gameState.moves.length]);

  const getMistakeColor = (type: MistakeData['type']) => {
    switch (type) {
      case 'blunder': return 'border-l-red-500 bg-red-50';
      case 'mistake': return 'border-l-orange-500 bg-orange-50';
      case 'inaccuracy': return 'border-l-yellow-500 bg-yellow-50';
    }
  };

  const getMistakeIcon = (type: MistakeData['type']) => {
    switch (type) {
      case 'blunder': return '💥';
      case 'mistake': return '⚠️';
      case 'inaccuracy': return '🔍';
    }
  };

  const getMistakeTextColor = (type: MistakeData['type']) => {
    switch (type) {
      case 'blunder': return 'text-red-700';
      case 'mistake': return 'text-orange-700';
      case 'inaccuracy': return 'text-yellow-700';
    }
  };

  const getPlayerColor = (color: 'white' | 'black') => {
    return color === 'white'
      ? 'bg-gray-100 text-gray-800'
      : 'bg-gray-800 text-white';
  };

  if (gameState.moves.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="text-4xl mb-4">🎯</div>
        <h3 className="text-lg font-medium text-gray-900 mb-2">No Game to Analyze</h3>
        <p className="text-gray-600">Load a game to see detailed mistake analysis</p>
      </div>
    );
  }

  if (mistakes.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="text-4xl mb-4">🏆</div>
        <h3 className="text-lg font-medium text-gray-900 mb-2">Perfect Game!</h3>
        <p className="text-gray-600">No significant mistakes detected in this game</p>
        <p className="text-sm text-gray-500 mt-2">
          This analysis shows moves with centipawn loss > 40
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-medium text-gray-900">
          Mistakes Found ({mistakes.length})
        </h3>
        <div className="flex items-center space-x-4 text-sm">
          <div className="flex items-center space-x-1">
            <div className="w-3 h-3 bg-red-500 rounded"></div>
            <span>Blunder</span>
          </div>
          <div className="flex items-center space-x-1">
            <div className="w-3 h-3 bg-orange-500 rounded"></div>
            <span>Mistake</span>
          </div>
          <div className="flex items-center space-x-1">
            <div className="w-3 h-3 bg-yellow-500 rounded"></div>
            <span>Inaccuracy</span>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        {mistakes.map((mistake, index) => (
          <div
            key={index}
            className={`border-l-4 rounded-lg p-4 cursor-pointer hover:shadow-md transition-shadow ${getMistakeColor(mistake.type)}`}
            onClick={() => onMoveSelect(mistake.moveIndex)}
          >
            <div className="flex items-start justify-between mb-2">
              <div className="flex items-center space-x-2">
                <span className="text-lg">{getMistakeIcon(mistake.type)}</span>
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="font-bold text-gray-900">
                      Move {Math.floor(mistake.moveIndex / 2) + 1}
                      {mistake.moveIndex % 2 === 0 ? '.' : '...'}
                    </span>
                    <span className={`px-2 py-1 rounded text-xs font-medium ${getPlayerColor(mistake.playerColor)}`}>
                      {mistake.playerColor}
                    </span>
                    <span className="font-mono text-lg">{mistake.move}</span>
                  </div>
                  <div className="flex items-center space-x-3 mt-1">
                    <span className={`text-sm font-medium uppercase ${getMistakeTextColor(mistake.type)}`}>
                      {mistake.type}
                    </span>
                    <span className="text-sm text-gray-600">
                      -{mistake.centipawnLoss} centipawns
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-sm text-gray-700">{mistake.explanation}</p>

              <div className="bg-white rounded-md p-3 border">
                <div className="flex items-center space-x-2 mb-1">
                  <span className="text-xs font-medium text-green-600 uppercase">Better Move</span>
                  <span className="font-mono text-sm font-bold text-green-700">{mistake.bestMove}</span>
                </div>
                <p className="text-xs text-gray-600">
                  The engine recommends this move as significantly stronger in the position.
                </p>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onMoveSelect(mistake.moveIndex);
                }}
                className="text-xs text-blue-600 hover:text-blue-800 font-medium"
              >
                View Position →
              </button>
              <div className="text-xs text-gray-500">
                Click to jump to this move
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Mistake Summary */}
      <div className="mt-6 bg-gray-50 rounded-lg p-4">
        <h4 className="font-medium text-gray-900 mb-3">Mistake Summary</h4>
        <div className="grid grid-cols-3 gap-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-red-600">
              {mistakes.filter(m => m.type === 'blunder').length}
            </div>
            <div className="text-sm text-gray-600">Blunders</div>
            <div className="text-xs text-gray-500">
              (-{mistakes.filter(m => m.type === 'blunder').reduce((sum, m) => sum + m.centipawnLoss, 0)} cp)
            </div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-orange-600">
              {mistakes.filter(m => m.type === 'mistake').length}
            </div>
            <div className="text-sm text-gray-600">Mistakes</div>
            <div className="text-xs text-gray-500">
              (-{mistakes.filter(m => m.type === 'mistake').reduce((sum, m) => sum + m.centipawnLoss, 0)} cp)
            </div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-yellow-600">
              {mistakes.filter(m => m.type === 'inaccuracy').length}
            </div>
            <div className="text-sm text-gray-600">Inaccuracies</div>
            <div className="text-xs text-gray-500">
              (-{mistakes.filter(m => m.type === 'inaccuracy').reduce((sum, m) => sum + m.centipawnLoss, 0)} cp)
            </div>
          </div>
        </div>

        <div className="mt-4 text-center">
          <div className="text-sm text-gray-600">
            Total centipawn loss: <span className="font-medium">{mistakes.reduce((sum, m) => sum + m.centipawnLoss, 0)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}