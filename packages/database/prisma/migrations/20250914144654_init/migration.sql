-- CreateEnum
CREATE TYPE "public"."SubscriptionTier" AS ENUM ('FREE', 'PREMIUM', 'PRO', 'ENTERPRISE');

-- CreateEnum
CREATE TYPE "public"."CoachingLevel" AS ENUM ('BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT');

-- CreateEnum
CREATE TYPE "public"."OrganizationType" AS ENUM ('SCHOOL', 'CLUB', 'ACADEMY', 'ENTERPRISE');

-- CreateEnum
CREATE TYPE "public"."OrganizationRole" AS ENUM ('STUDENT', 'TEACHER', 'ADMIN', 'SUPER_ADMIN');

-- CreateEnum
CREATE TYPE "public"."AssignmentType" AS ENUM ('PUZZLE_SET', 'GAME_ANALYSIS', 'OPENING_STUDY', 'ENDGAME_PRACTICE', 'TACTICAL_TRAINING', 'CUSTOM');

-- CreateEnum
CREATE TYPE "public"."SubmissionStatus" AS ENUM ('IN_PROGRESS', 'SUBMITTED', 'GRADED', 'RETURNED');

-- CreateEnum
CREATE TYPE "public"."DifficultyLevel" AS ENUM ('BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT', 'MASTER');

-- CreateEnum
CREATE TYPE "public"."ProgressStatus" AS ENUM ('NOT_STARTED', 'IN_PROGRESS', 'COMPLETED', 'PAUSED');

-- CreateEnum
CREATE TYPE "public"."GameResult" AS ENUM ('WHITE_WINS', 'BLACK_WINS', 'DRAW', 'ONGOING', 'ABANDONED');

-- CreateEnum
CREATE TYPE "public"."GameTermination" AS ENUM ('CHECKMATE', 'RESIGNATION', 'TIME_OUT', 'STALEMATE', 'REPETITION', 'FIFTY_MOVE_RULE', 'INSUFFICIENT_MATERIAL', 'AGREEMENT', 'ABANDONED');

-- CreateEnum
CREATE TYPE "public"."AnalysisType" AS ENUM ('ENGINE', 'AI_COACH', 'HYBRID');

-- CreateEnum
CREATE TYPE "public"."AnalysisStatus" AS ENUM ('PENDING', 'IN_PROGRESS', 'COMPLETED', 'FAILED');

-- CreateEnum
CREATE TYPE "public"."PuzzleTheme" AS ENUM ('FORK', 'PIN', 'SKEWER', 'DEFLECTION', 'DECOY', 'DISCOVERED_ATTACK', 'DOUBLE_ATTACK', 'REMOVAL_OF_DEFENDER', 'INTERFERENCE', 'CLEARANCE', 'MATE_IN_ONE', 'MATE_IN_TWO', 'MATE_IN_THREE', 'BACK_RANK_MATE', 'SMOTHERED_MATE', 'KING_AND_PAWN', 'ROOK_ENDGAME', 'QUEEN_ENDGAME', 'BISHOP_ENDGAME', 'KNIGHT_ENDGAME', 'OPENING_TRAP', 'OPENING_PRINCIPLE', 'ADVANTAGE', 'EQUALITY', 'DEFENSIVE', 'SACRIFICE');

-- CreateEnum
CREATE TYPE "public"."SessionStatus" AS ENUM ('IN_PROGRESS', 'COMPLETED', 'PAUSED', 'ABANDONED');

-- CreateEnum
CREATE TYPE "public"."TrainingType" AS ENUM ('TACTICS', 'ENDGAMES', 'OPENINGS', 'CALCULATION', 'VISUALIZATION', 'PATTERN_RECOGNITION', 'TIME_MANAGEMENT', 'MIXED');

-- CreateEnum
CREATE TYPE "public"."TournamentType" AS ENUM ('RATED', 'UNRATED', 'PRACTICE', 'QUALIFIER');

-- CreateEnum
CREATE TYPE "public"."TournamentFormat" AS ENUM ('SWISS', 'ROUND_ROBIN', 'KNOCKOUT', 'ARENA');

