'use client';

import React, { useState, useEffect } from 'react';

interface TrainingPosition {
  id: string;
  fen: string;
  correctMove: string;
  openingName: string;
  moveNumber: number;
  explanation: string;
  difficulty: 'easy' | 'medium' | 'hard';
  hints: string[];
}

interface OpeningTrainerProps {
  selectedOpening?: string | null;
}

export function OpeningTrainer({ selectedOpening }: OpeningTrainerProps) {
  const [trainingMode, setTrainingMode] = useState<'repertoire' | 'exploration' | 'quiz'>('repertoire');
  const [currentPosition, setCurrentPosition] = useState<TrainingPosition | null>(null);
  const [userMove, setUserMove] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [hintIndex, setHintIndex] = useState(0);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [score, setScore] = useState({ correct: 0, total: 0 });
  const [streak, setStreak] = useState(0);
  const [difficulty, setDifficulty] = useState<'mixed' | 'easy' | 'medium' | 'hard'>('mixed');
  const [practiceSet, setPracticeSet] = useState<'popular' | 'personal' | 'weak'>('popular');

  // Mock training positions
  const trainingPositions: TrainingPosition[] = [
    {
      id: 'ruy-lopez-1',
      fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2',
      correctMove: 'Nc6',
      openingName: 'Ruy López',
      moveNumber: 3,
      explanation: 'Nc6 develops the knight and defends the e5 pawn, following classical opening principles.',
      difficulty: 'easy',
      hints: [
        'Develop a piece to defend the e5 pawn',
        'Knights before bishops - develop the b8 knight',
        'Nc6 is the most natural developing move',
      ],
    },
    {
      id: 'sicilian-1',
      fen: 'rnbqkbnr/pp1ppppp/8/2p5/4P3/8/PPPP1PPP/RNBQKBNR w KQkq c6 0 2',
      correctMove: 'Nf3',
      openingName: 'Sicilian Defense',
      moveNumber: 2,
      explanation: 'Nf3 develops the knight and prepares to control the center, avoiding early d4 which can be met by cxd4.',
      difficulty: 'medium',
      hints: [
        'Develop a piece rather than pushing more pawns',
        'The knight on f3 is well-placed in most openings',
        'Control the center with pieces, not just pawns',
      ],
    },
    {
      id: 'queens-gambit-1',
      fen: 'rnbqkbnr/ppp1pppp/8/3p4/2PP4/8/PP2PPPP/RNBQKBNR b KQkq c3 0 2',
      correctMove: 'dxc4',
      openingName: "Queen's Gambit Accepted",
      moveNumber: 2,
      explanation: 'Taking the pawn with dxc4 accepts the gambit and leads to sharp tactical play.',
      difficulty: 'hard',
      hints: [
        'Consider whether to accept or decline the gambit',
        'Taking the pawn can be good if you can hold onto it',
        'dxc4 leads to the Queen\'s Gambit Accepted',
      ],
    },
  ];

  const [currentPositionIndex, setCurrentPositionIndex] = useState(0);

  useEffect(() => {
    // Load first position when component mounts
    if (trainingPositions.length > 0) {
      setCurrentPosition(trainingPositions[0]);
    }
  }, []);

  useEffect(() => {
    // Reset when changing modes
    setCurrentPosition(trainingPositions[0]);
    setCurrentPositionIndex(0);
    setUserMove('');
    setIsCorrect(null);
    setShowHint(false);
    setHintIndex(0);
  }, [trainingMode, practiceSet, difficulty]);

  const submitMove = () => {
    if (!currentPosition || !userMove.trim()) return;

    const correct = userMove.toLowerCase() === currentPosition.correctMove.toLowerCase();
    setIsCorrect(correct);

    if (correct) {
      setScore(prev => ({ correct: prev.correct + 1, total: prev.total + 1 }));
      setStreak(prev => prev + 1);

      // Auto-advance after 2 seconds
      setTimeout(() => {
        nextPosition();
      }, 2000);
    } else {
      setScore(prev => ({ correct: prev.correct, total: prev.total + 1 }));
      setStreak(0);
    }
  };

  const nextPosition = () => {
    const nextIndex = (currentPositionIndex + 1) % trainingPositions.length;
    setCurrentPositionIndex(nextIndex);
    setCurrentPosition(trainingPositions[nextIndex]);
    setUserMove('');
    setIsCorrect(null);
    setShowHint(false);
    setHintIndex(0);
  };

  const showNextHint = () => {
    if (!currentPosition) return;

    if (!showHint) {
      setShowHint(true);
      setHintIndex(0);
    } else if (hintIndex < currentPosition.hints.length - 1) {
      setHintIndex(prev => prev + 1);
    }
  };

  const getDifficultyColor = (diff: string) => {
    const colors = {
      easy: 'bg-green-100 text-green-800',
      medium: 'bg-yellow-100 text-yellow-800',
      hard: 'bg-red-100 text-red-800',
    };
    return colors[diff as keyof typeof colors] || 'bg-gray-100 text-gray-800';
  };

  const getScoreColor = () => {
    const percentage = score.total > 0 ? (score.correct / score.total) * 100 : 0;
    if (percentage >= 80) return 'text-green-600';
    if (percentage >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  return (
    <div className="space-y-6">
      {/* Training Controls */}
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Training Mode</label>
            <select
              value={trainingMode}
              onChange={(e) => setTrainingMode(e.target.value as any)}
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-1 focus:ring-blue-500"
            >
              <option value="repertoire">My Repertoire</option>
              <option value="exploration">Opening Exploration</option>
              <option value="quiz">Opening Quiz</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Practice Set</label>
            <select
              value={practiceSet}
              onChange={(e) => setPracticeSet(e.target.value as any)}
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-1 focus:ring-blue-500"
            >
              <option value="popular">Popular Openings</option>
              <option value="personal">Personal Repertoire</option>
              <option value="weak">Weak Areas</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Difficulty</label>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as any)}
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-1 focus:ring-blue-500"
            >
              <option value="mixed">Mixed</option>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>

          <div className="flex items-end">
            <button className="w-full px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700 transition-colors">
              🎲 Random Position
            </button>
          </div>
        </div>
      </div>

      {/* Training Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg shadow-sm border p-4 text-center">
          <div className={`text-2xl font-bold ${getScoreColor()}`}>
            {score.total > 0 ? Math.round((score.correct / score.total) * 100) : 0}%
          </div>
          <div className="text-sm text-gray-600">Accuracy</div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border p-4 text-center">
          <div className="text-2xl font-bold text-blue-600">{score.correct}/{score.total}</div>
          <div className="text-sm text-gray-600">Correct</div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border p-4 text-center">
          <div className="text-2xl font-bold text-purple-600">{streak}</div>
          <div className="text-sm text-gray-600">Current Streak</div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border p-4 text-center">
          <div className="text-2xl font-bold text-green-600">{currentPositionIndex + 1}</div>
          <div className="text-sm text-gray-600">Position</div>
        </div>
      </div>

      {/* Training Interface */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chess Board */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-lg shadow-sm border p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">
                  {currentPosition?.openingName || 'Opening Training'}
                </h3>
                <p className="text-sm text-gray-600">
                  Find the best move for {currentPosition?.moveNumber ? `move ${Math.ceil(currentPosition.moveNumber / 2)}` : 'this position'}
                </p>
              </div>
              {currentPosition && (
                <span className={`px-3 py-1 text-sm font-medium rounded-full ${getDifficultyColor(currentPosition.difficulty)}`}>
                  {currentPosition.difficulty}
                </span>
              )}
            </div>

            {/* Chess Board Placeholder */}
            <div className="aspect-square bg-amber-100 rounded-lg flex items-center justify-center border-2 border-amber-200 mb-6">
              <div className="text-center">
                <div className="text-6xl mb-4">♟️</div>
                <p className="text-lg font-medium text-amber-800">Interactive Chess Board</p>
                <p className="text-amber-600 text-sm">
                  FEN: {currentPosition?.fen.slice(0, 30)}...
                </p>
                {isCorrect !== null && (
                  <div className={`mt-4 p-3 rounded-lg ${isCorrect ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                    {isCorrect ? '✅ Correct!' : '❌ Incorrect'}
                    {!isCorrect && currentPosition && (
                      <div className="mt-2 text-sm">
                        The correct move was: <strong>{currentPosition.correctMove}</strong>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Move Input */}
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Your Move</label>
                <div className="flex space-x-2">
                  <input
                    type="text"
                    value={userMove}
                    onChange={(e) => setUserMove(e.target.value)}
                    placeholder="Enter your move (e.g., Nf3, e4, O-O)"
                    className="flex-1 border border-gray-300 rounded-md px-3 py-2 focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                    onKeyPress={(e) => e.key === 'Enter' && submitMove()}
                    disabled={isCorrect !== null}
                  />
                  <button
                    onClick={submitMove}
                    disabled={!userMove.trim() || isCorrect !== null}
                    className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Submit
                  </button>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex justify-between">
                <div className="flex space-x-2">
                  <button
                    onClick={showNextHint}
                    disabled={!currentPosition || (showHint && hintIndex >= currentPosition.hints.length - 1)}
                    className="px-4 py-2 text-yellow-600 border border-yellow-600 rounded-md hover:bg-yellow-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    💡 {showHint ? 'Next Hint' : 'Get Hint'}
                  </button>
                  <button
                    onClick={nextPosition}
                    className="px-4 py-2 text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
                  >
                    ⏭️ Skip
                  </button>
                </div>

                <button
                  onClick={nextPosition}
                  disabled={isCorrect === null}
                  className="px-6 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next Position →
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Hints */}
          {showHint && currentPosition && (
            <div className="bg-white rounded-lg shadow-sm border p-4">
              <h3 className="text-lg font-semibold text-gray-900 mb-3">Hint</h3>
              <div className="space-y-2">
                {currentPosition.hints.slice(0, hintIndex + 1).map((hint, index) => (
                  <div key={index} className="flex items-start space-x-2">
                    <span className="text-yellow-600 mt-0.5">💡</span>
                    <p className="text-sm text-gray-700">{hint}</p>
                  </div>
                ))}
              </div>
              {hintIndex < currentPosition.hints.length - 1 && (
                <button
                  onClick={showNextHint}
                  className="mt-3 text-sm text-yellow-600 hover:text-yellow-700"
                >
                  Show next hint →
                </button>
              )}
            </div>
          )}

          {/* Explanation */}
          {isCorrect !== null && currentPosition && (
            <div className="bg-white rounded-lg shadow-sm border p-4">
              <h3 className="text-lg font-semibold text-gray-900 mb-3">Explanation</h3>
              <p className="text-sm text-gray-700">{currentPosition.explanation}</p>
            </div>
          )}

          {/* Progress */}
          <div className="bg-white rounded-lg shadow-sm border p-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">Session Progress</h3>
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Questions Answered:</span>
                <span className="font-medium">{score.total}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Success Rate:</span>
                <span className={`font-medium ${getScoreColor()}`}>
                  {score.total > 0 ? Math.round((score.correct / score.total) * 100) : 0}%
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Current Streak:</span>
                <span className="font-medium text-purple-600">{streak}</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-blue-500 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${((currentPositionIndex + 1) / trainingPositions.length) * 100}%` }}
                ></div>
              </div>
              <div className="text-xs text-gray-500 text-center">
                Position {currentPositionIndex + 1} of {trainingPositions.length}
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="bg-white rounded-lg shadow-sm border p-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">Quick Actions</h3>
            <div className="space-y-2">
              <button className="w-full px-3 py-2 text-left text-sm bg-blue-100 hover:bg-blue-200 text-blue-800 rounded transition-colors">
                📚 Study This Opening
              </button>
              <button className="w-full px-3 py-2 text-left text-sm bg-green-100 hover:bg-green-200 text-green-800 rounded transition-colors">
                🎯 Add to Practice Set
              </button>
              <button className="w-full px-3 py-2 text-left text-sm bg-purple-100 hover:bg-purple-200 text-purple-800 rounded transition-colors">
                📊 View Statistics
              </button>
              <button className="w-full px-3 py-2 text-left text-sm bg-orange-100 hover:bg-orange-200 text-orange-800 rounded transition-colors">
                🔄 Reset Session
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}