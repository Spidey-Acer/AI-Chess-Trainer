import { EventEmitter } from 'events';
import { AdaptiveOpeningBook } from '../adaptive/AdaptiveOpeningBook';
import { RepertoireBuilder } from '../repertoire/RepertoireBuilder';
import { OpeningTrendAnalyzer } from '../trends/OpeningTrendAnalyzer';

export interface TournamentInfo {
  id: string;
  name: string;
  type: 'swiss' | 'round_robin' | 'knockout' | 'arena';
  timeControl: {
    initial: number; // seconds
    increment: number; // seconds
    type: 'classical' | 'rapid' | 'blitz' | 'bullet';
  };
  startDate: Date;
  endDate: Date;
  rounds: number;
  averageRating: number;
  ratingRange: { min: number; max: number };
  location: string;
  format: 'otb' | 'online';
  arbiter?: string;
  prizePool?: number;
  participants: TournamentParticipant[];
}

export interface TournamentParticipant {
  id: string;
  name: string;
  rating: number;
  title?: string;
  country: string;
  recentForm: {
    games: number;
    wins: number;
    draws: number;
    losses: number;
    performance: number;
  };
  playingStyle: 'aggressive' | 'positional' | 'tactical' | 'solid' | 'universal';
  preferredOpenings: {
    white: string[];
    black: string[];
  };
  weaknesses: string[];
  strengths: string[];
  psychologicalProfile?: {
    timeManagement: number; // 1-10 scale
    pressureHandling: number;
    preparation: number;
    endgameSkill: number;
  };
}

export interface PreparationPlan {
  tournamentId: string;
  playerId: string;
  created: Date;
  lastUpdated: Date;

  timeline: {
    phase: 'long_term' | 'medium_term' | 'final_week' | 'day_before' | 'game_day';
    startDate: Date;
    endDate: Date;
    tasks: PreparationTask[];
    estimatedHours: number;
  }[];

  openingPreparation: {
    repertoireReview: {
      variations: string[];
      priority: 'high' | 'medium' | 'low';
      estimatedTime: number;
      completed: boolean;
    }[];
    novelties: {
      opening: string;
      novelty: string;
      surprise: number; // 1-10 scale
      riskLevel: number; // 1-10 scale
      testResults?: {
        engineEval: number;
        practiceGames: number;
        successRate: number;
      };
    }[];
    opponents: OpponentPreparation[];
  };

  study: {
    sessions: StudySession[];
    totalHours: number;
    focusAreas: string[];
    materials: StudyMaterial[];
  };

  practice: {
    practiceGames: number;
    sparringSessions: number;
    timeControlPractice: number;
    weaknessWork: number;
  };

  physical: {
    sleepSchedule: string;
    nutrition: string[];
    exercise: string[];
    mentalPreparation: string[];
  };

  tactical: {
    dailyPuzzles: number;
    patternRecognition: string[];
    calculationTraining: number;
    endgameStudy: number;
  };
}

export interface PreparationTask {
  id: string;
  type: 'study' | 'practice' | 'analysis' | 'physical' | 'mental';
  title: string;
  description: string;
  priority: 'critical' | 'high' | 'medium' | 'low';
  estimatedTime: number; // minutes
  deadline: Date;
  dependencies: string[];
  completed: boolean;
  completedAt?: Date;
  notes?: string;
  resources: string[];
}

export interface OpponentPreparation {
  opponentId: string;
  opponentName: string;
  likelihoodOfFacing: number; // 0-100%
  preparation: {
    asWhite: {
      recommendedOpenings: string[];
      avoidedOpenings: string[];
      keyVariations: string[];
      psychologicalApproach: string;
    };
    asBlack: {
      expectedOpenings: string[];
      responses: { opening: string; response: string; reason: string }[];
      preparation: string[];
    };
  };
  specificNotes: string[];
  gameHistory: {
    date: Date;
    result: 'win' | 'draw' | 'loss';
    opening: string;
    lessons: string[];
  }[];
}

export interface StudySession {
  id: string;
  date: Date;
  duration: number; // minutes
  focus: string[];
  materials: string[];
  objectives: string[];
  completed: boolean;
  effectiveness: number; // 1-10 self-rating
  notes: string;
}

export interface StudyMaterial {
  id: string;
  type: 'book' | 'video' | 'database' | 'course' | 'article';
  title: string;
  author?: string;
  relevance: number; // 1-10 scale
  difficulty: number; // 1-10 scale
  estimatedTime: number; // minutes
  topics: string[];
  priority: 'must_read' | 'recommended' | 'optional';
}

export interface PreparationReport {
  tournamentId: string;
  playerId: string;
  generatedAt: Date;

  readiness: {
    overall: number; // 0-100%
    openingPreparation: number;
    tacticalSharpness: number;
    physicalCondition: number;
    mentalState: number;
    opponentKnowledge: number;
  };

  strengths: string[];
  weaknesses: string[];
  lastMinuteRecommendations: string[];

