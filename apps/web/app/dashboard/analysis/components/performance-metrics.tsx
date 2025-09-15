'use client';

import React, { useMemo } from 'react';
import { GameState } from '@chessmind/chess-engine';

interface PerformanceMetricsProps {
  gameState: GameState;
}

interface PerformanceData {
  accuracy: { white: number; black: number };
  centipawnLoss: { white: number; black: number };
  timeUsage: { white: number; black: number };
  moveQuality: {
    excellent: number;
    good: number;
    inaccurate: number;
    mistakes: number;
    blunders: number;
  };
  phasePerformance: {
    opening: { accuracy: number; evaluation: string };
    middlegame: { accuracy: number; evaluation: string };
    endgame: { accuracy: number; evaluation: string };
  };
  strengthComparison: {
    estimatedRating: number;
    ratingRange: { min: number; max: number };
    comparisonLevel: string;
  };
}

export function PerformanceMetrics({ gameState }: PerformanceMetricsProps) {
  const performanceData = useMemo(() => {
    if (gameState.moves.length === 0) return null;

    // Mock performance data - in production this would come from your analysis engine
    const mockData: PerformanceData = {
      accuracy: {
        white: 87 + Math.floor(Math.random() * 8),
        black: 82 + Math.floor(Math.random() * 12),
      },
      centipawnLoss: {
        white: 18 + Math.floor(Math.random() * 15),
        black: 25 + Math.floor(Math.random() * 20),
      },
      timeUsage: {
        white: 45 + Math.floor(Math.random() * 30),
        black: 52 + Math.floor(Math.random() * 25),
      },
      moveQuality: {
        excellent: Math.floor(gameState.moves.length * 0.3),
        good: Math.floor(gameState.moves.length * 0.4),
        inaccurate: Math.floor(gameState.moves.length * 0.2),
        mistakes: Math.floor(gameState.moves.length * 0.08),
        blunders: Math.floor(gameState.moves.length * 0.02),
      },
      phasePerformance: {
        opening: { accuracy: 92, evaluation: 'Excellent' },
        middlegame: { accuracy: 85, evaluation: 'Good' },
        endgame: { accuracy: 78, evaluation: 'Needs Work' },
      },
      strengthComparison: {
        estimatedRating: 1650 + Math.floor(Math.random() * 400),
        ratingRange: { min: 1500, max: 1800 },
        comparisonLevel: 'Intermediate',
      },
    };

    return mockData;
  }, [gameState.moves.length]);

  if (!performanceData) {
    return (
      <div className="text-center py-12">
        <div className="text-4xl mb-4">📊</div>
        <h3 className="text-lg font-medium text-gray-900 mb-2">No Performance Data</h3>
        <p className="text-gray-600">Play or analyze a game to see detailed performance metrics</p>
      </div>
    );
  }

  const getAccuracyColor = (accuracy: number) => {
    if (accuracy >= 90) return 'text-green-600 bg-green-50';
    if (accuracy >= 80) return 'text-blue-600 bg-blue-50';
    if (accuracy >= 70) return 'text-yellow-600 bg-yellow-50';
    return 'text-red-600 bg-red-50';
  };

  const getAccuracyBarColor = (accuracy: number) => {
    if (accuracy >= 90) return 'bg-green-500';
    if (accuracy >= 80) return 'bg-blue-500';
    if (accuracy >= 70) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  const getRatingColor = (rating: number) => {
    if (rating >= 2000) return 'text-purple-600 bg-purple-50';
    if (rating >= 1800) return 'text-blue-600 bg-blue-50';
    if (rating >= 1600) return 'text-green-600 bg-green-50';
    if (rating >= 1400) return 'text-yellow-600 bg-yellow-50';
    return 'text-gray-600 bg-gray-50';
  };

  return (
    <div className="space-y-6">
      {/* Overall Performance */}
      <div>
        <h3 className="text-lg font-medium text-gray-900 mb-4">Overall Performance</h3>

        {/* Accuracy Comparison */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="bg-gray-50 rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <h4 className="font-medium text-gray-900">White</h4>
              <span className={`px-2 py-1 rounded text-sm font-medium ${getAccuracyColor(performanceData.accuracy.white)}`}>
                {performanceData.accuracy.white}%
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className={`h-2 rounded-full ${getAccuracyBarColor(performanceData.accuracy.white)}`}
                style={{ width: `${performanceData.accuracy.white}%` }}
              ></div>
            </div>
            <div className="mt-2 text-sm text-gray-600">
              Avg. CP Loss: {performanceData.centipawnLoss.white}
            </div>
          </div>

          <div className="bg-gray-50 rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <h4 className="font-medium text-gray-900">Black</h4>
              <span className={`px-2 py-1 rounded text-sm font-medium ${getAccuracyColor(performanceData.accuracy.black)}`}>
                {performanceData.accuracy.black}%
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className={`h-2 rounded-full ${getAccuracyBarColor(performanceData.accuracy.black)}`}
                style={{ width: `${performanceData.accuracy.black}%` }}
              ></div>
            </div>
            <div className="mt-2 text-sm text-gray-600">
              Avg. CP Loss: {performanceData.centipawnLoss.black}
            </div>
          </div>
        </div>

        {/* Move Quality Distribution */}
        <div className="bg-gray-50 rounded-lg p-4">
          <h4 className="font-medium text-gray-900 mb-3">Move Quality Distribution</h4>
          <div className="space-y-2">
            {[
              { label: 'Excellent', count: performanceData.moveQuality.excellent, color: 'bg-green-500' },
              { label: 'Good', count: performanceData.moveQuality.good, color: 'bg-blue-500' },
              { label: 'Inaccurate', count: performanceData.moveQuality.inaccurate, color: 'bg-yellow-500' },
              { label: 'Mistakes', count: performanceData.moveQuality.mistakes, color: 'bg-orange-500' },
              { label: 'Blunders', count: performanceData.moveQuality.blunders, color: 'bg-red-500' },
            ].map((quality, index) => {
              const percentage = (quality.count / gameState.moves.length) * 100;
              return (
                <div key={index} className="flex items-center space-x-3">
                  <div className="w-20 text-sm text-gray-600">{quality.label}</div>
                  <div className="flex-1 bg-gray-200 rounded-full h-2">
                    <div
                      className={`h-2 rounded-full ${quality.color}`}
                      style={{ width: `${percentage}%` }}
                    ></div>
                  </div>
                  <div className="w-12 text-sm text-gray-600 text-right">
                    {quality.count}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Phase-by-Phase Analysis */}
      <div>
        <h3 className="text-lg font-medium text-gray-900 mb-4">Performance by Game Phase</h3>
        <div className="space-y-3">
          {[
            { phase: 'Opening', data: performanceData.phasePerformance.opening, icon: '🏁' },
            { phase: 'Middlegame', data: performanceData.phasePerformance.middlegame, icon: '⚔️' },
            { phase: 'Endgame', data: performanceData.phasePerformance.endgame, icon: '👑' },
          ].map((phase, index) => (
            <div key={index} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div className="flex items-center space-x-3">
                <span className="text-2xl">{phase.icon}</span>
                <div>
                  <div className="font-medium text-gray-900">{phase.phase}</div>
                  <div className="text-sm text-gray-600">
                    {phase.data.accuracy}% accuracy
                  </div>
                </div>
              </div>
              <div className="flex items-center space-x-3">
                <div className="w-24 bg-gray-200 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full ${getAccuracyBarColor(phase.data.accuracy)}`}
                    style={{ width: `${phase.data.accuracy}%` }}
                  ></div>
                </div>
                <span className={`px-3 py-1 rounded-md text-sm font-medium ${getAccuracyColor(phase.data.accuracy)}`}>
                  {phase.data.evaluation}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Strength Assessment */}
      <div>
        <h3 className="text-lg font-medium text-gray-900 mb-4">Estimated Playing Strength</h3>
        <div className={`rounded-lg p-6 ${getRatingColor(performanceData.strengthComparison.estimatedRating)}`}>
          <div className="text-center">
            <div className="text-3xl font-bold mb-2">
              {performanceData.strengthComparison.estimatedRating}
            </div>
            <div className="text-lg font-medium mb-1">
              {performanceData.strengthComparison.comparisonLevel}
            </div>
            <div className="text-sm opacity-75">
              Range: {performanceData.strengthComparison.ratingRange.min} - {performanceData.strengthComparison.ratingRange.max}
            </div>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
          <div className="bg-gray-50 p-3 rounded-lg">
            <div className="font-medium text-gray-900 mb-1">Key Strengths</div>
            <ul className="text-gray-600 space-y-1">
              <li>• Strong opening preparation</li>
              <li>• Good tactical awareness</li>
              <li>• Solid positional understanding</li>
            </ul>
          </div>
          <div className="bg-gray-50 p-3 rounded-lg">
            <div className="font-medium text-gray-900 mb-1">Areas for Improvement</div>
            <ul className="text-gray-600 space-y-1">
              <li>• Endgame technique</li>
              <li>• Time management</li>
              <li>• Complex calculation</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Detailed Statistics */}
      <div>
        <h3 className="text-lg font-medium text-gray-900 mb-4">Detailed Statistics</h3>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-3">
            <div className="flex justify-between p-3 bg-gray-50 rounded-lg">
              <span className="text-gray-600">Total Moves</span>
              <span className="font-medium">{gameState.moves.length}</span>
            </div>
            <div className="flex justify-between p-3 bg-gray-50 rounded-lg">
              <span className="text-gray-600">Game Duration</span>
              <span className="font-medium">
                {Math.floor((performanceData.timeUsage.white + performanceData.timeUsage.black) / 60)}m {((performanceData.timeUsage.white + performanceData.timeUsage.black) % 60)}s
              </span>
            </div>
            <div className="flex justify-between p-3 bg-gray-50 rounded-lg">
              <span className="text-gray-600">Avg. Move Time</span>
              <span className="font-medium">
                {Math.round((performanceData.timeUsage.white + performanceData.timeUsage.black) / gameState.moves.length)}s
              </span>
            </div>
          </div>
          <div className="space-y-3">
            <div className="flex justify-between p-3 bg-gray-50 rounded-lg">
              <span className="text-gray-600">Opening Moves</span>
              <span className="font-medium">{Math.min(gameState.moves.length, 12)}</span>
            </div>
            <div className="flex justify-between p-3 bg-gray-50 rounded-lg">
              <span className="text-gray-600">Middlegame Moves</span>
              <span className="font-medium">{Math.max(0, Math.min(gameState.moves.length - 12, 20))}</span>
            </div>
            <div className="flex justify-between p-3 bg-gray-50 rounded-lg">
              <span className="text-gray-600">Endgame Moves</span>
              <span className="font-medium">{Math.max(0, gameState.moves.length - 32)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}