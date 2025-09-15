'use client';

import React, { useState } from 'react';

interface UserProfile {
  id: string;
  name: string;
  level: 'beginner' | 'intermediate' | 'advanced';
  rating: number;
  goals: string[];
  preferences: {
    learningStyle: 'visual' | 'auditory' | 'kinesthetic' | 'mixed';
    sessionLength: number;
    difficulty: 'adaptive' | 'fixed';
    topics: string[];
  };
  progress: {
    totalSessions: number;
    hoursLearned: number;
    conceptsMastered: number;
    currentStreak: number;
    lastActive: string;
  };
}

interface PersonalizedCurriculumProps {
  userProfile: UserProfile;
}

interface CurriculumTemplate {
  id: string;
  name: string;
  description: string;
  targetRating: number;
  duration: string;
  focus: string[];
  modules: Array<{
    name: string;
    hours: number;
    concepts: string[];
  }>;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  popularity: number;
}

interface CustomCurriculum {
  goals: string[];
  timeCommitment: number;
  focusAreas: string[];
  learningStyle: string;
  difficulty: string;
  schedule: {
    daysPerWeek: number;
    sessionLength: number;
    preferredTimes: string[];
  };
}

export function PersonalizedCurriculum({ userProfile }: PersonalizedCurriculumProps) {
  const [activeTab, setActiveTab] = useState<'templates' | 'custom' | 'current'>('templates');
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null);
  const [customCurriculum, setCustomCurriculum] = useState<CustomCurriculum>({
    goals: userProfile.goals,
    timeCommitment: 10,
    focusAreas: userProfile.preferences.topics,
    learningStyle: userProfile.preferences.learningStyle,
    difficulty: userProfile.level,
    schedule: {
      daysPerWeek: 5,
      sessionLength: userProfile.preferences.sessionLength,
      preferredTimes: ['evening'],
    },
  });

  const curriculumTemplates: CurriculumTemplate[] = [
    {
      id: 'template_001',
      name: 'Tactical Mastery Path',
      description: 'Intensive tactical training program focusing on pattern recognition and calculation skills.',
      targetRating: 1400,
      duration: '3 months',
      focus: ['Tactical patterns', 'Calculation', 'Pattern recognition', 'Time management'],
      modules: [
        { name: 'Basic Tactical Patterns', hours: 15, concepts: ['Pins', 'Forks', 'Skewers'] },
        { name: 'Intermediate Combinations', hours: 20, concepts: ['Deflection', 'Decoy', 'Clearance'] },
        { name: 'Advanced Tactical Themes', hours: 25, concepts: ['Interference', 'X-ray', 'Zugzwang'] },
        { name: 'Speed Tactics Training', hours: 18, concepts: ['Quick recognition', 'Time pressure', 'Intuition'] },
      ],
      difficulty: 'intermediate',
      popularity: 92,
    },
    {
      id: 'template_002',
      name: 'Strategic Foundation Builder',
      description: 'Comprehensive strategic education covering pawn structures, piece activity, and positional evaluation.',
      targetRating: 1350,
      duration: '4 months',
      focus: ['Pawn structures', 'Positional play', 'Strategic planning', 'Endgames'],
      modules: [
        { name: 'Pawn Structure Fundamentals', hours: 22, concepts: ['Chains', 'Islands', 'Weaknesses'] },
        { name: 'Piece Activity & Coordination', hours: 18, concepts: ['Harmony', 'Outposts', 'Bad pieces'] },
        { name: 'Strategic Planning', hours: 25, concepts: ['Long-term goals', 'Evaluation', 'Plans'] },
        { name: 'Endgame Strategy', hours: 20, concepts: ['Transitions', 'King activity', 'Pawn endings'] },
      ],
      difficulty: 'intermediate',
      popularity: 87,
    },
    {
      id: 'template_003',
      name: 'Tournament Preparation Track',
      description: 'Complete preparation for competitive play including openings, time management, and psychology.',
      targetRating: 1500,
      duration: '6 months',
      focus: ['Opening preparation', 'Time management', 'Psychology', 'Practical play'],
      modules: [
        { name: 'Opening Repertoire Building', hours: 30, concepts: ['Main lines', 'Variations', 'Transpositions'] },
        { name: 'Middle Game Planning', hours: 25, concepts: ['Strategic themes', 'Tactical awareness', 'Evaluation'] },
        { name: 'Endgame Mastery', hours: 28, concepts: ['Technical endings', 'Practical endings', 'Study compositions'] },
        { name: 'Competitive Skills', hours: 22, concepts: ['Time management', 'Psychology', 'Game analysis'] },
      ],
      difficulty: 'advanced',
      popularity: 78,
    },
    {
      id: 'template_004',
      name: 'Beginner to Club Player',
      description: 'Complete chess education from basics to intermediate level with solid fundamentals.',
      targetRating: 1200,
      duration: '5 months',
      focus: ['Chess fundamentals', 'Basic tactics', 'Simple endgames', 'Opening principles'],
      modules: [
        { name: 'Chess Rules & Basics', hours: 12, concepts: ['Moves', 'Special rules', 'Notation'] },
        { name: 'Opening Principles', hours: 15, concepts: ['Development', 'Center', 'Safety'] },
        { name: 'Fundamental Tactics', hours: 20, concepts: ['Basic patterns', 'Simple combinations', 'Mate threats'] },
        { name: 'Essential Endgames', hours: 18, concepts: ['Basic mates', 'K+P endings', 'Simple rook endings'] },
      ],
      difficulty: 'beginner',
      popularity: 95,
    },
    {
      id: 'template_005',
      name: 'Rapid Improvement Intensive',
      description: 'Accelerated learning program for motivated students seeking quick rating gains.',
      targetRating: 1600,
      duration: '2 months',
      focus: ['High-impact tactics', 'Critical endgames', 'Opening traps', 'Game analysis'],
      modules: [
        { name: 'High-Impact Tactical Motifs', hours: 25, concepts: ['Forcing moves', 'Checkmate patterns', 'Material gain'] },
        { name: 'Critical Endgame Knowledge', hours: 20, concepts: ['Must-know endings', 'Practical technique', 'Drawing methods'] },
        { name: 'Opening Traps & Tricks', hours: 15, concepts: ['Common traps', 'Quick development', 'Central control'] },
        { name: 'Game Analysis Workshop', hours: 18, concepts: ['Error identification', 'Improvement planning', 'Pattern recognition'] },
      ],
      difficulty: 'intermediate',
      popularity: 84,
    },
  ];

  const filteredTemplates = curriculumTemplates.filter(template => {
    const difficultyMatch = template.difficulty === userProfile.level ||
                           (userProfile.level === 'intermediate' && template.difficulty === 'advanced');
    return difficultyMatch;
  });

  const handleCustomCurriculumChange = (field: keyof CustomCurriculum, value: any) => {
    setCustomCurriculum(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const getDifficultyColor = (difficulty: string) => {
    const colors = {
      beginner: 'bg-green-100 text-green-800',
      intermediate: 'bg-yellow-100 text-yellow-800',
      advanced: 'bg-red-100 text-red-800',
    };
    return colors[difficulty as keyof typeof colors];
  };

  const getPopularityStars = (popularity: number) => {
    const stars = Math.round((popularity / 100) * 5);
    return '★'.repeat(stars) + '☆'.repeat(5 - stars);
  };

  const generateCustomPlan = () => {
    const estimatedDuration = Math.ceil(customCurriculum.timeCommitment / (customCurriculum.schedule.daysPerWeek * (customCurriculum.schedule.sessionLength / 60)));
    return {
      duration: `${estimatedDuration} weeks`,
      totalHours: customCurriculum.timeCommitment,
      sessionsPerWeek: customCurriculum.schedule.daysPerWeek,
    };
  };

  const customPlan = generateCustomPlan();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-50 to-blue-50 border border-purple-200 rounded-lg p-6">
        <div className="flex items-start space-x-4">
          <div className="p-3 bg-purple-100 rounded-full">
            <span className="text-2xl">🎓</span>
          </div>
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Personalized Curriculum Builder</h3>
            <p className="text-gray-700 mb-3">
              Create a custom learning path tailored to your goals, schedule, and learning style.
              Choose from proven templates or build your own curriculum.
            </p>
            <div className="flex flex-wrap gap-4 text-sm">
              <div className="flex items-center space-x-2">
                <span className="text-purple-600">🎯</span>
                <span>Current Rating: {userProfile.rating}</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-blue-600">📚</span>
                <span>Learning Style: {userProfile.preferences.learningStyle}</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-green-600">⏱️</span>
                <span>Session Length: {userProfile.preferences.sessionLength} min</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex space-x-1 bg-gray-100 rounded-lg p-1">
        <button
          onClick={() => setActiveTab('templates')}
          className={`flex-1 px-4 py-2 text-sm font-medium rounded-md transition-colors ${
            activeTab === 'templates'
              ? 'bg-white text-blue-600 shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          📋 Template Library
        </button>
        <button
          onClick={() => setActiveTab('custom')}
          className={`flex-1 px-4 py-2 text-sm font-medium rounded-md transition-colors ${
            activeTab === 'custom'
              ? 'bg-white text-blue-600 shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          🛠️ Custom Builder
        </button>
        <button
          onClick={() => setActiveTab('current')}
          className={`flex-1 px-4 py-2 text-sm font-medium rounded-md transition-colors ${
            activeTab === 'current'
              ? 'bg-white text-blue-600 shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          📊 Current Plan
        </button>
      </div>

      {/* Template Library */}
      {activeTab === 'templates' && (
        <div className="space-y-6">
          <div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">Recommended Templates</h3>
            <p className="text-gray-600">Proven curriculum templates designed by chess experts</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {filteredTemplates.map((template) => (
              <div
                key={template.id}
                className={`bg-white rounded-lg shadow-sm border-2 hover:shadow-md transition-all cursor-pointer ${
                  selectedTemplate === template.id ? 'border-blue-300' : 'border-gray-200'
                }`}
                onClick={() => setSelectedTemplate(selectedTemplate === template.id ? null : template.id)}
              >
                <div className="p-6">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h4 className="text-lg font-medium text-gray-900">{template.name}</h4>
                      <div className="flex items-center space-x-3 mt-1">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${getDifficultyColor(template.difficulty)}`}>
                          {template.difficulty}
                        </span>
                        <span className="text-sm text-gray-600">Target: {template.targetRating}</span>
                        <span className="text-sm text-gray-600">{template.duration}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-yellow-500 text-sm">{getPopularityStars(template.popularity)}</div>
                      <p className="text-xs text-gray-500">{template.popularity}% recommend</p>
                    </div>
                  </div>

                  <p className="text-gray-700 mb-4">{template.description}</p>

                  <div className="mb-4">
                    <p className="text-sm font-medium text-gray-700 mb-2">Focus Areas</p>
                    <div className="flex flex-wrap gap-2">
                      {template.focus.map((area) => (
                        <span key={area} className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs">
                          {area}
                        </span>
                      ))}
                    </div>
                  </div>

                  {selectedTemplate === template.id && (
                    <div className="pt-4 border-t">
                      <h5 className="font-medium text-gray-900 mb-3">Curriculum Modules</h5>
                      <div className="space-y-3">
                        {template.modules.map((module, index) => (
                          <div key={index} className="bg-gray-50 rounded p-3">
                            <div className="flex items-center justify-between mb-2">
                              <h6 className="font-medium text-gray-900">{module.name}</h6>
                              <span className="text-sm text-gray-600">{module.hours}h</span>
                            </div>
                            <div className="flex flex-wrap gap-1">
                              {module.concepts.map((concept) => (
                                <span key={concept} className="px-2 py-1 bg-white text-gray-600 rounded text-xs">
                                  {concept}
                                </span>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="flex space-x-3 mt-4">
                        <button className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors">
                          Adopt This Template
                        </button>
                        <button className="px-4 py-2 text-blue-600 border border-blue-600 rounded-md hover:bg-blue-50 transition-colors">
                          Customize
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Custom Builder */}
      {activeTab === 'custom' && (
        <div className="space-y-6">
          <div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">Custom Curriculum Builder</h3>
            <p className="text-gray-600">Create a personalized learning plan based on your specific needs</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Configuration Form */}
            <div className="space-y-6">
              <div className="bg-white rounded-lg shadow-sm border p-6">
                <h4 className="font-medium text-gray-900 mb-4">Learning Goals</h4>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Primary Goals</label>
                    <div className="space-y-2">
                      {['Improve tactical vision', 'Master endgames', 'Tournament preparation', 'Strategic understanding', 'Opening repertoire'].map((goal) => (
                        <label key={goal} className="flex items-center">
                          <input
                            type="checkbox"
                            checked={customCurriculum.goals.includes(goal)}
                            onChange={(e) => {
                              const newGoals = e.target.checked
                                ? [...customCurriculum.goals, goal]
                                : customCurriculum.goals.filter(g => g !== goal);
                              handleCustomCurriculumChange('goals', newGoals);
                            }}
                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                          />
                          <span className="ml-2 text-sm text-gray-700">{goal}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Time Commitment (hours/week)</label>
                    <input
                      type="range"
                      min="3"
                      max="20"
                      value={customCurriculum.timeCommitment}
                      onChange={(e) => handleCustomCurriculumChange('timeCommitment', parseInt(e.target.value))}
                      className="w-full"
                    />
                    <div className="flex justify-between text-sm text-gray-500 mt-1">
                      <span>3h</span>
                      <span className="font-medium">{customCurriculum.timeCommitment}h/week</span>
                      <span>20h</span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Focus Areas</label>
                    <div className="grid grid-cols-2 gap-2">
                      {['Tactics', 'Strategy', 'Endgames', 'Openings', 'Psychology', 'Analysis'].map((area) => (
                        <label key={area} className="flex items-center">
                          <input
                            type="checkbox"
                            checked={customCurriculum.focusAreas.includes(area.toLowerCase())}
                            onChange={(e) => {
                              const newAreas = e.target.checked
                                ? [...customCurriculum.focusAreas, area.toLowerCase()]
                                : customCurriculum.focusAreas.filter(a => a !== area.toLowerCase());
                              handleCustomCurriculumChange('focusAreas', newAreas);
                            }}
                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                          />
                          <span className="ml-2 text-sm text-gray-700">{area}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-sm border p-6">
                <h4 className="font-medium text-gray-900 mb-4">Schedule & Preferences</h4>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Learning Style</label>
                    <select
                      value={customCurriculum.learningStyle}
                      onChange={(e) => handleCustomCurriculumChange('learningStyle', e.target.value)}
                      className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="visual">Visual (diagrams, videos)</option>
                      <option value="auditory">Auditory (explanations, discussions)</option>
                      <option value="kinesthetic">Kinesthetic (hands-on practice)</option>
                      <option value="mixed">Mixed approach</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Days per Week</label>
                    <select
                      value={customCurriculum.schedule.daysPerWeek}
                      onChange={(e) => handleCustomCurriculumChange('schedule', {
                        ...customCurriculum.schedule,
                        daysPerWeek: parseInt(e.target.value)
                      })}
                      className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value={3}>3 days/week</option>
                      <option value={4}>4 days/week</option>
                      <option value={5}>5 days/week</option>
                      <option value={6}>6 days/week</option>
                      <option value={7}>Daily</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Session Length</label>
                    <select
                      value={customCurriculum.schedule.sessionLength}
                      onChange={(e) => handleCustomCurriculumChange('schedule', {
                        ...customCurriculum.schedule,
                        sessionLength: parseInt(e.target.value)
                      })}
                      className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value={20}>20 minutes</option>
                      <option value={30}>30 minutes</option>
                      <option value={45}>45 minutes</option>
                      <option value={60}>1 hour</option>
                      <option value={90}>1.5 hours</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Preferred Times</label>
                    <div className="space-y-2">
                      {['morning', 'afternoon', 'evening'].map((time) => (
                        <label key={time} className="flex items-center">
                          <input
                            type="checkbox"
                            checked={customCurriculum.schedule.preferredTimes.includes(time)}
                            onChange={(e) => {
                              const newTimes = e.target.checked
                                ? [...customCurriculum.schedule.preferredTimes, time]
                                : customCurriculum.schedule.preferredTimes.filter(t => t !== time);
                              handleCustomCurriculumChange('schedule', {
                                ...customCurriculum.schedule,
                                preferredTimes: newTimes
                              });
                            }}
                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                          />
                          <span className="ml-2 text-sm text-gray-700 capitalize">{time}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Preview */}
            <div className="space-y-6">
              <div className="bg-white rounded-lg shadow-sm border p-6">
                <h4 className="font-medium text-gray-900 mb-4">Plan Preview</h4>
                <div className="space-y-4">
                  <div className="bg-blue-50 border border-blue-200 rounded p-4">
                    <h5 className="font-medium text-blue-900 mb-2">Generated Plan</h5>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="text-blue-700 font-medium">Duration</p>
                        <p className="text-blue-600">{customPlan.duration}</p>
                      </div>
                      <div>
                        <p className="text-blue-700 font-medium">Total Hours</p>
                        <p className="text-blue-600">{customPlan.totalHours}h</p>
                      </div>
                      <div>
                        <p className="text-blue-700 font-medium">Sessions/Week</p>
                        <p className="text-blue-600">{customPlan.sessionsPerWeek}</p>
                      </div>
                      <div>
                        <p className="text-blue-700 font-medium">Session Length</p>
                        <p className="text-blue-600">{customCurriculum.schedule.sessionLength} min</p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h5 className="font-medium text-gray-900 mb-2">Selected Goals</h5>
                    <div className="flex flex-wrap gap-2">
                      {customCurriculum.goals.map((goal) => (
                        <span key={goal} className="px-2 py-1 bg-green-100 text-green-800 rounded text-xs">
                          {goal}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h5 className="font-medium text-gray-900 mb-2">Focus Areas</h5>
                    <div className="flex flex-wrap gap-2">
                      {customCurriculum.focusAreas.map((area) => (
                        <span key={area} className="px-2 py-1 bg-purple-100 text-purple-800 rounded text-xs capitalize">
                          {area}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h5 className="font-medium text-gray-900 mb-2">Schedule</h5>
                    <div className="text-sm text-gray-600 space-y-1">
                      <p>{customCurriculum.schedule.daysPerWeek} days per week</p>
                      <p>{customCurriculum.schedule.sessionLength} minute sessions</p>
                      <p>Preferred times: {customCurriculum.schedule.preferredTimes.join(', ')}</p>
                      <p>Learning style: {customCurriculum.learningStyle}</p>
                    </div>
                  </div>
                </div>

                <button className="w-full mt-6 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors">
                  Generate Custom Curriculum
                </button>
              </div>

              <div className="bg-white rounded-lg shadow-sm border p-6">
                <h4 className="font-medium text-gray-900 mb-4">AI Recommendations</h4>
                <div className="space-y-3 text-sm">
                  <div className="flex items-start space-x-2">
                    <span className="text-green-500 mt-0.5">✓</span>
                    <p className="text-gray-700">Your time commitment of {customCurriculum.timeCommitment}h/week is excellent for consistent progress.</p>
                  </div>
                  <div className="flex items-start space-x-2">
                    <span className="text-blue-500 mt-0.5">💡</span>
                    <p className="text-gray-700">Consider adding more tactical practice based on your current rating.</p>
                  </div>
                  <div className="flex items-start space-x-2">
                    <span className="text-orange-500 mt-0.5">⚠️</span>
                    <p className="text-gray-700">Balance your focus areas to avoid gaps in your chess knowledge.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Current Plan */}
      {activeTab === 'current' && (
        <div className="space-y-6">
          <div className="bg-white rounded-lg shadow-sm border p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-medium text-gray-900">Current Learning Plan</h3>
              <button className="px-4 py-2 text-blue-600 border border-blue-600 rounded-md hover:bg-blue-50 transition-colors">
                Modify Plan
              </button>
            </div>

            <div className="text-center py-12">
              <div className="text-4xl mb-4">📚</div>
              <h4 className="text-lg font-medium text-gray-900 mb-2">No Active Curriculum</h4>
              <p className="text-gray-600 mb-4">You haven't selected a curriculum yet. Choose from our templates or create a custom plan.</p>
              <div className="flex justify-center space-x-3">
                <button
                  onClick={() => setActiveTab('templates')}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                >
                  Browse Templates
                </button>
                <button
                  onClick={() => setActiveTab('custom')}
                  className="px-4 py-2 text-blue-600 border border-blue-600 rounded-md hover:bg-blue-50 transition-colors"
                >
                  Create Custom Plan
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}