  riskAssessment: {
    factor: string;
    risk: number; // 1-10 scale
    mitigation: string;
  }[];

  performancePrediction: {
    expectedScore: number; // percentage
    bestCaseScenario: number;
    worstCaseScenario: number;
    keyFactors: string[];
  };
}

export class TournamentPreparationAssistant extends EventEmitter {
  private tournaments = new Map<string, TournamentInfo>();
  private preparationPlans = new Map<string, PreparationPlan>();
  private participants = new Map<string, TournamentParticipant>();

  private openingBook: AdaptiveOpeningBook;
  private repertoireBuilder: RepertoireBuilder;
  private trendAnalyzer: OpeningTrendAnalyzer;

  constructor(
    openingBook: AdaptiveOpeningBook,
    repertoireBuilder: RepertoireBuilder,
    trendAnalyzer: OpeningTrendAnalyzer
  ) {
    super();
    this.openingBook = openingBook;
    this.repertoireBuilder = repertoireBuilder;
    this.trendAnalyzer = trendAnalyzer;
  }

  async createPreparationPlan(
    tournamentId: string,
    playerId: string,
    playerProfile: {
      rating: number;
      style: string;
      timeAvailable: number; // hours per week
      experience: 'beginner' | 'intermediate' | 'advanced' | 'expert';
      goals: string[];
    }
  ): Promise<PreparationPlan> {

    const tournament = this.tournaments.get(tournamentId);
    if (!tournament) {
      throw new Error(`Tournament ${tournamentId} not found`);
    }

    const timeUntilTournament = tournament.startDate.getTime() - Date.now();
    const weeksAvailable = Math.max(1, Math.floor(timeUntilTournament / (7 * 24 * 60 * 60 * 1000)));

    const plan: PreparationPlan = {
      tournamentId,
      playerId,
      created: new Date(),
      lastUpdated: new Date(),
      timeline: await this.createTimeline(tournament, weeksAvailable, playerProfile),
      openingPreparation: await this.createOpeningPreparation(tournament, playerId, playerProfile),
      study: await this.createStudyPlan(tournament, playerProfile, weeksAvailable),
      practice: await this.createPracticePlan(tournament, playerProfile, weeksAvailable),
      physical: await this.createPhysicalPlan(tournament, playerProfile),
      tactical: await this.createTacticalPlan(tournament, playerProfile)
    };

    this.preparationPlans.set(`${tournamentId}_${playerId}`, plan);
    this.emit('preparationPlanCreated', plan);

    return plan;
  }

  private async createTimeline(
    tournament: TournamentInfo,
    weeksAvailable: number,
    playerProfile: any
  ): Promise<PreparationPlan['timeline']> {

    const timeline: PreparationPlan['timeline'] = [];
    const now = new Date();

    if (weeksAvailable >= 8) {
      // Long-term preparation (8+ weeks out)
      timeline.push({
        phase: 'long_term',
        startDate: now,
        endDate: new Date(now.getTime() + 4 * 7 * 24 * 60 * 60 * 1000),
        tasks: await this.createLongTermTasks(tournament, playerProfile),
        estimatedHours: playerProfile.timeAvailable * 4
      });
    }

    if (weeksAvailable >= 4) {
      // Medium-term preparation (4-8 weeks out)
      const mediumStart = weeksAvailable >= 8
        ? new Date(now.getTime() + 4 * 7 * 24 * 60 * 60 * 1000)
        : now;

      timeline.push({
        phase: 'medium_term',
        startDate: mediumStart,
        endDate: new Date(tournament.startDate.getTime() - 7 * 24 * 60 * 60 * 1000),
        tasks: await this.createMediumTermTasks(tournament, playerProfile),
        estimatedHours: playerProfile.timeAvailable * Math.min(4, weeksAvailable - 1)
      });
    }

    // Final week preparation
    timeline.push({
      phase: 'final_week',
      startDate: new Date(tournament.startDate.getTime() - 7 * 24 * 60 * 60 * 1000),
      endDate: new Date(tournament.startDate.getTime() - 24 * 60 * 60 * 1000),
      tasks: await this.createFinalWeekTasks(tournament, playerProfile),
      estimatedHours: playerProfile.timeAvailable
    });

    // Day before
    timeline.push({
      phase: 'day_before',
      startDate: new Date(tournament.startDate.getTime() - 24 * 60 * 60 * 1000),
      endDate: tournament.startDate,
      tasks: await this.createDayBeforeTasks(tournament),
      estimatedHours: 2
    });

    return timeline;
  }

