// Authentication functionality
export * from "./src/config";
export * from "./src/middleware";
export * from "./src/hooks";
export * from "./src/rbac";
export * from "./src/multi-tenant";
export * from "./src/gdpr";

// Re-export Clerk components for convenience
export {
  ClerkProvider,
  SignIn,
  SignUp,
  UserButton,
  useUser,
  useAuth,
  useOrganization,
} from "@clerk/nextjs";