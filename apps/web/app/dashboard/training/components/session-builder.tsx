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

interface TrainingSession {
  id: string;
  name: string;
  type: 'custom' | 'ai_generated' | 'plan_based';
  status: 'not_started' | 'in_progress' | 'completed' | 'paused';
  difficulty: number;
  estimatedDuration: number;
  actualDuration?: number;
  activities: Array<{
    id: string;
    type: 'puzzle' | 'position' | 'drill' | 'quiz' | 'game';
    title: string;
    completed: boolean;
    score?: number;
  }>;
  progress: number;
  createdAt: string;
  completedAt?: string;
  score?: number;
  insights?: string[];
}

interface SessionBuilderProps {
  userProfile: UserProfile;
  onStartSession: (session: TrainingSession) => void;
}

interface SessionConfig {
  name: string;
  focusAreas: string[];
  difficulty: 'adaptive' | 'easy' | 'medium' | 'hard' | 'expert';
  duration: number;
  activityTypes: string[];
  specificGoals: string[];
  includeReview: boolean;
  adaptToPastPerformance: boolean;
}

interface ActivityTemplate {
  id: string;
  type: 'puzzle' | 'position' | 'drill' | 'quiz' | 'game';
  name: string;
  description: string;
  estimatedTime: number;
  skillArea: string;
  difficulty: string;
  popularity: number;
}