  private async createLongTermTasks(tournament: TournamentInfo, playerProfile: any): Promise<PreparationTask[]> {
    return [
      {
        id: 'repertoire_analysis',
        type: 'study',
        title: 'Complete Repertoire Analysis',
        description: 'Analyze current repertoire for gaps and weaknesses',
        priority: 'critical',
        estimatedTime: 240,
        deadline: new Date(Date.now() + 2 * 7 * 24 * 60 * 60 * 1000),
        dependencies: [],
        completed: false,
        resources: ['Opening database', 'Personal game collection']
      },
      {
        id: 'opponent_research',
        type: 'analysis',
        title: 'Initial Opponent Research',
        description: 'Research likely opponents and their playing styles',
        priority: 'high',
        estimatedTime: 180,
        deadline: new Date(Date.now() + 3 * 7 * 24 * 60 * 60 * 1000),
        dependencies: [],
        completed: false,
        resources: ['Tournament database', 'Rating lists']
      },
      {
        id: 'physical_baseline',
        type: 'physical',
        title: 'Establish Physical Routine',
        description: 'Begin regular exercise and sleep schedule optimization',
        priority: 'medium',
        estimatedTime: 60,
        deadline: new Date(Date.now() + 1 * 7 * 24 * 60 * 60 * 1000),
        dependencies: [],
        completed: false,
        resources: ['Fitness plan', 'Sleep tracking']
      }
    ];
  }

  private async createMediumTermTasks(tournament: TournamentInfo, playerProfile: any): Promise<PreparationTask[]> {
    return [
      {
        id: 'repertoire_updates',
        type: 'study',
        title: 'Update Opening Repertoire',
        description: 'Add new lines and prepare specific variations',
        priority: 'critical',
        estimatedTime: 300,
        deadline: new Date(tournament.startDate.getTime() - 14 * 24 * 60 * 60 * 1000),
        dependencies: ['repertoire_analysis'],
        completed: false,
        resources: ['Opening books', 'Engine analysis', 'Master games']
      },
      {
        id: 'tactical_training',
        type: 'practice',
        title: 'Intensive Tactical Training',
        description: 'Sharpen tactical vision and calculation',
        priority: 'high',
        estimatedTime: 200,
        deadline: new Date(tournament.startDate.getTime() - 10 * 24 * 60 * 60 * 1000),
        dependencies: [],
        completed: false,
        resources: ['Tactical puzzle books', 'Online platforms']
      },
      {
        id: 'time_control_practice',
        type: 'practice',
        title: 'Time Control Practice Games',
        description: 'Play practice games with tournament time control',
        priority: 'high',
        estimatedTime: 360,
        deadline: new Date(tournament.startDate.getTime() - 7 * 24 * 60 * 60 * 1000),
        dependencies: [],
        completed: false,
        resources: ['Online platforms', 'Local clubs']
      }
    ];
  }

  private async createFinalWeekTasks(tournament: TournamentInfo, playerProfile: any): Promise<PreparationTask[]> {
    return [
      {
        id: 'repertoire_review',
        type: 'study',
        title: 'Final Repertoire Review',
        description: 'Review key variations and memorize critical lines',
        priority: 'critical',
        estimatedTime: 180,
        deadline: new Date(tournament.startDate.getTime() - 3 * 24 * 60 * 60 * 1000),
        dependencies: ['repertoire_updates'],
        completed: false,
        resources: ['Personal repertoire notes', 'Key variations']
      },
      {
        id: 'opponent_specific_prep',
        type: 'analysis',
        title: 'Opponent-Specific Preparation',
        description: 'Prepare specific plans for likely round 1-3 opponents',
        priority: 'high',
        estimatedTime: 120,
        deadline: new Date(tournament.startDate.getTime() - 2 * 24 * 60 * 60 * 1000),
        dependencies: ['opponent_research'],
        completed: false,
        resources: ['Opponent game databases', 'Opening preparation']
      },
      {
        id: 'mental_preparation',
        type: 'mental',
        title: 'Mental Preparation and Visualization',
        description: 'Mental rehearsal and stress management techniques',
        priority: 'medium',
        estimatedTime: 90,
        deadline: new Date(tournament.startDate.getTime() - 1 * 24 * 60 * 60 * 1000),
        dependencies: [],
        completed: false,
        resources: ['Visualization techniques', 'Meditation apps']
      }
    ];
  }

  private async createDayBeforeTasks(tournament: TournamentInfo): Promise<PreparationTask[]> {
    return [
      {
        id: 'light_tactics',
        type: 'practice',
        title: 'Light Tactical Warm-up',
        description: 'Easy tactical puzzles to maintain sharpness without fatigue',
        priority: 'medium',
        estimatedTime: 30,
        deadline: tournament.startDate,
        dependencies: [],
        completed: false,
        resources: ['Easy puzzle sets']
      },
      {
        id: 'final_preparation',
        type: 'mental',
        title: 'Final Mental Preparation',
        description: 'Relaxation, confidence building, and tournament logistics',
        priority: 'high',
        estimatedTime: 60,
        deadline: tournament.startDate,
        dependencies: [],
        completed: false,
        resources: ['Relaxation techniques', 'Tournament information']
      },
      {
        id: 'equipment_check',
        type: 'physical',
        title: 'Equipment and Logistics Check',
        description: 'Verify all tournament equipment and logistics are ready',
        priority: 'critical',
        estimatedTime: 30,
        deadline: tournament.startDate,
        dependencies: [],
        completed: false,
        resources: ['Tournament checklist', 'Travel arrangements']
      }
    ];
  }

