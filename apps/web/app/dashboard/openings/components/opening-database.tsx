'use client';

import React, { useState } from 'react';

interface Opening {
  id: string;
  eco: string;
  name: string;
  variation?: string;
  moves: string[];
  popularity: number;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  description: string;
  mainIdeas: string[];
  commonMistakes: string[];
  famousGames: Array<{
    white: string;
    black: string;
    year: number;
    event: string;
    result: string;
  }>;
  relatedOpenings: string[];
}

interface OpeningDatabaseProps {
  onOpeningSelect?: (opening: string) => void;
  selectedOpening?: string | null;
}

export function OpeningDatabase({ onOpeningSelect, selectedOpening }: OpeningDatabaseProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'e4' | 'd4' | 'nf3' | 'other'>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<'all' | 'beginner' | 'intermediate' | 'advanced'>('all');
  const [sortBy, setSortBy] = useState<'popularity' | 'name' | 'eco'>('popularity');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [selectedOpeningDetail, setSelectedOpeningDetail] = useState<Opening | null>(null);

  // Mock opening database
  const openings: Opening[] = [
    {
      id: 'ruy-lopez',
      eco: 'C60-C99',
      name: 'Ruy López',
      variation: 'Spanish Opening',
      moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5'],
      popularity: 95,
      difficulty: 'intermediate',
      description: 'One of the oldest and most respected openings in chess, named after Spanish priest Ruy López. It aims for central control and long-term positional advantage.',
      mainIdeas: [
        'Control the center with e4',
        'Develop pieces quickly',
        'Attack the knight defending e5',
        'Prepare d3 and long-term pressure',
      ],
      commonMistakes: [
        'Playing a6 too early without preparation',
        'Neglecting kingside development',
        'Trading the light-squared bishop prematurely',
      ],
      famousGames: [
        { white: 'Capablanca', black: 'Marshall', year: 1909, event: 'New York', result: '1-0' },
        { white: 'Fischer', black: 'Spassky', year: 1972, event: 'World Championship', result: '1-0' },
      ],
      relatedOpenings: ['Italian Game', 'Scotch Game', 'Four Knights'],
    },
    {
      id: 'queens-gambit',
      eco: 'D06-D69',
      name: "Queen's Gambit",
      variation: 'Declined/Accepted',
      moves: ['d4', 'd5', 'c4'],
      popularity: 92,
      difficulty: 'intermediate',
      description: 'A classical opening that offers a pawn to gain central control and rapid development. Popular at all levels from beginner to world championship.',
      mainIdeas: [
        'Control the center with d4 and c4',
        'Gain space advantage',
        'Develop pieces harmoniously',
        'Create long-term pressure',
      ],
      commonMistakes: [
        'Accepting the gambit without understanding consequences',
        'Passive piece development',
        'Allowing isolated queen pawn structures',
      ],
      famousGames: [
        { white: 'Kasparov', black: 'Anand', year: 1995, event: 'PCA Championship', result: '1-0' },
        { white: 'Carlsen', black: 'Karjakin', year: 2016, event: 'World Championship', result: '1-0' },
      ],
      relatedOpenings: ['Catalan', 'English Opening', 'Nimzo-Indian'],
    },
    {
      id: 'sicilian-defense',
      eco: 'B20-B99',
      name: 'Sicilian Defense',
      variation: 'Various',
      moves: ['e4', 'c5'],
      popularity: 98,
      difficulty: 'advanced',
      description: 'The most popular and complex defense against 1.e4. Offers rich tactical and strategic possibilities for both sides.',
      mainIdeas: [
        'Fight for central control asymmetrically',
        'Create counterplay on the queenside',
        'Develop pieces actively',
        'Prepare tactical combinations',
      ],
      commonMistakes: [
        'Passive king safety',
        'Neglecting piece development',
        'Playing too aggressively too early',
      ],
      famousGames: [
        { white: 'Kasparov', black: 'Deep Blue', year: 1997, event: 'Match', result: '0-1' },
        { white: 'Tal', black: 'Botvinnik', year: 1960, event: 'World Championship', result: '1-0' },
      ],
      relatedOpenings: ['French Defense', 'Caro-Kann', 'Alekhine Defense'],
    },
    {
      id: 'italian-game',
      eco: 'C50-C59',
      name: 'Italian Game',
      moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4'],
      popularity: 88,
      difficulty: 'beginner',
      description: 'One of the oldest chess openings, focusing on quick development and attacking the f7 square. Excellent for beginners to learn opening principles.',
      mainIdeas: [
        'Rapid piece development',
        'Attack the weak f7 square',
        'Control the center',
        'Prepare for quick castling',
      ],
      commonMistakes: [
        'Playing Ng5 without proper preparation',
        'Neglecting king safety',
        'Overcommitting to attack',
      ],
      famousGames: [
        { white: 'Morphy', black: 'Duke of Brunswick', year: 1858, event: 'Paris Opera', result: '1-0' },
        { white: 'Caruana', black: 'Carlsen', year: 2018, event: 'World Championship', result: '1/2-1/2' },
      ],
      relatedOpenings: ['Ruy López', 'Scotch Game', 'King\'s Gambit'],
    },
    {
      id: 'french-defense',
      eco: 'C00-C19',
      name: 'French Defense',
      moves: ['e4', 'e6'],
      popularity: 85,
      difficulty: 'intermediate',
      description: 'A solid defense that leads to unique pawn structures and strategic complexity. Popular among positional players.',
      mainIdeas: [
        'Solid pawn structure',
        'Challenge white\'s center with d5',
        'Develop pieces behind pawn chain',
        'Create counterplay on the queenside',
      ],
      commonMistakes: [
        'Passive light-squared bishop',
        'Allowing space disadvantage',
        'Weak king safety',
      ],
      famousGames: [
        { white: 'Petrosian', black: 'Botvinnik', year: 1963, event: 'World Championship', result: '0-1' },
        { white: 'Short', black: 'Timman', year: 1991, event: 'Candidates', result: '0-1' },
      ],
      relatedOpenings: ['Caro-Kann', 'Sicilian Defense', 'Pirc Defense'],
    },
    {
      id: 'english-opening',
      eco: 'A10-A39',
      name: 'English Opening',
      moves: ['c4'],
      popularity: 78,
      difficulty: 'advanced',
      description: 'A flexible opening that can transpose into many different structures. Named after English master Howard Staunton.',
      mainIdeas: [
        'Control the center from the flank',
        'Flexible pawn structure',
        'Develop pieces harmoniously',
        'Transpose into favorable positions',
      ],
      commonMistakes: [
        'Lack of concrete plan',
        'Allowing opponent easy equality',
        'Premature pawn advances',
      ],
      famousGames: [
        { white: 'Botvinnik', black: 'Capablanca', year: 1938, event: 'AVRO', result: '1-0' },
        { white: 'Kramnik', black: 'Kasparov', year: 2000, event: 'World Championship', result: '1-0' },
      ],
      relatedOpenings: ['Queen\'s Gambit', 'Catalan', 'Nimzo-Indian'],
    },
  ];

  const categories = [
    { id: 'all', label: 'All Openings', count: openings.length },
    { id: 'e4', label: '1.e4 Openings', count: openings.filter(o => o.moves[0] === 'e4').length },
    { id: 'd4', label: '1.d4 Openings', count: openings.filter(o => o.moves[0] === 'd4').length },
    { id: 'nf3', label: '1.Nf3 Openings', count: openings.filter(o => o.moves[0] === 'Nf3').length },
    { id: 'other', label: 'Other Openings', count: openings.filter(o => !['e4', 'd4', 'Nf3'].includes(o.moves[0])).length },
  ];

  const filteredOpenings = openings.filter(opening => {
    const matchesSearch = opening.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         opening.eco.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         opening.variation?.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesCategory = selectedCategory === 'all' ||
                           (selectedCategory === 'e4' && opening.moves[0] === 'e4') ||
                           (selectedCategory === 'd4' && opening.moves[0] === 'd4') ||
                           (selectedCategory === 'nf3' && opening.moves[0] === 'Nf3') ||
                           (selectedCategory === 'other' && !['e4', 'd4', 'Nf3'].includes(opening.moves[0]));

    const matchesDifficulty = difficultyFilter === 'all' || opening.difficulty === difficultyFilter;

    return matchesSearch && matchesCategory && matchesDifficulty;
  });

  const sortedOpenings = [...filteredOpenings].sort((a, b) => {
    switch (sortBy) {
      case 'popularity': return b.popularity - a.popularity;
      case 'name': return a.name.localeCompare(b.name);
      case 'eco': return a.eco.localeCompare(b.eco);
      default: return 0;
    }
  });

  const getDifficultyColor = (difficulty: string) => {
    const colors = {
      beginner: 'bg-green-100 text-green-800',
      intermediate: 'bg-yellow-100 text-yellow-800',
      advanced: 'bg-red-100 text-red-800',
    };
    return colors[difficulty as keyof typeof colors] || 'bg-gray-100 text-gray-800';
  };

  const formatMoves = (moves: string[]) => {
    return moves.map((move, index) => {
      const moveNumber = Math.floor(index / 2) + 1;
      const isWhite = index % 2 === 0;
      return `${isWhite ? `${moveNumber}.` : '...'} ${move}`;
    }).join(' ');
  };

  return (
    <div className="space-y-6">
      {/* Filters and Search */}
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="lg:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-2">Search Openings</label>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name, ECO code, or variation..."
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Category</label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value as any)}
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-1 focus:ring-blue-500"
            >
              {categories.map(category => (
                <option key={category.id} value={category.id}>
                  {category.label} ({category.count})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Difficulty</label>
            <select
              value={difficultyFilter}
              onChange={(e) => setDifficultyFilter(e.target.value as any)}
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-1 focus:ring-blue-500"
            >
              <option value="all">All Levels</option>
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Sort & View</label>
            <div className="flex space-x-2">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="flex-1 border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-1 focus:ring-blue-500"
              >
                <option value="popularity">Popularity</option>
                <option value="name">Name</option>
                <option value="eco">ECO Code</option>
              </select>
              <div className="flex border border-gray-300 rounded-md">
                <button
                  onClick={() => setViewMode('grid')}
                  className={`px-2 py-2 text-sm ${viewMode === 'grid' ? 'bg-blue-100 text-blue-700' : 'text-gray-600'}`}
                >
                  ⊞
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={`px-2 py-2 text-sm ${viewMode === 'list' ? 'bg-blue-100 text-blue-700' : 'text-gray-600'}`}
                >
                  ☰
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Results */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Opening List */}
        <div className={`${selectedOpeningDetail ? 'lg:col-span-2' : 'lg:col-span-3'}`}>
          {viewMode === 'grid' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {sortedOpenings.map((opening) => (
                <div
                  key={opening.id}
                  className="bg-white rounded-lg shadow-sm border p-4 hover:shadow-md cursor-pointer transition-shadow"
                  onClick={() => setSelectedOpeningDetail(opening)}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h3 className="font-semibold text-gray-900">{opening.name}</h3>
                      {opening.variation && (
                        <p className="text-sm text-gray-600">{opening.variation}</p>
                      )}
                    </div>
                    <span className="text-xs font-medium text-blue-600 bg-blue-100 px-2 py-1 rounded">
                      {opening.eco}
                    </span>
                  </div>

                  <div className="mb-3">
                    <p className="text-sm text-gray-700 mb-2">{formatMoves(opening.moves)}</p>
                    <div className="flex items-center justify-between">
                      <span className={`text-xs font-medium px-2 py-1 rounded-full ${getDifficultyColor(opening.difficulty)}`}>
                        {opening.difficulty}
                      </span>
                      <div className="flex items-center space-x-1">
                        <div className="w-16 bg-gray-200 rounded-full h-1">
                          <div
                            className="bg-green-500 h-1 rounded-full"
                            style={{ width: `${opening.popularity}%` }}
                          ></div>
                        </div>
                        <span className="text-xs text-gray-500">{opening.popularity}%</span>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-gray-600 line-clamp-2">{opening.description}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-lg shadow-sm border">
              <div className="divide-y">
                {sortedOpenings.map((opening) => (
                  <div
                    key={opening.id}
                    className="p-4 hover:bg-gray-50 cursor-pointer transition-colors"
                    onClick={() => setSelectedOpeningDetail(opening)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-2">
                          <h3 className="font-semibold text-gray-900">{opening.name}</h3>
                          <span className="text-xs font-medium text-blue-600 bg-blue-100 px-2 py-1 rounded">
                            {opening.eco}
                          </span>
                          <span className={`text-xs font-medium px-2 py-1 rounded-full ${getDifficultyColor(opening.difficulty)}`}>
                            {opening.difficulty}
                          </span>
                        </div>
                        <p className="text-sm text-gray-600 mb-1">{formatMoves(opening.moves)}</p>
                        <p className="text-sm text-gray-700">{opening.description}</p>
                      </div>
                      <div className="ml-4 text-right">
                        <div className="text-sm font-medium text-green-600">{opening.popularity}%</div>
                        <div className="text-xs text-gray-500">Popularity</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {sortedOpenings.length === 0 && (
            <div className="bg-white rounded-lg shadow-sm border p-12 text-center">
              <div className="text-4xl mb-4">📚</div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">No openings found</h3>
              <p className="text-gray-600">Try adjusting your search criteria or filters.</p>
            </div>
          )}
        </div>

        {/* Opening Details */}
        {selectedOpeningDetail && (
          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow-sm border p-6">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-xl font-semibold text-gray-900">{selectedOpeningDetail.name}</h3>
                  {selectedOpeningDetail.variation && (
                    <p className="text-gray-600">{selectedOpeningDetail.variation}</p>
                  )}
                </div>
                <button
                  onClick={() => setSelectedOpeningDetail(null)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <span className="text-sm font-medium text-gray-700">ECO Code:</span>
                  <span className="ml-2 text-blue-600 font-medium">{selectedOpeningDetail.eco}</span>
                </div>

                <div>
                  <span className="text-sm font-medium text-gray-700">Moves:</span>
                  <p className="mt-1 font-mono text-sm bg-gray-100 p-2 rounded">
                    {formatMoves(selectedOpeningDetail.moves)}
                  </p>
                </div>

                <div>
                  <span className="text-sm font-medium text-gray-700">Description:</span>
                  <p className="mt-1 text-sm text-gray-600">{selectedOpeningDetail.description}</p>
                </div>

                <div>
                  <span className="text-sm font-medium text-gray-700">Main Ideas:</span>
                  <ul className="mt-1 space-y-1">
                    {selectedOpeningDetail.mainIdeas.map((idea, index) => (
                      <li key={index} className="text-sm text-gray-600 flex items-start">
                        <span className="text-green-600 mr-2">•</span>
                        {idea}
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <span className="text-sm font-medium text-gray-700">Common Mistakes:</span>
                  <ul className="mt-1 space-y-1">
                    {selectedOpeningDetail.commonMistakes.map((mistake, index) => (
                      <li key={index} className="text-sm text-gray-600 flex items-start">
                        <span className="text-red-600 mr-2">•</span>
                        {mistake}
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <span className="text-sm font-medium text-gray-700">Famous Games:</span>
                  <div className="mt-1 space-y-2">
                    {selectedOpeningDetail.famousGames.map((game, index) => (
                      <div key={index} className="text-sm bg-gray-50 p-2 rounded">
                        <div className="font-medium">
                          {game.white} vs {game.black} ({game.result})
                        </div>
                        <div className="text-gray-600">
                          {game.event} {game.year}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t">
                  <div className="flex space-x-2">
                    <button
                      onClick={() => onOpeningSelect?.(selectedOpeningDetail.id)}
                      className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors text-sm"
                    >
                      🎯 Practice This Opening
                    </button>
                    <button className="flex-1 px-4 py-2 text-blue-600 border border-blue-600 rounded-md hover:bg-blue-50 transition-colors text-sm">
                      📊 View Statistics
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}