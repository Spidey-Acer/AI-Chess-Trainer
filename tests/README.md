# ChessMind AI Testing Infrastructure

## Overview

This comprehensive testing suite implements enterprise-grade testing practices following the enterprise execution plan. The testing pyramid includes unit tests, integration tests, component tests, and end-to-end tests with chess-specific utilities.

## Testing Architecture

```
E2E Tests (5%) - Critical user journeys, cross-browser
↑
Integration Tests (15%) - API workflows, service interactions
↑
Component Tests (20%) - React components, UI interactions
↑
Unit Tests (60%) - Business logic, pure functions, chess engine
```

## Test Structure

```
tests/
├── utils/                    # Test utilities and helpers
│   ├── chess-test-utils.ts   # Chess-specific test helpers
│   ├── chess-matchers.ts     # Custom Vitest matchers for chess
│   └── test-setup.ts         # Global test configuration
├── fixtures/                 # Test data and mocks
│   └── test-data.ts          # Standardized test data
├── e2e/                      # End-to-end tests
│   ├── homepage.spec.ts      # Homepage user journeys
│   └── chess-gameplay.spec.ts # Chess-specific E2E tests
├── performance/              # Performance and load tests
│   └── load-testing.spec.ts  # Performance benchmarks
└── security/                 # Security vulnerability tests
    └── security.spec.ts      # Security testing suite

packages/
├── chess-engine/
│   └── src/
│       ├── engine.test.ts    # Chess engine unit tests
│       └── board.test.ts     # Chess board logic tests
├── ui/
│   └── src/components/
│       ├── button.test.tsx   # UI component tests
│       └── chess-board.test.tsx # Chess board component tests
└── [other packages]/
    └── src/**/*.test.ts      # Package-specific tests
```

## Available Commands

### Development Commands
```bash
# Run all tests
pnpm test

# Run tests in watch mode
pnpm test:watch

# Run with coverage
pnpm test:coverage

# Run specific test types
pnpm test:unit           # Unit and integration tests
pnpm test:e2e           # End-to-end tests
pnpm test:e2e:ui        # E2E tests with UI
```

### CI/CD Commands
```bash
# Run comprehensive test suite
./scripts/run-tests.sh

# Run with specific options
./scripts/run-tests.sh --coverage
./scripts/run-tests.sh --skip-e2e
./scripts/run-tests.sh --watch
```

## Test Configuration

### Vitest Configuration
- **Root config**: `vitest.config.ts` - Workspace configuration
- **Package configs**: Each package has its own `vitest.config.ts`
- **Coverage**: V8 provider with 80%+ thresholds
- **Environment**: Node.js for logic, jsdom for components

### Playwright Configuration
- **Config**: `playwright.config.ts`
- **Browsers**: Chrome, Firefox, Safari, Mobile
- **Parallel execution**: Enabled for CI/CD
- **Screenshots/Videos**: On failure only

## Chess-Specific Testing

### Custom Matchers
```typescript
// Chess position validation
expect(fen).toBeValidFen()
expect(fen).toBeInCheck()
expect(fen).toBeCheckmate()

// Chess move validation
expect(fen).toHaveLegalMove('e4')
expect(fen).toHavePieceOn('e1', 'K')

// Game state testing
expect(pgn).toBeValidPgn()
expect(pgn).toHaveMoveCount(20)
```

### Test Utilities
```typescript
import {
  CHESS_POSITIONS,
  createChessPosition,
  playMoveSequence,
  createTestGame
} from './utils/chess-test-utils'

// Use predefined positions
const position = CHESS_POSITIONS.TACTICAL_PUZZLE

// Create test scenarios
const game = createTestGame(['e4', 'e5', 'Nf3'])
```

## Test Data Management

### Fixtures
Standardized test data for consistent testing:
- `TEST_USERS` - User accounts with different roles
- `TEST_GAMES` - Sample chess games
- `TEST_PUZZLES` - Tactical puzzles
- `TEST_ORGANIZATIONS` - School/club data

