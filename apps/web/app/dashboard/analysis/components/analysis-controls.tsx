'use client';

import React from 'react';

interface AnalysisControlsProps {
  analysisDepth: number;
  onDepthChange: (depth: number) => void;
  isAnalyzing: boolean;
  onStartAnalysis: () => void;
  selectedMove: number | null;
  onMoveSelect: (moveIndex: number | null) => void;
  totalMoves: number;
}

export function AnalysisControls({
  analysisDepth,
  onDepthChange,
  isAnalyzing,
  onStartAnalysis,
  selectedMove,
  onMoveSelect,
  totalMoves,
}: AnalysisControlsProps) {
  const depthOptions = [
    { value: 10, label: 'Fast (10)', time: '~1s' },
    { value: 15, label: 'Standard (15)', time: '~3s' },
    { value: 20, label: 'Deep (20)', time: '~10s' },
    { value: 25, label: 'Maximum (25)', time: '~30s' },
  ];

  const handlePreviousMove = () => {
    if (selectedMove === null) {
      if (totalMoves > 0) {
        onMoveSelect(totalMoves - 1);
      }
    } else if (selectedMove > 0) {
      onMoveSelect(selectedMove - 1);
    }
  };

  const handleNextMove = () => {
    if (selectedMove === null) {
      onMoveSelect(0);
    } else if (selectedMove < totalMoves - 1) {
      onMoveSelect(selectedMove + 1);
    }
  };

  const handleFirstMove = () => {
    if (totalMoves > 0) {
      onMoveSelect(0);
    }
  };

  const handleLastMove = () => {
    if (totalMoves > 0) {
      onMoveSelect(totalMoves - 1);
    }
  };

  const handleCurrentPosition = () => {
    onMoveSelect(null);
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border p-4 space-y-4">
      <h3 className="font-medium text-gray-900">Analysis Controls</h3>

      {/* Analysis Depth Selection */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Analysis Depth
        </label>
        <div className="grid grid-cols-2 gap-2">
          {depthOptions.map((option) => (
            <button
              key={option.value}
              onClick={() => onDepthChange(option.value)}
              className={`p-2 text-sm rounded-md border transition-colors ${
                analysisDepth === option.value
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
              }`}
            >
              <div className="font-medium">{option.label}</div>
              <div className="text-xs opacity-75">{option.time}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Analysis Action */}
      <div>
        <button
          onClick={onStartAnalysis}
          disabled={isAnalyzing}
          className="w-full px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center space-x-2"
        >
          {isAnalyzing ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
              <span>Analyzing Position...</span>
            </>
          ) : (
            <>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
              </svg>
              <span>Analyze Position</span>
            </>
          )}
        </button>
        <p className="text-xs text-gray-500 mt-1 text-center">
          Depth {analysisDepth} • Stockfish Engine
        </p>
      </div>

      {/* Move Navigation */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="text-sm font-medium text-gray-700">
            Navigate Moves
          </label>
          <div className="text-xs text-gray-500">
            {selectedMove !== null ? `Move ${selectedMove + 1}` : 'Current'} / {totalMoves}
          </div>
        </div>

        <div className="grid grid-cols-5 gap-1">
          <button
            onClick={handleFirstMove}
            disabled={totalMoves === 0}
            className="p-2 text-sm bg-gray-100 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed rounded-md transition-colors"
            title="First move"
          >
            <svg className="w-4 h-4 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
            </svg>
          </button>

          <button
            onClick={handlePreviousMove}
            disabled={totalMoves === 0 || (selectedMove !== null && selectedMove === 0)}
            className="p-2 text-sm bg-gray-100 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed rounded-md transition-colors"
            title="Previous move"
          >
            <svg className="w-4 h-4 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>

          <button
            onClick={handleCurrentPosition}
            className={`p-2 text-sm rounded-md transition-colors ${
              selectedMove === null
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 hover:bg-gray-200'
            }`}
            title="Current position"
          >
            <svg className="w-4 h-4 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </button>

          <button
            onClick={handleNextMove}
            disabled={totalMoves === 0 || (selectedMove !== null && selectedMove === totalMoves - 1)}
            className="p-2 text-sm bg-gray-100 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed rounded-md transition-colors"
            title="Next move"
          >
            <svg className="w-4 h-4 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>

          <button
            onClick={handleLastMove}
            disabled={totalMoves === 0}
            className="p-2 text-sm bg-gray-100 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed rounded-md transition-colors"
            title="Last move"
          >
            <svg className="w-4 h-4 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 5l7 7-7 7M5 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      </div>

      {/* Position Information */}
      <div className="space-y-2">
        <div className="text-sm">
          <div className="flex justify-between items-center p-2 bg-gray-50 rounded">
            <span className="text-gray-600">Current Position:</span>
            <span className="font-mono text-xs">
              {selectedMove !== null ? `After move ${selectedMove + 1}` : 'Live position'}
            </span>
          </div>
        </div>

        {totalMoves > 0 && (
          <div className="text-sm">
            <div className="flex justify-between items-center p-2 bg-gray-50 rounded">
              <span className="text-gray-600">Game Status:</span>
              <span className="text-green-600 font-medium capitalize">
                In Progress
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Quick Actions
        </label>
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => {
              // Export current position as FEN
              navigator.clipboard.writeText('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
            }}
            className="p-2 text-xs bg-gray-100 hover:bg-gray-200 rounded-md transition-colors"
          >
            📋 Copy FEN
          </button>
          <button
            onClick={() => {
              // Share position
              if (navigator.share) {
                navigator.share({
                  title: 'Chess Position',
                  text: 'Check out this chess position!',
                  url: window.location.href,
                });
              }
            }}
            className="p-2 text-xs bg-gray-100 hover:bg-gray-200 rounded-md transition-colors"
          >
            🔗 Share
          </button>
        </div>
      </div>

      {/* Analysis Status */}
      {isAnalyzing && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
          <div className="flex items-center space-x-2">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
            <div className="text-sm text-blue-700">
              <div className="font-medium">Engine analyzing...</div>
              <div className="text-xs">Depth {analysisDepth} • {depthOptions.find(o => o.value === analysisDepth)?.time}</div>
            </div>
          </div>
          <div className="mt-2 bg-blue-200 rounded-full h-1">
            <div className="bg-blue-600 h-1 rounded-full animate-pulse" style={{ width: '60%' }}></div>
          </div>
        </div>
      )}
    </div>
  );
}