import { EventEmitter } from 'events';

export interface MindfulnessSession {
  id: string;
  userId: string;
  type: 'breathing' | 'body_scan' | 'visualization' | 'loving_kindness' | 'chess_meditation';
  duration: number;
  startTime: number;
  endTime?: number;
  completed: boolean;
  guidance: MindfulnessGuidance;
  biometricData?: {
    preSession: any;
    duringSession: any[];
    postSession: any;
  };
  metrics: {
    focusLevel: number;
    relaxationLevel: number;
    mindWandering: number;
    overallQuality: number;
  };
  insights: string[];
}

export interface MindfulnessGuidance {
  phases: GuidancePhase[];
  audioEnabled: boolean;
  visualEnabled: boolean;
  biometricFeedback: boolean;
  adaptiveAdjustments: boolean;
}

export interface GuidancePhase {
  name: string;
  duration: number;
  instructions: string[];
  audioScript?: string;
  visualCues?: {
    type: 'breathing_circle' | 'body_outline' | 'nature_scene' | 'chess_position';
    animation?: string;
    color?: string;
  };
  biometricTargets?: {
    heartRate?: { min: number; max: number };
    brainwaves?: { alpha: number; theta: number };
    stressLevel?: { max: number };
  };
}

export interface MeditationProgram {
  id: string;
  name: string;
  description: string;
  level: 'beginner' | 'intermediate' | 'advanced';
  totalSessions: number;
  estimatedDuration: number; // in days
  sessions: ProgramSession[];
  chessSpecific: boolean;
  benefits: string[];
  prerequisites?: string[];
}

export interface ProgramSession {
  sessionNumber: number;
  title: string;
  type: MindfulnessSession['type'];
  duration: number;
  focus: string;
  preparation: string[];
  coreExercise: string;
  reflection: string[];
  homework?: string;
}

export interface MindfulnessMetrics {
  userId: string;
  sessionCount: number;
  totalMinutes: number;
  averageSessionQuality: number;
  progressTrends: {
    focusImprovement: number;
    stressReduction: number;
    emotionalRegulation: number;
    gamePerformanceCorrelation: number;
  };
  currentStreak: number;
  longestStreak: number;
  favoriteTypes: string[];
  challengingAreas: string[];
}

export class MindfulnessEngine extends EventEmitter {
  private activeSessions = new Map<string, MindfulnessSession>();
  private programs = new Map<string, MeditationProgram>();
  private userMetrics = new Map<string, MindfulnessMetrics>();
  private sessionHistory = new Map<string, MindfulnessSession[]>();

  constructor() {
    super();
    this.initializePrograms();
  }

