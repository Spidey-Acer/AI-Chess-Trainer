'use client';

import React, { useState } from 'react';

interface WeaknessData {
  category: string;
  severity: 'high' | 'medium' | 'low';
  description: string;
  examples: string[];
  improvement: string;
  icon: string;
}

export function WeaknessInsights() {
  const [selectedWeakness, setSelectedWeakness] = useState<string | null>(null);

  // Mock weakness data - in production this would come from your analysis engine
  const weaknesses: WeaknessData[] = [
    {
      category: 'Tactical Awareness',
      severity: 'high',
      description: 'Missing tactical opportunities and falling for simple combinations',
      examples: [
        'Missed knight fork on move 23',
        'Overlooked pin along the d-file',
        'Failed to see back-rank mate threat',
      ],
      improvement: 'Practice tactical puzzles daily, focusing on pattern recognition. Start with simple 2-move tactics and gradually increase complexity.',
      icon: '⚡',
    },
    {
      category: 'Endgame Technique',
      severity: 'high',
      description: 'Struggling with basic endgame positions and king activity',
      examples: [
        'Passive king in King + Pawn endgame',
        'Inefficient rook placement in rook endgame',
        'Missed winning technique in opposite-colored bishops',
      ],
      improvement: 'Study fundamental endgame patterns: K+P vs K, basic rook endgames, and key bishop/knight endings.',
      icon: '👑',
    },
    {
      category: 'Time Management',
      severity: 'medium',
      description: 'Inconsistent time usage leading to time pressure in critical moments',
      examples: [
        'Spent too much time on opening moves',
        'Rushed important middlegame decisions',
        'Time trouble in complex endgame',
      ],
      improvement: 'Use the 40-40-20 time allocation rule. Practice playing with shorter time controls to improve decision speed.',
      icon: '⏰',
    },
    {
      category: 'Positional Understanding',
      severity: 'medium',
      description: 'Difficulty evaluating positions without immediate tactics',
      examples: [
        'Exchanged good bishop for bad knight',
        'Created unnecessary pawn weaknesses',
        'Poor piece coordination in closed positions',
      ],
      improvement: 'Study classical games and focus on positional principles: pawn structure, piece activity, and space advantage.',
      icon: '🏗️',
    },
    {
      category: 'Opening Preparation',
      severity: 'low',
      description: 'Limited opening repertoire and theoretical knowledge',
      examples: [
        'Unfamiliar with main line responses',
        'Repeated same opening setup regardless of opponent moves',
        'Lost time thinking in known positions',
      ],
      improvement: 'Choose 2-3 openings for each color and study them deeply. Learn the key ideas rather than memorizing moves.',
      icon: '🏁',
    },
    {
      category: 'Calculation Depth',
      severity: 'medium',
      description: 'Superficial calculation leading to overlooked consequences',
      examples: [
        'Stopped calculating after opponent\'s first response',
        'Missed 3-move tactical sequence',
        'Inaccurate evaluation of forcing variations',
      ],
      improvement: 'Practice calculating 3-5 moves deep in tactical positions. Use the "tree" method: analyze all candidate moves systematically.',
      icon: '🧮',
    },
  ];

  const getSeverityColor = (severity: WeaknessData['severity']) => {
    switch (severity) {
      case 'high': return 'border-red-500 bg-red-50 text-red-700';
      case 'medium': return 'border-yellow-500 bg-yellow-50 text-yellow-700';
      case 'low': return 'border-green-500 bg-green-50 text-green-700';
    }
  };

  const getSeverityBadgeColor = (severity: WeaknessData['severity']) => {
    switch (severity) {
      case 'high': return 'bg-red-100 text-red-800';
      case 'medium': return 'bg-yellow-100 text-yellow-800';
      case 'low': return 'bg-green-100 text-green-800';
    }
  };

  const getSeverityPriority = (severity: WeaknessData['severity']) => {
    switch (severity) {
      case 'high': return 'High Priority';
      case 'medium': return 'Medium Priority';
      case 'low': return 'Low Priority';
    }
  };

  const trainingPlans = {
    'Tactical Awareness': {
      daily: 'Solve 15-20 tactical puzzles',
      weekly: 'Complete tactical themes training',
      resources: ['Chess.com Tactics', 'ChessTempo', 'Lichess Puzzle Storm'],
    },
    'Endgame Technique': {
      daily: 'Practice 1 endgame position',
      weekly: 'Study 2-3 theoretical endings',
      resources: ['Dvoretsky\'s Endgame Manual', 'Chess.com Endgame Trainer'],
    },
    'Time Management': {
      daily: 'Play 2-3 rapid games with focus on time',
      weekly: 'Analyze time usage in recent games',
      resources: ['Time management articles', 'Rapid tournaments'],
    },
    'Positional Understanding': {
      daily: 'Analyze 1 master game',
      weekly: 'Study pawn structures',
      resources: ['My System by Nimzowitsch', 'Positional Chess Handbook'],
    },
    'Opening Preparation': {
      daily: 'Review opening lines for 15 minutes',
      weekly: 'Learn new variation in main opening',
      resources: ['ChessBase', 'Opening databases', 'Master games'],
    },
    'Calculation Depth': {
      daily: 'Practice calculation exercises',
      weekly: 'Analyze complex tactical positions',
      resources: ['Calculation training books', 'Analysis software'],
    },
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-medium text-gray-900">Chess Weaknesses Analysis</h3>
        <div className="text-sm text-gray-600">
          Based on recent games and performance patterns
        </div>
      </div>

      {/* Weakness Overview */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="text-center p-4 bg-red-50 rounded-lg">
          <div className="text-2xl font-bold text-red-600">
            {weaknesses.filter(w => w.severity === 'high').length}
          </div>
          <div className="text-sm text-red-700">High Priority</div>
        </div>
        <div className="text-center p-4 bg-yellow-50 rounded-lg">
          <div className="text-2xl font-bold text-yellow-600">
            {weaknesses.filter(w => w.severity === 'medium').length}
          </div>
          <div className="text-sm text-yellow-700">Medium Priority</div>
        </div>
        <div className="text-center p-4 bg-green-50 rounded-lg">
          <div className="text-2xl font-bold text-green-600">
            {weaknesses.filter(w => w.severity === 'low').length}
          </div>
          <div className="text-sm text-green-700">Low Priority</div>
        </div>
      </div>

      {/* Weakness List */}
      <div className="space-y-3">
        {weaknesses.map((weakness, index) => (
          <div
            key={index}
            className={`border-l-4 rounded-lg p-4 cursor-pointer transition-all ${getSeverityColor(weakness.severity)} ${
              selectedWeakness === weakness.category ? 'ring-2 ring-blue-500' : ''
            }`}
            onClick={() => setSelectedWeakness(
              selectedWeakness === weakness.category ? null : weakness.category
            )}
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center space-x-3">
                <span className="text-2xl">{weakness.icon}</span>
                <div>
                  <div className="flex items-center space-x-2">
                    <h4 className="font-medium text-gray-900">{weakness.category}</h4>
                    <span className={`px-2 py-1 rounded text-xs font-medium ${getSeverityBadgeColor(weakness.severity)}`}>
                      {getSeverityPriority(weakness.severity)}
                    </span>
                  </div>
                  <p className="text-sm text-gray-700 mt-1">{weakness.description}</p>
                </div>
              </div>
              <svg
                className={`w-5 h-5 text-gray-400 transition-transform ${
                  selectedWeakness === weakness.category ? 'rotate-180' : ''
                }`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </div>

            {/* Expanded Details */}
            {selectedWeakness === weakness.category && (
              <div className="mt-4 space-y-4 border-t pt-4">
                {/* Examples */}
                <div>
                  <h5 className="font-medium text-gray-900 mb-2">Examples from Recent Games:</h5>
                  <ul className="space-y-1">
                    {weakness.examples.map((example, idx) => (
                      <li key={idx} className="text-sm text-gray-700 flex items-start space-x-2">
                        <span className="text-red-400 mt-1">•</span>
                        <span>{example}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Improvement Plan */}
                <div>
                  <h5 className="font-medium text-gray-900 mb-2">Improvement Strategy:</h5>
                  <p className="text-sm text-gray-700 bg-white p-3 rounded border">
                    {weakness.improvement}
                  </p>
                </div>

                {/* Training Plan */}
                {trainingPlans[weakness.category] && (
                  <div>
                    <h5 className="font-medium text-gray-900 mb-2">Training Plan:</h5>
                    <div className="bg-white rounded border p-3 space-y-2">
                      <div className="text-sm">
                        <span className="font-medium text-gray-700">Daily:</span>
                        <span className="ml-2 text-gray-600">
                          {trainingPlans[weakness.category].daily}
                        </span>
                      </div>
                      <div className="text-sm">
                        <span className="font-medium text-gray-700">Weekly:</span>
                        <span className="ml-2 text-gray-600">
                          {trainingPlans[weakness.category].weekly}
                        </span>
                      </div>
                      <div className="text-sm">
                        <span className="font-medium text-gray-700">Resources:</span>
                        <div className="ml-2 mt-1">
                          {trainingPlans[weakness.category].resources.map((resource, idx) => (
                            <span key={idx} className="inline-block bg-gray-100 text-gray-700 text-xs px-2 py-1 rounded mr-1 mb-1">
                              {resource}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Action Button */}
                <div className="pt-2">
                  <button className="px-4 py-2 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700 transition-colors">
                    Start Training Program
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Improvement Timeline */}
      <div className="bg-gray-50 rounded-lg p-6">
        <h4 className="font-medium text-gray-900 mb-4">Suggested Improvement Timeline</h4>
        <div className="space-y-3">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-red-100 text-red-600 rounded-full flex items-center justify-center text-sm font-bold">
              1
            </div>
            <div>
              <div className="font-medium text-gray-900">Weeks 1-2: Focus on High Priority Issues</div>
              <div className="text-sm text-gray-600">Tactical awareness and endgame technique</div>
            </div>
          </div>
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-yellow-100 text-yellow-600 rounded-full flex items-center justify-center text-sm font-bold">
              2
            </div>
            <div>
              <div className="font-medium text-gray-900">Weeks 3-4: Address Medium Priority Areas</div>
              <div className="text-sm text-gray-600">Time management and positional understanding</div>
            </div>
          </div>
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-green-100 text-green-600 rounded-full flex items-center justify-center text-sm font-bold">
              3
            </div>
            <div>
              <div className="font-medium text-gray-900">Weeks 5-6: Polish Low Priority Skills</div>
              <div className="text-sm text-gray-600">Opening preparation and calculation refinement</div>
            </div>
          </div>
        </div>
      </div>

      {/* Progress Tracking */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex items-center space-x-2 mb-2">
          <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
          </svg>
          <h4 className="font-medium text-blue-900">Track Your Progress</h4>
        </div>
        <p className="text-sm text-blue-700">
          This analysis updates automatically as you play more games. Focus on the high-priority areas first to see the biggest improvement in your chess strength.
        </p>
      </div>
    </div>
  );
}