  private async createOpeningPreparation(
    tournament: TournamentInfo,
    playerId: string,
    playerProfile: any
  ): Promise<PreparationPlan['openingPreparation']> {

    const userRepertoires = this.repertoireBuilder.getUserRepertoires(playerId);
    const mainRepertoire = userRepertoires[0]; // Assume first is main

    // Generate repertoire review priorities
    const repertoireReview = mainRepertoire ? await this.generateRepertoireReview(mainRepertoire.id, tournament) : [];

    // Generate novelties for tournament
    const novelties = await this.generateTournamentNovelties(tournament, playerProfile);

    // Generate opponent-specific preparations
    const opponents = await this.generateOpponentPreparations(tournament, playerId, playerProfile);

    return {
      repertoireReview,
      novelties,
      opponents
    };
  }

  private async generateRepertoireReview(
    repertoireId: string,
    tournament: TournamentInfo
  ): Promise<PreparationPlan['openingPreparation']['repertoireReview']> {

    const repertoire = this.repertoireBuilder.getRepertoire(repertoireId);
    if (!repertoire) return [];

    const validation = await this.repertoireBuilder.validateRepertoire(repertoireId);

    return validation.gaps.map(gap => ({
      variations: [gap.position],
      priority: gap.severity === 'critical' ? 'high' : gap.severity === 'major' ? 'medium' : 'low',
      estimatedTime: gap.solutions[0]?.studyRequired || 60,
      completed: false
    }));
  }

  private async generateTournamentNovelties(
    tournament: TournamentInfo,
    playerProfile: any
  ): Promise<PreparationPlan['openingPreparation']['novelties']> {

    // Generate appropriate novelties based on tournament level and player strength
    const novelties: PreparationPlan['openingPreparation']['novelties'] = [];

    // Only recommend novelties for intermediate+ players
    if (playerProfile.experience === 'beginner') {
      return novelties;
    }

    // Generate sample novelties
    const sampleNovelties = [
      {
        opening: 'Sicilian Najdorf',
        novelty: '12...h5!?',
        surprise: 8,
        riskLevel: 6
      },
      {
        opening: 'Queen\'s Gambit Declined',
        novelty: '8...Nh5',
        surprise: 6,
        riskLevel: 4
      }
    ];

    return sampleNovelties.filter(novelty => {
      // Filter based on player risk tolerance and tournament importance
      const maxRisk = tournament.prizePool && tournament.prizePool > 1000 ? 5 : 7;
      return novelty.riskLevel <= maxRisk;
    });
  }

  private async generateOpponentPreparations(
    tournament: TournamentInfo,
    playerId: string,
    playerProfile: any
  ): Promise<OpponentPreparation[]> {

    const preparations: OpponentPreparation[] = [];

    // Prepare for top-rated opponents and likely early-round matchups
    const sortedParticipants = tournament.participants
      .filter(p => p.id !== playerId)
      .sort((a, b) => b.rating - a.rating);

    // Prepare for top 5 opponents
    for (let i = 0; i < Math.min(5, sortedParticipants.length); i++) {
      const opponent = sortedParticipants[i];
      const preparation = await this.createOpponentPreparation(opponent, tournament, playerProfile);
      preparations.push(preparation);
    }

    return preparations;
  }

  private async createOpponentPreparation(
    opponent: TournamentParticipant,
    tournament: TournamentInfo,
    playerProfile: any
  ): Promise<OpponentPreparation> {

    return {
      opponentId: opponent.id,
      opponentName: opponent.name,
      likelihoodOfFacing: this.calculateLikelihoodOfFacing(opponent, tournament),
      preparation: {
        asWhite: {
          recommendedOpenings: this.getRecommendedOpeningsVsOpponent(opponent, 'white'),
          avoidedOpenings: this.getOpeningsToAvoidVsOpponent(opponent, 'white'),
          keyVariations: this.getKeyVariationsVsOpponent(opponent, 'white'),
          psychologicalApproach: this.getPsychologicalApproach(opponent, playerProfile)
        },
        asBlack: {
          expectedOpenings: opponent.preferredOpenings.white,
          responses: opponent.preferredOpenings.white.map(opening => ({
            opening,
            response: this.getRecommendedResponse(opening, opponent),
            reason: this.getResponseReason(opening, opponent)
          })),
          preparation: this.getBlackPreparation(opponent)
        }
      },
      specificNotes: this.generateOpponentNotes(opponent),
      gameHistory: [] // Would be populated from database
    };
  }

