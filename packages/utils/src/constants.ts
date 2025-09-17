// Chess Constants
export const CHESS_CONSTANTS = {
  BOARD_SIZE: 8,
  TOTAL_SQUARES: 64,
  STARTING_FEN: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
  PIECE_VALUES: {
    p: 1, // pawn
    n: 3, // knight
    b: 3, // bishop
    r: 5, // rook
    q: 9, // queen
    k: 0, // king (invaluable)
  },
  FILES: ["a", "b", "c", "d", "e", "f", "g", "h"] as const,
  RANKS: [1, 2, 3, 4, 5, 6, 7, 8] as const,
} as const;

// Application Constants
export const APP_CONSTANTS = {
  MAX_GAME_LENGTH: 500, // moves
  MAX_ANALYSIS_DEPTH: 20,
  DEFAULT_ANALYSIS_DEPTH: 15,
  MAX_FILE_UPLOAD_SIZE: 10 * 1024 * 1024, // 10MB
  SUPPORTED_FILE_TYPES: [".pgn", ".fen", ".txt"] as const,
  PAGINATION: {
    DEFAULT_PAGE_SIZE: 20,
    MAX_PAGE_SIZE: 100,
  },
} as const;

// UI Constants
export const UI_CONSTANTS = {
  ANIMATION_DURATION: {
    FAST: 150,
    NORMAL: 250,
    SLOW: 400,
  },
  BREAKPOINTS: {
    SM: 640,
    MD: 768,
    LG: 1024,
    XL: 1280,
    "2XL": 1536,
  },
  Z_INDEX: {
    DROPDOWN: 1000,
    MODAL: 1010,
    POPOVER: 1020,
    TOOLTIP: 1030,
    NOTIFICATION: 1040,
  },
} as const;

// Error Messages
export const ERROR_MESSAGES = {
  GENERIC: "Something went wrong. Please try again.",
  NETWORK: "Network error. Please check your connection.",
  UNAUTHORIZED: "You are not authorized to perform this action.",
  FORBIDDEN: "Access denied.",
  NOT_FOUND: "The requested resource was not found.",
  VALIDATION: "Please check your input and try again.",
  FILE_TOO_LARGE: `File size must be less than ${APP_CONSTANTS.MAX_FILE_UPLOAD_SIZE / (1024 * 1024)}MB`,
  INVALID_FILE_TYPE: `Supported file types: ${APP_CONSTANTS.SUPPORTED_FILE_TYPES.join(", ")}`,
} as const;

// Success Messages
export const SUCCESS_MESSAGES = {
  SAVED: "Changes saved successfully!",
  UPLOADED: "File uploaded successfully!",
  DELETED: "Deleted successfully!",
  CREATED: "Created successfully!",
  UPDATED: "Updated successfully!",
} as const;

// Rating Categories
export const RATING_CATEGORIES = {
  BEGINNER: { min: 0, max: 1199, label: "Beginner" },
  INTERMEDIATE: { min: 1200, max: 1599, label: "Intermediate" },
  ADVANCED: { min: 1600, max: 1999, label: "Advanced" },
  EXPERT: { min: 2000, max: 2399, label: "Expert" },
  MASTER: { min: 2400, max: Infinity, label: "Master" },
} as const;

// Subscription Tiers
export const SUBSCRIPTION_TIERS = {
  FREE: {
    name: "Free",
    price: 0,
    features: ["10 games/month analysis", "Basic puzzles", "Community access"],
  },
  STUDENT: {
    name: "Student",
    price: 4.99,
    features: ["Unlimited analysis", "Advanced puzzles", "Study groups"],
  },
  PREMIUM: {
    name: "Premium",
    price: 14.99,
    features: ["AI coach", "Voice features", "Opening explorer"],
  },
  PRO: {
    name: "Pro",
    price: 29.99,
    features: ["Master database", "Advanced analytics", "Tournament prep"],
  },
  COACH: {
    name: "Coach",
    price: 49.99,
    features: ["Student management", "Curriculum tools", "Class analytics"],
  },
} as const;