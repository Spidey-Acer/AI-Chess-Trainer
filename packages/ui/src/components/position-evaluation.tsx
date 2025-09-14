'use client';

import React from 'react';
import { useGameStore, scoreToString, getPositionAdvantage, getEvaluationBar } from '@chessmind/chess-engine';
import { cn } from '../lib/utils';
import { TrendingUp, TrendingDown, Minus, Zap, Clock } from 'lucide-react';

interface PositionEvaluationProps {
  className?: string;
  showDetails?: boolean;
  orientation?: 'horizontal' | 'vertical';
}

export function PositionEvaluation({
  className,
  showDetails = true,
  orientation = 'vertical'
}: PositionEvaluationProps) {
  const {
    currentEvaluation,
    isAnalyzing,
    showAnalysis,
    toggleAnalysis,
    engineDepth,
    setEngineDepth,
  } = useGameStore();

  if (!showAnalysis) {
    return (
      <div className={cn('p-4 bg-gray-50 rounded-lg', className)}>
        <button
          onClick={toggleAnalysis}
          className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-800 transition-colors"
        >
          <Zap size={16} />
          Enable Analysis
        </button>
      </div>
    );
  }

  if (!currentEvaluation) {
    return (
      <div className={cn('p-4 bg-gray-50 rounded-lg', className)}>
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <Clock size={16} className={isAnalyzing ? 'animate-spin' : ''} />
          {isAnalyzing ? 'Analyzing...' : 'No evaluation available'}
        </div>
      </div>
    );
  }

  const scoreText = scoreToString(currentEvaluation);
  const advantage = getPositionAdvantage(currentEvaluation);
  const barPercentage = getEvaluationBar(currentEvaluation);

  const getScoreIcon = () => {
    if (advantage === 'white') return <TrendingUp className="text-green-600" size={16} />;
    if (advantage === 'black') return <TrendingDown className="text-red-600" size={16} />;
    return <Minus className="text-gray-600" size={16} />;
  };

  const getScoreColor = () => {
    if (advantage === 'white') return 'text-green-600';
    if (advantage === 'black') return 'text-red-600';
    return 'text-gray-600';
  };

  const formatTime = (ms: number) => {
    if (ms < 1000) return `${ms}ms`;
    return `${(ms / 1000).toFixed(1)}s`;
  };

  const formatNodes = (nodes: number) => {
    if (nodes < 1000) return nodes.toString();
    if (nodes < 1000000) return `${(nodes / 1000).toFixed(0)}k`;
    return `${(nodes / 1000000).toFixed(1)}M`;
  };

  return (
    <div className={cn('bg-white rounded-lg shadow-sm border', className)}>
      {/* Header */}
      <div className="p-3 border-b bg-gray-50 rounded-t-lg">
        <div className="flex items-center justify-between">
          <h3 className="font-medium text-gray-900">Position Evaluation</h3>
          <button
            onClick={toggleAnalysis}
            className="text-xs text-gray-500 hover:text-gray-700 transition-colors"
          >
            {isAnalyzing ? 'Stop' : 'Start'}
          </button>
        </div>
      </div>

      {/* Evaluation Bar */}
      <div className="p-3">
        <div className="mb-3">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-gray-500">White</span>
            <span className="text-xs text-gray-500">Black</span>
          </div>
          <div className="relative h-6 bg-gray-200 rounded-full overflow-hidden">
            <div
              className="absolute inset-y-0 left-0 bg-gradient-to-r from-white to-gray-100 transition-all duration-500"
              style={{ width: `${barPercentage}%` }}
            />
            <div
              className="absolute inset-y-0 right-0 bg-gradient-to-l from-gray-800 to-gray-600 transition-all duration-500"
              style={{ width: `${100 - barPercentage}%` }}
            />
            <div className="absolute inset-0 flex items-center justify-center">
              <span className={cn('text-sm font-bold', getScoreColor())}>
                {scoreText}
              </span>
            </div>
          </div>
        </div>

        {/* Score Details */}
        <div className="flex items-center justify-between text-sm">
          <div className="flex items-center gap-1">
            {getScoreIcon()}
            <span className={cn('font-medium', getScoreColor())}>
              {advantage === 'equal' ? 'Equal' : advantage === 'white' ? 'White' : 'Black'}
            </span>
          </div>
          <div className="flex items-center gap-1 text-gray-500">
            <Clock size={12} />
            <span>{isAnalyzing ? 'Analyzing...' : 'Analysis complete'}</span>
          </div>
        </div>

        {showDetails && (
          <div className="mt-3 pt-3 border-t">
            {/* Engine Stats */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-gray-500">Depth:</span>
                <span className="ml-1 font-mono">{currentEvaluation.depth}</span>
              </div>
              <div>
                <span className="text-gray-500">Nodes:</span>
                <span className="ml-1 font-mono">{formatNodes(currentEvaluation.nodes)}</span>
              </div>
              <div>
                <span className="text-gray-500">Time:</span>
                <span className="ml-1 font-mono">{formatTime(currentEvaluation.time)}</span>
              </div>
              <div>
                <span className="text-gray-500">Speed:</span>
                <span className="ml-1 font-mono">
                  {currentEvaluation.time > 0
                    ? `${formatNodes(Math.floor(currentEvaluation.nodes / (currentEvaluation.time / 1000)))}/s`
                    : 'N/A'
                  }
                </span>
              </div>
            </div>

            {/* Principal Variation */}
            {currentEvaluation.pv && currentEvaluation.pv.length > 0 && (
              <div className="mt-3">
                <div className="text-xs text-gray-500 mb-1">Best Line:</div>
                <div className="text-xs font-mono bg-gray-50 p-2 rounded border">
                  {currentEvaluation.pv.slice(0, 6).join(' ')}
                  {currentEvaluation.pv.length > 6 && ' ...'}
                </div>
              </div>
            )}

            {/* Engine Depth Control */}
            <div className="mt-3">
              <label className="text-xs text-gray-500 block mb-1">
                Analysis Depth: {engineDepth}
              </label>
              <input
                type="range"
                min="5"
                max="25"
                value={engineDepth}
                onChange={(e) => setEngineDepth(parseInt(e.target.value))}
                className="w-full h-1 bg-gray-200 rounded-lg appearance-none cursor-pointer"
              />
              <div className="flex justify-between text-xs text-gray-400 mt-1">
                <span>Fast</span>
                <span>Accurate</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// Compact evaluation display for smaller spaces
export function CompactEvaluation({ className }: { className?: string }) {
  const { currentEvaluation, isAnalyzing } = useGameStore();

  if (!currentEvaluation) {
    return (
      <div className={cn('flex items-center gap-2 px-2 py-1 bg-gray-100 rounded text-xs', className)}>
        <Clock size={12} className={isAnalyzing ? 'animate-spin' : ''} />
        <span className="text-gray-600">
          {isAnalyzing ? 'Analyzing...' : 'No eval'}
        </span>
      </div>
    );
  }

  const scoreText = scoreToString(currentEvaluation);
  const advantage = getPositionAdvantage(currentEvaluation);

  const getScoreColor = () => {
    if (advantage === 'white') return 'text-green-600 bg-green-50';
    if (advantage === 'black') return 'text-red-600 bg-red-50';
    return 'text-gray-600 bg-gray-50';
  };

  return (
    <div className={cn(
      'flex items-center gap-2 px-2 py-1 rounded text-sm font-mono',
      getScoreColor(),
      className
    )}>
      <span>{scoreText}</span>
      <span className="text-xs text-gray-500">d{currentEvaluation.depth}</span>
    </div>
  );
}

// Evaluation trend chart (would be implemented with a charting library)
export function EvaluationChart({
  evaluations,
  className
}: {
  evaluations: Array<{ move: number; score: number }>;
  className?: string;
}) {
  return (
    <div className={cn('p-4 bg-white rounded-lg border', className)}>
      <h4 className="text-sm font-medium text-gray-900 mb-2">Evaluation Trend</h4>
      <div className="text-xs text-gray-500">
        Chart would show evaluation over time
        {/* This would be implemented with a proper charting library like recharts */}
      </div>
    </div>
  );
}