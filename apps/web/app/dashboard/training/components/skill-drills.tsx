'use client';

import React, { useState } from 'react';

interface UserProfile {
  id: string;
  name: string;
  rating: number;
  level: 'beginner' | 'intermediate' | 'advanced';
  goals: string[];
  weaknesses: string[];
  strengths: string[];
  preferredSessionLength: number;
  trainingStreak: number;
  totalTrainingSessions: number;
  averageSessionScore: number;
}

interface SkillDrillsProps {
  userProfile: UserProfile;
  onStartDrill: (drill: Drill) => void;
}

interface Drill {
  id: string;
  name: string;
  description: string;
  category: 'tactics' | 'calculation' | 'speed' | 'visualization' | 'memory' | 'analysis';
  difficulty: number;
  duration: number;
  exercises: Array<{
    id: string;
    type: 'puzzle' | 'position' | 'drill' | 'quiz';
    title: string;
    timeLimit?: number;
  }>;
  skillsImproved: string[];
  popularity: number;
  averageScore: number;
  completionRate: number;
  lastPlayed?: string;
  personalBest?: number;
  timesPlayed: number;
  adaptive: boolean;
}

interface DrillStats {
  category: string;
  completedDrills: number;
  totalDrills: number;
  averageScore: number;
  hoursSpent: number;
  bestPerformance: number;
}

