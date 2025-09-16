import { EventEmitter } from 'events';

export interface TrainingExercise {
  id: string;
  name: string;
  type: 'visualization' | 'breathing' | 'cognitive' | 'mindfulness' | 'confidence' | 'resilience';
  description: string;
  duration: number;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  targetSkills: string[];
  prerequisites?: string[];
  instructions: TrainingInstruction[];
  adaptiveParameters: {
    canAdjustDuration: boolean;
    canAdjustDifficulty: boolean;
    personalizedContent: boolean;
  };
}

export interface TrainingInstruction {
  step: number;
  title: string;
  description: string;
  duration?: number;
  audioGuidance?: string;
  visualCues?: {
    type: 'image' | 'animation' | 'text';
    content: string;
  }[];
  biometricTarget?: {
    heartRate?: { min: number; max: number };
    stressLevel?: { max: number };
  };
}

export interface TrainingSession {
  id: string;
  userId: string;
  exerciseId: string;
  startTime: number;
  endTime?: number;
  completed: boolean;
  performance: {
    adherence: number;
    engagement: number;
    improvement: number;
  };
  biometricData?: {
    preSession: any;
    duringSession: any[];
    postSession: any;
  };
  userFeedback?: {
    difficulty: number;
    effectiveness: number;
    enjoyment: number;
    comments?: string;
  };
  adaptations: {
    durationAdjusted?: number;
    difficultyAdjusted?: string;
    contentPersonalized?: boolean;
  };
}

export interface PersonalizationProfile {
  userId: string;
  preferences: {
    exerciseTypes: string[];
    sessionLength: 'short' | 'medium' | 'long';
    guidanceStyle: 'minimal' | 'moderate' | 'detailed';
    voiceGuidance: boolean;
    visualCues: boolean;
  };
  capabilities: {
    attentionSpan: number;
    stressResilience: number;
    emotionalRegulation: number;
    visualizationSkill: number;
  };
  history: {
    completedExercises: string[];
    favoriteExercises: string[];
    strugglingAreas: string[];
    progressTrends: {
      skill: string;
      improvement: number;
      confidence: number;
    }[];
  };
  adaptationRules: {
    increaseTimeout: number;
    decreaseTimeout: number;
    skipLevel: boolean;
  };
}

export class MentalTrainingExercises extends EventEmitter {
  private exercises = new Map<string, TrainingExercise>();
  private sessions = new Map<string, TrainingSession>();
  private profiles = new Map<string, PersonalizationProfile>();
  private activeSessions = new Map<string, string>();

  constructor() {
    super();
    this.initializeExercises();
  }