  private calculateLikelihoodOfFacing(opponent: TournamentParticipant, tournament: TournamentInfo): number {
    // Calculate based on tournament format and ratings
    if (tournament.type === 'round_robin') {
      return 100; // Will definitely face in round robin
    }

    // For Swiss tournaments, estimate based on rating similarity
    const ratingDiff = Math.abs(opponent.rating - tournament.averageRating);
    return Math.max(20, 80 - (ratingDiff / 20)); // Rough estimation
  }

  private getRecommendedOpeningsVsOpponent(opponent: TournamentParticipant, color: 'white' | 'black'): string[] {
    // Recommend openings based on opponent's style and weaknesses
    if (opponent.playingStyle === 'aggressive') {
      return ['Queen\'s Gambit Declined', 'Caro-Kann Defense']; // Solid responses
    } else if (opponent.playingStyle === 'positional') {
      return ['Sicilian Defense', 'King\'s Indian Defense']; // More dynamic
    }
    return ['Italian Game', 'Ruy Lopez']; // Universal choices
  }

  private getOpeningsToAvoidVsOpponent(opponent: TournamentParticipant, color: 'white' | 'black'): string[] {
    // Avoid opponent's strengths
    return opponent.strengths.filter(strength =>
      strength.includes('opening') || strength.includes('theory')
    );
  }

  private getKeyVariationsVsOpponent(opponent: TournamentParticipant, color: 'white' | 'black'): string[] {
    return ['Main line preparation', 'Anti-computer lines', 'Practical complications'];
  }

  private getPsychologicalApproach(opponent: TournamentParticipant, playerProfile: any): string {
    if (opponent.psychologicalProfile?.pressureHandling && opponent.psychologicalProfile.pressureHandling < 6) {
      return 'Apply early pressure and create complications';
    }
    if (opponent.psychologicalProfile?.timeManagement && opponent.psychologicalProfile.timeManagement < 6) {
      return 'Play for complex positions that require time';
    }
    return 'Play your natural style with confidence';
  }

  private getRecommendedResponse(opening: string, opponent: TournamentParticipant): string {
    const responses: { [key: string]: string } = {
      'Sicilian Defense': 'Najdorf Variation',
      'Queen\'s Gambit': 'Orthodox Defense',
      'Ruy Lopez': 'Berlin Defense',
      'Italian Game': 'Two Knights Defense'
    };
    return responses[opening] || 'Classical development';
  }

  private getResponseReason(opening: string, opponent: TournamentParticipant): string {
    return `Solid response that limits ${opponent.name}'s typical attacking chances`;
  }

  private getBlackPreparation(opponent: TournamentParticipant): string[] {
    return [
      'Study main lines thoroughly',
      'Prepare sideline defenses',
      'Know key pawn structures'
    ];
  }

  private generateOpponentNotes(opponent: TournamentParticipant): string[] {
    const notes: string[] = [];

    if (opponent.recentForm.performance > opponent.rating + 50) {
      notes.push('Opponent in excellent recent form - approach with caution');
    }

    if (opponent.psychologicalProfile?.timeManagement && opponent.psychologicalProfile.timeManagement < 5) {
      notes.push('Opponent struggles with time management - consider complex positions');
    }

    notes.push(`Playing style: ${opponent.playingStyle}`);
    notes.push(`Key strengths: ${opponent.strengths.join(', ')}`);
    notes.push(`Known weaknesses: ${opponent.weaknesses.join(', ')}`);

    return notes;
  }

  private async createStudyPlan(
    tournament: TournamentInfo,
    playerProfile: any,
    weeksAvailable: number
  ): Promise<PreparationPlan['study']> {

    const totalHours = playerProfile.timeAvailable * weeksAvailable * 0.6; // 60% for study

    return {
      sessions: await this.generateStudySessions(tournament, playerProfile, weeksAvailable),
      totalHours,
      focusAreas: this.determineFocusAreas(tournament, playerProfile),
      materials: await this.recommendStudyMaterials(tournament, playerProfile)
    };
  }

  private async generateStudySessions(
    tournament: TournamentInfo,
    playerProfile: any,
    weeksAvailable: number
  ): Promise<StudySession[]> {

    const sessions: StudySession[] = [];
    const sessionsPerWeek = Math.min(5, Math.floor(playerProfile.timeAvailable / 2));

    for (let week = 0; week < weeksAvailable; week++) {
      for (let session = 0; session < sessionsPerWeek; session++) {
        const sessionDate = new Date(Date.now() + (week * 7 + session) * 24 * 60 * 60 * 1000);

        sessions.push({
          id: `study_${week}_${session}`,
          date: sessionDate,
          duration: 120, // 2 hours
          focus: this.getSessionFocus(week, session, weeksAvailable),
          materials: ['Opening database', 'Master games', 'Analysis engine'],
          objectives: this.getSessionObjectives(week, session),
          completed: false,
          effectiveness: 0,
          notes: ''
        });
      }
    }

    return sessions;
  }

