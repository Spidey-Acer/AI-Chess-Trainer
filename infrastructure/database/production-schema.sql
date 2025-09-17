-- ChessMind AI Production Database Schema
-- PostgreSQL 15+ with enterprise optimizations for chess application

-- ============================================================================
-- DATABASE CONFIGURATION AND EXTENSIONS
-- ============================================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_stat_statements";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";
CREATE EXTENSION IF NOT EXISTS "btree_gin";
CREATE EXTENSION IF NOT EXISTS "btree_gist";
CREATE EXTENSION IF NOT EXISTS "pg_partman";

-- Create custom schemas for organization
CREATE SCHEMA IF NOT EXISTS chess_engine;
CREATE SCHEMA IF NOT EXISTS analytics;
CREATE SCHEMA IF NOT EXISTS audit;

-- ============================================================================
-- CORE USER AND AUTHENTICATION TABLES
-- ============================================================================

-- Users table with comprehensive profile data
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,

    -- Profile information
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    display_name VARCHAR(100),
    avatar_url TEXT,
    bio TEXT,
    country_code CHAR(2),
    timezone VARCHAR(50) DEFAULT 'UTC',
    language_code CHAR(2) DEFAULT 'en',

    -- Chess profile
    elo_rating INTEGER DEFAULT 1200,
    fide_rating INTEGER,
    chess_com_username VARCHAR(50),
    lichess_username VARCHAR(50),
    preferred_time_control VARCHAR(20) DEFAULT 'rapid',

    -- Account status
    email_verified BOOLEAN DEFAULT FALSE,
    is_premium BOOLEAN DEFAULT FALSE,
    subscription_tier VARCHAR(20) DEFAULT 'free',
    subscription_expires_at TIMESTAMPTZ,

    -- Audit fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    last_login_at TIMESTAMPTZ,
    deleted_at TIMESTAMPTZ,

    -- Constraints
    CONSTRAINT valid_email CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'),
    CONSTRAINT valid_elo CHECK (elo_rating BETWEEN 0 AND 4000),
    CONSTRAINT valid_subscription CHECK (subscription_tier IN ('free', 'premium', 'enterprise'))
);

-- User sessions for authentication
CREATE TABLE user_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash VARCHAR(255) NOT NULL,
    refresh_token_hash VARCHAR(255),

    -- Session metadata
    ip_address INET,
    user_agent TEXT,
    device_type VARCHAR(50),
    location_country CHAR(2),
    location_city VARCHAR(100),

    -- Expiration
    expires_at TIMESTAMPTZ NOT NULL,
    last_accessed_at TIMESTAMPTZ DEFAULT NOW(),

    -- Audit
    created_at TIMESTAMPTZ DEFAULT NOW(),
    revoked_at TIMESTAMPTZ,

    CONSTRAINT session_not_expired CHECK (expires_at > created_at)
);

-- ============================================================================
-- CHESS GAME TABLES
-- ============================================================================

-- Chess games with comprehensive metadata
CREATE TABLE chess_games (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    -- Game participants
    white_player_id UUID REFERENCES users(id),
    black_player_id UUID REFERENCES users(id),
    white_rating INTEGER,
    black_rating INTEGER,

    -- Game metadata
    game_type VARCHAR(20) NOT NULL DEFAULT 'analysis', -- analysis, practice, tournament, puzzle
    time_control_initial INTEGER, -- seconds
    time_control_increment INTEGER, -- seconds
    variant VARCHAR(20) DEFAULT 'standard', -- standard, chess960, king_of_hill, etc.

    -- Game state
    current_fen TEXT NOT NULL DEFAULT 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    pgn TEXT,
    move_count INTEGER DEFAULT 0,
    status VARCHAR(20) DEFAULT 'active', -- active, completed, abandoned, analysis
    result VARCHAR(10), -- 1-0, 0-1, 1/2-1/2
    termination VARCHAR(50), -- checkmate, timeout, resignation, stalemate, etc.

    -- Timing
    started_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    last_move_at TIMESTAMPTZ DEFAULT NOW(),

    -- Analysis metadata
    engine_analysis JSONB,
    accuracy_white DECIMAL(5,2),
    accuracy_black DECIMAL(5,2),
    blunder_count_white INTEGER DEFAULT 0,
    blunder_count_black INTEGER DEFAULT 0,

    -- Audit
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),

    CONSTRAINT valid_result CHECK (result IN ('1-0', '0-1', '1/2-1/2', '*')),
    CONSTRAINT valid_status CHECK (status IN ('active', 'completed', 'abandoned', 'analysis')),
    CONSTRAINT valid_game_type CHECK (game_type IN ('analysis', 'practice', 'tournament', 'puzzle')),
    CONSTRAINT move_count_positive CHECK (move_count >= 0)
);