export function SkillDrills({ userProfile, onStartDrill }: SkillDrillsProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('recommended');
  const [difficultyFilter, setDifficultyFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'popular' | 'recent' | 'difficulty' | 'duration'>('popular');

  const drillCategories = [
    { id: 'recommended', name: 'Recommended', icon: '🎯', description: 'AI-selected for your level' },
    { id: 'tactics', name: 'Tactics', icon: '⚡', description: 'Pattern recognition & tactical vision' },
    { id: 'calculation', name: 'Calculation', icon: '🔢', description: 'Improve calculation depth & accuracy' },
    { id: 'speed', name: 'Speed', icon: '🏃‍♂️', description: 'Quick decision making & pattern recognition' },
    { id: 'visualization', name: 'Visualization', icon: '👁️', description: 'Board visualization & mental imagery' },
    { id: 'memory', name: 'Memory', icon: '🧠', description: 'Chess memory & pattern retention' },
    { id: 'analysis', name: 'Analysis', icon: '🔍', description: 'Position evaluation & understanding' },
  ];

  const skillDrills: Drill[] = [
    {
      id: 'tactical_sprint',
      name: 'Tactical Sprint',
      description: 'Solve as many tactical puzzles as possible in 5 minutes',
      category: 'speed',
      difficulty: userProfile.rating,
      duration: 5,
      exercises: [
        { id: 'ex1', type: 'puzzle', title: 'Quick Pin', timeLimit: 15 },
        { id: 'ex2', type: 'puzzle', title: 'Fast Fork', timeLimit: 10 },
        { id: 'ex3', type: 'puzzle', title: 'Speed Skewer', timeLimit: 12 },
      ],
      skillsImproved: ['Pattern recognition', 'Time management', 'Quick decision making'],
      popularity: 95,
      averageScore: 78,
      completionRate: 89,
      lastPlayed: '2024-01-20',
      personalBest: 85,
      timesPlayed: 12,
      adaptive: true,
    },
    {
      id: 'calculation_depth',
      name: 'Calculation Depth Trainer',
      description: 'Practice calculating complex variations 3-5 moves deep',
      category: 'calculation',
      difficulty: userProfile.rating + 100,
      duration: 15,
      exercises: [
        { id: 'ex1', type: 'position', title: 'Complex Tactical Position', timeLimit: 180 },
        { id: 'ex2', type: 'position', title: 'Deep Calculation Required', timeLimit: 240 },
      ],
      skillsImproved: ['Calculation accuracy', 'Visualization', 'Pattern analysis'],
      popularity: 87,
      averageScore: 65,
      completionRate: 76,
      personalBest: 72,
      timesPlayed: 8,
      adaptive: true,
    },
    {
      id: 'pin_mastery',
      name: 'Pin Mastery Drill',
      description: 'Master all types of pins - absolute, relative, and cross-pins',
      category: 'tactics',
      difficulty: userProfile.rating - 50,
      duration: 12,
      exercises: [
        { id: 'ex1', type: 'puzzle', title: 'Absolute Pin Recognition', timeLimit: 30 },
        { id: 'ex2', type: 'puzzle', title: 'Relative Pin Tactics', timeLimit: 45 },
        { id: 'ex3', type: 'puzzle', title: 'Cross-Pin Combinations', timeLimit: 60 },
      ],
      skillsImproved: ['Pin recognition', 'Tactical patterns', 'Pattern memory'],
      popularity: 92,
      averageScore: 82,
      completionRate: 94,
      lastPlayed: '2024-01-18',
      personalBest: 89,
      timesPlayed: 15,
      adaptive: false,
    },
    {
      id: 'blindfold_trainer',
      name: 'Blindfold Chess Trainer',
      description: 'Improve visualization by playing without seeing the board',
      category: 'visualization',
      difficulty: userProfile.rating + 200,
      duration: 20,
      exercises: [
        { id: 'ex1', type: 'drill', title: 'Piece Movement Visualization' },
        { id: 'ex2', type: 'drill', title: 'Position Recreation' },
        { id: 'ex3', type: 'position', title: 'Blindfold Tactics' },
      ],
      skillsImproved: ['Visualization', 'Spatial memory', 'Concentration'],
      popularity: 68,
      averageScore: 45,
      completionRate: 52,
      timesPlayed: 3,
      adaptive: true,
    },
    {
      id: 'endgame_patterns',
      name: 'Endgame Pattern Recognition',
      description: 'Learn and practice essential endgame patterns',
      category: 'memory',
      difficulty: userProfile.rating,
      duration: 18,
      exercises: [
        { id: 'ex1', type: 'position', title: 'King & Pawn vs King', timeLimit: 60 },
        { id: 'ex2', type: 'position', title: 'Rook vs Pawn', timeLimit: 90 },
        { id: 'ex3', type: 'quiz', title: 'Endgame Principles Quiz' },
      ],
      skillsImproved: ['Endgame knowledge', 'Pattern memory', 'Technique'],
      popularity: 89,
      averageScore: 71,
      completionRate: 83,
      lastPlayed: '2024-01-15',
      personalBest: 78,
      timesPlayed: 7,
      adaptive: false,
    },
    {
      id: 'position_evaluation',
      name: 'Position Evaluation Master',
      description: 'Develop your ability to accurately evaluate chess positions',
      category: 'analysis',
      difficulty: userProfile.rating + 50,
      duration: 25,
      exercises: [
        { id: 'ex1', type: 'position', title: 'Material Imbalance', timeLimit: 120 },
        { id: 'ex2', type: 'position', title: 'Positional Factors', timeLimit: 150 },
        { id: 'ex3', type: 'quiz', title: 'Evaluation Principles' },
      ],
      skillsImproved: ['Position evaluation', 'Strategic understanding', 'Decision making'],
      popularity: 84,
      averageScore: 69,
      completionRate: 79,
      timesPlayed: 5,
      adaptive: true,
    },
    {
      id: 'fork_finder',
      name: 'Fork Finder Challenge',
      description: 'Spot fork opportunities in various positions',
      category: 'tactics',
      difficulty: userProfile.rating - 100,
      duration: 10,
      exercises: [
        { id: 'ex1', type: 'puzzle', title: 'Knight Forks', timeLimit: 20 },
        { id: 'ex2', type: 'puzzle', title: 'Pawn Forks', timeLimit: 15 },
        { id: 'ex3', type: 'puzzle', title: 'Queen Forks', timeLimit: 25 },
      ],
      skillsImproved: ['Fork recognition', 'Knight play', 'Tactical vision'],
      popularity: 90,
      averageScore: 85,
      completionRate: 91,
      lastPlayed: '2024-01-22',
      personalBest: 92,
      timesPlayed: 18,
      adaptive: false,
    },
    {
      id: 'time_pressure_trainer',
      name: 'Time Pressure Trainer',
      description: 'Maintain performance under severe time pressure',
      category: 'speed',
      difficulty: userProfile.rating,
      duration: 8,
      exercises: [
        { id: 'ex1', type: 'puzzle', title: 'Lightning Tactics', timeLimit: 5 },
        { id: 'ex2', type: 'drill', title: 'Rapid Decision Making', timeLimit: 3 },
      ],
      skillsImproved: ['Time management', 'Intuition', 'Pressure handling'],
      popularity: 81,
      averageScore: 62,
      completionRate: 71,
      timesPlayed: 6,
      adaptive: true,
    },
  ];

  const drillStats: DrillStats[] = [
    {
      category: 'tactics',
      completedDrills: 25,
      totalDrills: 30,
      averageScore: 82,
      hoursSpent: 8.5,
      bestPerformance: 95,
    },
    {
      category: 'calculation',
      completedDrills: 12,
      totalDrills: 18,
      averageScore: 68,
      hoursSpent: 4.2,
      bestPerformance: 78,
    },
    {
      category: 'speed',
      completedDrills: 18,
      totalDrills: 22,
      averageScore: 75,
      hoursSpent: 3.1,
      bestPerformance: 89,
    },
  ];

  const getRecommendedDrills = () => {
    return skillDrills.filter(drill => {
      // Recommend based on weaknesses
      if (userProfile.weaknesses.includes('time management') && drill.category === 'speed') return true;
      if (userProfile.weaknesses.includes('complex calculations') && drill.category === 'calculation') return true;
      if (userProfile.weaknesses.includes('tactical vision') && drill.category === 'tactics') return true;

      // Recommend adaptive drills
      if (drill.adaptive && Math.abs(drill.difficulty - userProfile.rating) < 100) return true;

      // Recommend popular drills not played recently
      if (drill.popularity > 85 && (!drill.lastPlayed || drill.timesPlayed < 5)) return true;

      return false;
    }).slice(0, 6);
  };

  const getFilteredDrills = () => {
    let drills = selectedCategory === 'recommended'
      ? getRecommendedDrills()
      : skillDrills.filter(drill => drill.category === selectedCategory);

    // Apply difficulty filter
    if (difficultyFilter !== 'all') {
      const userRating = userProfile.rating;
      drills = drills.filter(drill => {
        switch (difficultyFilter) {
          case 'easy':
            return drill.difficulty < userRating - 50;
          case 'medium':
            return Math.abs(drill.difficulty - userRating) <= 50;
          case 'hard':
            return drill.difficulty > userRating + 50;
          default:
            return true;
        }
      });
    }

    // Apply sorting
    switch (sortBy) {
      case 'popular':
        return drills.sort((a, b) => b.popularity - a.popularity);
      case 'recent':
        return drills.sort((a, b) => {
          const aDate = a.lastPlayed ? new Date(a.lastPlayed).getTime() : 0;
          const bDate = b.lastPlayed ? new Date(b.lastPlayed).getTime() : 0;
          return bDate - aDate;
        });
      case 'difficulty':
        return drills.sort((a, b) => a.difficulty - b.difficulty);
      case 'duration':
        return drills.sort((a, b) => a.duration - b.duration);
      default:
        return drills;
    }
  };

  const getDifficultyLabel = (drill: Drill) => {
    const diff = drill.difficulty - userProfile.rating;
    if (diff < -50) return { label: 'Easy', color: 'text-green-600' };
    if (diff > 50) return { label: 'Hard', color: 'text-red-600' };
    return { label: 'Medium', color: 'text-yellow-600' };
  };

  const getCategoryColor = (category: string) => {
    const colors = {
      tactics: 'bg-red-100 text-red-800',
      calculation: 'bg-blue-100 text-blue-800',
      speed: 'bg-green-100 text-green-800',
      visualization: 'bg-purple-100 text-purple-800',
      memory: 'bg-orange-100 text-orange-800',
      analysis: 'bg-indigo-100 text-indigo-800',
    };
    return colors[category as keyof typeof colors] || 'bg-gray-100 text-gray-800';
  };

  const formatLastPlayed = (dateString?: string) => {
    if (!dateString) return 'Never played';
    const date = new Date(dateString);
    const today = new Date();
    const diffTime = Math.abs(today.getTime() - date.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.ceil(diffDays / 7)} weeks ago`;
    return `${Math.ceil(diffDays / 30)} months ago`;
  };

  const filteredDrills = getFilteredDrills();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-orange-50 to-red-50 border border-orange-200 rounded-lg p-6">
        <div className="flex items-start space-x-4">
          <div className="p-3 bg-orange-100 rounded-full">
            <span className="text-2xl">💪</span>
          </div>
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Skill Development Drills</h3>
            <p className="text-gray-700 mb-3">
              Focused exercises to improve specific chess skills. Practice regularly to build
              muscle memory and develop chess intuition.
            </p>
            <div className="flex flex-wrap gap-4 text-sm">
              <div className="flex items-center space-x-2">
                <span className="text-orange-600">🎯</span>
                <span>Targeted skill improvement</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-red-600">🏃‍♂️</span>
                <span>Short, focused sessions</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-purple-600">🤖</span>
                <span>Adaptive difficulty</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Drill Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {drillStats.map((stat) => (
          <div key={stat.category} className="bg-white rounded-lg shadow-sm border p-4">
            <div className="flex items-center justify-between mb-2">
              <h4 className="font-medium text-gray-900 capitalize">{stat.category}</h4>
              <span className={`px-2 py-1 rounded text-xs font-medium ${getCategoryColor(stat.category)}`}>
                {Math.round((stat.completedDrills / stat.totalDrills) * 100)}%
              </span>
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-gray-600">Completed</p>
                <p className="font-medium">{stat.completedDrills}/{stat.totalDrills}</p>
              </div>
              <div>
                <p className="text-gray-600">Avg Score</p>
                <p className="font-medium">{stat.averageScore}%</p>
              </div>
              <div>
                <p className="text-gray-600">Hours</p>
                <p className="font-medium">{stat.hoursSpent}h</p>
              </div>
              <div>
                <p className="text-gray-600">Best</p>
                <p className="font-medium">{stat.bestPerformance}%</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Category Selection */}
      <div className="flex space-x-2 overflow-x-auto pb-2">
        {drillCategories.map((category) => (
          <button
            key={category.id}
            onClick={() => setSelectedCategory(category.id)}
            className={`flex flex-col items-center space-y-1 px-4 py-3 rounded-lg font-medium text-sm whitespace-nowrap transition-colors min-w-24 ${
              selectedCategory === category.id
                ? 'bg-orange-600 text-white'
                : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
            }`}
          >
            <span className="text-lg">{category.icon}</span>
            <span>{category.name}</span>
            <span className="text-xs opacity-75">{category.description}</span>
          </button>
        ))}
      </div>

      {/* Filters and Sorting */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-3 sm:space-y-0">
        <div className="flex items-center space-x-3">
          <select
            value={difficultyFilter}
            onChange={(e) => setDifficultyFilter(e.target.value)}
            className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-1 focus:ring-orange-500 focus:border-orange-500"
          >
            <option value="all">All Difficulties</option>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-1 focus:ring-orange-500 focus:border-orange-500"
          >
            <option value="popular">Most Popular</option>
            <option value="recent">Recently Played</option>
            <option value="difficulty">Difficulty</option>
            <option value="duration">Duration</option>
          </select>
        </div>

        <p className="text-sm text-gray-600">
          {filteredDrills.length} drill{filteredDrills.length !== 1 ? 's' : ''} available
        </p>
      </div>

      {/* Drills Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredDrills.map((drill) => {
          const difficultyInfo = getDifficultyLabel(drill);

          return (
            <div key={drill.id} className="bg-white rounded-lg shadow-sm border hover:shadow-md transition-shadow">
              <div className="p-6">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="text-lg font-medium text-gray-900 mb-1">{drill.name}</h3>
                    <div className="flex items-center space-x-2">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${getCategoryColor(drill.category)}`}>
                        {drill.category}
                      </span>
                      <span className={`text-sm font-medium ${difficultyInfo.color}`}>
                        {difficultyInfo.label}
                      </span>
                      {drill.adaptive && (
                        <span className="px-2 py-1 bg-purple-100 text-purple-800 rounded text-xs font-medium">
                          Adaptive
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-gray-900">{drill.duration} min</p>
                    <p className="text-xs text-gray-500">{drill.exercises.length} exercises</p>
                  </div>
                </div>

                <p className="text-gray-600 text-sm mb-4">{drill.description}</p>

                {/* Performance Stats */}
                <div className="grid grid-cols-2 gap-4 mb-4 text-sm">
                  <div>
                    <p className="text-gray-600">Popularity</p>
                    <p className="font-medium">{drill.popularity}%</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Completion</p>
                    <p className="font-medium">{drill.completionRate}%</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Times Played</p>
                    <p className="font-medium">{drill.timesPlayed}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Personal Best</p>
                    <p className="font-medium">{drill.personalBest || '-'}%</p>
                  </div>
                </div>

                {/* Skills Improved */}
                <div className="mb-4">
                  <p className="text-sm font-medium text-gray-700 mb-2">Skills Improved</p>
                  <div className="flex flex-wrap gap-1">
                    {drill.skillsImproved.map((skill) => (
                      <span key={skill} className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs">
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Last Played */}
                <div className="mb-4">
                  <p className="text-xs text-gray-500">
                    Last played: {formatLastPlayed(drill.lastPlayed)}
                  </p>
                </div>

                {/* Action Button */}
                <button
                  onClick={() => onStartDrill(drill)}
                  className="w-full px-4 py-2 bg-orange-600 text-white rounded-md hover:bg-orange-700 transition-colors"
                >
                  Start Drill
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {filteredDrills.length === 0 && (
        <div className="text-center py-12">
          <div className="text-4xl mb-4">💪</div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No drills found</h3>
          <p className="text-gray-600 mb-4">
            Try adjusting your filters or selecting a different category.
          </p>
          <button
            onClick={() => {
              setSelectedCategory('recommended');
              setDifficultyFilter('all');
            }}
            className="px-4 py-2 bg-orange-600 text-white rounded-md hover:bg-orange-700 transition-colors"
          >
            View Recommended Drills
          </button>
        </div>
      )}
    </div>
  );
}