  private getSessionFocus(week: number, session: number, totalWeeks: number): string[] {
    if (week < totalWeeks * 0.5) {
      // Early weeks: foundation building
      return ['Opening repertoire', 'Tactical patterns', 'Endgame basics'];
    } else if (week < totalWeeks * 0.8) {
      // Middle weeks: specific preparation
      return ['Opponent analysis', 'Opening novelties', 'Complex tactics'];
    } else {
      // Final weeks: polishing and confidence
      return ['Repertoire review', 'Mental preparation', 'Light tactics'];
    }
  }

  private getSessionObjectives(week: number, session: number): string[] {
    return [
      'Master 2-3 key variations',
      'Solve 20-30 tactical puzzles',
      'Analyze 3-5 master games',
      'Review opponent tendencies'
    ];
  }

  private determineFocusAreas(tournament: TournamentInfo, playerProfile: any): string[] {
    const areas = ['Opening preparation', 'Tactical calculation'];

    if (tournament.timeControl.type === 'classical') {
      areas.push('Endgame technique', 'Deep analysis');
    } else if (tournament.timeControl.type === 'rapid' || tournament.timeControl.type === 'blitz') {
      areas.push('Pattern recognition', 'Time management');
    }

    // Add based on player goals
    if (playerProfile.goals.includes('improve_tactics')) {
      areas.push('Advanced tactics');
    }

    return areas;
  }

  private async recommendStudyMaterials(
    tournament: TournamentInfo,
    playerProfile: any
  ): Promise<StudyMaterial[]> {

    const materials: StudyMaterial[] = [
      {
        id: 'opening_repertoire',
        type: 'database',
        title: 'Personal Opening Repertoire',
        relevance: 10,
        difficulty: 5,
        estimatedTime: 300,
        topics: ['Opening theory', 'Repertoire'],
        priority: 'must_read'
      },
      {
        id: 'tactical_puzzles',
        type: 'course',
        title: 'Advanced Tactical Training',
        relevance: 9,
        difficulty: 6,
        estimatedTime: 240,
        topics: ['Tactics', 'Calculation'],
        priority: 'must_read'
      }
    ];

    // Add tournament-specific materials
    if (tournament.timeControl.type === 'classical') {
      materials.push({
        id: 'endgame_masterclass',
        type: 'book',
        title: 'Endgame Strategy',
        author: 'Dvoretsky',
        relevance: 8,
        difficulty: 7,
        estimatedTime: 480,
        topics: ['Endgame', 'Strategy'],
        priority: 'recommended'
      });
    }

    return materials;
  }

  private async createPracticePlan(
    tournament: TournamentInfo,
    playerProfile: any,
    weeksAvailable: number
  ): Promise<PreparationPlan['practice']> {

    const totalPracticeTime = playerProfile.timeAvailable * weeksAvailable * 0.3; // 30% for practice

    return {
      practiceGames: Math.floor(totalPracticeTime / 3), // 3 hours per practice game cycle
      sparringSessions: Math.min(weeksAvailable, 4),
      timeControlPractice: Math.floor(totalPracticeTime * 0.6),
      weaknessWork: Math.floor(totalPracticeTime * 0.2)
    };
  }

  private async createPhysicalPlan(
    tournament: TournamentInfo,
    playerProfile: any
  ): Promise<PreparationPlan['physical']> {

    return {
      sleepSchedule: 'Maintain 7-8 hours nightly, consistent sleep/wake times',
      nutrition: [
        'Balanced meals with complex carbohydrates',
        'Stay hydrated throughout the day',
        'Avoid heavy meals before games',
        'Omega-3 supplements for brain health'
      ],
      exercise: [
        'Daily 20-30 minute walks',
        'Light cardio 3x per week',
        'Yoga or stretching for flexibility',
        'Avoid intense workouts 3 days before tournament'
      ],
      mentalPreparation: [
        'Daily meditation practice',
        'Visualization exercises',
        'Breathing techniques for stress management',
        'Positive affirmations'
      ]
    };
  }

  private async createTacticalPlan(
    tournament: TournamentInfo,
    playerProfile: any
  ): Promise<PreparationPlan['tactical']> {

    const difficultyMultiplier = playerProfile.experience === 'expert' ? 1.5 :
                                playerProfile.experience === 'advanced' ? 1.2 : 1.0;

    return {
      dailyPuzzles: Math.floor(20 * difficultyMultiplier),
      patternRecognition: [
        'Pin and fork patterns',
        'Discovered attacks',
        'Double attacks',
        'Deflection and decoy',
        'Clearance and interference'
      ],
      calculationTraining: Math.floor(30 * difficultyMultiplier), // minutes daily
      endgameStudy: Math.floor(25 * difficultyMultiplier) // minutes daily
    };
  }

