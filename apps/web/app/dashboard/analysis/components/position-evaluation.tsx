'use client';

import React, { useState, useEffect } from 'react';

interface PositionEvaluation {
  score: number;
  mate?: number;
  depth: number;
  bestMove: string;
  principalVariation: string[];
  engineName: string;
  evaluationTime: number;
}

interface EvaluationLine {
  move: string;
  score: number;
  depth: number;
  pv: string[];
  nodes: number;
}

interface PositionEvaluationProps {
  position: string; // FEN string
  isAnalyzing: boolean;
  onMoveSelect?: (move: string) => void;
  showMultiPV?: boolean;
  engineDepth?: number;
}

export function PositionEvaluation({
  position,
  isAnalyzing,
  onMoveSelect,
  showMultiPV = true,
  engineDepth = 20
}: PositionEvaluationProps) {
  const [evaluation, setEvaluation] = useState<PositionEvaluation | null>(null);
  const [multiPVLines, setMultiPVLines] = useState<EvaluationLine[]>([]);
  const [engineSettings, setEngineSettings] = useState({
    depth: engineDepth,
    multiPV: 3,
    threads: 4,
    hashSize: 256,
  });
  const [showSettings, setShowSettings] = useState(false);
  const [evaluationHistory, setEvaluationHistory] = useState<PositionEvaluation[]>([]);

  // Mock evaluation data - in real implementation, this would come from chess engine
  useEffect(() => {
    if (isAnalyzing && position) {
      // Simulate engine analysis
      const timer = setTimeout(() => {
        const mockEvaluation: PositionEvaluation = {
          score: Math.random() * 2 - 1, // Random score between -1 and 1
          depth: engineSettings.depth,
          bestMove: 'Nf3',
          principalVariation: ['Nf3', 'd6', 'e4', 'Nf6', 'd4', 'g6'],
          engineName: 'Stockfish 16',
          evaluationTime: Date.now(),
        };

        const mockMultiPV: EvaluationLine[] = [
          {
            move: 'Nf3',
            score: 0.15,
            depth: engineSettings.depth,
            pv: ['Nf3', 'd6', 'e4', 'Nf6'],
            nodes: 1250000,
          },
          {
            move: 'e4',
            score: 0.12,
            depth: engineSettings.depth,
            pv: ['e4', 'e5', 'Nf3', 'Nc6'],
            nodes: 1180000,
          },
          {
            move: 'd4',
            score: 0.08,
            depth: engineSettings.depth,
            pv: ['d4', 'd5', 'c4', 'e6'],
            nodes: 1050000,
          },
        ];

        setEvaluation(mockEvaluation);
        setMultiPVLines(mockMultiPV);
        setEvaluationHistory(prev => [mockEvaluation, ...prev.slice(0, 9)]);
      }, 500);

      return () => clearTimeout(timer);
    }
  }, [position, isAnalyzing, engineSettings.depth]);

  const formatScore = (score: number, mate?: number) => {
    if (mate !== undefined) {
      return mate > 0 ? `#${mate}` : `#${mate}`;
    }
    return score > 0 ? `+${score.toFixed(2)}` : score.toFixed(2);
  };

  const getScoreColor = (score: number, mate?: number) => {
    if (mate !== undefined) {
      return mate > 0 ? 'text-green-600' : 'text-red-600';
    }
    if (score > 0.5) return 'text-green-600';
    if (score < -0.5) return 'text-red-600';
    return 'text-gray-700';
  };

  const getEvaluationBar = (score: number, mate?: number) => {
    let percentage = 50;

    if (mate !== undefined) {
      percentage = mate > 0 ? 95 : 5;
    } else {
      // Convert score to percentage (clamped between 5% and 95%)
      percentage = Math.max(5, Math.min(95, 50 + (score * 25)));
    }

    return percentage;
  };

  const formatNodes = (nodes: number) => {
    if (nodes >= 1000000) {
      return `${(nodes / 1000000).toFixed(1)}M`;
    }
    if (nodes >= 1000) {
      return `${(nodes / 1000).toFixed(0)}k`;
    }
    return nodes.toString();
  };

  const formatTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString();
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b">
        <div className="flex items-center space-x-3">
          <h3 className="text-lg font-semibold text-gray-900">Position Evaluation</h3>
          {isAnalyzing && (
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              <span className="text-sm text-green-600">Analyzing...</span>
            </div>
          )}
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setShowSettings(!showSettings)}
            className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-md transition-colors"
            title="Engine Settings"
          >
            ⚙️
          </button>
          <button
            className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-md transition-colors"
            title="Stop Analysis"
          >
            ⏹️
          </button>
        </div>
      </div>

      {/* Engine Settings */}
      {showSettings && (
        <div className="p-4 bg-gray-50 border-b">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Depth</label>
              <input
                type="number"
                value={engineSettings.depth}
                onChange={(e) => setEngineSettings(prev => ({ ...prev, depth: parseInt(e.target.value) || 20 }))}
                className="w-full border border-gray-300 rounded-md px-2 py-1 text-sm"
                min="1"
                max="50"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Multi-PV</label>
              <input
                type="number"
                value={engineSettings.multiPV}
                onChange={(e) => setEngineSettings(prev => ({ ...prev, multiPV: parseInt(e.target.value) || 3 }))}
                className="w-full border border-gray-300 rounded-md px-2 py-1 text-sm"
                min="1"
                max="10"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Threads</label>
              <input
                type="number"
                value={engineSettings.threads}
                onChange={(e) => setEngineSettings(prev => ({ ...prev, threads: parseInt(e.target.value) || 4 }))}
                className="w-full border border-gray-300 rounded-md px-2 py-1 text-sm"
                min="1"
                max="16"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Hash (MB)</label>
              <input
                type="number"
                value={engineSettings.hashSize}
                onChange={(e) => setEngineSettings(prev => ({ ...prev, hashSize: parseInt(e.target.value) || 256 }))}
                className="w-full border border-gray-300 rounded-md px-2 py-1 text-sm"
                min="16"
                max="4096"
              />
            </div>
          </div>
        </div>
      )}

      {/* Main Evaluation */}
      {evaluation && (
        <div className="p-4 border-b">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-4">
              <div className="text-center">
                <div className={`text-2xl font-bold ${getScoreColor(evaluation.score, evaluation.mate)}`}>
                  {formatScore(evaluation.score, evaluation.mate)}
                </div>
                <div className="text-xs text-gray-500">Evaluation</div>
              </div>
              <div className="text-center">
                <div className="text-lg font-semibold text-gray-900">{evaluation.bestMove}</div>
                <div className="text-xs text-gray-500">Best Move</div>
              </div>
              <div className="text-center">
                <div className="text-lg font-semibold text-blue-600">{evaluation.depth}</div>
                <div className="text-xs text-gray-500">Depth</div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-sm text-gray-600">{evaluation.engineName}</div>
              <div className="text-xs text-gray-500">{formatTime(evaluation.evaluationTime)}</div>
            </div>
          </div>

          {/* Evaluation Bar */}
          <div className="relative">
            <div className="w-full h-6 bg-red-200 rounded-lg overflow-hidden">
              <div
                className="h-full bg-green-400 transition-all duration-500"
                style={{ width: `${getEvaluationBar(evaluation.score, evaluation.mate)}%` }}
              ></div>
            </div>
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-0.5 h-full bg-gray-700"></div>
            </div>
            <div className="flex justify-between text-xs text-gray-600 mt-1">
              <span>Black Advantage</span>
              <span>Equal</span>
              <span>White Advantage</span>
            </div>
          </div>

          {/* Principal Variation */}
          <div className="mt-4">
            <div className="flex items-center space-x-2 mb-2">
              <span className="text-sm font-medium text-gray-700">Principal Variation:</span>
            </div>
            <div className="flex flex-wrap gap-1">
              {evaluation.principalVariation.map((move, index) => (
                <button
                  key={index}
                  onClick={() => onMoveSelect?.(move)}
                  className="px-2 py-1 text-sm bg-blue-100 text-blue-700 rounded hover:bg-blue-200 transition-colors"
                >
                  {Math.floor(index / 2) + 1}{index % 2 === 0 ? '.' : '...'} {move}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Multi-PV Lines */}
      {showMultiPV && multiPVLines.length > 0 && (
        <div className="p-4 border-b">
          <h4 className="text-sm font-medium text-gray-700 mb-3">Alternative Moves</h4>
          <div className="space-y-2">
            {multiPVLines.map((line, index) => (
              <div
                key={index}
                className="flex items-center justify-between p-2 bg-gray-50 rounded-lg hover:bg-gray-100 cursor-pointer transition-colors"
                onClick={() => onMoveSelect?.(line.move)}
              >
                <div className="flex items-center space-x-3">
                  <div className="text-center min-w-[24px]">
                    <div className="text-xs text-gray-500">#{index + 1}</div>
                  </div>
                  <div className="font-medium text-gray-900">{line.move}</div>
                  <div className={`text-sm font-semibold ${getScoreColor(line.score)}`}>
                    {formatScore(line.score)}
                  </div>
                </div>
                <div className="flex items-center space-x-4 text-xs text-gray-500">
                  <span>d{line.depth}</span>
                  <span>{formatNodes(line.nodes)} nodes</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Evaluation History */}
      <div className="p-4">
        <h4 className="text-sm font-medium text-gray-700 mb-3">Evaluation History</h4>
        <div className="space-y-2 max-h-48 overflow-y-auto">
          {evaluationHistory.map((eval, index) => (
            <div key={index} className="flex items-center justify-between text-sm p-2 bg-gray-50 rounded">
              <div className="flex items-center space-x-3">
                <span className="font-medium">{eval.bestMove}</span>
                <span className={`font-semibold ${getScoreColor(eval.score, eval.mate)}`}>
                  {formatScore(eval.score, eval.mate)}
                </span>
              </div>
              <div className="flex items-center space-x-2 text-xs text-gray-500">
                <span>d{eval.depth}</span>
                <span>{formatTime(eval.evaluationTime)}</span>
              </div>
            </div>
          ))}
          {evaluationHistory.length === 0 && (
            <div className="text-center text-gray-500 text-sm py-4">
              No evaluation history yet
            </div>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="p-4 border-t bg-gray-50">
        <div className="flex space-x-2">
          <button className="flex-1 px-3 py-2 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors">
            📋 Copy PV
          </button>
          <button className="flex-1 px-3 py-2 text-sm text-blue-600 border border-blue-600 rounded-md hover:bg-blue-50 transition-colors">
            💾 Save Analysis
          </button>
          <button className="flex-1 px-3 py-2 text-sm text-green-600 border border-green-600 rounded-md hover:bg-green-50 transition-colors">
            🔄 Restart Engine
          </button>
        </div>
      </div>

      {/* No Evaluation State */}
      {!evaluation && !isAnalyzing && (
        <div className="p-8 text-center">
          <div className="text-4xl mb-4">⚡</div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">Ready to Analyze</h3>
          <p className="text-gray-600 mb-4">Start analysis to see real-time position evaluation</p>
          <button className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors">
            🚀 Start Analysis
          </button>
        </div>
      )}
    </div>
  );
}