export function SessionBuilder({ userProfile, onStartSession }: SessionBuilderProps) {
  const [builderMode, setBuilderMode] = useState<'quick' | 'custom' | 'ai'>('quick');
  const [sessionConfig, setSessionConfig] = useState<SessionConfig>({
    name: 'Custom Training Session',
    focusAreas: [],
    difficulty: 'adaptive',
    duration: userProfile.preferredSessionLength,
    activityTypes: [],
    specificGoals: [],
    includeReview: true,
    adaptToPastPerformance: true,
  });

  const [selectedActivities, setSelectedActivities] = useState<ActivityTemplate[]>([]);
  const [aiGenerating, setAiGenerating] = useState(false);

  const focusAreas = [
    { id: 'tactics', name: 'Tactical Patterns', icon: '⚡', recommended: userProfile.weaknesses.includes('tactical vision') },
    { id: 'strategy', name: 'Strategic Concepts', icon: '🧠', recommended: userProfile.goals.includes('strategic understanding') },
    { id: 'endgames', name: 'Endgame Technique', icon: '👑', recommended: userProfile.weaknesses.includes('endgame technique') },
    { id: 'openings', name: 'Opening Theory', icon: '🚀', recommended: userProfile.strengths.includes('opening knowledge') },
    { id: 'calculation', name: 'Calculation Skills', icon: '🔢', recommended: userProfile.weaknesses.includes('complex calculations') },
    { id: 'time_management', name: 'Time Management', icon: '⏰', recommended: userProfile.weaknesses.includes('time management') },
    { id: 'psychology', name: 'Chess Psychology', icon: '🧘', recommended: false },
    { id: 'analysis', name: 'Position Analysis', icon: '🔍', recommended: true },
  ];

  const activityTemplates: ActivityTemplate[] = [
    {
      id: 'tactical_puzzles',
      type: 'puzzle',
      name: 'Tactical Puzzle Set',
      description: 'Solve tactical problems based on your rating level',
      estimatedTime: 15,
      skillArea: 'tactics',
      difficulty: 'adaptive',
      popularity: 95,
    },
    {
      id: 'endgame_positions',
      type: 'position',
      name: 'Endgame Positions',
      description: 'Practice key endgame positions and techniques',
      estimatedTime: 20,
      skillArea: 'endgames',
      difficulty: 'medium',
      popularity: 87,
    },
    {
      id: 'speed_drills',
      type: 'drill',
      name: 'Speed Recognition Drills',
      description: 'Improve pattern recognition speed',
      estimatedTime: 10,
      skillArea: 'tactics',
      difficulty: 'easy',
      popularity: 92,
    },
    {
      id: 'strategic_quiz',
      type: 'quiz',
      name: 'Strategic Concepts Quiz',
      description: 'Test your understanding of strategic principles',
      estimatedTime: 12,
      skillArea: 'strategy',
      difficulty: 'medium',
      popularity: 78,
    },
    {
      id: 'practice_game',
      type: 'game',
      name: 'AI Practice Game',
      description: 'Play against AI tuned to your level',
      estimatedTime: 25,
      skillArea: 'practical play',
      difficulty: 'adaptive',
      popularity: 89,
    },
    {
      id: 'calculation_training',
      type: 'drill',
      name: 'Calculation Depth Training',
      description: 'Improve your calculation accuracy and depth',
      estimatedTime: 18,
      skillArea: 'calculation',
      difficulty: 'hard',
      popularity: 84,
    },
    {
      id: 'opening_trainer',
      type: 'drill',
      name: 'Opening Repertoire Trainer',
      description: 'Practice your opening moves and variations',
      estimatedTime: 15,
      skillArea: 'openings',
      difficulty: 'medium',
      popularity: 91,
    },
    {
      id: 'blunder_check',
      type: 'quiz',
      name: 'Blunder Prevention Quiz',
      description: 'Learn to spot and avoid common blunders',
      estimatedTime: 10,
      skillArea: 'calculation',
      difficulty: 'easy',
      popularity: 93,
    },
  ];

  const quickStartTemplates = [
    {
      id: 'daily_workout',
      name: 'Daily Chess Workout',
      description: 'Balanced mix of tactics, strategy, and endgames',
      duration: 30,
      activities: ['tactical_puzzles', 'endgame_positions', 'strategic_quiz'],
      focusAreas: ['tactics', 'endgames', 'strategy'],
    },
    {
      id: 'tactical_boost',
      name: 'Tactical Power Boost',
      description: 'Intensive tactical training session',
      duration: 20,
      activities: ['tactical_puzzles', 'speed_drills', 'blunder_check'],
      focusAreas: ['tactics', 'calculation'],
    },
    {
      id: 'endgame_mastery',
      name: 'Endgame Mastery Session',
      description: 'Focus on endgame technique and knowledge',
      duration: 35,
      activities: ['endgame_positions', 'calculation_training'],
      focusAreas: ['endgames', 'calculation'],
    },
    {
      id: 'tournament_prep',
      name: 'Tournament Preparation',
      description: 'Complete preparation for competitive play',
      duration: 45,
      activities: ['opening_trainer', 'practice_game', 'tactical_puzzles', 'strategic_quiz'],
      focusAreas: ['openings', 'tactics', 'strategy', 'time_management'],
    },
  ];

  const handleConfigChange = (field: keyof SessionConfig, value: any) => {
    setSessionConfig(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const toggleFocusArea = (areaId: string) => {
    setSessionConfig(prev => ({
      ...prev,
      focusAreas: prev.focusAreas.includes(areaId)
        ? prev.focusAreas.filter(id => id !== areaId)
        : [...prev.focusAreas, areaId],
    }));
  };

  const toggleActivityType = (activityId: string) => {
    const activity = activityTemplates.find(a => a.id === activityId);
    if (!activity) return;

    setSelectedActivities(prev =>
      prev.find(a => a.id === activityId)
        ? prev.filter(a => a.id !== activityId)
        : [...prev, activity]
    );
  };

  const generateAISession = async () => {
    setAiGenerating(true);

    // Simulate AI generation
    await new Promise(resolve => setTimeout(resolve, 2000));

    // AI logic based on user profile
    const recommendedActivities = activityTemplates.filter(activity => {
      // Prioritize activities that address weaknesses
      if (userProfile.weaknesses.some(weakness =>
        activity.skillArea.includes(weakness.toLowerCase().replace(' ', '_'))
      )) {
        return true;
      }

      // Include activities for goals
      if (userProfile.goals.some(goal =>
        activity.skillArea.includes(goal.toLowerCase().replace(' ', '_'))
      )) {
        return true;
      }

      // Add popular activities
      if (activity.popularity > 90) {
        return true;
      }

      return false;
    });

    setSelectedActivities(recommendedActivities.slice(0, 4));
    setSessionConfig(prev => ({
      ...prev,
      name: 'AI-Generated Training Session',
      focusAreas: Array.from(new Set(recommendedActivities.map(a => a.skillArea))).slice(0, 3),
      activityTypes: recommendedActivities.map(a => a.type),
    }));

    setAiGenerating(false);
  };

  const startQuickSession = (template: typeof quickStartTemplates[0]) => {
    const activities = template.activities.map((actId, index) => {
      const actTemplate = activityTemplates.find(a => a.id === actId);
      return {
        id: `${actId}_${index}`,
        type: actTemplate?.type || 'puzzle',
        title: actTemplate?.name || 'Activity',
        completed: false,
      };
    }) as TrainingSession['activities'];

    const session: TrainingSession = {
      id: `session_${Date.now()}`,
      name: template.name,
      type: 'ai_generated',
      status: 'not_started',
      difficulty: userProfile.rating,
      estimatedDuration: template.duration,
      activities,
      progress: 0,
      createdAt: new Date().toISOString(),
    };

    onStartSession(session);
  };

  const startCustomSession = () => {
    const activities = selectedActivities.map((activity, index) => ({
      id: `${activity.id}_${index}`,
      type: activity.type,
      title: activity.name,
      completed: false,
    })) as TrainingSession['activities'];

    const session: TrainingSession = {
      id: `session_${Date.now()}`,
      name: sessionConfig.name,
      type: 'custom',
      status: 'not_started',
      difficulty: userProfile.rating,
      estimatedDuration: sessionConfig.duration,
      activities,
      progress: 0,
      createdAt: new Date().toISOString(),
    };

    onStartSession(session);
  };

  const getTotalDuration = () => {
    return selectedActivities.reduce((total, activity) => total + activity.estimatedTime, 0);
  };

  return (
    <div className="space-y-6">
      {/* Builder Mode Selection */}
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Choose Your Training Approach</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button
            onClick={() => setBuilderMode('quick')}
            className={`p-4 rounded-lg border-2 transition-colors ${
              builderMode === 'quick'
                ? 'border-blue-300 bg-blue-50 text-blue-700'
                : 'border-gray-200 hover:bg-gray-50'
            }`}
          >
            <div className="text-2xl mb-2">⚡</div>
            <h4 className="font-medium text-gray-900">Quick Start</h4>
            <p className="text-sm text-gray-600 mt-1">Pre-made training templates ready to go</p>
          </button>

          <button
            onClick={() => setBuilderMode('custom')}
            className={`p-4 rounded-lg border-2 transition-colors ${
              builderMode === 'custom'
                ? 'border-blue-300 bg-blue-50 text-blue-700'
                : 'border-gray-200 hover:bg-gray-50'
            }`}
          >
            <div className="text-2xl mb-2">🛠️</div>
            <h4 className="font-medium text-gray-900">Custom Builder</h4>
            <p className="text-sm text-gray-600 mt-1">Build your own personalized session</p>
          </button>

          <button
            onClick={() => setBuilderMode('ai')}
            className={`p-4 rounded-lg border-2 transition-colors ${
              builderMode === 'ai'
                ? 'border-blue-300 bg-blue-50 text-blue-700'
                : 'border-gray-200 hover:bg-gray-50'
            }`}
          >
            <div className="text-2xl mb-2">🤖</div>
            <h4 className="font-medium text-gray-900">AI Generated</h4>
            <p className="text-sm text-gray-600 mt-1">Let AI create the perfect session for you</p>
          </button>
        </div>
      </div>

      {/* Quick Start Templates */}
      {builderMode === 'quick' && (
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Quick Start Templates</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {quickStartTemplates.map((template) => (
              <div key={template.id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors">
                <div className="flex justify-between items-start mb-2">
                  <h4 className="font-medium text-gray-900">{template.name}</h4>
                  <span className="text-sm text-gray-600">{template.duration} min</span>
                </div>
                <p className="text-sm text-gray-600 mb-3">{template.description}</p>

                <div className="flex flex-wrap gap-2 mb-3">
                  {template.focusAreas.map((area) => (
                    <span key={area} className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs">
                      {area}
                    </span>
                  ))}
                </div>

                <button
                  onClick={() => startQuickSession(template)}
                  className="w-full px-3 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors text-sm"
                >
                  Start Session
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Custom Builder */}
      {builderMode === 'custom' && (
        <div className="space-y-6">
          {/* Session Configuration */}
          <div className="bg-white rounded-lg shadow-sm border p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Session Configuration</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Session Name</label>
                <input
                  type="text"
                  value={sessionConfig.name}
                  onChange={(e) => handleConfigChange('name', e.target.value)}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Duration (minutes)</label>
                <input
                  type="number"
                  min="10"
                  max="120"
                  value={sessionConfig.duration}
                  onChange={(e) => handleConfigChange('duration', parseInt(e.target.value))}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Difficulty Level</label>
                <select
                  value={sessionConfig.difficulty}
                  onChange={(e) => handleConfigChange('difficulty', e.target.value)}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="adaptive">Adaptive (Recommended)</option>
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                  <option value="expert">Expert</option>
                </select>
              </div>

              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="adaptToPastPerformance"
                  checked={sessionConfig.adaptToPastPerformance}
                  onChange={(e) => handleConfigChange('adaptToPastPerformance', e.target.checked)}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <label htmlFor="adaptToPastPerformance" className="ml-2 text-sm text-gray-700">
                  Adapt to past performance
                </label>
              </div>
            </div>
          </div>

          {/* Focus Areas */}
          <div className="bg-white rounded-lg shadow-sm border p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Focus Areas</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {focusAreas.map((area) => (
                <button
                  key={area.id}
                  onClick={() => toggleFocusArea(area.id)}
                  className={`p-3 rounded-lg border-2 transition-colors ${
                    sessionConfig.focusAreas.includes(area.id)
                      ? 'border-blue-300 bg-blue-50 text-blue-700'
                      : area.recommended
                      ? 'border-green-300 bg-green-50 text-green-700'
                      : 'border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  <div className="text-xl mb-1">{area.icon}</div>
                  <div className="text-sm font-medium">{area.name}</div>
                  {area.recommended && (
                    <div className="text-xs text-green-600 mt-1">Recommended</div>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Activity Selection */}
          <div className="bg-white rounded-lg shadow-sm border p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              Select Activities ({selectedActivities.length})
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {activityTemplates.map((activity) => (
                <div
                  key={activity.id}
                  className={`border-2 rounded-lg p-4 cursor-pointer transition-colors ${
                    selectedActivities.find(a => a.id === activity.id)
                      ? 'border-blue-300 bg-blue-50'
                      : 'border-gray-200 hover:bg-gray-50'
                  }`}
                  onClick={() => toggleActivityType(activity.id)}
                >
                  <div className="flex justify-between items-start mb-2">
                    <h4 className="font-medium text-gray-900">{activity.name}</h4>
                    <div className="flex items-center space-x-2">
                      <span className="text-sm text-gray-600">{activity.estimatedTime}min</span>
                      {selectedActivities.find(a => a.id === activity.id) && (
                        <span className="text-blue-600">✓</span>
                      )}
                    </div>
                  </div>
                  <p className="text-sm text-gray-600 mb-2">{activity.description}</p>
                  <div className="flex justify-between items-center">
                    <span className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs">
                      {activity.skillArea}
                    </span>
                    <span className="text-xs text-gray-500">
                      {activity.popularity}% popularity
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {selectedActivities.length > 0 && (
              <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-lg">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="font-medium text-green-900">
                      {selectedActivities.length} activities selected
                    </p>
                    <p className="text-sm text-green-700">
                      Estimated duration: {getTotalDuration()} minutes
                    </p>
                  </div>
                  <button
                    onClick={startCustomSession}
                    className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
                  >
                    Start Custom Session
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* AI Generator */}
      {builderMode === 'ai' && (
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">AI Session Generator</h3>

          <div className="bg-gradient-to-r from-purple-50 to-blue-50 border border-purple-200 rounded-lg p-6 mb-6">
            <div className="flex items-start space-x-4">
              <div className="p-3 bg-purple-100 rounded-full">
                <span className="text-2xl">🤖</span>
              </div>
              <div>
                <h4 className="font-medium text-gray-900 mb-2">AI Recommendations</h4>
                <p className="text-gray-700 mb-3">
                  Based on your profile, I recommend focusing on:
                </p>
                <ul className="space-y-1 text-sm text-gray-600">
                  {userProfile.weaknesses.map((weakness, index) => (
                    <li key={index} className="flex items-center space-x-2">
                      <span className="text-orange-500">⚠️</span>
                      <span>Address weakness: {weakness}</span>
                    </li>
                  ))}
                  {userProfile.goals.slice(0, 2).map((goal, index) => (
                    <li key={index} className="flex items-center space-x-2">
                      <span className="text-blue-500">🎯</span>
                      <span>Work towards: {goal}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <div className="text-center">
            <button
              onClick={generateAISession}
              disabled={aiGenerating}
              className="px-6 py-3 bg-purple-600 text-white rounded-md hover:bg-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {aiGenerating ? (
                <div className="flex items-center space-x-2">
                  <span className="animate-spin">🔄</span>
                  <span>Generating Session...</span>
                </div>
              ) : (
                '🚀 Generate AI Session'
              )}
            </button>
          </div>

          {selectedActivities.length > 0 && (
            <div className="mt-6 p-4 bg-purple-50 border border-purple-200 rounded-lg">
              <h4 className="font-medium text-purple-900 mb-3">Generated Session Preview</h4>
              <div className="space-y-2">
                {selectedActivities.map((activity, index) => (
                  <div key={index} className="flex justify-between items-center p-2 bg-white rounded">
                    <span className="text-sm text-gray-900">{activity.name}</span>
                    <span className="text-xs text-gray-500">{activity.estimatedTime}min</span>
                  </div>
                ))}
              </div>
              <div className="flex justify-between items-center mt-4">
                <p className="text-sm text-purple-700">
                  Total duration: {getTotalDuration()} minutes
                </p>
                <button
                  onClick={startCustomSession}
                  className="px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700 transition-colors"
                >
                  Start AI Session
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}