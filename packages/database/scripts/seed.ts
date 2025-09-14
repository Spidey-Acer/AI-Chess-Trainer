#!/usr/bin/env tsx

import { PrismaClient } from '@prisma/client';
import {
  SubscriptionTier,
  OrganizationType,
  OrganizationRole,
  GameStatus,
  GameResult,
  PuzzleTheme,
  PuzzleDifficulty,
  CoachingLevel
} from '@prisma/client';

const prisma = new PrismaClient();

// Sample chess positions and puzzles
const SAMPLE_PUZZLES = [
  {
    fen: 'r1bqkb1r/pppp1ppp/2n2n2/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 0 4',
    solution: ['Nc6-d4', 'Nf3xd4', 'exd4'],
    theme: PuzzleTheme.FORK,
    difficulty: PuzzleDifficulty.BEGINNER,
    description: 'Knight fork attacking king and queen',
    rating: 800
  },
  {
    fen: 'rnbqkbnr/ppp2ppp/8/3pp3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 3',
    solution: ['exd5'],
    theme: PuzzleTheme.PIN,
    difficulty: PuzzleDifficulty.INTERMEDIATE,
    description: 'Capture the pinned pawn',
    rating: 1200
  },
  {
    fen: '8/8/8/8/8/1K6/8/1k6 w - - 0 1',
    solution: ['Kb3-c3', 'Kb1-c1', 'Kc3-d4'],
    theme: PuzzleTheme.ENDGAME,
    difficulty: PuzzleDifficulty.ADVANCED,
    description: 'King and pawn endgame technique',
    rating: 1800
  }
];

const SAMPLE_OPENINGS = [
  {
    name: "Ruy Lopez",
    eco: "C60",
    moves: "1.e4 e5 2.Nf3 Nc6 3.Bb5",
    fen: "r1bqkbnr/pppp1ppp/2n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3"
  },
  {
    name: "Italian Game",
    eco: "C50",
    moves: "1.e4 e5 2.Nf3 Nc6 3.Bc4",
    fen: "r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3"
  },
  {
    name: "Sicilian Defense",
    eco: "B20",
    moves: "1.e4 c5",
    fen: "rnbqkbnr/pp1ppppp/8/2p5/4P3/8/PPPP1PPP/RNBQKBNR w KQkq c6 0 2"
  }
];