  private initializePrograms() {
    const programs: MeditationProgram[] = [
      {
        id: 'chess_focus_foundation',
        name: 'Chess Focus Foundation',
        description: 'Build fundamental mindfulness skills specifically for chess improvement',
        level: 'beginner',
        totalSessions: 7,
        estimatedDuration: 14,
        chessSpecific: true,
        benefits: [
          'Improved concentration during games',
          'Reduced anxiety and nervousness',
          'Better emotional regulation after mistakes',
          'Enhanced pattern recognition through mindful observation'
        ],
        sessions: [
          {
            sessionNumber: 1,
            title: 'Mindful Board Awareness',
            type: 'chess_meditation',
            duration: 600000, // 10 minutes
            focus: 'Developing present-moment awareness of chess positions',
            preparation: [
              'Set up any chess position',
              'Sit comfortably with the board in front of you',
              'Remove all distractions'
            ],
            coreExercise: 'Observe the chess position without analysis - simply notice pieces, relationships, and patterns',
            reflection: [
              'What did you notice that you usually miss?',
              'How did your mind want to analyze vs. simply observe?',
              'What felt different about this way of looking?'
            ]
          },
          {
            sessionNumber: 2,
            title: 'Breathing Between Moves',
            type: 'breathing',
            duration: 900000, // 15 minutes
            focus: 'Using breath to maintain composure during chess',
            preparation: [
              'Find a quiet space',
              'Sit with spine straight',
              'Close your eyes or soften your gaze'
            ],
            coreExercise: 'Practice the 4-7-8 breathing technique while visualizing making chess moves calmly',
            reflection: [
              'How did your body feel during the breathing?',
              'Can you imagine using this during a tense game?',
              'What would change if you breathed mindfully between moves?'
            ],
            homework: 'Take one conscious breath before each move in your next chess game'
          },
          {
            sessionNumber: 3,
            title: 'Body Scan for Chess Players',
            type: 'body_scan',
            duration: 1200000, // 20 minutes
            focus: 'Releasing physical tension that affects chess performance',
            preparation: [
              'Lie down or sit very comfortably',
              'Ensure you won\'t be interrupted',
              'Start with three deep breaths'
            ],
            coreExercise: 'Scan from head to toe, paying special attention to areas that tense during chess (shoulders, jaw, hands)',
            reflection: [
              'Which areas held the most tension?',
              'How might physical relaxation affect your chess thinking?',
              'What did you learn about your body\'s response to mental effort?'
            ]
          },
          {
            sessionNumber: 4,
            title: 'Loving-Kindness for Opponents',
            type: 'loving_kindness',
            duration: 900000, // 15 minutes
            focus: 'Developing compassion and reducing opponent-focused stress',
            preparation: [
              'Sit comfortably with eyes closed',
              'Bring to mind a recent chess opponent',
              'Set intention of goodwill'
            ],
            coreExercise: 'Send loving-kindness to yourself, then to opponents, then to all chess players',
            reflection: [
              'How did it feel to send goodwill to an opponent?',
              'What changed in your attitude toward competition?',
              'How might this affect your next chess game?'
            ]
          },
          {
            sessionNumber: 5,
            title: 'Mindful Move Selection',
            type: 'chess_meditation',
            duration: 1500000, // 25 minutes
            focus: 'Bringing mindfulness to the decision-making process',
            preparation: [
              'Set up a complex middlegame position',
              'Have a clock or timer ready',
              'Commit to moving slowly and mindfully'
            ],
            coreExercise: 'Analyze the position with complete presence, noticing when mind wanders, gently returning to the board',
            reflection: [
              'When did your mind wander most?',
              'What was the quality of your analysis when fully present?',
              'How did mindful analysis feel different from rushed thinking?'
            ]
          },
          {
            sessionNumber: 6,
            title: 'Visualization for Victory',
            type: 'visualization',
            duration: 1200000, // 20 minutes
            focus: 'Building confidence through mindful visualization',
            preparation: [
              'Sit comfortably with eyes closed',
              'Recall a recent challenging chess position',
              'Set intention to visualize success mindfully'
            ],
            coreExercise: 'Visualize playing your best chess with complete presence and confidence',
            reflection: [
              'What did success feel like in your body?',
              'How was mindful visualization different from daydreaming?',
              'What specific qualities can you bring to your next game?'
            ]
          },
          {
            sessionNumber: 7,
            title: 'Integration Practice',
            type: 'chess_meditation',
            duration: 1800000, // 30 minutes
            focus: 'Integrating all mindfulness skills into chess practice',
            preparation: [
              'Set up for a complete practice game against computer or friend',
              'Commit to using all learned techniques',
              'Play with mindful intention'
            ],
            coreExercise: 'Play an entire game using breathing, body awareness, loving-kindness, and mindful analysis',
            reflection: [
              'Which mindfulness techniques helped most during the game?',
              'What was different about this chess experience?',
              'How will you continue integrating mindfulness into your chess?',
              'What programs would you like to explore next?'
            ]
          }
        ]
      },
      {
        id: 'advanced_chess_meditation',
        name: 'Advanced Chess Meditation',
        description: 'Deep mindfulness practices for serious chess players',
        level: 'advanced',
        totalSessions: 10,
        estimatedDuration: 30,
        chessSpecific: true,
        prerequisites: ['chess_focus_foundation'],
        benefits: [
          'Mastery of concentration under pressure',
          'Profound emotional equanimity during games',
          'Intuitive pattern recognition',
          'Flow state access on demand'
        ],
        sessions: [
          {
            sessionNumber: 1,
            title: 'Deep Concentration Training',
            type: 'chess_meditation',
            duration: 2700000, // 45 minutes
            focus: 'Developing unwavering focus on complex positions',
            preparation: [
              'Choose the most complex position you can find',
              'Ensure complete silence and no interruptions',
              'Set intention for deep concentration'
            ],
            coreExercise: 'Maintain unbroken focus on the position for the entire session, returning gently when mind wanders',
            reflection: [
              'How long could you maintain unbroken focus?',
              'What insights emerged from deep concentration?',
              'How might this depth of focus change your tournament play?'
            ]
          }
          // Additional advanced sessions would be defined here
        ]
      },
      {
        id: 'stress_relief_quick',
        name: 'Quick Stress Relief',
        description: 'Short mindfulness practices for immediate stress relief during chess',
        level: 'beginner',
        totalSessions: 5,
        estimatedDuration: 7,
        chessSpecific: true,
        benefits: [
          'Rapid stress reduction between games',
          'Quick emotional reset after blunders',
          'Accessible techniques for tournament settings'
        ],
        sessions: [
          {
            sessionNumber: 1,
            title: '3-Minute Breathing Space',
            type: 'breathing',
            duration: 180000, // 3 minutes
            focus: 'Quick centering technique for chess tournaments',
            preparation: [
              'Find a quiet corner or step outside',
              'Stand or sit comfortably',
              'Set timer for 3 minutes'
            ],
            coreExercise: 'Minute 1: Notice what\'s here. Minute 2: Focus on breath. Minute 3: Expand awareness.',
            reflection: [
              'How did you feel before and after?',
              'Could you use this between tournament rounds?',
              'What would change if you did this regularly?'
            ]
          }
          // Additional quick sessions would be defined here
        ]
      }
    ];

    programs.forEach(program => {
      this.programs.set(program.id, program);
    });
  }