-- Partition chess_games by created month for performance
SELECT partman.create_parent(
    p_parent_table => 'public.chess_games',
    p_control => 'created_at',
    p_type => 'range',
    p_interval => 'monthly'
);

-- Individual chess moves with analysis
CREATE TABLE chess_moves (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    game_id UUID NOT NULL REFERENCES chess_games(id) ON DELETE CASCADE,

    -- Move data
    move_number INTEGER NOT NULL,
    color CHAR(1) NOT NULL CHECK (color IN ('w', 'b')),
    san_notation VARCHAR(10) NOT NULL, -- e4, Nf3, O-O, etc.
    uci_notation VARCHAR(5) NOT NULL, -- e2e4, g1f3, etc.

    -- Position data
    position_before TEXT NOT NULL, -- FEN before move
    position_after TEXT NOT NULL,  -- FEN after move

    -- Time tracking
    time_spent_ms INTEGER, -- milliseconds spent on move
    time_remaining_ms INTEGER, -- remaining time after move

    -- Engine analysis
    engine_evaluation DECIMAL(8,2), -- centipawn evaluation
    engine_depth INTEGER,
    engine_best_move VARCHAR(5),
    engine_pv TEXT[], -- principal variation

    -- Move classification
    move_quality VARCHAR(20), -- excellent, good, inaccuracy, mistake, blunder
    is_book_move BOOLEAN DEFAULT FALSE,
    is_theoretical BOOLEAN DEFAULT FALSE,
    novelty_move BOOLEAN DEFAULT FALSE,

    -- Annotations
    nag_codes INTEGER[], -- Numeric Annotation Glyphs
    comment TEXT,

    -- Audit
    created_at TIMESTAMPTZ DEFAULT NOW(),

    CONSTRAINT valid_move_number CHECK (move_number > 0),
    CONSTRAINT valid_move_quality CHECK (move_quality IN ('excellent', 'good', 'inaccuracy', 'mistake', 'blunder'))
);

-- ============================================================================
-- CHESS PUZZLES AND TRAINING
-- ============================================================================

-- Chess puzzles with metadata and solutions
CREATE TABLE chess_puzzles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    -- Puzzle metadata
    title VARCHAR(200),
    description TEXT,
    difficulty INTEGER NOT NULL CHECK (difficulty BETWEEN 1 AND 5),
    rating INTEGER CHECK (rating BETWEEN 800 AND 3000),
    themes TEXT[] DEFAULT '{}', -- tactics, endgame, opening, etc.
    source VARCHAR(100), -- lichess, chess.com, composed, etc.

    -- Position data
    initial_fen TEXT NOT NULL,
    solution_moves TEXT[] NOT NULL, -- Array of UCI moves
    continuation_moves TEXT[], -- Moves after solution

    -- Analysis
    evaluation DECIMAL(8,2),
    complexity_score DECIMAL(3,2),

    -- Statistics
    attempts_count INTEGER DEFAULT 0,
    success_count INTEGER DEFAULT 0,
    average_solve_time INTEGER, -- milliseconds

    -- Status
    is_published BOOLEAN DEFAULT FALSE,
    is_verified BOOLEAN DEFAULT FALSE,
    quality_score DECIMAL(3,2),

    -- Audit
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),

    CONSTRAINT solution_not_empty CHECK (array_length(solution_moves, 1) > 0)
);