  async generatePreparationReport(
    tournamentId: string,
    playerId: string
  ): Promise<PreparationReport> {

    const plan = this.preparationPlans.get(`${tournamentId}_${playerId}`);
    if (!plan) {
      throw new Error(`No preparation plan found for tournament ${tournamentId} and player ${playerId}`);
    }

    const tournament = this.tournaments.get(tournamentId);
    if (!tournament) {
      throw new Error(`Tournament ${tournamentId} not found`);
    }

    const readiness = await this.assessReadiness(plan, tournament);
    const strengths = await this.identifyStrengths(plan);
    const weaknesses = await this.identifyWeaknesses(plan);
    const recommendations = await this.generateLastMinuteRecommendations(plan, tournament);
    const riskAssessment = await this.assessRisks(plan, tournament);
    const performancePrediction = await this.predictPerformance(plan, tournament);

    const report: PreparationReport = {
      tournamentId,
      playerId,
      generatedAt: new Date(),
      readiness,
      strengths,
      weaknesses,
      lastMinuteRecommendations: recommendations,
      riskAssessment,
      performancePrediction
    };

    this.emit('preparationReportGenerated', report);
    return report;
  }

  private async assessReadiness(plan: PreparationPlan, tournament: TournamentInfo): Promise<PreparationReport['readiness']> {
    // Calculate completion rates for different aspects
    const completedTasks = plan.timeline.reduce((total, phase) =>
      total + phase.tasks.filter(task => task.completed).length, 0
    );
    const totalTasks = plan.timeline.reduce((total, phase) => total + phase.tasks.length, 0);

    const overall = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;

    return {
      overall,
      openingPreparation: plan.openingPreparation.repertoireReview.filter(r => r.completed).length /
                         Math.max(1, plan.openingPreparation.repertoireReview.length) * 100,
      tacticalSharpness: 75, // Would be calculated from practice results
      physicalCondition: 80, // Would be tracked through fitness metrics
      mentalState: 85, // Would be assessed through questionnaires
      opponentKnowledge: plan.openingPreparation.opponents.length > 0 ? 70 : 40
    };
  }

  private async identifyStrengths(plan: PreparationPlan): Promise<string[]> {
    const strengths: string[] = [];

    if (plan.openingPreparation.novelties.length > 0) {
      strengths.push('Well-prepared opening novelties for surprise value');
    }

    if (plan.study.totalHours > 20) {
      strengths.push('Comprehensive theoretical preparation');
    }

    if (plan.practice.practiceGames > 10) {
      strengths.push('Extensive practical preparation');
    }

    strengths.push('Structured preparation plan with clear objectives');

    return strengths;
  }

  private async identifyWeaknesses(plan: PreparationPlan): Promise<string[]> {
    const weaknesses: string[] = [];

    const incompleteTasks = plan.timeline.reduce((total, phase) =>
      total + phase.tasks.filter(task => !task.completed && task.priority === 'critical').length, 0
    );

    if (incompleteTasks > 0) {
      weaknesses.push(`${incompleteTasks} critical preparation tasks remain incomplete`);
    }

    if (plan.openingPreparation.repertoireReview.some(r => !r.completed && r.priority === 'high')) {
      weaknesses.push('High-priority repertoire gaps not addressed');
    }

    if (plan.practice.practiceGames < 5) {
      weaknesses.push('Limited practical preparation under tournament conditions');
    }

    return weaknesses;
  }

  private async generateLastMinuteRecommendations(
    plan: PreparationPlan,
    tournament: TournamentInfo
  ): Promise<string[]> {

    const recommendations: string[] = [];

    // Check days until tournament
    const daysUntil = Math.ceil((tournament.startDate.getTime() - Date.now()) / (24 * 60 * 60 * 1000));

    if (daysUntil <= 3) {
      recommendations.push('Focus on light review only - avoid learning new material');
      recommendations.push('Prioritize rest and mental preparation');
      recommendations.push('Do tactical warm-ups but avoid difficult puzzles');
    } else if (daysUntil <= 7) {
      recommendations.push('Complete any critical repertoire reviews');
      recommendations.push('Practice with tournament time control');
      recommendations.push('Finalize opponent-specific preparations');
    }

    // Based on incomplete tasks
    const criticalIncomplete = plan.timeline
      .flatMap(phase => phase.tasks)
      .filter(task => !task.completed && task.priority === 'critical');

    if (criticalIncomplete.length > 0) {
      recommendations.push(`Complete critical tasks: ${criticalIncomplete.map(t => t.title).join(', ')}`);
    }

    return recommendations;
  }

  private async assessRisks(plan: PreparationPlan, tournament: TournamentInfo): Promise<PreparationReport['riskAssessment']> {
    const risks: PreparationReport['riskAssessment'] = [];

    // Preparation completeness risk
    const completionRate = plan.timeline.reduce((total, phase) => {
      const completed = phase.tasks.filter(task => task.completed).length;
      return total + (completed / phase.tasks.length);
    }, 0) / plan.timeline.length;

    if (completionRate < 0.7) {
      risks.push({
        factor: 'Incomplete preparation',
        risk: Math.ceil((1 - completionRate) * 10),
        mitigation: 'Focus on most critical remaining tasks'
      });
    }

    // Novelty risk
    const riskyNovelties = plan.openingPreparation.novelties.filter(n => n.riskLevel > 7);
    if (riskyNovelties.length > 0) {
      risks.push({
        factor: 'High-risk opening novelties',
        risk: 6,
        mitigation: 'Ensure thorough analysis and backup plans'
      });
    }

    // Tournament format risk
    if (tournament.type === 'knockout') {
      risks.push({
        factor: 'Knockout format - no room for error',
        risk: 7,
        mitigation: 'Play solidly in early rounds, take calculated risks only when necessary'
      });
    }

    return risks;
  }

