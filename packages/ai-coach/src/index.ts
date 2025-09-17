// Core AI Coach exports
export { ClaudeClient as ClaudeChessCoach, type UserContext } from "./claude/claude-client";

// Prompt engineering
export {
  ChessPromptEngine,
  type PromptContext,
  type PromptOptions
} from "./prompts/prompt-templates";

// Caching
export {
  RedisCache,
  ChessCache,
  type CacheConfig,
  type CacheEntry,
  type CacheStats
} from "./cache/redis-cache";

// Token management and optimization
export {
  TokenManager,
  tokenManager,
  type TokenUsage,
  type TokenLimits,
  type TokenBudget,
  type OptimizationSettings
} from "./optimization/token-manager";

// Fallback system
export {
  FallbackSystem,
  LocalFallbackProvider,
  CachedFallbackProvider,
  TemplateBasedFallbackProvider,
  CircuitBreaker,
  defaultFallbackConfig,
  type FallbackProvider,
  type FallbackConfig,
  type FallbackStats
} from "./fallback/fallback-system";

// Conversation management
export {
  ConversationManager,
  type ConversationMessage,
  type ConversationTurn,
  type ConversationSession,
  type ConversationHistory
} from "./conversation/conversation-manager";

// Adaptive explanations
export {
  AdaptiveExplanationEngine,
  type AdaptationMetrics,
  type LearningProfile,
  type AdaptationRule,
  type ExplanationStrategy
} from "./adaptive/adaptive-explanations";

// Voice coaching
export {
  VoiceCoach,
  defaultVoiceConfig,
  type VoiceConfig,
  type SpeechRecognitionResult,
  type VoiceCommand,
  type VoiceResponse
} from "./voice/voice-coach";

// Chess voice commands
export {
  ChessVoiceCommands,
  type ChessVoiceContext,
  type ChessNotationParser
} from "./voice/chess-voice-commands";

// Whisper integration
export {
  WhisperIntegration,
  ChessWhisperIntegration,
  defaultWhisperConfig,
  defaultWhisperFallbackConfig,
  type WhisperConfig,
  type WhisperFallbackConfig,
  type TranscriptionResult,
  type AudioChunk
} from "./voice/whisper-integration";

// Re-export chess engine types for convenience
export type { ChessMove, ChessGame, ChessPosition } from "@chessmind/chess-engine";