-- User puzzle attempts and progress
CREATE TABLE puzzle_attempts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    puzzle_id UUID NOT NULL REFERENCES chess_puzzles(id) ON DELETE CASCADE,

    -- Attempt data
    user_moves TEXT[] NOT NULL,
    is_correct BOOLEAN NOT NULL,
    solve_time_ms INTEGER NOT NULL,
    hints_used INTEGER DEFAULT 0,

    -- Performance tracking
    rating_before INTEGER,
    rating_after INTEGER,
    rating_change INTEGER,

    -- Metadata
    attempted_at TIMESTAMPTZ DEFAULT NOW(),

    CONSTRAINT solve_time_positive CHECK (solve_time_ms > 0),
    CONSTRAINT hints_not_negative CHECK (hints_used >= 0)
);

-- ============================================================================
-- AI COACH AND ANALYSIS
-- ============================================================================

-- AI coach interactions and conversations
CREATE TABLE ai_coach_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

    -- Session metadata
    session_type VARCHAR(50) NOT NULL, -- analysis, lesson, practice, qa
    topic VARCHAR(100), -- opening, endgame, tactics, strategy
    user_level VARCHAR(20) NOT NULL, -- beginner, intermediate, advanced, expert
    language_code CHAR(2) DEFAULT 'en',

    -- Session state
    is_active BOOLEAN DEFAULT TRUE,
    message_count INTEGER DEFAULT 0,
    total_duration_ms INTEGER DEFAULT 0,

    -- Context
    chess_position TEXT, -- Current FEN if applicable
    game_id UUID REFERENCES chess_games(id),
    puzzle_id UUID REFERENCES chess_puzzles(id),

    -- Quality metrics
    user_satisfaction_rating INTEGER CHECK (user_satisfaction_rating BETWEEN 1 AND 5),
    coaching_effectiveness DECIMAL(3,2),

    -- Audit
    started_at TIMESTAMPTZ DEFAULT NOW(),
    ended_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Individual AI coach messages
CREATE TABLE ai_coach_messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID NOT NULL REFERENCES ai_coach_sessions(id) ON DELETE CASCADE,

    -- Message data
    sender VARCHAR(10) NOT NULL CHECK (sender IN ('user', 'ai')),
    content TEXT NOT NULL,
    message_type VARCHAR(30) DEFAULT 'text', -- text, move_suggestion, position_analysis

    -- Context and metadata
    chess_position TEXT, -- FEN if relevant
    suggested_moves TEXT[], -- Move suggestions if applicable
    analysis_data JSONB, -- Engine analysis or AI insights

    -- Processing metadata
    processing_time_ms INTEGER,
    model_version VARCHAR(50),
    confidence_score DECIMAL(3,2),

    -- Timing
    sent_at TIMESTAMPTZ DEFAULT NOW(),

    CONSTRAINT content_not_empty CHECK (LENGTH(content) > 0)
);

-- ============================================================================
-- OPENING BOOK AND THEORY
-- ============================================================================

-- Opening book positions and theory
CREATE TABLE opening_positions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    -- Position data
    fen TEXT NOT NULL UNIQUE,
    fen_hash VARCHAR(64) NOT NULL UNIQUE, -- MD5 hash for fast lookups
    move_count INTEGER NOT NULL,

    -- Opening classification
    eco_code CHAR(3), -- A00-E99
    opening_name VARCHAR(200),
    variation_name VARCHAR(200),
    sub_variation VARCHAR(200),

    -- Statistics from master games
    master_games_count INTEGER DEFAULT 0,
    white_wins INTEGER DEFAULT 0,
    black_wins INTEGER DEFAULT 0,
    draws INTEGER DEFAULT 0,
    average_rating INTEGER,

    -- Theoretical assessment
    theoretical_evaluation DECIMAL(4,2),
    main_line BOOLEAN DEFAULT FALSE,
    popularity_score DECIMAL(3,2),

    -- Metadata
    last_updated TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW(),

    CONSTRAINT valid_eco_code CHECK (eco_code ~ '^[A-E][0-9]{2}$'),
    CONSTRAINT move_count_positive CHECK (move_count >= 0)
);

