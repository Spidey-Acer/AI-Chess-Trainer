# ChessMind AI Development Guide

This guide covers everything you need to know to develop and contribute to ChessMind AI.

## Table of Contents

- [Quick Start](#quick-start)
- [Project Structure](#project-structure)
- [Development Workflow](#development-workflow)
- [Package Scripts](#package-scripts)
- [Environment Setup](#environment-setup)
- [Testing](#testing)
- [Deployment](#deployment)
- [Contributing](#contributing)

## Quick Start

### Prerequisites

- Node.js 18.17.0 or higher
- pnpm 8.0.0 or higher
- Docker and Docker Compose
- Git

### Initial Setup

1. **Clone the repository**
   ```bash
   git clone https://github.com/your-org/chessmind-ai.git
   cd chessmind-ai
   ```

2. **Install dependencies**
   ```bash
   pnpm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

4. **Start development services**
   ```bash
   # Start PostgreSQL and Redis
   pnpm docker:up

   # Set up database
   pnpm db:push
   pnpm db:seed
   ```

5. **Start development server**
   ```bash
   pnpm dev
   ```

6. **Open application**
   - Web app: http://localhost:3000
   - Database: postgresql://chessmind:chessmind_dev_password@localhost:5434/chessmind_dev
   - Redis: redis://default:chessmind_redis_password@localhost:6380

## Project Structure

```
chessmind-ai/
├── apps/
│   └── web/                 # Next.js web application
├── packages/
│   ├── auth/               # Authentication utilities
│   ├── chess-engine/       # Chess logic and engine integration
│   ├── database/           # Database schema and utilities
│   ├── ui/                 # Shared UI components
│   ├── ai-coach/           # AI coaching features
│   ├── payments/           # Payment processing
│   ├── utils/              # Shared utilities
│   ├── env/                # Environment validation
│   ├── adaptive-learning/  # Personalized learning system
│   └── opening-book/       # Opening book features
├── tooling/
│   ├── eslint-config/      # Shared ESLint configuration
│   └── typescript-config/  # Shared TypeScript configuration
├── docs/                   # Documentation
└── docker-compose.yml      # Development services
```

### Package Overview

| Package | Description | Dependencies |
|---------|-------------|--------------|
| `@chessmind/web` | Main Next.js application | All packages |
| `@chessmind/ui` | React components & design system | Radix UI, Tailwind |
| `@chessmind/database` | Prisma schema & database utilities | Prisma |
| `@chessmind/auth` | Authentication & authorization | NextAuth, JWT |
| `@chessmind/chess-engine` | Chess logic & Stockfish integration | chess.js, Stockfish |
| `@chessmind/ai-coach` | AI coaching with Claude API | Anthropic SDK |
| `@chessmind/utils` | Shared utilities & helpers | Zod, Lodash |
| `@chessmind/env` | Environment validation | Zod |

## Development Workflow

### Branch Strategy

- `main` - Production-ready code
- `development` - Active development branch
- `feature/feature-name` - Feature branches
- `fix/bug-name` - Bug fix branches

### Commit Convention

We use [Conventional Commits](https://www.conventionalcommits.org/):

```
type(scope): description

feat(auth): add two-factor authentication
fix(ui): resolve button alignment issue
docs(readme): update installation instructions
```

**Types:** `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`, `ci`, `perf`, `build`

### Development Commands

```bash
# Development
pnpm dev                    # Start all development servers
pnpm dev --filter=web       # Start only web app

# Building
pnpm build                  # Build all packages
pnpm build --filter=ui      # Build specific package

# Code Quality
pnpm lint                   # Lint all packages
pnpm lint --fix             # Fix linting issues
pnpm type-check             # Run TypeScript checks
pnpm format                 # Format code with Prettier

# Testing
pnpm test                   # Run all tests
pnpm test:unit              # Run unit tests
pnpm test:integration       # Run integration tests
pnpm test:e2e               # Run end-to-end tests
pnpm test:coverage          # Generate coverage report

# Database
pnpm db:push                # Push schema changes
pnpm db:migrate             # Run migrations
pnpm db:seed                # Seed database with test data

# Docker
pnpm docker:up              # Start development services
pnpm docker:down            # Stop development services
```

## Package Scripts

Each package has standardized scripts:

### Common Scripts
- `build` - Build the package
- `dev` - Start development mode
- `lint` - Lint the package
- `type-check` - Run TypeScript checks
- `test` - Run tests
- `clean` - Clean build artifacts

### Web App Specific
- `start` - Start production server
- `test:e2e` - Run Playwright tests
- `playwright:install` - Install Playwright browsers

### Database Package
- `db:push` - Push schema to database
- `db:migrate` - Run migrations
- `db:seed` - Seed database
- `db:studio` - Open Prisma Studio

## Environment Setup

### Required Environment Variables

```bash
# Database
DATABASE_URL="postgresql://chessmind:chessmind_dev_password@localhost:5434/chessmind_dev"
REDIS_URL="redis://default:chessmind_redis_password@localhost:6380"

# Authentication
NEXTAUTH_SECRET="your-secret-key"
NEXTAUTH_URL="http://localhost:3000"

# AI Services
ANTHROPIC_API_KEY="your-anthropic-api-key"
OPENAI_API_KEY="your-openai-api-key"

# Application
NODE_ENV="development"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

### Development vs Production

- **Development**: Uses local PostgreSQL and Redis via Docker
- **Production**: Uses managed services (PlanetScale, Upstash)

## Testing

### Testing Strategy

```
E2E Tests (5%) - Critical user journeys
↑
Integration Tests (15%) - API workflows, service interactions
↑
Unit Tests (80%) - Business logic, pure functions, components
```

### Running Tests

```bash
# Unit tests with Vitest
pnpm test:unit

# Integration tests
pnpm test:integration

# E2E tests with Playwright
pnpm test:e2e

# Coverage report
pnpm test:coverage

# Watch mode
pnpm test:watch
```

### Writing Tests

#### Unit Test Example
```typescript
// packages/utils/src/chess-utils.test.ts
import { describe, it, expect } from 'vitest';
import { squareToCoords, coordsToSquare } from './chess-utils';

describe('Chess Utils', () => {
  it('should convert square to coordinates', () => {
    expect(squareToCoords('a1')).toEqual({ file: 0, rank: 0 });
    expect(squareToCoords('h8')).toEqual({ file: 7, rank: 7 });
  });
});
```

#### Integration Test Example
```typescript
// apps/web/src/api/auth.test.ts
import { describe, it, expect } from 'vitest';
import { testClient } from '../lib/test-utils';

describe('/api/auth', () => {
  it('should authenticate user', async () => {
    const response = await testClient.post('/api/auth/login', {
      email: 'test@example.com',
      password: 'password',
    });

    expect(response.status).toBe(200);
    expect(response.body.user).toBeDefined();
  });
});
```

#### E2E Test Example
```typescript
// apps/web/tests/auth.spec.ts
import { test, expect } from '@playwright/test';

test('user can sign in', async ({ page }) => {
  await page.goto('/login');
  await page.fill('[data-testid=email]', 'test@example.com');
  await page.fill('[data-testid=password]', 'password');
  await page.click('[data-testid=submit]');

  await expect(page).toHaveURL('/dashboard');
});
```

## Deployment

### Development Deployment

```bash
# Build all packages
pnpm build

# Start production server locally
pnpm start
```

### Production Deployment

1. **Vercel (Web App)**
   ```bash
   # Deployed automatically on push to main
   # Environment variables configured in Vercel dashboard
   ```

2. **Database Migrations**
   ```bash
   # Run migrations on production database
   pnpm db:migrate --env production
   ```

## Contributing

### Before Contributing

1. **Set up development environment** following the Quick Start guide
2. **Run tests** to ensure everything works
3. **Check code quality**
   ```bash
   pnpm lint
   pnpm type-check
   pnpm test
   ```

### Making Changes

1. **Create feature branch**
   ```bash
   git checkout -b feature/your-feature-name
   ```

2. **Make changes** following our coding standards

3. **Add tests** for new functionality

4. **Update documentation** if needed

5. **Commit with conventional commits**
   ```bash
   git commit -m "feat(auth): add two-factor authentication"
   ```

6. **Push and create PR**
   ```bash
   git push origin feature/your-feature-name
   ```

### Code Standards

- **TypeScript**: Strict mode enabled
- **ESLint**: Extended rules for code quality
- **Prettier**: Automatic code formatting
- **Testing**: Aim for >85% coverage
- **Documentation**: Update docs for public APIs

### Git Hooks

We use Husky to enforce quality:

- **Pre-commit**: Lint and format staged files
- **Commit-msg**: Validate commit message format
- **Pre-push**: Run type-check and tests

## Troubleshooting

### Common Issues

#### Port Already in Use
```bash
# Kill process on port 3000
npx kill-port 3000

# Or use different port
NEXT_PUBLIC_APP_URL=http://localhost:3001 pnpm dev
```

#### Database Connection Issues
```bash
# Restart Docker services
pnpm docker:down
pnpm docker:up

# Check container status
docker ps
```

#### Package Resolution Issues
```bash
# Clear all dependencies and reinstall
pnpm clean
rm -rf node_modules pnpm-lock.yaml
pnpm install
```

#### Type Check Failures
```bash
# Check specific package
pnpm type-check --filter=ui

# Rebuild TypeScript projects
pnpm build --filter=typescript-config
```

### Getting Help

1. **Check existing issues** in the repository
2. **Search documentation** for common problems
3. **Ask in team chat** for quick questions
4. **Create an issue** for bugs or feature requests

## Additional Resources

- [Turborepo Documentation](https://turbo.build/repo/docs)
- [Next.js Documentation](https://nextjs.org/docs)
- [Prisma Documentation](https://www.prisma.io/docs)
- [Anthropic API Documentation](https://docs.anthropic.com)
- [Tailwind CSS Documentation](https://tailwindcss.com/docs)