  private initializeExercises() {
    const exercises: TrainingExercise[] = [
      {
        id: 'deep_breathing_basic',
        name: 'Deep Breathing Foundation',
        type: 'breathing',
        description: 'Learn fundamental breathing techniques to manage stress and anxiety during chess games',
        duration: 300000, // 5 minutes
        difficulty: 'beginner',
        targetSkills: ['stress_management', 'anxiety_reduction', 'focus_improvement'],
        instructions: [
          {
            step: 1,
            title: 'Preparation',
            description: 'Sit comfortably with your back straight. Place one hand on your chest, one on your stomach.',
            duration: 30000,
            visualCues: [{
              type: 'image',
              content: 'posture_diagram.svg'
            }]
          },
          {
            step: 2,
            title: 'Breath Awareness',
            description: 'Close your eyes and notice your natural breathing pattern. Feel which hand moves more.',
            duration: 60000,
            biometricTarget: {
              heartRate: { min: 60, max: 80 }
            }
          },
          {
            step: 3,
            title: 'Deep Inhale',
            description: 'Breathe in slowly through your nose for 4 counts, expanding your stomach.',
            duration: 120000,
            audioGuidance: 'breathing_guide_inhale.mp3'
          },
          {
            step: 4,
            title: 'Hold',
            description: 'Hold your breath comfortably for 4 counts.',
            duration: 60000
          },
          {
            step: 5,
            title: 'Slow Exhale',
            description: 'Exhale slowly through your mouth for 6 counts, letting your stomach fall.',
            duration: 30000,
            audioGuidance: 'breathing_guide_exhale.mp3'
          }
        ],
        adaptiveParameters: {
          canAdjustDuration: true,
          canAdjustDifficulty: false,
          personalizedContent: false
        }
      },
      {
        id: 'visualization_victory',
        name: 'Victory Visualization',
        type: 'visualization',
        description: 'Mentally rehearse successful chess scenarios to build confidence',
        duration: 600000, // 10 minutes
        difficulty: 'intermediate',
        targetSkills: ['confidence_building', 'performance_enhancement', 'mental_rehearsal'],
        prerequisites: ['deep_breathing_basic'],
        instructions: [
          {
            step: 1,
            title: 'Relaxation Setup',
            description: 'Use your learned breathing technique to reach a relaxed, focused state.',
            duration: 120000
          },
          {
            step: 2,
            title: 'Environment Creation',
            description: 'Visualize yourself at a chess board in ideal playing conditions.',
            duration: 90000,
            visualCues: [{
              type: 'text',
              content: 'Imagine perfect lighting, comfortable temperature, complete focus...'
            }]
          },
          {
            step: 3,
            title: 'Opponent Visualization',
            description: 'See your opponent clearly. They are skilled but beatable.',
            duration: 60000
          },
          {
            step: 4,
            title: 'Game Flow',
            description: 'Visualize making strong, confident moves. See tactical opportunities clearly.',
            duration: 180000
          },
          {
            step: 5,
            title: 'Victory Moment',
            description: 'Experience the moment of victory - the final move, your opponent\'s resignation.',
            duration: 120000
          },
          {
            step: 6,
            title: 'Integration',
            description: 'Feel the confidence and calmness. Anchor this feeling for future games.',
            duration: 30000
          }
        ],
        adaptiveParameters: {
          canAdjustDuration: true,
          canAdjustDifficulty: true,
          personalizedContent: true
        }
      },
      {
        id: 'cognitive_restructuring',
        name: 'Negative Thought Challenging',
        type: 'cognitive',
        description: 'Transform negative self-talk into constructive, performance-enhancing thoughts',
        duration: 420000, // 7 minutes
        difficulty: 'intermediate',
        targetSkills: ['emotional_regulation', 'self_confidence', 'resilience'],
        instructions: [
          {
            step: 1,
            title: 'Thought Recognition',
            description: 'Identify a recent negative thought you had during chess (e.g., "I always blunder")',
            duration: 60000
          },
          {
            step: 2,
            title: 'Evidence Examination',
            description: 'List evidence FOR this thought. Be honest but not overly critical.',
            duration: 90000
          },
          {
            step: 3,
            title: 'Counter-Evidence',
            description: 'List evidence AGAINST this thought. Include past successes, learning moments.',
            duration: 120000
          },
          {
            step: 4,
            title: 'Balanced Perspective',
            description: 'Create a more balanced, realistic thought based on all evidence.',
            duration: 90000,
            visualCues: [{
              type: 'text',
              content: 'Example: "I sometimes make mistakes, but I\'m learning and improving with each game."'
            }]
          },
          {
            step: 5,
            title: 'Future Application',
            description: 'Practice using this balanced thought. Visualize using it in your next game.',
            duration: 60000
          }
        ],
        adaptiveParameters: {
          canAdjustDuration: true,
          canAdjustDifficulty: true,
          personalizedContent: true
        }
      },
      {
        id: 'mindful_analysis',
        name: 'Mindful Position Analysis',
        type: 'mindfulness',
        description: 'Develop present-moment awareness and reduce analysis paralysis',
        duration: 480000, // 8 minutes
        difficulty: 'advanced',
        targetSkills: ['focus', 'decision_making', 'present_awareness'],
        prerequisites: ['deep_breathing_basic'],
        instructions: [
          {
            step: 1,
            title: 'Centering',
            description: 'Take three deep breaths and bring your attention fully to the present.',
            duration: 60000
          },
          {
            step: 2,
            title: 'Board Awareness',
            description: 'Look at a chess position. Notice everything without judgment or analysis.',
            duration: 90000,
            visualCues: [{
              type: 'text',
              content: 'Simply observe: pieces, squares, patterns, relationships...'
            }]
          },
          {
            step: 3,
            title: 'Thought Noting',
            description: 'When analytical thoughts arise, simply note them and return to observation.',
            duration: 120000
          },
          {
            step: 4,
            title: 'Intuitive Sense',
            description: 'Allow yourself to sense the position without forcing analysis.',
            duration: 120000
          },
          {
            step: 5,
            title: 'Gentle Analysis',
            description: 'Now begin analysis, but maintain awareness of your thought process.',
            duration: 90000
          }
        ],
        adaptiveParameters: {
          canAdjustDuration: true,
          canAdjustDifficulty: true,
          personalizedContent: false
        }
      },
      {
        id: 'resilience_building',
        name: 'Bounce-Back Training',
        type: 'resilience',
        description: 'Build mental resilience to recover quickly from setbacks and blunders',
        duration: 540000, // 9 minutes
        difficulty: 'intermediate',
        targetSkills: ['resilience', 'emotional_recovery', 'adaptive_thinking'],
        instructions: [
          {
            step: 1,
            title: 'Setback Recall',
            description: 'Think of a recent disappointing chess moment. Feel the emotions without resistance.',
            duration: 90000
          },
          {
            step: 2,
            title: 'Acceptance Practice',
            description: 'Accept that setbacks are part of learning. Breathe with the discomfort.',
            duration: 120000
          },
          {
            step: 3,
            title: 'Learning Extraction',
            description: 'What can you learn from this experience? How does it make you stronger?',
            duration: 120000
          },
          {
            step: 4,
            title: 'Strength Visualization',
            description: 'Visualize yourself handling future setbacks with grace and learning.',
            duration: 120000
          },
          {
            step: 5,
            title: 'Growth Affirmation',
            description: 'Repeat: "Every challenge makes me stronger and wiser as a chess player."',
            duration: 90000,
            audioGuidance: 'resilience_affirmation.mp3'
          }
        ],
        adaptiveParameters: {
          canAdjustDuration: true,
          canAdjustDifficulty: true,
          personalizedContent: true
        }
      },
      {
        id: 'confidence_anchor',
        name: 'Confidence Anchoring',
        type: 'confidence',
        description: 'Create a mental anchor to access your peak confidence state during games',
        duration: 360000, // 6 minutes
        difficulty: 'beginner',
        targetSkills: ['confidence', 'state_management', 'performance_activation'],
        instructions: [
          {
            step: 1,
            title: 'Peak Memory Recall',
            description: 'Remember your best chess performance. Relive it vividly.',
            duration: 120000
          },
          {
            step: 2,
            title: 'Sensory Enhancement',
            description: 'Make the memory more vivid - see the colors, hear the sounds, feel the confidence.',
            duration: 90000
          },
          {
            step: 3,
            title: 'Physical Anchor',
            description: 'Touch your thumb and index finger together while experiencing peak confidence.',
            duration: 60000,
            visualCues: [{
              type: 'image',
              content: 'anchor_gesture.svg'
            }]
          },
          {
            step: 4,
            title: 'Reinforcement',
            description: 'Repeat the memory-anchor combination 5 times, strengthening the connection.',
            duration: 90000
          }
        ],
        adaptiveParameters: {
          canAdjustDuration: false,
          canAdjustDifficulty: false,
          personalizedContent: true
        }
      }
    ];

    exercises.forEach(exercise => {
      this.exercises.set(exercise.id, exercise);
    });
  }