-- Opening moves and continuations
CREATE TABLE opening_moves (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    position_id UUID NOT NULL REFERENCES opening_positions(id) ON DELETE CASCADE,

    -- Move data
    move_san VARCHAR(10) NOT NULL,
    move_uci VARCHAR(5) NOT NULL,
    resulting_position_id UUID REFERENCES opening_positions(id),

    -- Statistics
    frequency INTEGER DEFAULT 0, -- How often this move is played
    success_rate DECIMAL(5,2), -- Win+Draw rate for the side to move

    -- Annotations
    move_quality VARCHAR(20), -- excellent, good, questionable, dubious, poor
    annotations TEXT,
    is_main_line BOOLEAN DEFAULT FALSE,
    is_critical BOOLEAN DEFAULT FALSE,

    -- Metadata
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),

    CONSTRAINT frequency_not_negative CHECK (frequency >= 0),
    CONSTRAINT valid_success_rate CHECK (success_rate BETWEEN 0 AND 100)
);

-- ============================================================================
-- TOURNAMENTS AND COMPETITIONS
-- ============================================================================

-- Tournament definitions
CREATE TABLE tournaments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    -- Tournament metadata
    name VARCHAR(200) NOT NULL,
    description TEXT,
    tournament_type VARCHAR(30) NOT NULL, -- swiss, round_robin, knockout, arena
    variant VARCHAR(20) DEFAULT 'standard',

    -- Timing
    time_control_initial INTEGER NOT NULL,
    time_control_increment INTEGER DEFAULT 0,

    -- Tournament settings
    max_participants INTEGER,
    entry_fee INTEGER DEFAULT 0, -- in cents
    prize_pool INTEGER DEFAULT 0, -- in cents
    min_rating INTEGER,
    max_rating INTEGER,

    -- Status and scheduling
    status VARCHAR(20) DEFAULT 'planned', -- planned, registration, active, completed, cancelled
    registration_opens_at TIMESTAMPTZ,
    registration_closes_at TIMESTAMPTZ,
    starts_at TIMESTAMPTZ NOT NULL,
    ends_at TIMESTAMPTZ,

    -- Results
    winner_id UUID REFERENCES users(id),
    total_rounds INTEGER,
    current_round INTEGER DEFAULT 0,

    -- Metadata
    created_by UUID NOT NULL REFERENCES users(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),

    CONSTRAINT valid_tournament_type CHECK (tournament_type IN ('swiss', 'round_robin', 'knockout', 'arena')),
    CONSTRAINT valid_status CHECK (status IN ('planned', 'registration', 'active', 'completed', 'cancelled')),
    CONSTRAINT positive_time_control CHECK (time_control_initial > 0),
    CONSTRAINT valid_participant_limit CHECK (max_participants IS NULL OR max_participants > 0)
);

-- Tournament participants
CREATE TABLE tournament_participants (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tournament_id UUID NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

    -- Registration
    registered_at TIMESTAMPTZ DEFAULT NOW(),
    starting_rating INTEGER,
    seed_number INTEGER,

    -- Performance
    points DECIMAL(3,1) DEFAULT 0,
    games_played INTEGER DEFAULT 0,
    wins INTEGER DEFAULT 0,
    draws INTEGER DEFAULT 0,
    losses INTEGER DEFAULT 0,

    -- Final results
    final_position INTEGER,
    rating_change INTEGER,
    prize_amount INTEGER DEFAULT 0, -- in cents

    -- Status
    is_active BOOLEAN DEFAULT TRUE,
    withdrew_at TIMESTAMPTZ,

    UNIQUE(tournament_id, user_id),
    CONSTRAINT points_not_negative CHECK (points >= 0),
    CONSTRAINT games_consistency CHECK (games_played = wins + draws + losses)
);

-- ============================================================================
-- ANALYTICS AND METRICS
-- ============================================================================