  startMindfulnessSession(
    userId: string,
    type: MindfulnessSession['type'],
    duration: number,
    customGuidance?: Partial<MindfulnessGuidance>
  ): MindfulnessSession {

    if (this.activeSessions.has(userId)) {
      throw new Error(`User ${userId} already has an active mindfulness session`);
    }

    const guidance = this.createGuidance(type, duration, customGuidance);

    const session: MindfulnessSession = {
      id: `mindfulness_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      userId,
      type,
      duration,
      startTime: Date.now(),
      completed: false,
      guidance,
      metrics: {
        focusLevel: 0,
        relaxationLevel: 0,
        mindWandering: 0,
        overallQuality: 0
      },
      insights: []
    };

    this.activeSessions.set(userId, session);
    this.emit('sessionStarted', session);

    // Auto-complete session after duration
    setTimeout(() => {
      if (this.activeSessions.has(userId)) {
        this.completeSession(session.id);
      }
    }, duration);

    return session;
  }

  private createGuidance(
    type: MindfulnessSession['type'],
    duration: number,
    customGuidance?: Partial<MindfulnessGuidance>
  ): MindfulnessGuidance {

    const baseGuidance: MindfulnessGuidance = {
      phases: [],
      audioEnabled: true,
      visualEnabled: true,
      biometricFeedback: false,
      adaptiveAdjustments: true,
      ...customGuidance
    };

    switch (type) {
      case 'breathing':
        baseGuidance.phases = this.createBreathingPhases(duration);
        break;
      case 'body_scan':
        baseGuidance.phases = this.createBodyScanPhases(duration);
        break;
      case 'visualization':
        baseGuidance.phases = this.createVisualizationPhases(duration);
        break;
      case 'loving_kindness':
        baseGuidance.phases = this.createLovingKindnessPhases(duration);
        break;
      case 'chess_meditation':
        baseGuidance.phases = this.createChessMeditationPhases(duration);
        break;
    }

    return baseGuidance;
  }

  private createBreathingPhases(duration: number): GuidancePhase[] {
    const settleDuration = Math.min(120000, duration * 0.2); // 20% or 2 min max
    const coreDuration = duration - settleDuration - 60000; // Leave 1 min for closing
    const closingDuration = 60000;

    return [
      {
        name: 'Settling',
        duration: settleDuration,
        instructions: [
          'Find a comfortable position with your spine naturally straight',
          'Close your eyes or soften your gaze downward',
          'Take three deep breaths to arrive in this moment',
          'Notice how your body feels right now without changing anything'
        ],
        audioScript: 'settling_breathing.mp3',
        visualCues: {
          type: 'breathing_circle',
          animation: 'gentle_pulse',
          color: 'soft_blue'
        },
        biometricTargets: {
          heartRate: { min: 60, max: 90 },
          stressLevel: { max: 70 }
        }
      },
      {
        name: 'Core Practice',
        duration: coreDuration,
        instructions: [
          'Bring your attention to your natural breath',
          'Feel the breath at the nostrils, chest, or belly - wherever it\'s clearest',
          'When your mind wanders, gently return attention to the breath',
          'There\'s no perfect way to do this - simply return each time you notice wandering'
        ],
        audioScript: 'core_breathing.mp3',
        visualCues: {
          type: 'breathing_circle',
          animation: 'breathing_rhythm',
          color: 'calming_green'
        },
        biometricTargets: {
          heartRate: { min: 55, max: 75 },
          brainwaves: { alpha: 0.6, theta: 0.3 },
          stressLevel: { max: 40 }
        }
      },
      {
        name: 'Closing',
        duration: closingDuration,
        instructions: [
          'Take a moment to appreciate this time you\'ve given yourself',
          'Notice any changes in how you feel mentally, physically, emotionally',
          'Set an intention to carry this calmness forward',
          'When ready, gently open your eyes'
        ],
        audioScript: 'closing_breathing.mp3',
        visualCues: {
          type: 'breathing_circle',
          animation: 'gentle_fade',
          color: 'warm_gold'
        }
      }
    ];
  }

  private createBodyScanPhases(duration: number): GuidancePhase[] {
    return [
      {
        name: 'Preparation',
        duration: duration * 0.1,
        instructions: [
          'Lie down comfortably or sit with back supported',
          'Allow your body to be completely supported',
          'Close your eyes and take a few centering breaths',
          'Set intention to simply notice without changing anything'
        ],
        visualCues: {
          type: 'body_outline',
          color: 'soft_white'
        }
      },
      {
        name: 'Systematic Scan',
        duration: duration * 0.8,
        instructions: [
          'Start at the top of your head and slowly move down',
          'Notice each part of your body with curiosity',
          'Pay special attention to areas that hold tension during chess',
          'Include shoulders, jaw, hands, and back in your awareness',
          'No need to change anything - simply observe with kindness'
        ],
        visualCues: {
          type: 'body_outline',
          animation: 'progressive_highlight',
          color: 'healing_green'
        }
      },
      {
        name: 'Integration',
        duration: duration * 0.1,
        instructions: [
          'Feel your body as a whole',
          'Appreciate your body\'s support in chess and life',
          'Gently wiggle fingers and toes',
          'Open your eyes when ready'
        ]
      }
    ];
  }

  private createVisualizationPhases(duration: number): GuidancePhase[] {
    return [
      {
        name: 'Relaxation',
        duration: duration * 0.25,
        instructions: [
          'Settle into a comfortable position',
          'Use your breath to relax more deeply with each exhale',
          'Allow your imagination to become active and vivid',
          'Trust whatever images arise'
        ],
        visualCues: {
          type: 'nature_scene',
          animation: 'gentle_waves',
          color: 'peaceful_blue'
        }
      },
      {
        name: 'Visualization',
        duration: duration * 0.6,
        instructions: [
          'Visualize yourself playing chess at your absolute best',
          'See yourself calm, focused, and confident',
          'Feel the satisfaction of making strong moves',
          'Experience the joy of deep concentration',
          'Make this vision as vivid as possible'
        ],
        visualCues: {
          type: 'chess_position',
          animation: 'successful_moves',
          color: 'confident_gold'
        }
      },
      {
        name: 'Anchoring',
        duration: duration * 0.15,
        instructions: [
          'Create a mental anchor for this feeling of chess mastery',
          'Perhaps touch thumb to index finger while feeling confident',
          'Know you can return to this state anytime',
          'Slowly return to ordinary awareness'
        ]
      }
    ];
  }

  private createLovingKindnessPhases(duration: number): GuidancePhase[] {
    const phaseCount = 5; // Self, loved one, neutral, difficult, all beings
    const phaseDuration = duration / phaseCount;

    return [
      {
        name: 'Loving-Kindness for Self',
        duration: phaseDuration,
        instructions: [
          'Begin by sending kind wishes to yourself',
          'May I be happy and peaceful',
          'May I be healthy and strong',
          'May I play chess with joy and wisdom',
          'May I be free from suffering and stress'
        ]
      },
      {
        name: 'Loving-Kindness for Loved One',
        duration: phaseDuration,
        instructions: [
          'Bring to mind someone you love',
          'Send them the same kind wishes',
          'May you be happy and peaceful',
          'May you be healthy and strong',
          'May you find joy in your pursuits'
        ]
      },
      {
        name: 'Loving-Kindness for Neutral Person',
        duration: phaseDuration,
        instructions: [
          'Think of someone neutral - perhaps someone you see regularly but don\'t know well',
          'Extend the same wishes to them',
          'Recognize their shared humanity with you',
          'May you be happy and free from suffering'
        ]
      },
      {
        name: 'Loving-Kindness for Difficult Person',
        duration: phaseDuration,
        instructions: [
          'Bring to mind someone who challenges you - perhaps a tough chess opponent',
          'This may feel difficult, and that\'s okay',
          'Try to see their humanity beyond the difficulty',
          'May you find happiness and peace',
          'May you be free from the causes of your harmful actions'
        ]
      },
      {
        name: 'Loving-Kindness for All Beings',
        duration: phaseDuration,
        instructions: [
          'Expand your circle of kindness to include all chess players',
          'Then all people everywhere',
          'May all beings be happy and peaceful',
          'May all beings be free from suffering',
          'May all beings live with ease and joy'
        ]
      }
    ];
  }

  private createChessMeditationPhases(duration: number): GuidancePhase[] {
    return [
      {
        name: 'Centering',
        duration: duration * 0.15,
        instructions: [
          'Sit with the chess board in front of you',
          'Take several deep breaths to center yourself',
          'Set intention to observe mindfully without analysis',
          'Soften your gaze toward the board'
        ],
        visualCues: {
          type: 'chess_position',
          color: 'neutral_brown'
        }
      },
      {
        name: 'Mindful Observation',
        duration: duration * 0.6,
        instructions: [
          'Simply observe the position without trying to analyze',
          'Notice pieces, squares, colors, patterns',
          'When your mind starts to analyze, gently return to pure observation',
          'See if you can appreciate the beauty of the position',
          'Notice relationships between pieces without calculating'
        ],
        visualCues: {
          type: 'chess_position',
          animation: 'gentle_highlighting',
          color: 'mindful_blue'
        }
      },
      {
        name: 'Mindful Analysis',
        duration: duration * 0.2,
        instructions: [
          'Now begin to analyze, but maintain awareness of your thinking process',
          'Notice when you get lost in calculation',
          'Return to mindful observation when you notice mental rushing',
          'Can you analyze while remaining present and calm?'
        ]
      },
      {
        name: 'Integration',
        duration: duration * 0.05,
        instructions: [
          'Appreciate this time of mindful chess practice',
          'Set intention to bring this quality of attention to your games',
          'Take this calm focus with you'
        ]
      }
    ];
  }

  updateSessionProgress(
    sessionId: string,
    biometricData?: any,
    focusRating?: number,
    notes?: string
  ): void {
    const userId = this.findUserBySessionId(sessionId);
    if (!userId) return;

    const session = this.activeSessions.get(userId);
    if (!session || session.id !== sessionId) return;

    if (!session.biometricData) {
      session.biometricData = {
        preSession: null,
        duringSession: [],
        postSession: null
      };
    }

    if (biometricData) {
      session.biometricData.duringSession.push({
        timestamp: Date.now(),
        data: biometricData
      });

      // Update real-time metrics based on biometric data
      if (biometricData.stressLevel !== undefined) {
        session.metrics.relaxationLevel = Math.max(0, 100 - biometricData.stressLevel);
      }
    }

    if (focusRating !== undefined) {
      session.metrics.focusLevel = focusRating;
    }

    if (notes) {
      session.insights.push(notes);
    }

    this.emit('sessionProgress', { sessionId, metrics: session.metrics });
  }

  private findUserBySessionId(sessionId: string): string | null {
    for (const [userId, session] of this.activeSessions.entries()) {
      if (session.id === sessionId) {
        return userId;
      }
    }
    return null;
  }

  completeSession(sessionId: string, finalMetrics?: Partial<MindfulnessSession['metrics']>): MindfulnessSession {
    const userId = this.findUserBySessionId(sessionId);
    if (!userId) {
      throw new Error(`Session ${sessionId} not found`);
    }

    const session = this.activeSessions.get(userId);
    if (!session) {
      throw new Error(`Session ${sessionId} not found`);
    }

    session.endTime = Date.now();
    session.completed = true;

    if (finalMetrics) {
      session.metrics = { ...session.metrics, ...finalMetrics };
    }

    this.calculateSessionQuality(session);
    this.updateUserMetrics(userId, session);
    this.storeSessionHistory(userId, session);

    this.activeSessions.delete(userId);
    this.emit('sessionCompleted', session);

    return session;
  }

  private calculateSessionQuality(session: MindfulnessSession): void {
    const { focusLevel, relaxationLevel, mindWandering } = session.metrics;

    // Calculate overall quality based on multiple factors
    let quality = 0;
    let factors = 0;

    if (focusLevel > 0) {
      quality += focusLevel;
      factors++;
    }

    if (relaxationLevel > 0) {
      quality += relaxationLevel;
      factors++;
    }

    if (mindWandering >= 0) {
      quality += (100 - mindWandering); // Invert mind wandering
      factors++;
    }

    // Completion bonus
    const actualDuration = session.endTime! - session.startTime;
    const completionRatio = actualDuration / session.duration;
    if (completionRatio >= 0.9) {
      quality += 20; // Bonus for completion
      factors++;
    }

    // Biometric improvement bonus
    if (session.biometricData?.preSession && session.biometricData?.postSession) {
      const stressReduction = session.biometricData.preSession.stressLevel - session.biometricData.postSession.stressLevel;
      if (stressReduction > 0) {
        quality += Math.min(30, stressReduction * 3);
        factors++;
      }
    }

    session.metrics.overallQuality = factors > 0 ? Math.min(100, quality / factors) : 50;
  }

  private updateUserMetrics(userId: string, session: MindfulnessSession): void {
    let metrics = this.userMetrics.get(userId);

    if (!metrics) {
      metrics = {
        userId,
        sessionCount: 0,
        totalMinutes: 0,
        averageSessionQuality: 0,
        progressTrends: {
          focusImprovement: 0,
          stressReduction: 0,
          emotionalRegulation: 0,
          gamePerformanceCorrelation: 0
        },
        currentStreak: 0,
        longestStreak: 0,
        favoriteTypes: [],
        challengingAreas: []
      };
    }

    metrics.sessionCount++;
    metrics.totalMinutes += session.duration / 60000;

    // Update rolling average of session quality
    const alpha = 0.1; // Learning rate
    metrics.averageSessionQuality = metrics.averageSessionQuality * (1 - alpha) + session.metrics.overallQuality * alpha;

    // Update streak
    const lastSession = this.getLastSession(userId);
    const daysSinceLastSession = lastSession ?
      (session.startTime - lastSession.startTime) / (1000 * 60 * 60 * 24) : 999;

    if (daysSinceLastSession <= 2) { // Within 2 days
      metrics.currentStreak++;
    } else {
      metrics.currentStreak = 1;
    }

    metrics.longestStreak = Math.max(metrics.longestStreak, metrics.currentStreak);

    // Update favorite types
    this.updateFavoriteTypes(metrics, session);

    // Update progress trends
    this.updateProgressTrends(metrics, session);

    this.userMetrics.set(userId, metrics);
  }

  private updateFavoriteTypes(metrics: MindfulnessMetrics, session: MindfulnessSession): void {
    const typeIndex = metrics.favoriteTypes.findIndex(fav => fav === session.type);

    if (session.metrics.overallQuality >= 70) {
      if (typeIndex === -1) {
        metrics.favoriteTypes.push(session.type);
      }
    } else if (session.metrics.overallQuality < 40) {
      if (!metrics.challengingAreas.includes(session.type)) {
        metrics.challengingAreas.push(session.type);
      }
    }

    // Keep only top 3 favorites and challenges
    metrics.favoriteTypes = metrics.favoriteTypes.slice(0, 3);
    metrics.challengingAreas = metrics.challengingAreas.slice(0, 3);
  }

  private updateProgressTrends(metrics: MindfulnessMetrics, session: MindfulnessSession): void {
    const alpha = 0.05; // Very gradual learning

    metrics.progressTrends.focusImprovement +=
      alpha * (session.metrics.focusLevel - metrics.progressTrends.focusImprovement);

    if (session.biometricData?.preSession && session.biometricData?.postSession) {
      const stressReduction = session.biometricData.preSession.stressLevel - session.biometricData.postSession.stressLevel;
      metrics.progressTrends.stressReduction +=
        alpha * (stressReduction - metrics.progressTrends.stressReduction);
    }

    metrics.progressTrends.emotionalRegulation +=
      alpha * (session.metrics.relaxationLevel - metrics.progressTrends.emotionalRegulation);
  }

  private storeSessionHistory(userId: string, session: MindfulnessSession): void {
    let history = this.sessionHistory.get(userId) || [];
    history.push(session);

    // Keep only last 50 sessions
    if (history.length > 50) {
      history = history.slice(-50);
    }

    this.sessionHistory.set(userId, history);
  }

  private getLastSession(userId: string): MindfulnessSession | null {
    const history = this.sessionHistory.get(userId);
    return history && history.length > 0 ? history[history.length - 1] : null;
  }

  getActiveSession(userId: string): MindfulnessSession | null {
    return this.activeSessions.get(userId) || null;
  }

  getUserMetrics(userId: string): MindfulnessMetrics | null {
    return this.userMetrics.get(userId) || null;
  }

  getSessionHistory(userId: string, limit = 10): MindfulnessSession[] {
    const history = this.sessionHistory.get(userId) || [];
    return history.slice(-limit);
  }

  getPrograms(): MeditationProgram[] {
    return Array.from(this.programs.values());
  }

  getProgram(programId: string): MeditationProgram | null {
    return this.programs.get(programId) || null;
  }

  getRecommendedPrograms(userId: string): MeditationProgram[] {
    const metrics = this.userMetrics.get(userId);

    if (!metrics) {
      // New user - recommend beginner programs
      return Array.from(this.programs.values())
        .filter(program => program.level === 'beginner')
        .slice(0, 3);
    }

    const recommendations = Array.from(this.programs.values())
      .map(program => ({
        program,
        score: this.scoreProgram(program, metrics)
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)
      .map(item => item.program);

    return recommendations;
  }

  private scoreProgram(program: MeditationProgram, metrics: MindfulnessMetrics): number {
    let score = 50; // Base score

    // Level appropriateness
    if (metrics.sessionCount < 5 && program.level === 'beginner') {
      score += 30;
    } else if (metrics.sessionCount >= 5 && metrics.sessionCount < 20 && program.level === 'intermediate') {
      score += 30;
    } else if (metrics.sessionCount >= 20 && program.level === 'advanced') {
      score += 30;
    }

    // Chess-specific preference
    if (program.chessSpecific && metrics.sessionCount >= 3) {
      score += 20;
    }

    // Match favorite types
    if (program.sessions.some(session => metrics.favoriteTypes.includes(session.type))) {
      score += 25;
    }

    // Avoid challenging areas for new users
    if (metrics.sessionCount < 10 &&
        program.sessions.some(session => metrics.challengingAreas.includes(session.type))) {
      score -= 20;
    }

    return score;
  }

  startProgramSession(userId: string, programId: string, sessionNumber: number): MindfulnessSession {
    const program = this.programs.get(programId);
    if (!program) {
      throw new Error(`Program ${programId} not found`);
    }

    const programSession = program.sessions.find(s => s.sessionNumber === sessionNumber);
    if (!programSession) {
      throw new Error(`Session ${sessionNumber} not found in program ${programId}`);
    }

    return this.startMindfulnessSession(userId, programSession.type, programSession.duration);
  }

  getProgramProgress(userId: string, programId: string): {
    completedSessions: number;
    totalSessions: number;
    completionRate: number;
    nextSession?: ProgramSession;
  } {
    const program = this.programs.get(programId);
    if (!program) {
      throw new Error(`Program ${programId} not found`);
    }

    const history = this.sessionHistory.get(userId) || [];
    const programSessions = history.filter(session =>
      // This is a simplified check - in production, you'd track program association
      program.sessions.some(ps => ps.type === session.type && Math.abs(ps.duration - session.duration) < 60000)
    );

    const completedSessions = programSessions.length;
    const totalSessions = program.totalSessions;
    const completionRate = (completedSessions / totalSessions) * 100;

    const nextSession = completedSessions < totalSessions ?
      program.sessions[completedSessions] : undefined;

    return {
      completedSessions,
      totalSessions,
      completionRate,
      nextSession
    };
  }

  generateInsights(userId: string): {
    personalizedInsights: string[];
    recommendations: string[];
    progressHighlights: string[];
  } {
    const metrics = this.userMetrics.get(userId);
    const history = this.sessionHistory.get(userId) || [];

    if (!metrics || history.length === 0) {
      return {
        personalizedInsights: ['Start your mindfulness journey to unlock personalized insights'],
        recommendations: ['Try the Chess Focus Foundation program to build fundamental skills'],
        progressHighlights: ['Welcome to mindfulness practice!']
      };
    }

    const insights: string[] = [];
    const recommendations: string[] = [];
    const highlights: string[] = [];

    // Analyze trends
    if (metrics.currentStreak >= 7) {
      highlights.push(`Amazing! You're on a ${metrics.currentStreak}-day mindfulness streak!`);
    }

    if (metrics.averageSessionQuality > 75) {
      insights.push('Your meditation quality is consistently high - you\'ve developed strong focus skills');
    } else if (metrics.averageSessionQuality < 50) {
      insights.push('Consider starting with shorter sessions to build consistency');
      recommendations.push('Try 5-10 minute sessions to establish a sustainable practice');
    }

    if (metrics.progressTrends.stressReduction > 20) {
      highlights.push('Mindfulness is significantly reducing your stress levels');
    }

    if (metrics.favoriteTypes.length > 0) {
      insights.push(`You seem to particularly enjoy ${metrics.favoriteTypes[0]} practices`);
    }

    if (metrics.challengingAreas.length > 0) {
      recommendations.push(`Consider working with a teacher or trying guided ${metrics.challengingAreas[0]} sessions`);
    }

    // Session frequency analysis
    const recentSessions = history.filter(s => Date.now() - s.startTime < 30 * 24 * 60 * 60 * 1000); // Last 30 days
    if (recentSessions.length < 5) {
      recommendations.push('Try to practice at least 2-3 times per week for optimal benefits');
    } else if (recentSessions.length > 20) {
      highlights.push('Your consistent practice is building deep mindfulness skills');
    }

    return {
      personalizedInsights: insights,
      recommendations: recommendations,
      progressHighlights: highlights
    };
  }
}