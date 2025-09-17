import { z } from "zod";

// Common validation schemas
export const emailSchema = z.string().email("Invalid email address");
export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
  .regex(/[a-z]/, "Password must contain at least one lowercase letter")
  .regex(/[0-9]/, "Password must contain at least one number")
  .regex(/[^A-Za-z0-9]/, "Password must contain at least one special character");

export const nameSchema = z.string().min(2, "Name must be at least 2 characters");
export const usernameSchema = z
  .string()
  .min(3, "Username must be at least 3 characters")
  .max(20, "Username must be at most 20 characters")
  .regex(/^[a-zA-Z0-9_]+$/, "Username can only contain letters, numbers, and underscores");

// Chess-specific validation
export const fenSchema = z
  .string()
  .regex(
    /^[rnbqkpRNBQKP1-8\/]{1,} [wb] [KQkq-]{1,4} [a-h1-8-]{1,2} \d+ \d+$/,
    "Invalid FEN format"
  );

export const pgnSchema = z.string().min(1, "PGN cannot be empty");

export const chessRatingSchema = z
  .number()
  .int("Rating must be a whole number")
  .min(100, "Rating must be at least 100")
  .max(3500, "Rating cannot exceed 3500");

// File validation
export const fileSchema = z.object({
  name: z.string(),
  size: z.number().max(10 * 1024 * 1024, "File size must be less than 10MB"),
  type: z.string().refine(
    (type) => [
      "application/x-chess-pgn",
      "text/plain",
      "application/octet-stream"
    ].includes(type),
    "Invalid file type"
  ),
});

// Utility functions
export function isValidEmail(email: string): boolean {
  return emailSchema.safeParse(email).success;
}

export function isValidPassword(password: string): boolean {
  return passwordSchema.safeParse(password).success;
}

export function isValidFEN(fen: string): boolean {
  return fenSchema.safeParse(fen).success;
}

export function isValidRating(rating: number): boolean {
  return chessRatingSchema.safeParse(rating).success;
}

// Extract validation errors
export function getValidationErrors(error: z.ZodError): Record<string, string> {
  const errors: Record<string, string> = {};
  
  error.errors.forEach((err) => {
    const path = err.path.join(".");
    errors[path] = err.message;
  });
  
  return errors;
}