### Mocking Strategy
- **Database**: Mock Prisma client for unit tests
- **Authentication**: Mock Clerk for protected routes
- **APIs**: Mock external services (Anthropic, Stripe)
- **Chess Engine**: Mock Stockfish for predictable tests

## Performance Testing

### Core Web Vitals
- **FCP** (First Contentful Paint): < 2s
- **LCP** (Largest Contentful Paint): < 3s
- **CLS** (Cumulative Layout Shift): < 0.1
- **FID** (First Input Delay): < 100ms

### Load Testing
- Concurrent user simulation
- Memory leak detection
- Database query performance
- API response times

## Security Testing

### Vulnerability Coverage
- XSS (Cross-Site Scripting)
- CSRF (Cross-Site Request Forgery)
- SQL Injection
- Authentication bypass
- Rate limiting
- Input validation

### Compliance Testing
- OWASP Top 10 coverage
- Content Security Policy validation
- Data privacy checks
- Session security

## CI/CD Integration

### GitHub Actions Pipeline
1. **Setup**: Install dependencies, cache
2. **Lint & Type Check**: Code quality validation
3. **Unit Tests**: Fast feedback loop
4. **E2E Tests**: User journey validation
5. **Security Scan**: Vulnerability detection
6. **Performance Test**: Core Web Vitals
7. **Deploy**: Production deployment

### Quality Gates
- **Code Coverage**: 80%+ overall, 90%+ for chess engine
- **Test Success**: All tests must pass
- **Security**: No high-severity vulnerabilities
- **Performance**: All Core Web Vitals thresholds met

## Running Tests Locally

### Prerequisites
```bash
# Install dependencies
pnpm install

# Install Playwright browsers
pnpm playwright install
```

### Quick Start
```bash
# Run all tests with coverage
./scripts/run-tests.sh --coverage

# Run specific test suites
pnpm test packages/chess-engine
pnpm test:e2e tests/e2e/homepage.spec.ts

# Watch mode for development
pnpm test:watch
```

### Debugging Tests
```bash
# Debug E2E tests with UI
pnpm test:e2e:ui

# Run specific test file
pnpm test engine.test.ts

# Verbose output
pnpm test --reporter=verbose
```

## Test Writing Guidelines

### Unit Tests
- Test pure functions and business logic
- Use descriptive test names
- Follow AAA pattern (Arrange, Act, Assert)
- Mock external dependencies
- Achieve 90%+ coverage for critical components

### Component Tests
- Test user interactions and rendering
- Use React Testing Library best practices
- Test accessibility features
- Mock external dependencies
- Focus on behavior, not implementation

### E2E Tests
- Test critical user journeys
- Use Page Object Model for complex flows
- Keep tests independent and isolated
- Test across different browsers and devices
- Focus on business value scenarios

### Chess-Specific Tests
- Use chess position fixtures for consistency
- Test both valid and invalid moves
- Verify game state transitions
- Test tactical pattern recognition
- Validate PGN/FEN parsing accuracy

## Continuous Improvement

### Metrics to Monitor
- Test execution time
- Flaky test detection
- Coverage trends
- Performance regressions
- Security vulnerability trends

### Best Practices
- Regular test review and maintenance
- Update test data as features evolve
- Monitor test performance and optimize
- Keep tests simple and focused
- Document complex test scenarios

## Troubleshooting

### Common Issues

**Tests timing out**
```bash
# Increase timeout for slow tests
test.setTimeout(30000)
```

**Flaky E2E tests**
```bash
# Add explicit waits
await page.waitForSelector('[data-testid="element"]')
await page.waitForLoadState('networkidle')
```

**Memory issues in CI**
```bash
# Limit concurrent tests
test.describe.configure({ mode: 'serial' })
```

**Coverage not accurate**
- Ensure all source files are included
- Check test file naming conventions
- Verify test setup files are excluded

For more detailed information, see the Enterprise Execution Plan documentation.