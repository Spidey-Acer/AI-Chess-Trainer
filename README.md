# ChessMind AI - Professional Chess Training Platform

<div align="center">
  <img src="logo.png" alt="ChessMind AI Logo" width="200"/>
  
  [![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
  [![TypeScript](https://img.shields.io/badge/TypeScript-5.3-blue)](https://www.typescriptlang.org/)
  [![Next.js](https://img.shields.io/badge/Next.js-14.2-black)](https://nextjs.org/)
  [![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-blue)](https://www.postgresql.org/)
  
  **AI-Powered Chess Training Platform with Natural Language Understanding**
  
  [Live Demo](https://chessmind.ai) | [Documentation](docs/README.md) | [API Reference](docs/api/README.md)
</div>

## 🎯 Overview

ChessMind AI is a next-generation chess training platform that leverages advanced AI to provide personalized, voice-enabled coaching with natural language explanations. Unlike traditional chess engines that only show moves, we explain the "why" behind every decision.

### Key Features
- 🧠 **Natural Language Analysis** - Understand chess concepts in plain English
- 🎙️ **Voice-Enabled Coaching** - Interactive AI coach that listens and responds
- 📊 **Psychological Insights** - Tilt detection and mental game improvement
- 🎯 **Personalized Training** - AI-generated content based on your weaknesses
- 🏫 **Enterprise Solutions** - Complete curriculum management for schools
- 📱 **Cross-Platform** - Seamless experience across web, mobile, and desktop

## 🏗️ Architecture Decision

### ✅ Recommended: Monorepo Structure

**Why Monorepo?**
- **Shared code reuse** between web, mobile, and backend
- **Atomic commits** across the entire stack
- **Simplified dependency management**
- **Better refactoring** with single source of truth
- **Easier CI/CD** with unified pipelines
- **Type safety** across all applications

**Tool:** [Turborepo](https://turbo.build/repo) - Optimized for Next.js ecosystem

## 🛠️ Tech Stack

### Core Technologies

| Layer | Technology | Rationale |
|-------|------------|-----------|
| **Monorepo** | Turborepo | Optimized build system, excellent Next.js integration |
| **Frontend** | Next.js 14 (App Router) | SSR, RSC, built-in optimizations, SEO-friendly |
| **UI Framework** | Tailwind CSS + shadcn/ui | Rapid development, consistent design system |
| **State Management** | Zustand + TanStack Query | Lightweight, TypeScript-first, optimistic updates |
| **Backend** | Next.js API Routes + tRPC | Type-safe APIs, reduced complexity |
| **Database** | PostgreSQL + Prisma | Relational data, type-safe ORM |
| **Cache** | Redis (Upstash) | Serverless Redis for session/cache |
| **Chess Engine** | Stockfish WASM | Client-side analysis, reduced server costs |
| **AI Integration** | Anthropic Claude API | Superior chess understanding |
| **Voice** | Web Speech API + Whisper | Browser-native + fallback |
| **Authentication** | Clerk | Production-ready, SOC 2 compliant |
| **Payments** | Stripe | Industry standard, SCA compliant |
| **Analytics** | PostHog | Privacy-first, self-hostable option |
| **Monitoring** | Sentry + Vercel Analytics | Error tracking + performance |
| **Deployment** | Vercel | Optimal for Next.js, edge functions |

### Infrastructure Services

| Service | Provider | Purpose |
|---------|----------|---------|
| **CDN** | Cloudflare | Global content delivery |
| **Storage** | AWS S3 / Cloudflare R2 | Game recordings, user content |
| **Email** | Resend | Transactional emails |
| **Websockets** | Pusher / Ably | Real-time game analysis |
| **Search** | Algolia | Fast puzzle/game search |
| **Queues** | Inngest | Serverless background jobs |

## 📁 Project Structure

```
chessmind/
├── apps/
│   ├── web/                    # Next.js main application
│   │   ├── app/                # App router pages
│   │   │   ├── (auth)/        # Auth group routes
│   │   │   ├── (dashboard)/   # Protected routes
│   │   │   ├── api/           # API routes
│   │   │   └── layout.tsx     # Root layout
│   │   ├── components/
│   │   │   ├── ui/            # shadcn/ui components
│   │   │   ├── chess/         # Chess-specific components
│   │   │   ├── ai/            # AI interaction components
│   │   │   └── analytics/     # Dashboard components
│   │   ├── lib/
│   │   │   ├── api/           # API client utilities
│   │   │   ├── chess/         # Chess logic
│   │   │   ├── ai/            # AI integration
│   │   │   └── utils/         # Shared utilities
│   │   ├── hooks/             # Custom React hooks
│   │   ├── stores/            # Zustand stores
│   │   └── styles/            # Global styles
│   │
│   ├── mobile/                 # React Native (Expo)
│   │   ├── app/               # Expo Router
│   │   ├── components/        # Mobile components
│   │   └── features/          # Feature modules
│   │
│   └── admin/                  # Admin dashboard (Next.js)
│       ├── app/               # School/enterprise admin
│       └── components/        # Admin components
│
├── packages/
│   ├── database/              # Prisma schema & migrations
│   │   ├── prisma/
│   │   │   ├── schema.prisma
│   │   │   └── migrations/
│   │   └── src/
│   │       └── client.ts
│   │
│   ├── chess-engine/          # Chess logic package
│   │   ├── src/
│   │   │   ├── engine/       # Stockfish WASM wrapper
│   │   │   ├── analysis/     # Position analysis
│   │   │   ├── pgn/          # PGN parsing
│   │   │   └── fen/          # FEN utilities
│   │   └── index.ts
│   │
│   ├── ai-core/               # AI integration package
│   │   ├── src/
│   │   │   ├── claude/        # Claude API integration
│   │   │   ├── prompts/       # Prompt templates
│   │   │   ├── voice/         # Voice processing
│   │   │   └── analysis/      # Game analysis
│   │   └── index.ts
│   │
│   ├── shared/                # Shared utilities
│   │   ├── src/
│   │   │   ├── types/         # TypeScript types
│   │   │   ├── constants/     # Shared constants
│   │   │   └── utils/         # Utility functions
│   │   └── index.ts
│   │
│   └── ui/                    # Shared UI components
│       ├── src/
│       │   ├── components/    # Cross-platform components
│       │   └── themes/        # Design tokens
│       └── index.ts
│
├── services/                   # Microservices (if needed)
│   ├── analysis-worker/       # Heavy analysis service
│   └── tournament-engine/     # Tournament management
│
├── scripts/                    # Build & deployment scripts
├── docs/                      # Documentation
│   ├── api/                   # API documentation
│   ├── guides/                # User guides
│   └── architecture/          # Architecture decisions
│
├── tests/                     # Test suites
│   ├── e2e/                   # Playwright tests
│   ├── integration/           # Integration tests
│   └── unit/                  # Unit tests
│
├── .github/
│   └── workflows/             # GitHub Actions CI/CD
│
├── turbo.json                 # Turborepo config
├── package.json               # Root package.json
├── pnpm-workspace.yaml        # PNPM workspace config
├── docker-compose.yml         # Local development
└── README.md
```

## 🚀 Getting Started

### Prerequisites

- Node.js 20+ (LTS)
- PNPM 8+ (recommended for monorepo)
- PostgreSQL 16+
- Redis (or Upstash account)

### Environment Setup

1. **Clone the repository**
```bash
git clone https://github.com/yourusername/chessmind.git
cd chessmind
```

2. **Install dependencies**
```bash
pnpm install
```

3. **Set up environment variables**
```bash
cp .env.example .env.local
```

Required environment variables:
```env
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/chessmind"
REDIS_URL="redis://localhost:6379"

# Authentication
CLERK_SECRET_KEY="sk_..."
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY="pk_..."

# AI Services
ANTHROPIC_API_KEY="sk-ant-..."
OPENAI_API_KEY="sk-..."  # Fallback for Whisper

# Payments
STRIPE_SECRET_KEY="sk_..."
STRIPE_WEBHOOK_SECRET="whsec_..."

# Analytics
POSTHOG_API_KEY="phc_..."
SENTRY_DSN="https://..."

# Storage
AWS_ACCESS_KEY_ID="..."
AWS_SECRET_ACCESS_KEY="..."
AWS_S3_BUCKET="chessmind-assets"
```

4. **Run database migrations**
```bash
pnpm db:migrate
pnpm db:seed  # Optional: seed with sample data
```

5. **Start development server**
```bash
pnpm dev
```

Access the application at:
- Web app: http://localhost:3000
- Admin panel: http://localhost:3001
- API documentation: http://localhost:3000/api-docs

## 📊 Database Schema (Core Tables)

```prisma
model User {
  id            String   @id @default(cuid())
  clerkId       String   @unique
  email         String   @unique
  username      String   @unique
  rating        Int      @default(1200)
  subscription  SubscriptionTier @default(FREE)
  createdAt     DateTime @default(now())
  
  profile       Profile?
  games         Game[]
  trainingSessions TrainingSession[]
}

model Game {
  id            String   @id @default(cuid())
  pgn           String
  fen           String
  userId        String
  analysis      Json?    // AI analysis results
  createdAt     DateTime @default(now())
  
  user          User     @relation(fields: [userId], references: [id])
}

model TrainingSession {
  id            String   @id @default(cuid())
  userId        String
  type          TrainingType
  performance   Json     // Detailed metrics
  aiInsights    Json     // AI-generated insights
  createdAt     DateTime @default(now())
  
  user          User     @relation(fields: [userId], references: [id])
}

enum SubscriptionTier {
  FREE
  PREMIUM
  PRO
  ENTERPRISE
}

enum TrainingType {
  TACTICS
  ENDGAME
  OPENING
  POSITIONAL
  PSYCHOLOGICAL
}
```

## 🧪 Testing Strategy

- **Unit Tests**: Vitest for business logic
- **Integration Tests**: Playwright for API endpoints
- **E2E Tests**: Playwright for critical user flows
- **Performance Tests**: Lighthouse CI for web vitals

```bash
pnpm test          # Run all tests
pnpm test:unit     # Unit tests only
pnpm test:e2e      # E2E tests
pnpm test:coverage # Coverage report
```

## 🚢 Deployment

### Production Deployment (Vercel)

```bash
# Automatic deployment on push to main
git push origin main

# Manual deployment
pnpm deploy:prod
```

### Staging Environment

```bash
pnpm deploy:staging
```

## 📈 Performance Targets

- **First Contentful Paint**: < 1.2s
- **Time to Interactive**: < 3.5s
- **Lighthouse Score**: > 95
- **API Response Time**: < 200ms (p95)
- **WebSocket Latency**: < 50ms

## 🔒 Security

- **SOC 2 Type II** compliance ready
- **GDPR/CCPA** compliant data handling
- **Rate limiting** on all API endpoints
- **Input validation** with Zod schemas
- **CSP headers** properly configured
- **Regular dependency audits** via Snyk

## 📝 License

MIT License - see [LICENSE](LICENSE) for details

## 🤝 Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for development guidelines.

## 📞 Support

- Documentation: [docs.chessmind.ai](https://docs.chessmind.ai)
- Discord: [discord.gg/chessmind](https://discord.gg/chessmind)
- Email: support@chessmind.ai

---

<div align="center">
  Built with ❤️ by the ChessMind Team
</div>