-- User activity tracking
CREATE TABLE analytics.user_activities (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,

    -- Activity data
    activity_type VARCHAR(50) NOT NULL, -- login, game_start, puzzle_solve, lesson_complete
    activity_data JSONB,

    -- Context
    session_id VARCHAR(255),
    ip_address INET,
    user_agent TEXT,
    device_type VARCHAR(30),

    -- Timing
    occurred_at TIMESTAMPTZ DEFAULT NOW(),
    duration_ms INTEGER,

    -- Geolocation
    country_code CHAR(2),
    region VARCHAR(100),
    city VARCHAR(100)
);

-- Partition user activities by month
SELECT partman.create_parent(
    p_parent_table => 'analytics.user_activities',
    p_control => 'occurred_at',
    p_type => 'range',
    p_interval => 'monthly'
);

-- Chess performance analytics
CREATE TABLE analytics.chess_performance (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

    -- Time period
    date_recorded DATE NOT NULL,
    period_type VARCHAR(20) NOT NULL, -- daily, weekly, monthly

    -- Game statistics
    games_played INTEGER DEFAULT 0,
    games_won INTEGER DEFAULT 0,
    games_drawn INTEGER DEFAULT 0,
    games_lost INTEGER DEFAULT 0,

    -- Performance metrics
    average_accuracy DECIMAL(5,2),
    blunder_rate DECIMAL(5,2),
    average_move_time_ms INTEGER,
    opening_repertoire_size INTEGER,

    -- Rating progression
    rating_start INTEGER,
    rating_end INTEGER,
    rating_change INTEGER,
    peak_rating INTEGER,

    -- Activity metrics
    time_played_ms INTEGER DEFAULT 0,
    puzzles_solved INTEGER DEFAULT 0,
    lessons_completed INTEGER DEFAULT 0,

    UNIQUE(user_id, date_recorded, period_type),
    CONSTRAINT valid_period_type CHECK (period_type IN ('daily', 'weekly', 'monthly'))
);

-- ============================================================================
-- AUDIT AND COMPLIANCE
-- ============================================================================

-- Comprehensive audit log
CREATE TABLE audit.audit_log (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    -- Who and what
    user_id UUID REFERENCES users(id),
    action VARCHAR(100) NOT NULL,
    resource_type VARCHAR(50) NOT NULL,
    resource_id UUID,

    -- Details
    old_values JSONB,
    new_values JSONB,
    additional_data JSONB,

    -- Context
    ip_address INET,
    user_agent TEXT,
    session_id VARCHAR(255),

    -- Timing
    occurred_at TIMESTAMPTZ DEFAULT NOW(),

    -- Compliance
    gdpr_relevant BOOLEAN DEFAULT FALSE,
    retention_until TIMESTAMPTZ
);

-- Partition audit log by month
SELECT partman.create_parent(
    p_parent_table => 'audit.audit_log',
    p_control => 'occurred_at',
    p_type => 'range',
    p_interval => 'monthly'
);

-- ============================================================================
-- INDEXES FOR PERFORMANCE
-- ============================================================================

-- Users table indexes
CREATE INDEX CONCURRENTLY idx_users_email ON users(email);
CREATE INDEX CONCURRENTLY idx_users_username ON users(username);
CREATE INDEX CONCURRENTLY idx_users_elo_rating ON users(elo_rating);
CREATE INDEX CONCURRENTLY idx_users_subscription_tier ON users(subscription_tier);
CREATE INDEX CONCURRENTLY idx_users_created_at ON users(created_at);
CREATE INDEX CONCURRENTLY idx_users_last_login ON users(last_login_at);

-- Chess games indexes
CREATE INDEX CONCURRENTLY idx_chess_games_players ON chess_games(white_player_id, black_player_id);
CREATE INDEX CONCURRENTLY idx_chess_games_white_player ON chess_games(white_player_id);
CREATE INDEX CONCURRENTLY idx_chess_games_black_player ON chess_games(black_player_id);
CREATE INDEX CONCURRENTLY idx_chess_games_status ON chess_games(status);
CREATE INDEX CONCURRENTLY idx_chess_games_game_type ON chess_games(game_type);
CREATE INDEX CONCURRENTLY idx_chess_games_created_at ON chess_games(created_at);
CREATE INDEX CONCURRENTLY idx_chess_games_completed_at ON chess_games(completed_at);