async function seedDatabase() {
  console.log('🌱 Starting database seeding...');

  try {
    // Clean existing data (in development)
    if (process.env.NODE_ENV !== 'production') {
      console.log('🧹 Cleaning existing data...');
      await prisma.achievement.deleteMany();
      await prisma.gameAnalysis.deleteMany();
      await prisma.game.deleteMany();
      await prisma.puzzle.deleteMany();
      await prisma.puzzleSet.deleteMany();
      await prisma.organizationMember.deleteMany();
      await prisma.organization.deleteMany();
      await prisma.userStatistics.deleteMany();
      await prisma.userPreferences.deleteMany();
      await prisma.user.deleteMany();
    }

    // Create sample users
    console.log('👥 Creating sample users...');

    const demoTeacher = await prisma.user.create({
      data: {
        clerkId: 'demo_teacher_001',
        email: 'teacher@chessmind.ai',
        username: 'teacher_demo',
        firstName: 'Sarah',
        lastName: 'Johnson',
        rating: 1800,
        subscriptionTier: SubscriptionTier.PRO,
        isActive: true,
        preferences: {
          create: {
            theme: 'dark',
            boardTheme: 'wood',
            pieceSet: 'standard',
            coachingLevel: CoachingLevel.ADVANCED,
            voiceEnabled: true,
            autoAnalysis: true
          }
        },
        statistics: {
          create: {
            totalGames: 150,
            wins: 75,
            losses: 60,
            draws: 15,
            winRate: 0.50,
            averageAccuracy: 85.5,
            puzzlesSolved: 500,
            studyTimeHours: 120,
            currentStreak: 5,
            bestStreak: 12,
            ratingProgress: [1600, 1650, 1700, 1750, 1800]
          }
        }
      }
    });

    const demoStudent1 = await prisma.user.create({
      data: {
        clerkId: 'demo_student_001',
        email: 'student1@example.com',
        username: 'student_alex',
        firstName: 'Alex',
        lastName: 'Chen',
        rating: 1200,
        subscriptionTier: SubscriptionTier.FREE,
        isActive: true,
        preferences: {
          create: {
            theme: 'light',
            boardTheme: 'blue',
            pieceSet: 'standard',
            coachingLevel: CoachingLevel.BEGINNER,
            voiceEnabled: false,
            autoAnalysis: true
          }
        },
        statistics: {
          create: {
            totalGames: 45,
            wins: 20,
            losses: 20,
            draws: 5,
            winRate: 0.44,
            averageAccuracy: 72.3,
            puzzlesSolved: 150,
            studyTimeHours: 25,
            currentStreak: 3,
            bestStreak: 7,
            ratingProgress: [1000, 1050, 1100, 1150, 1200]
          }
        }
      }
    });

    const demoStudent2 = await prisma.user.create({
      data: {
        clerkId: 'demo_student_002',
        email: 'student2@example.com',
        username: 'student_maria',
        firstName: 'Maria',
        lastName: 'Rodriguez',
        rating: 900,
        subscriptionTier: SubscriptionTier.PREMIUM,
        isActive: true,
        preferences: {
          create: {
            theme: 'light',
            boardTheme: 'green',
            pieceSet: 'classic',
            coachingLevel: CoachingLevel.BEGINNER,
            voiceEnabled: true,
            autoAnalysis: true
          }
        },
        statistics: {
          create: {
            totalGames: 25,
            wins: 8,
            losses: 15,
            draws: 2,
            winRate: 0.32,
            averageAccuracy: 65.8,
            puzzlesSolved: 75,
            studyTimeHours: 15,
            currentStreak: 1,
            bestStreak: 4,
            ratingProgress: [800, 820, 850, 880, 900]
          }
        }
      }
    });

    // Create sample organization
    console.log('🏫 Creating sample organization...');
    const demoSchool = await prisma.organization.create({
      data: {
        name: 'Lincoln High School Chess Club',
        slug: 'lincoln-high-chess',
        description: 'Official chess club of Lincoln High School',
        type: OrganizationType.SCHOOL,
        subscriptionTier: SubscriptionTier.PRO,
        maxMembers: 100,
        ownerId: demoTeacher.id,
        settings: {
          allowPublicJoin: false,
          requireApproval: true,
          enableTournaments: true,
          enableAnalysis: true
        }
      }
    });

    // Add members to organization
    await prisma.organizationMember.createMany({
      data: [
        {
          userId: demoTeacher.id,
          organizationId: demoSchool.id,
          role: OrganizationRole.ADMIN
        },
        {
          userId: demoStudent1.id,
          organizationId: demoSchool.id,
          role: OrganizationRole.STUDENT
        },
        {
          userId: demoStudent2.id,
          organizationId: demoSchool.id,
          role: OrganizationRole.STUDENT
        }
      ]
    });

    // Create sample puzzle set
    console.log('🧩 Creating sample puzzles...');
    const puzzleSet = await prisma.puzzleSet.create({
      data: {
        name: 'Beginner Tactics',
        description: 'Essential tactical patterns for beginners',
        creatorId: demoTeacher.id,
        difficulty: PuzzleDifficulty.BEGINNER,
        isPublic: true,
        tags: ['tactics', 'beginner', 'fork', 'pin']
      }
    });

    // Create puzzles
    for (const puzzleData of SAMPLE_PUZZLES) {
      await prisma.puzzle.create({
        data: {
          ...puzzleData,
          puzzleSetId: puzzleSet.id,
          creatorId: demoTeacher.id,
          isPublic: true,
          popularity: Math.floor(Math.random() * 1000),
          tags: {
            create: [
              { name: puzzleData.theme.toLowerCase() },
              { name: puzzleData.difficulty.toLowerCase() }
            ]
          }
        }
      });
    }

    // Create sample games
    console.log('♟️ Creating sample games...');
    await prisma.game.create({
      data: {
        whiteUserId: demoStudent1.id,
        blackUserId: demoStudent2.id,
        status: GameStatus.COMPLETED,
        result: GameResult.WHITE_WIN,
        pgn: '1.e4 e5 2.Nf3 Nc6 3.Bb5 a6 4.Ba4 Nf6 5.O-O Be7 6.Re1 b5 7.Bb3 d6 8.c3 O-O 9.h3 Nb8 10.d4 Nbd7 1-0',
        finalFen: 'r1bq1rk1/2pnbppp/p2p1n2/1p2p3/3PP3/1BP2N1P/PP3PP1/RNBQR1K1 b - - 0 10',
        opening: 'Ruy Lopez',
        ecoCode: 'C84',
        timeControl: '10+5',
        whiteTime: 600,
        blackTime: 450,
        moves: 20,
        date: new Date('2024-01-15'),
        analyses: {
          create: {
            userId: demoStudent1.id,
            accuracy: 78.5,
            mistakes: 2,
            blunders: 1,
            excellentMoves: 3,
            analysis: {
              opening: { rating: 85, mistakes: 0 },
              middlegame: { rating: 75, mistakes: 1 },
              endgame: { rating: 80, mistakes: 1 }
            },
            keyMoments: [
              { move: 15, evaluation: 1.2, comment: 'Missed tactical opportunity' },
              { move: 18, evaluation: -0.8, comment: 'Blunder allows counterplay' }
            ]
          }
        }
      }
    });

    // Create achievements
    console.log('🏆 Creating sample achievements...');
    await prisma.achievement.createMany({
      data: [
        {
          userId: demoStudent1.id,
          type: 'FIRST_WIN',
          title: 'First Victory',
          description: 'Won your first game!',
          points: 100,
          rarity: 'COMMON'
        },
        {
          userId: demoStudent1.id,
          type: 'PUZZLE_STREAK',
          title: 'Tactical Master',
          description: 'Solved 10 puzzles in a row',
          points: 250,
          rarity: 'UNCOMMON'
        },
        {
          userId: demoTeacher.id,
          type: 'RATING_MILESTONE',
          title: 'Expert Level',
          description: 'Reached 1800+ rating',
          points: 500,
          rarity: 'RARE'
        }
      ]
    });

    console.log('✅ Database seeding completed successfully!');

    // Print summary
    const userCount = await prisma.user.count();
    const orgCount = await prisma.organization.count();
    const puzzleCount = await prisma.puzzle.count();
    const gameCount = await prisma.game.count();

    console.log(`\n📊 Seeding Summary:`);
    console.log(`   Users: ${userCount}`);
    console.log(`   Organizations: ${orgCount}`);
    console.log(`   Puzzles: ${puzzleCount}`);
    console.log(`   Games: ${gameCount}`);

  } catch (error) {
    console.error('❌ Seeding failed:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run seeding if called directly
if (require.main === module) {
  seedDatabase()
    .catch((error) => {
      console.error(error);
      process.exit(1);
    });
}

export { seedDatabase };