import { CHESS_CONSTANTS, RATING_CATEGORIES } from "./constants";

// Chess Types
export type ChessPiece = "p" | "n" | "b" | "r" | "q" | "k";
export type ChessColor = "w" | "b";
export type ChessSquare = `${(typeof CHESS_CONSTANTS.FILES)[number]}${(typeof CHESS_CONSTANTS.RANKS)[number]}`;
export type ChessFile = (typeof CHESS_CONSTANTS.FILES)[number];
export type ChessRank = (typeof CHESS_CONSTANTS.RANKS)[number];

export interface ChessPosition {
  fen: string;
  pgn?: string;
  moveNumber: number;
  sideToMove: ChessColor;
  evaluation?: number;
  bestMove?: string;
  analysis?: string;
}

export interface ChessMove {
  from: ChessSquare;
  to: ChessSquare;
  piece: ChessPiece;
  captured?: ChessPiece;
  promotion?: ChessPiece;
  castle?: "short" | "long";
  enPassant?: boolean;
  check?: boolean;
  checkmate?: boolean;
  stalemate?: boolean;
  san: string; // Standard Algebraic Notation
  uci: string; // Universal Chess Interface
  fen: string; // FEN after the move
}

export interface ChessGame {
  id: string;
  pgn: string;
  startFen?: string;
  white: {
    name: string;
    rating?: number;
    userId?: string;
  };
  black: {
    name: string;
    rating?: number;
    userId?: string;
  };
  result: "1-0" | "0-1" | "1/2-1/2" | "*";
  date: Date;
  event?: string;
  site?: string;
  round?: string;
  timeControl?: string;
  moves: ChessMove[];
  analysis?: {
    accuracy: { white: number; black: number };
    mistakes: ChessMove[];
    blunders: ChessMove[];
    brilliant: ChessMove[];
    inaccuracies: ChessMove[];
  };
}

// User Types
export type UserRole = "student" | "teacher" | "admin" | "super_admin";
export type SubscriptionTier = "free" | "student" | "premium" | "pro" | "coach";
export type RatingCategory = keyof typeof RATING_CATEGORIES;

export interface User {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  role: UserRole;
  subscription: SubscriptionTier;
  rating?: number;
  ratingCategory?: RatingCategory;
  organizationId?: string;
  preferences: UserPreferences;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserPreferences {
  theme: "light" | "dark" | "system";
  boardTheme: string;
  pieceSet: string;
  showCoordinates: boolean;
  autoQueen: boolean;
  soundEnabled: boolean;
  voiceCoach: boolean;
  analysisDepth: number;
  language: string;
  timezone: string;
}

// Organization Types
export interface Organization {
  id: string;
  name: string;
  type: "school" | "club" | "enterprise";
  domain?: string;
  logoUrl?: string;
  settings: OrganizationSettings;
  subscription: {
    tier: SubscriptionTier;
    seats: number;
    usedSeats: number;
    expiresAt?: Date;
  };
  createdAt: Date;
  updatedAt: Date;
}

export interface OrganizationSettings {
  allowSelfRegistration: boolean;
  requireEmailVerification: boolean;
  defaultRole: UserRole;
  features: {
    tournaments: boolean;
    analytics: boolean;
    customBranding: boolean;
    sso: boolean;
  };
}

// API Types
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
  meta?: {
    pagination?: {
      page: number;
      pageSize: number;
      total: number;
      totalPages: number;
    };
  };
}

export interface PaginationParams {
  page?: number;
  pageSize?: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  search?: string;
}

// Training Types
export interface TrainingSession {
  id: string;
  userId: string;
  type: "puzzles" | "analysis" | "openings" | "endgames";
  difficulty: "beginner" | "intermediate" | "advanced" | "expert";
  duration: number; // milliseconds
  score: number;
  accuracy: number;
  completed: boolean;
  startedAt: Date;
  completedAt?: Date;
}

export interface ChessPuzzle {
  id: string;
  fen: string;
  moves: string[]; // sequence of correct moves
  rating: number;
  themes: string[];
  popularity: number;
  solution: string;
  description?: string;
}

// Utility Types
export type Optional<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;
export type RequireFields<T, K extends keyof T> = T & Required<Pick<T, K>>;
export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

// Event Types for Analytics
export interface AnalyticsEvent {
  event: string;
  userId?: string;
  properties?: Record<string, unknown>;
  timestamp: Date;
}