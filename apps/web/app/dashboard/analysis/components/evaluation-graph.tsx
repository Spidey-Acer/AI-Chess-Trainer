'use client';

import React, { useState, useMemo } from 'react';

interface EvaluationPoint {
  moveNumber: number;
  evaluation: number;
  mate?: number;
  move: string;
  fen: string;
}

interface EvaluationGraphProps {
  evaluations: EvaluationPoint[];
  currentMoveIndex?: number;
  onMoveSelect?: (moveIndex: number) => void;
  height?: number;
  showMoveLabels?: boolean;
}

export function EvaluationGraph({
  evaluations,
  currentMoveIndex = -1,
  onMoveSelect,
  height = 200,
  showMoveLabels = true,
}: EvaluationGraphProps) {
  const [hoveredPoint, setHoveredPoint] = useState<number | null>(null);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [showBlunders, setShowBlunders] = useState(true);

  const chartWidth = 800;
  const chartHeight = height;
  const padding = { top: 20, right: 20, bottom: 40, left: 60 };
  const graphWidth = chartWidth - padding.left - padding.right;
  const graphHeight = chartHeight - padding.top - padding.bottom;

  // Calculate evaluation range and scale
  const { minEval, maxEval, evaluationRange } = useMemo(() => {
    const evals = evaluations.map(point => {
      if (point.mate !== undefined) {
        return point.mate > 0 ? 10 : -10; // Treat mate as extreme evaluation
      }
      return Math.max(-5, Math.min(5, point.evaluation)); // Clamp between -5 and 5
    });

    const min = Math.min(-2, Math.min(...evals));
    const max = Math.max(2, Math.max(...evals));
    const range = max - min;

    return {
      minEval: min,
      maxEval: max,
      evaluationRange: range,
    };
  }, [evaluations]);

  // Convert evaluation to y-coordinate
  const getYCoordinate = (evaluation: number, mate?: number) => {
    let eval = evaluation;
    if (mate !== undefined) {
      eval = mate > 0 ? 10 : -10;
    }
    eval = Math.max(minEval, Math.min(maxEval, eval));
    return padding.top + ((maxEval - eval) / evaluationRange) * graphHeight;
  };

  // Convert move number to x-coordinate
  const getXCoordinate = (moveIndex: number) => {
    const totalMoves = Math.max(1, evaluations.length - 1);
    return padding.left + (moveIndex / totalMoves) * graphWidth;
  };

  // Detect blunders (significant evaluation drops)
  const blunders = useMemo(() => {
    const blunderThreshold = 1.0; // Evaluation drop of 1.0 or more
    const blunderMoves: number[] = [];

    for (let i = 1; i < evaluations.length; i++) {
      const prev = evaluations[i - 1];
      const curr = evaluations[i];

      if (prev.mate || curr.mate) continue; // Skip mate positions

      const evalDrop = Math.abs(curr.evaluation - prev.evaluation);
      if (evalDrop >= blunderThreshold) {
        blunderMoves.push(i);
      }
    }

    return blunderMoves;
  }, [evaluations]);

  // Generate SVG path for the evaluation curve
  const evaluationPath = useMemo(() => {
    if (evaluations.length < 2) return '';

    const points = evaluations.map((point, index) => {
      const x = getXCoordinate(index);
      const y = getYCoordinate(point.evaluation, point.mate);
      return `${x},${y}`;
    });

    return `M ${points.join(' L ')}`;
  }, [evaluations, minEval, maxEval, evaluationRange]);

  // Format evaluation for display
  const formatEvaluation = (evaluation: number, mate?: number) => {
    if (mate !== undefined) {
      return mate > 0 ? `#${mate}` : `#${mate}`;
    }
    return evaluation > 0 ? `+${evaluation.toFixed(1)}` : evaluation.toFixed(1);
  };

  // Get evaluation color
  const getEvaluationColor = (evaluation: number, mate?: number) => {
    if (mate !== undefined) {
      return mate > 0 ? '#10b981' : '#ef4444';
    }
    if (evaluation > 1) return '#10b981';
    if (evaluation < -1) return '#ef4444';
    return '#6b7280';
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b">
        <h3 className="text-lg font-semibold text-gray-900">Evaluation Graph</h3>
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setShowBlunders(!showBlunders)}
            className={`px-3 py-1 text-sm rounded-md transition-colors ${
              showBlunders
                ? 'bg-red-100 text-red-700'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            ⚠️ Blunders
          </button>
          <div className="flex items-center space-x-1">
            <button
              onClick={() => setZoomLevel(Math.max(0.5, zoomLevel - 0.5))}
              className="p-1 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded"
            >
              🔍-
            </button>
            <button
              onClick={() => setZoomLevel(Math.min(3, zoomLevel + 0.5))}
              className="p-1 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded"
            >
              🔍+
            </button>
          </div>
        </div>
      </div>

      {/* Graph */}
      <div className="p-4">
        {evaluations.length > 0 ? (
          <div className="relative">
            <svg
              width={chartWidth}
              height={chartHeight}
              className="border rounded-lg bg-gray-50"
              onMouseLeave={() => setHoveredPoint(null)}
            >
              {/* Grid lines */}
              <defs>
                <pattern id="grid" width="40" height="20" patternUnits="userSpaceOnUse">
                  <path d="M 40 0 L 0 0 0 20" fill="none" stroke="#e5e7eb" strokeWidth="1"/>
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#grid)" />

              {/* Zero line */}
              <line
                x1={padding.left}
                y1={getYCoordinate(0)}
                x2={chartWidth - padding.right}
                y2={getYCoordinate(0)}
                stroke="#374151"
                strokeWidth="2"
                strokeDasharray="5,5"
                opacity="0.7"
              />

              {/* Y-axis labels */}
              {[-3, -2, -1, 0, 1, 2, 3].map(value => (
                <g key={value}>
                  <line
                    x1={padding.left - 5}
                    y1={getYCoordinate(value)}
                    x2={padding.left}
                    y2={getYCoordinate(value)}
                    stroke="#6b7280"
                    strokeWidth="1"
                  />
                  <text
                    x={padding.left - 10}
                    y={getYCoordinate(value) + 4}
                    textAnchor="end"
                    className="text-xs fill-gray-600"
                  >
                    {value > 0 ? `+${value}` : value}
                  </text>
                </g>
              ))}

              {/* Evaluation curve */}
              <path
                d={evaluationPath}
                fill="none"
                stroke="#3b82f6"
                strokeWidth="2"
                strokeLinejoin="round"
                strokeLinecap="round"
              />

              {/* Evaluation points */}
              {evaluations.map((point, index) => {
                const x = getXCoordinate(index);
                const y = getYCoordinate(point.evaluation, point.mate);
                const isHovered = hoveredPoint === index;
                const isCurrent = currentMoveIndex === index;
                const isBlunder = showBlunders && blunders.includes(index);

                return (
                  <g key={index}>
                    {/* Blunder marker */}
                    {isBlunder && (
                      <circle
                        cx={x}
                        cy={y}
                        r="8"
                        fill="#fca5a5"
                        stroke="#ef4444"
                        strokeWidth="2"
                        opacity="0.8"
                      />
                    )}

                    {/* Point */}
                    <circle
                      cx={x}
                      cy={y}
                      r={isCurrent ? "6" : isHovered ? "5" : "3"}
                      fill={getEvaluationColor(point.evaluation, point.mate)}
                      stroke="white"
                      strokeWidth="2"
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredPoint(index)}
                      onClick={() => onMoveSelect?.(index)}
                    />

                    {/* Move labels */}
                    {showMoveLabels && (index % 2 === 0 || isHovered || isCurrent) && (
                      <text
                        x={x}
                        y={chartHeight - padding.bottom + 15}
                        textAnchor="middle"
                        className={`text-xs ${isCurrent ? 'fill-blue-600 font-semibold' : 'fill-gray-600'}`}
                      >
                        {Math.floor(point.moveNumber / 2) + 1}
                      </text>
                    )}
                  </g>
                );
              })}

              {/* Hover tooltip */}
              {hoveredPoint !== null && evaluations[hoveredPoint] && (
                <g>
                  <rect
                    x={getXCoordinate(hoveredPoint) - 30}
                    y={getYCoordinate(evaluations[hoveredPoint].evaluation, evaluations[hoveredPoint].mate) - 25}
                    width="60"
                    height="20"
                    fill="black"
                    fillOpacity="0.8"
                    rx="4"
                  />
                  <text
                    x={getXCoordinate(hoveredPoint)}
                    y={getYCoordinate(evaluations[hoveredPoint].evaluation, evaluations[hoveredPoint].mate) - 10}
                    textAnchor="middle"
                    className="text-xs fill-white font-medium"
                  >
                    {formatEvaluation(evaluations[hoveredPoint].evaluation, evaluations[hoveredPoint].mate)}
                  </text>
                </g>
              )}
            </svg>

            {/* Legend */}
            <div className="mt-4 flex items-center justify-between text-sm text-gray-600">
              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                  <span>Evaluation</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                  <span>White Advantage</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                  <span>Black Advantage</span>
                </div>
                {showBlunders && (
                  <div className="flex items-center space-x-2">
                    <div className="w-3 h-3 bg-red-300 border border-red-500 rounded-full"></div>
                    <span>Blunder</span>
                  </div>
                )}
              </div>
              <div>
                Move {currentMoveIndex + 1} of {evaluations.length}
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center py-12">
            <div className="text-4xl mb-4">📈</div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Evaluation Data</h3>
            <p className="text-gray-600">Evaluation graph will appear as moves are analyzed</p>
          </div>
        )}
      </div>

      {/* Blunder Analysis */}
      {showBlunders && blunders.length > 0 && (
        <div className="p-4 border-t bg-red-50">
          <h4 className="text-sm font-medium text-red-900 mb-2">Detected Blunders</h4>
          <div className="space-y-1">
            {blunders.slice(0, 3).map((moveIndex) => {
              const point = evaluations[moveIndex];
              const prevPoint = evaluations[moveIndex - 1];
              if (!point || !prevPoint) return null;

              const evalDrop = Math.abs(point.evaluation - prevPoint.evaluation);
              return (
                <div
                  key={moveIndex}
                  className="flex items-center justify-between p-2 bg-white rounded border cursor-pointer hover:bg-gray-50"
                  onClick={() => onMoveSelect?.(moveIndex)}
                >
                  <div className="flex items-center space-x-2">
                    <span className="text-red-600">⚠️</span>
                    <span className="font-medium">Move {Math.floor(point.moveNumber / 2) + 1}</span>
                    <span className="text-gray-600">{point.move}</span>
                  </div>
                  <span className="text-red-600 font-medium">
                    -{evalDrop.toFixed(1)}
                  </span>
                </div>
              );
            })}
            {blunders.length > 3 && (
              <div className="text-center text-red-600 text-sm">
                +{blunders.length - 3} more blunders
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}