  getRecommendedExercises(userId: string, currentEmotionalState?: any, recentPerformance?: any): TrainingExercise[] {
    const profile = this.profiles.get(userId);
    const recommendations: { exercise: TrainingExercise; score: number }[] = [];

    for (const exercise of this.exercises.values()) {
      let score = 50;

      if (profile) {
        if (profile.preferences.exerciseTypes.includes(exercise.type)) {
          score += 20;
        }

        const expectedDuration = this.getExpectedDuration(profile.preferences.sessionLength);
        if (Math.abs(exercise.duration - expectedDuration) < 60000) {
          score += 15;
        }

        if (profile.history.favoriteExercises.includes(exercise.id)) {
          score += 25;
        }

        if (profile.history.strugglingAreas.some(area => exercise.targetSkills.includes(area))) {
          score += 30;
        }

        if (exercise.prerequisites && !exercise.prerequisites.every(pre =>
          profile.history.completedExercises.includes(pre))) {
          score -= 50;
        }
      }

      if (currentEmotionalState) {
        if (currentEmotionalState.anxiety > 70 && exercise.targetSkills.includes('anxiety_reduction')) {
          score += 40;
        }
        if (currentEmotionalState.confidence < 30 && exercise.targetSkills.includes('confidence_building')) {
          score += 35;
        }
        if (currentEmotionalState.frustration > 60 && exercise.targetSkills.includes('emotional_regulation')) {
          score += 30;
        }
        if (currentEmotionalState.focus < 40 && exercise.targetSkills.includes('focus_improvement')) {
          score += 25;
        }
      }

      recommendations.push({ exercise, score });
    }

    return recommendations
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)
      .map(r => r.exercise);
  }

  private getExpectedDuration(sessionLength: string): number {
    switch (sessionLength) {
      case 'short': return 300000; // 5 minutes
      case 'medium': return 600000; // 10 minutes
      case 'long': return 900000; // 15 minutes
      default: return 600000;
    }
  }

  startTrainingSession(userId: string, exerciseId: string): TrainingSession {
    const exercise = this.exercises.get(exerciseId);
    if (!exercise) {
      throw new Error(`Exercise ${exerciseId} not found`);
    }

    if (this.activeSessions.has(userId)) {
      throw new Error(`User ${userId} already has an active training session`);
    }

    const session: TrainingSession = {
      id: `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      userId,
      exerciseId,
      startTime: Date.now(),
      completed: false,
      performance: {
        adherence: 0,
        engagement: 0,
        improvement: 0
      },
      adaptations: {}
    };

    const adaptedExercise = this.adaptExercise(exercise, userId);
    this.sessions.set(session.id, session);
    this.activeSessions.set(userId, session.id);

    this.emit('sessionStarted', { session, exercise: adaptedExercise });
    return session;
  }

  private adaptExercise(exercise: TrainingExercise, userId: string): TrainingExercise {
    const profile = this.profiles.get(userId);
    if (!profile || !exercise.adaptiveParameters.personalizedContent) {
      return exercise;
    }

    const adaptedExercise = JSON.parse(JSON.stringify(exercise));

    if (exercise.adaptiveParameters.canAdjustDuration) {
      const durationMultiplier = this.calculateDurationMultiplier(profile);
      adaptedExercise.duration = Math.floor(exercise.duration * durationMultiplier);

      adaptedExercise.instructions.forEach((instruction: TrainingInstruction) => {
        if (instruction.duration) {
          instruction.duration = Math.floor(instruction.duration * durationMultiplier);
        }
      });
    }

    if (exercise.adaptiveParameters.canAdjustDifficulty) {
      adaptedExercise.difficulty = this.calculateOptimalDifficulty(exercise, profile);
    }

    if (exercise.adaptiveParameters.personalizedContent) {
      adaptedExercise.instructions = this.personalizeInstructions(exercise.instructions, profile);
    }

    return adaptedExercise;
  }

  private calculateDurationMultiplier(profile: PersonalizationProfile): number {
    let multiplier = 1.0;

    if (profile.capabilities.attentionSpan < 50) {
      multiplier *= 0.7; // Shorter sessions for lower attention span
    } else if (profile.capabilities.attentionSpan > 80) {
      multiplier *= 1.3; // Longer sessions for higher attention span
    }

    if (profile.preferences.sessionLength === 'short') {
      multiplier *= 0.8;
    } else if (profile.preferences.sessionLength === 'long') {
      multiplier *= 1.2;
    }

    return Math.max(0.5, Math.min(2.0, multiplier));
  }

  private calculateOptimalDifficulty(exercise: TrainingExercise, profile: PersonalizationProfile): 'beginner' | 'intermediate' | 'advanced' {
    const skillLevels = exercise.targetSkills.map(skill => {
      const trend = profile.history.progressTrends.find(t => t.skill === skill);
      return trend ? trend.confidence : 50;
    });

    const averageSkill = skillLevels.reduce((sum, level) => sum + level, 0) / skillLevels.length;

    if (averageSkill < 40) return 'beginner';
    if (averageSkill > 75) return 'advanced';
    return 'intermediate';
  }

  private personalizeInstructions(instructions: TrainingInstruction[], profile: PersonalizationProfile): TrainingInstruction[] {
    return instructions.map(instruction => {
      const personalized = { ...instruction };

      if (!profile.preferences.voiceGuidance && personalized.audioGuidance) {
        delete personalized.audioGuidance;
      }

      if (!profile.preferences.visualCues && personalized.visualCues) {
        delete personalized.visualCues;
      }

      if (profile.preferences.guidanceStyle === 'minimal') {
        personalized.description = this.simplifyDescription(personalized.description);
      } else if (profile.preferences.guidanceStyle === 'detailed') {
        personalized.description = this.expandDescription(personalized.description, instruction.title);
      }

      return personalized;
    });
  }

  private simplifyDescription(description: string): string {
    return description.split('.')[0] + '.';
  }

  private expandDescription(description: string, title: string): string {
    const expansions: { [key: string]: string } = {
      'Preparation': ' Take your time to find the most comfortable position. Ensure your spine is naturally aligned.',
      'Breath Awareness': ' Don\'t judge your breathing - simply observe it with curiosity and acceptance.',
      'Deep Inhale': ' Focus on expanding your diaphragm rather than raising your chest. Breathe slowly and steadily.',
      'Relaxation Setup': ' Allow each muscle group to release tension as you breathe deeply.',
      'Environment Creation': ' Include specific details like the feel of the pieces, the smell of the room, sounds around you.'
    };

    return description + (expansions[title] || '');
  }

  updateSessionProgress(sessionId: string, stepCompleted: number, biometricData?: any): void {
    const session = this.sessions.get(sessionId);
    if (!session) return;

    if (!session.biometricData) {
      session.biometricData = { preSession: null, duringSession: [], postSession: null };
    }

    if (biometricData) {
      session.biometricData.duringSession.push({
        step: stepCompleted,
        timestamp: Date.now(),
        data: biometricData
      });
    }

    const exercise = this.exercises.get(session.exerciseId);
    if (exercise) {
      const progress = stepCompleted / exercise.instructions.length;
      session.performance.adherence = progress * 100;
    }

    this.emit('sessionProgress', { sessionId, step: stepCompleted, progress: session.performance.adherence });
  }

  completeTrainingSession(sessionId: string, userFeedback?: TrainingSession['userFeedback']): TrainingSession {
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new Error(`Session ${sessionId} not found`);
    }

    session.endTime = Date.now();
    session.completed = true;
    session.userFeedback = userFeedback;

    this.calculatePerformanceMetrics(session);
    this.updatePersonalizationProfile(session);
    this.activeSessions.delete(session.userId);

    this.emit('sessionCompleted', session);
    return session;
  }

  private calculatePerformanceMetrics(session: TrainingSession): void {
    const duration = session.endTime! - session.startTime;
    const exercise = this.exercises.get(session.exerciseId)!;

    session.performance.adherence = Math.min(100, (duration / exercise.duration) * 100);

    if (session.userFeedback) {
      session.performance.engagement = session.userFeedback.enjoyment;
      session.performance.improvement = session.userFeedback.effectiveness;
    } else {
      session.performance.engagement = 50;
      session.performance.improvement = 50;
    }

    if (session.biometricData && session.biometricData.preSession && session.biometricData.postSession) {
      const stressReduction = session.biometricData.preSession.stressLevel - session.biometricData.postSession.stressLevel;
      if (stressReduction > 0) {
        session.performance.improvement += stressReduction * 20;
      }
    }
  }

  private updatePersonalizationProfile(session: TrainingSession): void {
    const userId = session.userId;
    let profile = this.profiles.get(userId);

    if (!profile) {
      profile = this.createDefaultProfile(userId);
    }

    profile.history.completedExercises.push(session.exerciseId);

    const exercise = this.exercises.get(session.exerciseId)!;

    if (session.userFeedback && session.userFeedback.enjoyment >= 7) {
      profile.history.favoriteExercises.push(session.exerciseId);
    }

    if (session.performance.adherence < 70) {
      exercise.targetSkills.forEach(skill => {
        if (!profile!.history.strugglingAreas.includes(skill)) {
          profile!.history.strugglingAreas.push(skill);
        }
      });
    }

    exercise.targetSkills.forEach(skill => {
      const existingTrend = profile!.history.progressTrends.find(t => t.skill === skill);
      if (existingTrend) {
        existingTrend.improvement = Math.min(100, existingTrend.improvement + session.performance.improvement * 0.1);
        existingTrend.confidence = Math.min(100, existingTrend.confidence + session.performance.engagement * 0.1);
      } else {
        profile!.history.progressTrends.push({
          skill,
          improvement: session.performance.improvement * 0.5,
          confidence: session.performance.engagement * 0.5
        });
      }
    });

    this.profiles.set(userId, profile);
  }

  private createDefaultProfile(userId: string): PersonalizationProfile {
    return {
      userId,
      preferences: {
        exerciseTypes: ['breathing', 'visualization', 'confidence'],
        sessionLength: 'medium',
        guidanceStyle: 'moderate',
        voiceGuidance: true,
        visualCues: true
      },
      capabilities: {
        attentionSpan: 60,
        stressResilience: 50,
        emotionalRegulation: 50,
        visualizationSkill: 50
      },
      history: {
        completedExercises: [],
        favoriteExercises: [],
        strugglingAreas: [],
        progressTrends: []
      },
      adaptationRules: {
        increaseTimeout: 300000,
        decreaseTimeout: 60000,
        skipLevel: false
      }
    };
  }

  getPersonalizationProfile(userId: string): PersonalizationProfile | null {
    return this.profiles.get(userId) || null;
  }

  updatePersonalizationProfile(userId: string, updates: Partial<PersonalizationProfile>): void {
    let profile = this.profiles.get(userId);
    if (!profile) {
      profile = this.createDefaultProfile(userId);
    }

    this.profiles.set(userId, { ...profile, ...updates });
    this.emit('profileUpdated', { userId, profile });
  }

  getActiveSession(userId: string): TrainingSession | null {
    const sessionId = this.activeSessions.get(userId);
    return sessionId ? this.sessions.get(sessionId) || null : null;
  }

  getAllExercises(): TrainingExercise[] {
    return Array.from(this.exercises.values());
  }

  getExerciseById(exerciseId: string): TrainingExercise | null {
    return this.exercises.get(exerciseId) || null;
  }

  getSessionHistory(userId: string, limit = 10): TrainingSession[] {
    return Array.from(this.sessions.values())
      .filter(session => session.userId === userId && session.completed)
      .sort((a, b) => b.startTime - a.startTime)
      .slice(0, limit);
  }

  getProgressReport(userId: string): {
    totalSessions: number;
    averagePerformance: { adherence: number; engagement: number; improvement: number };
    skillProgress: { skill: string; level: number; trend: number }[];
    recommendations: string[];
  } {
    const sessions = Array.from(this.sessions.values())
      .filter(session => session.userId === userId && session.completed);

    const totalSessions = sessions.length;

    if (totalSessions === 0) {
      return {
        totalSessions: 0,
        averagePerformance: { adherence: 0, engagement: 0, improvement: 0 },
        skillProgress: [],
        recommendations: ['Start with basic breathing exercises to build foundation']
      };
    }

    const averagePerformance = {
      adherence: sessions.reduce((sum, s) => sum + s.performance.adherence, 0) / totalSessions,
      engagement: sessions.reduce((sum, s) => sum + s.performance.engagement, 0) / totalSessions,
      improvement: sessions.reduce((sum, s) => sum + s.performance.improvement, 0) / totalSessions
    };

    const profile = this.profiles.get(userId);
    const skillProgress = profile ? profile.history.progressTrends.map(trend => ({
      skill: trend.skill,
      level: trend.confidence,
      trend: trend.improvement
    })) : [];

    const recommendations = this.generateRecommendations(userId, averagePerformance, skillProgress);

    return {
      totalSessions,
      averagePerformance,
      skillProgress,
      recommendations
    };
  }

  private generateRecommendations(userId: string, performance: any, skills: any[]): string[] {
    const recommendations: string[] = [];

    if (performance.adherence < 70) {
      recommendations.push('Try shorter exercises to improve completion rates');
    }

    if (performance.engagement < 60) {
      recommendations.push('Explore different exercise types to find what you enjoy most');
    }

    const weakSkills = skills.filter(skill => skill.level < 50);
    if (weakSkills.length > 0) {
      recommendations.push(`Focus on developing: ${weakSkills.map(s => s.skill).join(', ')}`);
    }

    const profile = this.profiles.get(userId);
    if (profile && profile.history.completedExercises.length < 3) {
      recommendations.push('Complete at least 3 different exercise types to unlock advanced content');
    }

    if (recommendations.length === 0) {
      recommendations.push('Great progress! Continue with your current routine');
    }

    return recommendations;
  }
}