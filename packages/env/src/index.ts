import { z } from "zod";

// Environment validation schemas
const baseEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),

  // Database
  DATABASE_URL: z.string().url("Invalid database URL"),
  DATABASE_URL_TEST: z.string().url("Invalid test database URL").optional(),

  // Redis
  REDIS_URL: z.string().url("Invalid Redis URL"),

  // Authentication
  NEXTAUTH_SECRET: z.string().min(32, "NextAuth secret must be at least 32 characters"),
  NEXTAUTH_URL: z.string().url("Invalid NextAuth URL"),

  // AI Services
  ANTHROPIC_API_KEY: z.string().min(1, "Anthropic API key is required"),
  OPENAI_API_KEY: z.string().min(1, "OpenAI API key is required").optional(),

  // Email
  RESEND_API_KEY: z.string().min(1, "Resend API key is required").optional(),
  FROM_EMAIL: z.string().email("Invalid from email address").optional(),

  // App Configuration
  NEXT_PUBLIC_APP_URL: z.string().url("Invalid app URL"),
  NEXT_PUBLIC_API_URL: z.string().url("Invalid API URL").optional(),
});

const developmentEnvSchema = baseEnvSchema.extend({
  // Development-specific variables
  NEXT_PUBLIC_POSTHOG_KEY: z.string().optional(),
  SENTRY_DSN: z.string().url().optional(),
});

const productionEnvSchema = baseEnvSchema.extend({
  // Production-specific requirements
  STRIPE_PUBLISHABLE_KEY: z.string().min(1, "Stripe publishable key is required in production"),
  STRIPE_SECRET_KEY: z.string().min(1, "Stripe secret key is required in production"),
  STRIPE_WEBHOOK_SECRET: z.string().min(1, "Stripe webhook secret is required in production"),

  // Stripe Price IDs
  STRIPE_STUDENT_PRICE_ID: z.string().min(1, "Student price ID is required"),
  STRIPE_PREMIUM_PRICE_ID: z.string().min(1, "Premium price ID is required"),
  STRIPE_PRO_PRICE_ID: z.string().min(1, "Pro price ID is required"),
  STRIPE_COACH_PRICE_ID: z.string().min(1, "Coach price ID is required"),

  // Analytics & Monitoring (required in production)
  NEXT_PUBLIC_POSTHOG_KEY: z.string().min(1, "PostHog key is required in production"),
  SENTRY_DSN: z.string().url("Invalid Sentry DSN"),

  // Email (required in production)
  RESEND_API_KEY: z.string().min(1, "Resend API key is required in production"),
  FROM_EMAIL: z.string().email("Invalid from email address"),
});

const testEnvSchema = baseEnvSchema.extend({
  NODE_ENV: z.literal("test"),
  DATABASE_URL_TEST: z.string().url("Test database URL is required in test environment"),
}).omit({
  // These are not required in test environment
  ANTHROPIC_API_KEY: true,
  NEXTAUTH_SECRET: true,
});

// Client-side environment variables (only NEXT_PUBLIC_ prefixed)
const clientEnvSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.string().url(),
  NEXT_PUBLIC_API_URL: z.string().url().optional(),
  NEXT_PUBLIC_POSTHOG_KEY: z.string().optional(),
  NEXT_PUBLIC_POSTHOG_HOST: z.string().url().optional(),
  NEXT_PUBLIC_STOCKFISH_WASM_PATH: z.string().default("/stockfish/"),
});

// Validate environment variables based on NODE_ENV
export function validateEnv() {
  const nodeEnv = process.env.NODE_ENV || "development";

  let schema;
  switch (nodeEnv) {
    case "production":
      schema = productionEnvSchema;
      break;
    case "test":
      schema = testEnvSchema;
      break;
    default:
      schema = developmentEnvSchema;
  }

  try {
    return schema.parse(process.env);
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errorMessages = error.errors.map(
        (err) => `${err.path.join(".")}: ${err.message}`
      );
      throw new Error(
        `Environment validation failed:\n${errorMessages.join("\n")}`
      );
    }
    throw error;
  }
}

// Validate client-side environment variables
export function validateClientEnv() {
  try {
    return clientEnvSchema.parse({
      NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
      NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
      NEXT_PUBLIC_POSTHOG_KEY: process.env.NEXT_PUBLIC_POSTHOG_KEY,
      NEXT_PUBLIC_POSTHOG_HOST: process.env.NEXT_PUBLIC_POSTHOG_HOST,
      NEXT_PUBLIC_STOCKFISH_WASM_PATH: process.env.NEXT_PUBLIC_STOCKFISH_WASM_PATH,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errorMessages = error.errors.map(
        (err) => `${err.path.join(".")}: ${err.message}`
      );
      throw new Error(
        `Client environment validation failed:\n${errorMessages.join("\n")}`
      );
    }
    throw error;
  }
}

// Type exports
export type Env = z.infer<typeof baseEnvSchema>;
export type ClientEnv = z.infer<typeof clientEnvSchema>;

// Export schemas for custom validation
export {
  baseEnvSchema,
  developmentEnvSchema,
  productionEnvSchema,
  testEnvSchema,
  clientEnvSchema,
};