-- Chess moves indexes
CREATE INDEX CONCURRENTLY idx_chess_moves_game_id ON chess_moves(game_id);
CREATE INDEX CONCURRENTLY idx_chess_moves_game_move ON chess_moves(game_id, move_number);
CREATE INDEX CONCURRENTLY idx_chess_moves_position_before ON chess_moves USING hash(position_before);

-- Chess puzzles indexes
CREATE INDEX CONCURRENTLY idx_chess_puzzles_difficulty ON chess_puzzles(difficulty);
CREATE INDEX CONCURRENTLY idx_chess_puzzles_rating ON chess_puzzles(rating);
CREATE INDEX CONCURRENTLY idx_chess_puzzles_themes ON chess_puzzles USING gin(themes);
CREATE INDEX CONCURRENTLY idx_chess_puzzles_published ON chess_puzzles(is_published);

-- Puzzle attempts indexes
CREATE INDEX CONCURRENTLY idx_puzzle_attempts_user ON puzzle_attempts(user_id);
CREATE INDEX CONCURRENTLY idx_puzzle_attempts_puzzle ON puzzle_attempts(puzzle_id);
CREATE INDEX CONCURRENTLY idx_puzzle_attempts_user_puzzle ON puzzle_attempts(user_id, puzzle_id);
CREATE INDEX CONCURRENTLY idx_puzzle_attempts_attempted_at ON puzzle_attempts(attempted_at);

-- Opening positions indexes
CREATE INDEX CONCURRENTLY idx_opening_positions_fen_hash ON opening_positions(fen_hash);
CREATE INDEX CONCURRENTLY idx_opening_positions_eco ON opening_positions(eco_code);
CREATE INDEX CONCURRENTLY idx_opening_positions_move_count ON opening_positions(move_count);
CREATE INDEX CONCURRENTLY idx_opening_positions_popularity ON opening_positions(popularity_score);

-- AI coach sessions indexes
CREATE INDEX CONCURRENTLY idx_ai_coach_sessions_user ON ai_coach_sessions(user_id);
CREATE INDEX CONCURRENTLY idx_ai_coach_sessions_active ON ai_coach_sessions(is_active);
CREATE INDEX CONCURRENTLY idx_ai_coach_sessions_started_at ON ai_coach_sessions(started_at);

-- Analytics indexes
CREATE INDEX CONCURRENTLY idx_user_activities_user_id ON analytics.user_activities(user_id);
CREATE INDEX CONCURRENTLY idx_user_activities_type ON analytics.user_activities(activity_type);
CREATE INDEX CONCURRENTLY idx_user_activities_occurred_at ON analytics.user_activities(occurred_at);

CREATE INDEX CONCURRENTLY idx_chess_performance_user_date ON analytics.chess_performance(user_id, date_recorded);
CREATE INDEX CONCURRENTLY idx_chess_performance_period ON analytics.chess_performance(period_type, date_recorded);

-- Audit indexes
CREATE INDEX CONCURRENTLY idx_audit_log_user_id ON audit.audit_log(user_id);
CREATE INDEX CONCURRENTLY idx_audit_log_action ON audit.audit_log(action);
CREATE INDEX CONCURRENTLY idx_audit_log_resource ON audit.audit_log(resource_type, resource_id);
CREATE INDEX CONCURRENTLY idx_audit_log_occurred_at ON audit.audit_log(occurred_at);

-- ============================================================================
-- TRIGGERS AND FUNCTIONS
-- ============================================================================

