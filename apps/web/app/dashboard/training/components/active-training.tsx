'use client';

import React, { useState, useEffect } from 'react';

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

interface ActiveTrainingProps {
  session: TrainingSession;
  userProfile: UserProfile;
  onSessionComplete: (session: TrainingSession) => void;
  onSessionPause: (session: TrainingSession) => void;
}

interface CurrentActivity {
  id: string;
  type: 'puzzle' | 'position' | 'drill' | 'quiz' | 'game';
  title: string;
  description: string;
  timeLimit?: number;
  question?: string;
  options?: string[];
  hint?: string;
  solution?: string;
  explanation?: string;
}

export function ActiveTraining({ session, userProfile, onSessionComplete, onSessionPause }: ActiveTrainingProps) {
  const [currentActivityIndex, setCurrentActivityIndex] = useState(0);
  const [sessionStartTime] = useState(Date.now());
  const [activityStartTime, setActivityStartTime] = useState(Date.now());
  const [timeElapsed, setTimeElapsed] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [userAnswer, setUserAnswer] = useState('');
  const [activityCompleted, setActivityCompleted] = useState(false);
  const [sessionScore, setSessionScore] = useState(0);

  // Mock current activity data
  const currentActivityData: CurrentActivity = {
    id: session.activities[currentActivityIndex]?.id || '',
    type: session.activities[currentActivityIndex]?.type || 'puzzle',
    title: session.activities[currentActivityIndex]?.title || '',
    description: 'Find the best move in this position. Look for tactical opportunities.',
    timeLimit: 180,
    question: 'White to move. What is the best continuation?',
    options: ['Qxf7+', 'Bxf7+', 'Nf7', 'Rf7'],
    hint: 'Look for a forcing move that attacks the enemy king.',
    solution: 'Bxf7+',
    explanation: 'Bxf7+ is a powerful sacrifice that deflects the king and wins material after Kxf7, Qd5+.',
  };

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (!isPaused && !activityCompleted) {
      interval = setInterval(() => {
        setTimeElapsed(Date.now() - sessionStartTime);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isPaused, activityCompleted, sessionStartTime]);

  const formatTime = (ms: number) => {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const getActivityIcon = (type: string) => {
    const icons = {
      puzzle: '🧩',
      position: '♟️',
      drill: '💪',
      quiz: '📝',
      game: '🎮',
    };
    return icons[type as keyof typeof icons] || '📄';
  };

  const nextActivity = () => {
    if (currentActivityIndex < session.activities.length - 1) {
      setCurrentActivityIndex(prev => prev + 1);
      setActivityStartTime(Date.now());
      setUserAnswer('');
      setActivityCompleted(false);
      setShowHint(false);
    } else {
      completeSession();
    }
  };

  const completeActivity = (score: number) => {
    setActivityCompleted(true);
    setSessionScore(prev => prev + score);

    // Mark activity as completed in session
    const updatedSession = {
      ...session,
      activities: session.activities.map((activity, index) =>
        index === currentActivityIndex
          ? { ...activity, completed: true, score }
          : activity
      ),
      progress: ((currentActivityIndex + 1) / session.activities.length) * 100,
    };

    // Auto-advance after 3 seconds
    setTimeout(() => {
      nextActivity();
    }, 3000);
  };

  const completeSession = () => {
    const completedSession: TrainingSession = {
      ...session,
      status: 'completed',
      actualDuration: Math.floor((Date.now() - sessionStartTime) / 1000 / 60),
      completedAt: new Date().toISOString(),
      score: Math.round(sessionScore / session.activities.length),
      progress: 100,
      insights: [
        'Great improvement in tactical pattern recognition',
        'Consider working on calculation speed',
        'Your endgame understanding is developing well',
      ],
    };

    onSessionComplete(completedSession);
  };

  const pauseSession = () => {
    setIsPaused(true);
    const pausedSession: TrainingSession = {
      ...session,
      status: 'paused',
      actualDuration: Math.floor((Date.now() - sessionStartTime) / 1000 / 60),
      progress: (currentActivityIndex / session.activities.length) * 100,
    };
    onSessionPause(pausedSession);
  };

  const submitAnswer = () => {
    const isCorrect = userAnswer === currentActivityData.solution;
    const timeSpent = Date.now() - activityStartTime;
    const timeBonus = Math.max(0, 100 - Math.floor(timeSpent / 1000 / 2)); // Bonus for speed
    const score = isCorrect ? (80 + timeBonus) : 20; // Base score + time bonus

    completeActivity(score);
  };

  const currentActivity = session.activities[currentActivityIndex];
  const progressPercentage = (currentActivityIndex / session.activities.length) * 100;

  if (!currentActivity) {
    return (
      <div className="text-center py-12">
        <div className="text-4xl mb-4">✅</div>
        <h3 className="text-xl font-medium text-gray-900 mb-2">Session Complete!</h3>
        <p className="text-gray-600">Great work on completing your training session.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Session Header */}
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">{session.name}</h2>
            <p className="text-sm text-gray-600">
              Activity {currentActivityIndex + 1} of {session.activities.length}
            </p>
          </div>
          <div className="flex items-center space-x-4">
            <div className="text-right">
              <p className="text-sm text-gray-600">Time Elapsed</p>
              <p className="text-lg font-medium text-gray-900">{formatTime(timeElapsed)}</p>
            </div>
            <button
              onClick={pauseSession}
              className="px-4 py-2 text-orange-600 border border-orange-600 rounded-md hover:bg-orange-50 transition-colors"
            >
              ⏸️ Pause
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mb-4">
          <div className="flex items-center justify-between text-sm mb-2">
            <span className="text-gray-600">Session Progress</span>
            <span className="font-medium">{Math.round(progressPercentage)}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-3">
            <div
              className="bg-green-500 h-3 rounded-full transition-all duration-500"
              style={{ width: `${progressPercentage}%` }}
            ></div>
          </div>
        </div>

        {/* Activity Navigation */}
        <div className="flex space-x-2 overflow-x-auto">
          {session.activities.map((activity, index) => (
            <div
              key={activity.id}
              className={`flex items-center space-x-2 px-3 py-2 rounded-lg whitespace-nowrap ${
                index === currentActivityIndex
                  ? 'bg-blue-100 text-blue-700 border border-blue-300'
                  : activity.completed
                  ? 'bg-green-100 text-green-700'
                  : 'bg-gray-100 text-gray-600'
              }`}
            >
              <span>{getActivityIcon(activity.type)}</span>
              <span className="text-sm font-medium">{activity.title}</span>
              {activity.completed && <span className="text-green-600">✓</span>}
            </div>
          ))}
        </div>
      </div>

      {/* Current Activity */}
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <div className="flex items-start justify-between mb-6">
          <div>
            <div className="flex items-center space-x-3 mb-2">
              <span className="text-3xl">{getActivityIcon(currentActivityData.type)}</span>
              <h3 className="text-xl font-semibold text-gray-900">{currentActivityData.title}</h3>
            </div>
            <p className="text-gray-600">{currentActivityData.description}</p>
          </div>
          {currentActivityData.timeLimit && (
            <div className="text-right">
              <p className="text-sm text-gray-600">Time Limit</p>
              <p className="text-lg font-medium text-orange-600">
                {Math.floor(currentActivityData.timeLimit / 60)}:{(currentActivityData.timeLimit % 60).toString().padStart(2, '0')}
              </p>
            </div>
          )}
        </div>

        {/* Activity Content */}
        <div className="space-y-6">
          {/* Chess Position or Question */}
          {currentActivityData.type === 'puzzle' || currentActivityData.type === 'position' ? (
            <div className="bg-gray-100 rounded-lg p-8 text-center">
              <div className="text-6xl mb-4">♟️</div>
              <p className="text-gray-600 mb-4">Interactive chess board would be displayed here</p>
              <p className="text-lg font-medium text-gray-900">{currentActivityData.question}</p>
            </div>
          ) : (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
              <h4 className="font-medium text-blue-900 mb-2">Question</h4>
              <p className="text-blue-800">{currentActivityData.question}</p>
            </div>
          )}

          {/* Answer Options */}
          {currentActivityData.options && (
            <div className="space-y-3">
              <h4 className="font-medium text-gray-900">Select your answer:</h4>
              {currentActivityData.options.map((option, index) => (
                <label
                  key={index}
                  className={`flex items-center p-4 border-2 rounded-lg cursor-pointer transition-colors ${
                    userAnswer === option
                      ? 'border-blue-300 bg-blue-50 text-blue-700'
                      : 'border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="answer"
                    value={option}
                    checked={userAnswer === option}
                    onChange={(e) => setUserAnswer(e.target.value)}
                    className="text-blue-600 focus:ring-blue-500"
                  />
                  <span className="ml-3 font-medium">{option}</span>
                </label>
              ))}
            </div>
          )}

          {/* Text Input for Open Questions */}
          {!currentActivityData.options && currentActivityData.type !== 'position' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Your Answer</label>
              <input
                type="text"
                value={userAnswer}
                onChange={(e) => setUserAnswer(e.target.value)}
                placeholder="Enter your move (e.g., Nf3, Bxf7+)"
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          )}

          {/* Hint Section */}
          {showHint && currentActivityData.hint && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <div className="flex items-start space-x-2">
                <span className="text-yellow-600">💡</span>
                <div>
                  <h5 className="font-medium text-yellow-900">Hint</h5>
                  <p className="text-yellow-800 text-sm">{currentActivityData.hint}</p>
                </div>
              </div>
            </div>
          )}

          {/* Activity Completed */}
          {activityCompleted && (
            <div className="bg-green-50 border border-green-200 rounded-lg p-6">
              <div className="flex items-start space-x-3">
                <span className="text-2xl">✅</span>
                <div className="flex-1">
                  <h4 className="font-medium text-green-900 mb-2">Activity Completed!</h4>
                  {currentActivityData.explanation && (
                    <div className="mb-3">
                      <h5 className="font-medium text-green-800 mb-1">Explanation:</h5>
                      <p className="text-green-700 text-sm">{currentActivityData.explanation}</p>
                    </div>
                  )}
                  <p className="text-sm text-green-600">
                    Moving to next activity in 3 seconds...
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          {!activityCompleted && (
            <div className="flex justify-between items-center pt-6 border-t">
              <div className="flex space-x-3">
                {!showHint && currentActivityData.hint && (
                  <button
                    onClick={() => setShowHint(true)}
                    className="px-4 py-2 text-yellow-600 border border-yellow-600 rounded-md hover:bg-yellow-50 transition-colors"
                  >
                    💡 Get Hint
                  </button>
                )}
                <button
                  onClick={() => nextActivity()}
                  className="px-4 py-2 text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
                >
                  ⏭️ Skip
                </button>
              </div>

              <button
                onClick={submitAnswer}
                disabled={!userAnswer.trim()}
                className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Submit Answer
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Live Performance Stats */}
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Session Performance</h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="text-center">
            <p className="text-2xl font-bold text-blue-600">
              {session.activities.filter(a => a.completed).length}
            </p>
            <p className="text-sm text-gray-600">Completed</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-green-600">
              {sessionScore > 0 ? Math.round(sessionScore / Math.max(1, session.activities.filter(a => a.completed).length)) : 0}%
            </p>
            <p className="text-sm text-gray-600">Avg Score</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-purple-600">
              {Math.round(progressPercentage)}%
            </p>
            <p className="text-sm text-gray-600">Progress</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-orange-600">
              {formatTime(timeElapsed)}
            </p>
            <p className="text-sm text-gray-600">Time</p>
          </div>
        </div>
      </div>
    </div>
  );
}