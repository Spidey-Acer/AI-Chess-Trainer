'use client';

import React, { useState } from 'react';
import { OpeningExplorer } from './components/opening-explorer';
import { OpeningDatabase } from './components/opening-database';
import { OpeningTrainer } from './components/opening-trainer';

export default function OpeningsPage() {
  const [selectedTab, setSelectedTab] = useState<'explorer' | 'database' | 'trainer'>('explorer');
  const [selectedOpening, setSelectedOpening] = useState<string | null>(null);

  const tabs = [
    { id: 'explorer', label: 'Opening Explorer', icon: '🔍', description: 'Explore opening moves and statistics' },
    { id: 'database', label: 'Opening Database', icon: '📚', description: 'Browse comprehensive opening library' },
    { id: 'trainer', label: 'Opening Trainer', icon: '🎯', description: 'Practice your opening repertoire' },
  ];

  const getTabColor = (tabId: string) => {
    const colors = {
      explorer: 'text-blue-600 bg-blue-50 border-blue-500',
      database: 'text-green-600 bg-green-50 border-green-500',
      trainer: 'text-purple-600 bg-purple-50 border-purple-500',
    };
    return colors[tabId as keyof typeof colors] || 'text-gray-600 bg-gray-50 border-gray-500';
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Opening Book Explorer</h1>
              <p className="text-gray-600">Master chess openings with comprehensive analysis and training</p>
            </div>
            <div className="flex items-center space-x-3">
              <button className="px-4 py-2 text-blue-600 border border-blue-600 rounded-md hover:bg-blue-50 transition-colors">
                📁 Import PGN
              </button>
              <button className="px-4 py-2 text-green-600 border border-green-600 rounded-md hover:bg-green-50 transition-colors">
                📊 Statistics
              </button>
              <button className="px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700 transition-colors">
                🎲 Random Opening
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex space-x-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setSelectedTab(tab.id as any)}
                className={`flex flex-col items-center space-y-1 px-6 py-4 border-b-2 font-medium text-sm transition-colors ${
                  selectedTab === tab.id
                    ? getTabColor(tab.id)
                    : 'text-gray-500 border-transparent hover:text-gray-700 hover:bg-gray-50'
                }`}
              >
                <div className="flex items-center space-x-2">
                  <span className="text-lg">{tab.icon}</span>
                  <span>{tab.label}</span>
                </div>
                <span className="text-xs text-gray-500 hidden sm:block">{tab.description}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {selectedTab === 'explorer' && (
          <OpeningExplorer
            onOpeningSelect={setSelectedOpening}
            selectedOpening={selectedOpening}
          />
        )}

        {selectedTab === 'database' && (
          <OpeningDatabase
            onOpeningSelect={setSelectedOpening}
            selectedOpening={selectedOpening}
          />
        )}

        {selectedTab === 'trainer' && (
          <OpeningTrainer
            selectedOpening={selectedOpening}
          />
        )}
      </div>
    </div>
  );
}