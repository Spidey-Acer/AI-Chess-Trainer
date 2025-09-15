'use client';

import React, { useState, useEffect } from 'react';
import { ChessBoard } from '@chessmind/ui';
import { useGameStore } from '@chessmind/chess-engine';
import { GameAnalysisPanel } from './components/game-analysis-panel';
import { MistakeAnalysis } from './components/mistake-analysis';
import { PerformanceMetrics } from './components/performance-metrics';
import { AICoachChat } from './components/ai-coach-chat';
import { AnalysisControls } from './components/analysis-controls';
import { WeaknessInsights } from './components/weakness-insights';

export default function AnalysisDashboard() {
  const {
    gameState,
    loadPGN,
    resetGame,
    loadFEN,
    toggleAnalysis,
    showAnalysis,
  } = useGameStore();

  const [selectedAnalysisType, setSelectedAnalysisType] = useState<'overview' | 'mistakes' | 'performance' | 'weaknesses'>('overview');
  const [selectedMove, setSelectedMove] = useState<number | null>(null);
  const [analysisDepth, setAnalysisDepth] = useState(15);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const text = await file.text();
      try {
        loadPGN(text);
        setIsAnalyzing(true);
        // Trigger game analysis
        setTimeout(() => setIsAnalyzing(false), 3000); // Simulate analysis time
      } catch (error) {
        console.error('Failed to load PGN:', error);
      }
    }
  };

  const handleAnalyzePosition = () => {
    setIsAnalyzing(true);
    // Trigger position analysis
    setTimeout(() => setIsAnalyzing(false), 2000);
  };

  const demoGames = [
    {
      name: 'Kasparov vs Deep Blue (1997)',
      pgn: `[Event "IBM Man-Machine, New York USA"]
[Date "1997.05.11"]
[White "Kasparov, Garry"]
[Black "Deep Blue"]
[Result "0-1"]

1.e4 e5 2.Nf3 Nc6 3.Bb5 a6 4.Ba4 Nf6 5.O-O Be7 6.Re1 b5 7.Bb3 d6 8.c3 O-O 9.h3 Nb8 10.d4 Nbd7 11.c4 c6 12.cxb5 axb5 13.Nc3 Bb7 14.Bg5 b4 15.Nb1 h6 16.Bh4 c5 17.dxe5 Nxe4 18.Bxe7 Qxe7 19.exd6 Qf6 20.Nbd2 Nxd6 21.Nc4 Nxc4 22.Bxc4 Nb6 23.Ne5 Rae8 24.Bxf7+ Rxf7 25.Nxf7 Rxe1+ 26.Qxe1 Kxf7 27.Qe3 Qg5 28.Qxg5 hxg5 29.b3 Ke6 30.a3 Kd6 31.axb4 cxb4 32.Ra5 Nd5 33.f3 Bc8 34.Kf2 Bf5 35.Ra7 g6 36.Ra6+ Kc5 37.Ke1 Nf4 38.g3 Nxh3 39.Kd2 Kb5 40.Rd6 Kc5 41.Ra6 Nf2 42.g4 Bd3 43.Re6 1/2-1/2`,
    },
    {
      name: 'Fischer vs Spassky (1972)',
      pgn: `[Event "World Championship 21th"]
[Date "1972.07.23"]
[White "Fischer, Robert James"]
[Black "Spassky, Boris V"]
[Result "1-0"]

1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 a6 6.Bg5 e6 7.f4 Be7 8.Qf3 Qc7 9.O-O-O Nbd7 10.g4 b5 11.Bxf6 Nxf6 12.g5 Nd7 13.f5 Nc5 14.f6 gxf6 15.gxf6 Bf8 16.Rg1 h5 17.Rg3 Bd7 18.Re3 Rc8 19.Qh3 Rh6 20.Qxh5 Rxf6 21.Qg5 Rg6 22.Qxg6 fxg6 23.Nxe6 Bxe6 24.Rxe6+ Kd8 25.Rxg6 Bh6+ 26.Rd2 Rf8 27.Rd1 Rf1+ 28.Rxf1 1-0`,
    },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Chess Analysis Dashboard</h1>
              <p className="text-gray-600">Deep game analysis with AI-powered insights</p>
            </div>
            <div className="flex items-center space-x-3">
              <input
                type="file"
                accept=".pgn"
                onChange={handleFileUpload}
                className="hidden"
                id="pgn-upload"
              />
              <label
                htmlFor="pgn-upload"
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 cursor-pointer transition-colors"
              >
                Upload PGN
              </label>
              <button
                onClick={handleAnalyzePosition}
                disabled={isAnalyzing}
                className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50 transition-colors"
              >
                {isAnalyzing ? 'Analyzing...' : 'Analyze Position'}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Chess Board and Controls */}
          <div className="lg:col-span-2 space-y-6">
            {/* Chess Board */}
            <div className="bg-white rounded-lg shadow-sm border p-6">
              <div className="flex justify-center">
                <ChessBoard
                  width={480}
                  height={480}
                  showCoordinates={true}
                  showLastMove={true}
                />
              </div>
            </div>

            {/* Analysis Controls */}
            <AnalysisControls
              analysisDepth={analysisDepth}
              onDepthChange={setAnalysisDepth}
              isAnalyzing={isAnalyzing}
              onStartAnalysis={handleAnalyzePosition}
              selectedMove={selectedMove}
              onMoveSelect={setSelectedMove}
              totalMoves={gameState.moves.length}
            />

            {/* Demo Games */}
            <div className="bg-white rounded-lg shadow-sm border p-4">
              <h3 className="font-medium text-gray-900 mb-3">Load Demo Games</h3>
              <div className="space-y-2">
                {demoGames.map((game, index) => (
                  <button
                    key={index}
                    onClick={() => {
                      loadPGN(game.pgn);
                      setIsAnalyzing(true);
                      setTimeout(() => setIsAnalyzing(false), 2000);
                    }}
                    className="w-full text-left px-3 py-2 text-sm bg-gray-50 hover:bg-gray-100 rounded-md transition-colors"
                  >
                    {game.name}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Analysis Panels */}
          <div className="lg:col-span-2 space-y-6">
            {/* Analysis Type Selector */}
            <div className="bg-white rounded-lg shadow-sm border">
              <div className="flex border-b">
                {[
                  { key: 'overview', label: 'Overview', icon: '📊' },
                  { key: 'mistakes', label: 'Mistakes', icon: '⚠️' },
                  { key: 'performance', label: 'Performance', icon: '📈' },
                  { key: 'weaknesses', label: 'Weaknesses', icon: '🎯' },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    onClick={() => setSelectedAnalysisType(tab.key as any)}
                    className={`flex-1 px-4 py-3 text-sm font-medium text-center border-b-2 transition-colors ${
                      selectedAnalysisType === tab.key
                        ? 'border-blue-500 text-blue-600 bg-blue-50'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    <span className="mr-2">{tab.icon}</span>
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="p-6">
                {selectedAnalysisType === 'overview' && (
                  <GameAnalysisPanel
                    gameState={gameState}
                    selectedMove={selectedMove}
                    isAnalyzing={isAnalyzing}
                  />
                )}
                {selectedAnalysisType === 'mistakes' && (
                  <MistakeAnalysis
                    gameState={gameState}
                    onMoveSelect={setSelectedMove}
                  />
                )}
                {selectedAnalysisType === 'performance' && (
                  <PerformanceMetrics
                    gameState={gameState}
                  />
                )}
                {selectedAnalysisType === 'weaknesses' && (
                  <WeaknessInsights />
                )}
              </div>
            </div>

            {/* AI Coach Chat */}
            <AICoachChat
              gameState={gameState}
              selectedMove={selectedMove}
            />
          </div>
        </div>
      </div>
    </div>
  );
}