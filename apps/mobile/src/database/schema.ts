import { appSchema, tableSchema } from '@nozbe/watermelondb';

export const schema = appSchema({
  version: 1,
  tables: [
    tableSchema({
      name: 'users',
      columns: [
        { name: 'remote_id', type: 'string' },
        { name: 'email', type: 'string' },
        { name: 'username', type: 'string', isOptional: true },
        { name: 'first_name', type: 'string', isOptional: true },
        { name: 'last_name', type: 'string', isOptional: true },
        { name: 'rating', type: 'number' },
        { name: 'subscription_tier', type: 'string' },
        { name: 'profile_image_url', type: 'string', isOptional: true },
        { name: 'preferences', type: 'string' }, // JSON stringified
        { name: 'last_sync_at', type: 'number' },
        { name: 'created_at', type: 'number' },
        { name: 'updated_at', type: 'number' },
      ],
    }),

    tableSchema({
      name: 'games',
      columns: [
        { name: 'remote_id', type: 'string', isOptional: true },
        { name: 'pgn', type: 'string' },
        { name: 'fen', type: 'string' },
        { name: 'white_player', type: 'string' },
        { name: 'black_player', type: 'string' },
        { name: 'result', type: 'string' },
        { name: 'opening', type: 'string', isOptional: true },
        { name: 'opening_eco', type: 'string', isOptional: true },
        { name: 'time_control', type: 'string', isOptional: true },
        { name: 'user_color', type: 'string' }, // 'white' or 'black'
        { name: 'is_analyzed', type: 'boolean' },
        { name: 'analysis_data', type: 'string', isOptional: true }, // JSON
        { name: 'accuracy_white', type: 'number', isOptional: true },
        { name: 'accuracy_black', type: 'number', isOptional: true },
        { name: 'played_at', type: 'number' },
        { name: 'is_synced', type: 'boolean' },
        { name: 'created_at', type: 'number' },
        { name: 'updated_at', type: 'number' },
      ],
    }),

    tableSchema({
      name: 'puzzles',
      columns: [
        { name: 'remote_id', type: 'string' },
        { name: 'fen', type: 'string' },
        { name: 'moves', type: 'string' }, // JSON array
        { name: 'theme', type: 'string' },
        { name: 'difficulty', type: 'number' },
        { name: 'description', type: 'string', isOptional: true },
        { name: 'is_solved', type: 'boolean' },
        { name: 'attempts', type: 'number' },
        { name: 'best_time', type: 'number', isOptional: true },
        { name: 'last_attempt_at', type: 'number', isOptional: true },
        { name: 'created_at', type: 'number' },
        { name: 'updated_at', type: 'number' },
      ],
    }),

    tableSchema({
      name: 'training_sessions',
      columns: [
        { name: 'remote_id', type: 'string', isOptional: true },
        { name: 'type', type: 'string' }, // 'tactics', 'endgames', 'openings', etc.
        { name: 'duration', type: 'number' }, // milliseconds
        { name: 'exercises_completed', type: 'number' },
        { name: 'correct_answers', type: 'number' },
        { name: 'accuracy', type: 'number' },
        { name: 'focus_areas', type: 'string' }, // JSON array
        { name: 'performance_data', type: 'string' }, // JSON
        { name: 'is_synced', type: 'boolean' },
        { name: 'started_at', type: 'number' },
        { name: 'completed_at', type: 'number' },
      ],
    }),

    tableSchema({
      name: 'cached_analyses',
      columns: [
        { name: 'position_hash', type: 'string' }, // Hash of FEN
        { name: 'fen', type: 'string' },
        { name: 'depth', type: 'number' },
        { name: 'evaluation', type: 'number' },
        { name: 'best_move', type: 'string' },
        { name: 'principal_variation', type: 'string' }, // JSON array
        { name: 'analysis_time', type: 'number' },
        { name: 'engine_version', type: 'string' },
        { name: 'created_at', type: 'number' },
        { name: 'expires_at', type: 'number' },
      ],
    }),

    tableSchema({
      name: 'ai_coach_conversations',
      columns: [
        { name: 'remote_id', type: 'string', isOptional: true },
        { name: 'game_id', type: 'string', isOptional: true },
        { name: 'position_fen', type: 'string', isOptional: true },
        { name: 'user_message', type: 'string' },
        { name: 'coach_response', type: 'string' },
        { name: 'context', type: 'string' }, // JSON with context data
        { name: 'response_time', type: 'number' },
        { name: 'is_cached', type: 'boolean' },
        { name: 'created_at', type: 'number' },
      ],
    }),

    tableSchema({
      name: 'sync_queue',
      columns: [
        { name: 'entity_type', type: 'string' }, // 'game', 'training_session', etc.
        { name: 'entity_id', type: 'string' },
        { name: 'operation', type: 'string' }, // 'create', 'update', 'delete'
        { name: 'data', type: 'string' }, // JSON data to sync
        { name: 'retry_count', type: 'number' },
        { name: 'last_attempt_at', type: 'number', isOptional: true },
        { name: 'error_message', type: 'string', isOptional: true },
        { name: 'created_at', type: 'number' },
      ],
    }),

    tableSchema({
      name: 'offline_actions',
      columns: [
        { name: 'action_type', type: 'string' },
        { name: 'payload', type: 'string' }, // JSON
        { name: 'status', type: 'string' }, // 'pending', 'processing', 'completed', 'failed'
        { name: 'retry_count', type: 'number' },
        { name: 'error_message', type: 'string', isOptional: true },
        { name: 'created_at', type: 'number' },
        { name: 'executed_at', type: 'number', isOptional: true },
      ],
    }),
  ],
});