-- CreateEnum
CREATE TYPE "public"."TournamentStatus" AS ENUM ('PLANNED', 'REGISTRATION_OPEN', 'REGISTRATION_CLOSED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "public"."AchievementCategory" AS ENUM ('GAMES', 'PUZZLES', 'TRAINING', 'LEARNING', 'SOCIAL', 'TOURNAMENT', 'STREAK', 'RATING', 'SPECIAL');

-- CreateEnum
CREATE TYPE "public"."AchievementRarity" AS ENUM ('COMMON', 'UNCOMMON', 'RARE', 'EPIC', 'LEGENDARY');

-- CreateTable
CREATE TABLE "public"."users" (
    "id" TEXT NOT NULL,
    "clerkId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "firstName" TEXT,
    "lastName" TEXT,
    "username" TEXT,
    "imageUrl" TEXT,
    "rating" INTEGER NOT NULL DEFAULT 1200,
    "country" TEXT,
    "dateOfBirth" TIMESTAMP(3),
    "timezone" TEXT NOT NULL DEFAULT 'UTC',
    "language" TEXT NOT NULL DEFAULT 'en',
    "subscriptionTier" "public"."SubscriptionTier" NOT NULL DEFAULT 'FREE',
    "subscriptionId" TEXT,
    "customerId" TEXT,
    "currentPeriodEnd" TIMESTAMP(3),
    "lastActiveAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."user_preferences" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "boardTheme" TEXT NOT NULL DEFAULT 'classic',
    "pieceSet" TEXT NOT NULL DEFAULT 'standard',
    "animationSpeed" INTEGER NOT NULL DEFAULT 3,
    "soundEnabled" BOOLEAN NOT NULL DEFAULT true,
    "highlightMoves" BOOLEAN NOT NULL DEFAULT true,
    "showCoordinates" BOOLEAN NOT NULL DEFAULT true,
    "coachingLevel" "public"."CoachingLevel" NOT NULL DEFAULT 'INTERMEDIATE',
    "explanationStyle" TEXT NOT NULL DEFAULT 'encouraging',
    "voiceEnabled" BOOLEAN NOT NULL DEFAULT false,
    "autoAnalysis" BOOLEAN NOT NULL DEFAULT true,
    "emailNotifications" BOOLEAN NOT NULL DEFAULT true,
    "pushNotifications" BOOLEAN NOT NULL DEFAULT true,
    "trainingReminders" BOOLEAN NOT NULL DEFAULT true,
    "achievementAlerts" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_preferences_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."user_statistics" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "totalGames" INTEGER NOT NULL DEFAULT 0,
    "wins" INTEGER NOT NULL DEFAULT 0,
    "losses" INTEGER NOT NULL DEFAULT 0,
    "draws" INTEGER NOT NULL DEFAULT 0,
    "peakRating" INTEGER NOT NULL DEFAULT 1200,
    "averageAccuracy" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "puzzlesSolved" INTEGER NOT NULL DEFAULT 0,
    "studyHours" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "streakDays" INTEGER NOT NULL DEFAULT 0,
    "longestStreak" INTEGER NOT NULL DEFAULT 0,
    "blunderRate" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "mistakeRate" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "inaccuracyRate" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "lastCalculated" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_statistics_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."organizations" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "logoUrl" TEXT,
    "website" TEXT,
    "type" "public"."OrganizationType" NOT NULL DEFAULT 'SCHOOL',
    "subscriptionTier" "public"."SubscriptionTier" NOT NULL DEFAULT 'FREE',
    "subscriptionId" TEXT,
    "maxMembers" INTEGER NOT NULL DEFAULT 50,
    "ownerId" TEXT NOT NULL,
    "settings" JSONB NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "organizations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."organization_members" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "role" "public"."OrganizationRole" NOT NULL DEFAULT 'STUDENT',
    "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "organization_members_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."organization_invitations" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "role" "public"."OrganizationRole" NOT NULL DEFAULT 'STUDENT',
    "token" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "organization_invitations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."classes" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "organizationId" TEXT NOT NULL,
    "teacherId" TEXT NOT NULL,
    "gradeLevel" TEXT,
    "subject" TEXT NOT NULL DEFAULT 'Chess',
    "maxStudents" INTEGER NOT NULL DEFAULT 30,
    "schedule" JSONB,
    "timezone" TEXT NOT NULL DEFAULT 'UTC',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "classes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."class_members" (
    "id" TEXT NOT NULL,
    "classId" TEXT NOT NULL,
    "organizationMemberId" TEXT NOT NULL,
    "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "class_members_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."assignments" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "classId" TEXT NOT NULL,
    "type" "public"."AssignmentType" NOT NULL,
    "content" JSONB NOT NULL,
    "assignedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dueAt" TIMESTAMP(3),
    "maxAttempts" INTEGER,
    "timeLimit" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "assignments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."assignment_submissions" (
    "id" TEXT NOT NULL,
    "assignmentId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "answers" JSONB NOT NULL,
    "score" DOUBLE PRECISION,
    "maxScore" DOUBLE PRECISION,
    "timeSpent" INTEGER,
    "attempt" INTEGER NOT NULL DEFAULT 1,
    "status" "public"."SubmissionStatus" NOT NULL DEFAULT 'IN_PROGRESS',
    "submittedAt" TIMESTAMP(3),
    "gradedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "assignment_submissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."curricula" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "organizationId" TEXT NOT NULL,
    "gradeLevel" TEXT,
    "difficulty" "public"."DifficultyLevel" NOT NULL DEFAULT 'BEGINNER',
    "estimatedHours" INTEGER,
    "order" INTEGER NOT NULL DEFAULT 0,
    "isPublished" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "curricula_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."lessons" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "curriculumId" TEXT,
    "classId" TEXT,
    "content" JSONB NOT NULL,
    "objectives" TEXT[],
    "difficulty" "public"."DifficultyLevel" NOT NULL DEFAULT 'BEGINNER',
    "estimatedTime" INTEGER,
    "order" INTEGER NOT NULL DEFAULT 0,
    "isPublished" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "lessons_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."lesson_progress" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "lessonId" TEXT NOT NULL,
    "status" "public"."ProgressStatus" NOT NULL DEFAULT 'NOT_STARTED',
    "progress" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "timeSpent" INTEGER NOT NULL DEFAULT 0,
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "lastAccessedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lesson_progress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."user_learning_paths" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "curriculumId" TEXT NOT NULL,
    "status" "public"."ProgressStatus" NOT NULL DEFAULT 'NOT_STARTED',
    "progress" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "currentLessonId" TEXT,
    "enrolledAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "user_learning_paths_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."games" (
    "id" TEXT NOT NULL,
    "white" TEXT,
    "black" TEXT,
    "whiteUserId" TEXT,
    "blackUserId" TEXT,
    "pgn" TEXT NOT NULL,
    "fen" TEXT,
    "result" "public"."GameResult" NOT NULL,
    "termination" "public"."GameTermination",
    "whiteRating" INTEGER,
    "blackRating" INTEGER,
    "timeControl" TEXT,
    "event" TEXT,
    "site" TEXT,
    "round" TEXT,
    "date" TIMESTAMP(3),
    "platform" TEXT,
    "externalId" TEXT,
    "opening" TEXT,
    "openingEco" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "games_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."game_analyses" (
    "id" TEXT NOT NULL,
    "gameId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "engineDepth" INTEGER NOT NULL DEFAULT 15,
    "engineTime" INTEGER NOT NULL DEFAULT 1000,
    "whiteAccuracy" DOUBLE PRECISION,
    "blackAccuracy" DOUBLE PRECISION,
    "brilliantMoves" INTEGER NOT NULL DEFAULT 0,
    "greatMoves" INTEGER NOT NULL DEFAULT 0,
    "bestMoves" INTEGER NOT NULL DEFAULT 0,
    "excellentMoves" INTEGER NOT NULL DEFAULT 0,
    "goodMoves" INTEGER NOT NULL DEFAULT 0,
    "inaccuracies" INTEGER NOT NULL DEFAULT 0,
    "mistakes" INTEGER NOT NULL DEFAULT 0,
    "blunders" INTEGER NOT NULL DEFAULT 0,
    "evaluation" JSONB NOT NULL,
    "annotations" JSONB,
    "analysisType" "public"."AnalysisType" NOT NULL DEFAULT 'ENGINE',
    "status" "public"."AnalysisStatus" NOT NULL DEFAULT 'COMPLETED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "game_analyses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."puzzles" (
    "id" TEXT NOT NULL,
    "fen" TEXT NOT NULL,
    "moves" TEXT[],
    "description" TEXT,
    "theme" "public"."PuzzleTheme" NOT NULL,
    "difficulty" INTEGER NOT NULL DEFAULT 1200,
    "popularity" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "gameId" TEXT,
    "source" TEXT,
    "externalId" TEXT,
    "rating" INTEGER,
    "ratingDeviation" INTEGER,
    "playCount" INTEGER NOT NULL DEFAULT 0,
    "successRate" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "puzzles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."puzzle_sessions" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "theme" "public"."PuzzleTheme",
    "minRating" INTEGER,
    "maxRating" INTEGER,
    "count" INTEGER NOT NULL DEFAULT 10,
    "currentPuzzle" INTEGER NOT NULL DEFAULT 0,
    "completed" INTEGER NOT NULL DEFAULT 0,
    "correct" INTEGER NOT NULL DEFAULT 0,
    "averageTime" DOUBLE PRECISION,
    "accuracy" DOUBLE PRECISION,
    "rating" INTEGER,
    "status" "public"."SessionStatus" NOT NULL DEFAULT 'IN_PROGRESS',
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),
    "puzzleId" TEXT,

    CONSTRAINT "puzzle_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."puzzle_attempts" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "puzzleId" TEXT NOT NULL,
    "sessionId" TEXT,
    "userMoves" TEXT[],
    "timeSpent" INTEGER NOT NULL,
    "hintsUsed" INTEGER NOT NULL DEFAULT 0,
    "solved" BOOLEAN NOT NULL DEFAULT false,
    "rating" INTEGER,
    "ratingChange" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "puzzle_attempts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."puzzle_tags" (
    "id" TEXT NOT NULL,
    "puzzleId" TEXT NOT NULL,
    "tag" TEXT NOT NULL,

    CONSTRAINT "puzzle_tags_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."training_sessions" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" "public"."TrainingType" NOT NULL,
    "focus" TEXT[],
    "targetTime" INTEGER,
    "actualTime" INTEGER NOT NULL DEFAULT 0,
    "exercisesCount" INTEGER NOT NULL DEFAULT 0,
    "correctCount" INTEGER NOT NULL DEFAULT 0,
    "accuracy" DOUBLE PRECISION,
    "improvement" DOUBLE PRECISION,
    "interval" INTEGER,
    "easeFactor" DOUBLE PRECISION NOT NULL DEFAULT 2.5,
    "repetition" INTEGER NOT NULL DEFAULT 0,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),
    "nextReviewAt" TIMESTAMP(3),

    CONSTRAINT "training_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."tournaments" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "organizationId" TEXT,
    "type" "public"."TournamentType" NOT NULL,
    "format" "public"."TournamentFormat" NOT NULL DEFAULT 'SWISS',
    "timeControl" TEXT NOT NULL,
    "rounds" INTEGER,
    "maxPlayers" INTEGER,
    "registrationStart" TIMESTAMP(3) NOT NULL,
    "registrationEnd" TIMESTAMP(3) NOT NULL,
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3),
    "status" "public"."TournamentStatus" NOT NULL DEFAULT 'PLANNED',
    "isPublic" BOOLEAN NOT NULL DEFAULT true,
    "minRating" INTEGER,
    "maxRating" INTEGER,
    "entryFee" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tournaments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."tournament_participants" (
    "id" TEXT NOT NULL,
    "tournamentId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "registeredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "confirmed" BOOLEAN NOT NULL DEFAULT false,
    "score" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "rank" INTEGER,

    CONSTRAINT "tournament_participants_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."tournament_rounds" (
    "id" TEXT NOT NULL,
    "tournamentId" TEXT NOT NULL,
    "roundNumber" INTEGER NOT NULL,
    "startTime" TIMESTAMP(3) NOT NULL,
    "endTime" TIMESTAMP(3),

    CONSTRAINT "tournament_rounds_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."tournament_pairings" (
    "id" TEXT NOT NULL,
    "roundId" TEXT NOT NULL,
    "whiteUserId" TEXT NOT NULL,
    "blackUserId" TEXT NOT NULL,
    "result" "public"."GameResult",
    "gameId" TEXT,

    CONSTRAINT "tournament_pairings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."achievements" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" "public"."AchievementCategory" NOT NULL,
    "requirement" JSONB NOT NULL,
    "points" INTEGER NOT NULL DEFAULT 0,
    "icon" TEXT,
    "badgeUrl" TEXT,
    "rarity" "public"."AchievementRarity" NOT NULL DEFAULT 'COMMON',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "achievements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."user_achievements" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "achievementId" TEXT NOT NULL,
    "progress" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "completed" BOOLEAN NOT NULL DEFAULT false,
    "earnedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_achievements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."system_metrics" (
    "id" TEXT NOT NULL,
    "activeUsers" INTEGER NOT NULL,
    "totalGames" INTEGER NOT NULL,
    "puzzlesSolved" INTEGER NOT NULL,
    "avgResponseTime" DOUBLE PRECISION NOT NULL,
    "errorRate" DOUBLE PRECISION NOT NULL,
    "uptime" DOUBLE PRECISION NOT NULL,
    "newSignups" INTEGER NOT NULL,
    "conversions" INTEGER NOT NULL,
    "churnRate" DOUBLE PRECISION NOT NULL,
    "date" DATE NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "system_metrics_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_clerkId_key" ON "public"."users"("clerkId");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "public"."users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "users_username_key" ON "public"."users"("username");

-- CreateIndex
CREATE UNIQUE INDEX "users_customerId_key" ON "public"."users"("customerId");

-- CreateIndex
CREATE INDEX "users_rating_idx" ON "public"."users"("rating");

-- CreateIndex
CREATE INDEX "users_subscriptionTier_idx" ON "public"."users"("subscriptionTier");

-- CreateIndex
CREATE INDEX "users_createdAt_idx" ON "public"."users"("createdAt");

-- CreateIndex
CREATE INDEX "users_lastActiveAt_idx" ON "public"."users"("lastActiveAt");

-- CreateIndex
CREATE INDEX "users_email_idx" ON "public"."users"("email");

-- CreateIndex
CREATE INDEX "users_rating_subscriptionTier_idx" ON "public"."users"("rating", "subscriptionTier");

-- CreateIndex
CREATE UNIQUE INDEX "user_preferences_userId_key" ON "public"."user_preferences"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "user_statistics_userId_key" ON "public"."user_statistics"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "organizations_slug_key" ON "public"."organizations"("slug");

-- CreateIndex
CREATE INDEX "organizations_type_idx" ON "public"."organizations"("type");

-- CreateIndex
CREATE INDEX "organizations_subscriptionTier_idx" ON "public"."organizations"("subscriptionTier");

-- CreateIndex
CREATE INDEX "organizations_ownerId_idx" ON "public"."organizations"("ownerId");

-- CreateIndex
CREATE INDEX "organizations_createdAt_idx" ON "public"."organizations"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "organization_members_userId_organizationId_key" ON "public"."organization_members"("userId", "organizationId");

-- CreateIndex
CREATE UNIQUE INDEX "organization_invitations_token_key" ON "public"."organization_invitations"("token");

-- CreateIndex
CREATE UNIQUE INDEX "organization_invitations_email_organizationId_key" ON "public"."organization_invitations"("email", "organizationId");

-- CreateIndex
CREATE UNIQUE INDEX "class_members_classId_organizationMemberId_key" ON "public"."class_members"("classId", "organizationMemberId");

-- CreateIndex
CREATE UNIQUE INDEX "assignment_submissions_assignmentId_userId_attempt_key" ON "public"."assignment_submissions"("assignmentId", "userId", "attempt");

-- CreateIndex
CREATE UNIQUE INDEX "lesson_progress_userId_lessonId_key" ON "public"."lesson_progress"("userId", "lessonId");

-- CreateIndex
CREATE UNIQUE INDEX "user_learning_paths_userId_curriculumId_key" ON "public"."user_learning_paths"("userId", "curriculumId");

-- CreateIndex
CREATE INDEX "games_whiteUserId_date_idx" ON "public"."games"("whiteUserId", "date");

-- CreateIndex
CREATE INDEX "games_blackUserId_date_idx" ON "public"."games"("blackUserId", "date");

-- CreateIndex
CREATE INDEX "games_opening_idx" ON "public"."games"("opening");

-- CreateIndex
CREATE INDEX "games_result_idx" ON "public"."games"("result");

-- CreateIndex
CREATE INDEX "game_analyses_userId_createdAt_idx" ON "public"."game_analyses"("userId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "game_analyses_gameId_userId_key" ON "public"."game_analyses"("gameId", "userId");

-- CreateIndex
CREATE INDEX "puzzles_theme_difficulty_idx" ON "public"."puzzles"("theme", "difficulty");

-- CreateIndex
CREATE INDEX "puzzles_rating_idx" ON "public"."puzzles"("rating");

-- CreateIndex
CREATE INDEX "puzzles_popularity_idx" ON "public"."puzzles"("popularity");

-- CreateIndex
CREATE INDEX "puzzle_sessions_userId_startedAt_idx" ON "public"."puzzle_sessions"("userId", "startedAt");

-- CreateIndex
CREATE INDEX "puzzle_attempts_userId_createdAt_idx" ON "public"."puzzle_attempts"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "puzzle_attempts_puzzleId_solved_idx" ON "public"."puzzle_attempts"("puzzleId", "solved");

-- CreateIndex
CREATE UNIQUE INDEX "puzzle_tags_puzzleId_tag_key" ON "public"."puzzle_tags"("puzzleId", "tag");

-- CreateIndex
CREATE INDEX "training_sessions_userId_nextReviewAt_idx" ON "public"."training_sessions"("userId", "nextReviewAt");

-- CreateIndex
CREATE INDEX "training_sessions_userId_type_idx" ON "public"."training_sessions"("userId", "type");

-- CreateIndex
CREATE UNIQUE INDEX "tournament_participants_tournamentId_userId_key" ON "public"."tournament_participants"("tournamentId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "tournament_rounds_tournamentId_roundNumber_key" ON "public"."tournament_rounds"("tournamentId", "roundNumber");

-- CreateIndex
CREATE UNIQUE INDEX "achievements_name_key" ON "public"."achievements"("name");

-- CreateIndex
CREATE UNIQUE INDEX "user_achievements_userId_achievementId_key" ON "public"."user_achievements"("userId", "achievementId");

-- CreateIndex
CREATE UNIQUE INDEX "system_metrics_date_key" ON "public"."system_metrics"("date");

-- AddForeignKey
ALTER TABLE "public"."user_preferences" ADD CONSTRAINT "user_preferences_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."user_statistics" ADD CONSTRAINT "user_statistics_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."organizations" ADD CONSTRAINT "organizations_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "public"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."organization_members" ADD CONSTRAINT "organization_members_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."organization_members" ADD CONSTRAINT "organization_members_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "public"."organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."organization_invitations" ADD CONSTRAINT "organization_invitations_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "public"."organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."classes" ADD CONSTRAINT "classes_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "public"."organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."class_members" ADD CONSTRAINT "class_members_classId_fkey" FOREIGN KEY ("classId") REFERENCES "public"."classes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."class_members" ADD CONSTRAINT "class_members_organizationMemberId_fkey" FOREIGN KEY ("organizationMemberId") REFERENCES "public"."organization_members"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."assignments" ADD CONSTRAINT "assignments_classId_fkey" FOREIGN KEY ("classId") REFERENCES "public"."classes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."assignment_submissions" ADD CONSTRAINT "assignment_submissions_assignmentId_fkey" FOREIGN KEY ("assignmentId") REFERENCES "public"."assignments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."assignment_submissions" ADD CONSTRAINT "assignment_submissions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."curricula" ADD CONSTRAINT "curricula_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "public"."organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."lessons" ADD CONSTRAINT "lessons_curriculumId_fkey" FOREIGN KEY ("curriculumId") REFERENCES "public"."curricula"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."lessons" ADD CONSTRAINT "lessons_classId_fkey" FOREIGN KEY ("classId") REFERENCES "public"."classes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."lesson_progress" ADD CONSTRAINT "lesson_progress_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."lesson_progress" ADD CONSTRAINT "lesson_progress_lessonId_fkey" FOREIGN KEY ("lessonId") REFERENCES "public"."lessons"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."user_learning_paths" ADD CONSTRAINT "user_learning_paths_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."user_learning_paths" ADD CONSTRAINT "user_learning_paths_curriculumId_fkey" FOREIGN KEY ("curriculumId") REFERENCES "public"."curricula"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."games" ADD CONSTRAINT "games_whiteUserId_fkey" FOREIGN KEY ("whiteUserId") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."games" ADD CONSTRAINT "games_blackUserId_fkey" FOREIGN KEY ("blackUserId") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."game_analyses" ADD CONSTRAINT "game_analyses_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "public"."games"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."game_analyses" ADD CONSTRAINT "game_analyses_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."puzzles" ADD CONSTRAINT "puzzles_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "public"."games"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."puzzle_sessions" ADD CONSTRAINT "puzzle_sessions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."puzzle_sessions" ADD CONSTRAINT "puzzle_sessions_puzzleId_fkey" FOREIGN KEY ("puzzleId") REFERENCES "public"."puzzles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."puzzle_attempts" ADD CONSTRAINT "puzzle_attempts_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."puzzle_attempts" ADD CONSTRAINT "puzzle_attempts_puzzleId_fkey" FOREIGN KEY ("puzzleId") REFERENCES "public"."puzzles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."puzzle_attempts" ADD CONSTRAINT "puzzle_attempts_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "public"."puzzle_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."puzzle_tags" ADD CONSTRAINT "puzzle_tags_puzzleId_fkey" FOREIGN KEY ("puzzleId") REFERENCES "public"."puzzles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."training_sessions" ADD CONSTRAINT "training_sessions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."tournaments" ADD CONSTRAINT "tournaments_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "public"."organizations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."tournament_participants" ADD CONSTRAINT "tournament_participants_tournamentId_fkey" FOREIGN KEY ("tournamentId") REFERENCES "public"."tournaments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."tournament_participants" ADD CONSTRAINT "tournament_participants_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."tournament_rounds" ADD CONSTRAINT "tournament_rounds_tournamentId_fkey" FOREIGN KEY ("tournamentId") REFERENCES "public"."tournaments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."tournament_pairings" ADD CONSTRAINT "tournament_pairings_roundId_fkey" FOREIGN KEY ("roundId") REFERENCES "public"."tournament_rounds"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."tournament_pairings" ADD CONSTRAINT "tournament_pairings_whiteUserId_fkey" FOREIGN KEY ("whiteUserId") REFERENCES "public"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."tournament_pairings" ADD CONSTRAINT "tournament_pairings_blackUserId_fkey" FOREIGN KEY ("blackUserId") REFERENCES "public"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."user_achievements" ADD CONSTRAINT "user_achievements_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."user_achievements" ADD CONSTRAINT "user_achievements_achievementId_fkey" FOREIGN KEY ("achievementId") REFERENCES "public"."achievements"("id") ON DELETE CASCADE ON UPDATE CASCADE;