  private async predictPerformance(
    plan: PreparationPlan,
    tournament: TournamentInfo
  ): Promise<PreparationReport['performancePrediction']> {

    // Base prediction on preparation quality and tournament factors
    const preparationQuality = await this.assessReadiness(plan, tournament);
    const baseScore = Math.min(85, preparationQuality.overall);

    // Adjust for tournament difficulty
    const ratingAdjustment = tournament.averageRating > 2000 ? -10 :
                           tournament.averageRating < 1500 ? +10 : 0;

    const expectedScore = Math.max(30, Math.min(85, baseScore + ratingAdjustment));

    return {
      expectedScore,
      bestCaseScenario: Math.min(95, expectedScore + 15),
      worstCaseScenario: Math.max(15, expectedScore - 20),
      keyFactors: [
        'Opening preparation quality',
        'Tactical sharpness',
        'Tournament experience',
        'Physical and mental condition',
        'Opponent analysis depth'
      ]
    };
  }

  // Public API methods
  registerTournament(tournament: TournamentInfo): void {
    this.tournaments.set(tournament.id, tournament);
    this.emit('tournamentRegistered', tournament);
  }

  getTournament(tournamentId: string): TournamentInfo | null {
    return this.tournaments.get(tournamentId) || null;
  }

  getPreparationPlan(tournamentId: string, playerId: string): PreparationPlan | null {
    return this.preparationPlans.get(`${tournamentId}_${playerId}`) || null;
  }

  updateTaskCompletion(
    tournamentId: string,
    playerId: string,
    taskId: string,
    completed: boolean,
    notes?: string
  ): boolean {
    const plan = this.preparationPlans.get(`${tournamentId}_${playerId}`);
    if (!plan) return false;

    for (const phase of plan.timeline) {
      const task = phase.tasks.find(t => t.id === taskId);
      if (task) {
        task.completed = completed;
        task.completedAt = completed ? new Date() : undefined;
        if (notes) task.notes = notes;

        plan.lastUpdated = new Date();
        this.emit('taskUpdated', { tournamentId, playerId, taskId, completed });
        return true;
      }
    }

    return false;
  }

  getUpcomingTournaments(playerId: string): TournamentInfo[] {
    const now = new Date();
    return Array.from(this.tournaments.values())
      .filter(tournament => tournament.startDate > now)
      .filter(tournament => tournament.participants.some(p => p.id === playerId))
      .sort((a, b) => a.startDate.getTime() - b.startDate.getTime());
  }

  exportPreparationPlan(
    tournamentId: string,
    playerId: string,
    format: 'json' | 'pdf' | 'checklist' = 'json'
  ): string {
    const plan = this.preparationPlans.get(`${tournamentId}_${playerId}`);
    if (!plan) {
      throw new Error(`No preparation plan found for tournament ${tournamentId} and player ${playerId}`);
    }

    switch (format) {
      case 'json':
        return JSON.stringify(plan, null, 2);

      case 'checklist':
        return this.generateChecklistFormat(plan);

      case 'pdf':
        return this.generatePDFContent(plan);

      default:
        throw new Error(`Unsupported format: ${format}`);
    }
  }

  private generateChecklistFormat(plan: PreparationPlan): string {
    let checklist = `# Tournament Preparation Checklist\n\n`;
    checklist += `Tournament: ${plan.tournamentId}\n`;
    checklist += `Player: ${plan.playerId}\n`;
    checklist += `Created: ${plan.created.toDateString()}\n\n`;

    for (const phase of plan.timeline) {
      checklist += `## ${phase.phase.replace('_', ' ').toUpperCase()} PHASE\n`;
      checklist += `Period: ${phase.startDate.toDateString()} - ${phase.endDate.toDateString()}\n\n`;

      for (const task of phase.tasks) {
        const status = task.completed ? '✅' : '❌';
        checklist += `${status} **${task.title}** (${task.estimatedTime}min)\n`;
        checklist += `   ${task.description}\n`;
        checklist += `   Priority: ${task.priority} | Deadline: ${task.deadline.toDateString()}\n\n`;
      }
    }

    return checklist;
  }

  private generatePDFContent(plan: PreparationPlan): string {
    // Return HTML content that could be converted to PDF
    return `<html><head><title>Tournament Preparation Plan</title></head><body>${this.generateChecklistFormat(plan).replace(/\n/g, '<br>')}</body></html>`;
  }
}