-- Update timestamp trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply updated_at triggers to relevant tables
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_chess_games_updated_at BEFORE UPDATE ON chess_games FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_chess_puzzles_updated_at BEFORE UPDATE ON chess_puzzles FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_ai_coach_sessions_updated_at BEFORE UPDATE ON ai_coach_sessions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_tournaments_updated_at BEFORE UPDATE ON tournaments FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Audit trigger function
CREATE OR REPLACE FUNCTION audit_trigger_function()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        INSERT INTO audit.audit_log (action, resource_type, resource_id, new_values)
        VALUES (TG_OP, TG_TABLE_NAME, NEW.id, to_jsonb(NEW));
        RETURN NEW;
    ELSIF TG_OP = 'UPDATE' THEN
        INSERT INTO audit.audit_log (action, resource_type, resource_id, old_values, new_values)
        VALUES (TG_OP, TG_TABLE_NAME, NEW.id, to_jsonb(OLD), to_jsonb(NEW));
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        INSERT INTO audit.audit_log (action, resource_type, resource_id, old_values)
        VALUES (TG_OP, TG_TABLE_NAME, OLD.id, to_jsonb(OLD));
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Apply audit triggers to sensitive tables
CREATE TRIGGER audit_users_trigger AFTER INSERT OR UPDATE OR DELETE ON users FOR EACH ROW EXECUTE FUNCTION audit_trigger_function();
CREATE TRIGGER audit_chess_games_trigger AFTER INSERT OR UPDATE OR DELETE ON chess_games FOR EACH ROW EXECUTE FUNCTION audit_trigger_function();
CREATE TRIGGER audit_tournaments_trigger AFTER INSERT OR UPDATE OR DELETE ON tournaments FOR EACH ROW EXECUTE FUNCTION audit_trigger_function();

-- ============================================================================
-- DATABASE OPTIMIZATION SETTINGS
-- ============================================================================

-- Optimize for chess workload patterns
ALTER DATABASE chessmind_ai SET random_page_cost = 1.1;
ALTER DATABASE chessmind_ai SET effective_cache_size = '4GB';
ALTER DATABASE chessmind_ai SET shared_buffers = '1GB';
ALTER DATABASE chessmind_ai SET work_mem = '256MB';
ALTER DATABASE chessmind_ai SET maintenance_work_mem = '512MB';
ALTER DATABASE chessmind_ai SET wal_buffers = '64MB';
ALTER DATABASE chessmind_ai SET checkpoint_completion_target = 0.8;
ALTER DATABASE chessmind_ai SET max_wal_size = '4GB';
ALTER DATABASE chessmind_ai SET min_wal_size = '1GB';

-- Enable query plan optimization for chess queries
ALTER DATABASE chessmind_ai SET enable_seqscan = off; -- Prefer index scans for chess position lookups
ALTER DATABASE chessmind_ai SET enable_hashjoin = on;
ALTER DATABASE chessmind_ai SET enable_mergejoin = on;

-- Set up automatic statistics collection
ALTER DATABASE chessmind_ai SET default_statistics_target = 100;

-- Configure connection pooling optimization
ALTER DATABASE chessmind_ai SET max_connections = 200;
ALTER DATABASE chessmind_ai SET shared_preload_libraries = 'pg_stat_statements,pg_hint_plan';

-- ============================================================================
-- COMMENTS FOR DOCUMENTATION
-- ============================================================================

COMMENT ON DATABASE chessmind_ai IS 'ChessMind AI - Enterprise Chess Training Platform Production Database';

COMMENT ON TABLE users IS 'User accounts with chess profiles and subscription information';
COMMENT ON TABLE chess_games IS 'Chess games with complete metadata and analysis data';
COMMENT ON TABLE chess_moves IS 'Individual moves within chess games with engine analysis';
COMMENT ON TABLE chess_puzzles IS 'Chess puzzles and tactical training problems';
COMMENT ON TABLE puzzle_attempts IS 'User attempts at solving chess puzzles';
COMMENT ON TABLE ai_coach_sessions IS 'AI coaching sessions and conversations';
COMMENT ON TABLE opening_positions IS 'Chess opening book positions and theory';
COMMENT ON TABLE tournaments IS 'Tournament definitions and management';

COMMENT ON SCHEMA analytics IS 'Analytics and performance tracking data';
COMMENT ON SCHEMA audit IS 'Audit logs and compliance tracking';
COMMENT ON SCHEMA chess_engine IS 'Chess engine specific functions and data';