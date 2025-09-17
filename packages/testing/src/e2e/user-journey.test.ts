import { test, expect, Page } from '@playwright/test';
import { ChessTestFixtures } from '../fixtures/chess-fixtures';

// Custom chess board page object model
class ChessBoardPage {
  constructor(private page: Page) {}

  async makeMove(from: string, to: string) {
    // Click on source square
    await this.page.click(`[data-testid="square-${from}"]`);
    await this.page.waitForTimeout(100);

    // Click on destination square
    await this.page.click(`[data-testid="square-${to}"]`);
    await this.page.waitForTimeout(500);
  }

  async dragMove(from: string, to: string) {
    const fromSquare = this.page.locator(`[data-testid="square-${from}"]`);
    const toSquare = this.page.locator(`[data-testid="square-${to}"]`);

    await fromSquare.dragTo(toSquare);
    await this.page.waitForTimeout(500);
  }

  async getPieceAt(square: string) {
    const squareElement = this.page.locator(`[data-testid="square-${square}"]`);
    const piece = await squareElement.getAttribute('data-piece');
    return piece;
  }

  async isSquareHighlighted(square: string) {
    const squareElement = this.page.locator(`[data-testid="square-${square}"]`);
    return await squareElement.locator('.highlighted').isVisible();
  }

  async waitForAnalysis() {
    await this.page.waitForSelector('[data-testid="analysis-complete"]', { timeout: 10000 });
  }

  async getCurrentPosition() {
    return await this.page.getAttribute('[data-testid="chess-board"]', 'data-fen');
  }
}

// Authentication helper
async function signUp(page: Page, userData: any) {
  await page.goto('/auth/register');
  await page.fill('[data-testid="email-input"]', userData.email);
  await page.fill('[data-testid="password-input"]', userData.password);
  await page.fill('[data-testid="username-input"]', userData.username);
  await page.fill('[data-testid="first-name-input"]', userData.firstName);
  await page.fill('[data-testid="last-name-input"]', userData.lastName);
  await page.click('[data-testid="register-button"]');
  await page.waitForURL('/dashboard');
}

async function signIn(page: Page, email: string, password: string) {
  await page.goto('/auth/login');
  await page.fill('[data-testid="email-input"]', email);
  await page.fill('[data-testid="password-input"]', password);
  await page.click('[data-testid="login-button"]');
  await page.waitForURL('/dashboard');
}

test.describe('Critical User Journeys', () => {
  test.describe('User Onboarding Flow', () => {
    test('should complete full registration and onboarding', async ({ page }) => {
      const userData = {
        email: `test-${Date.now()}@example.com`,
        password: 'Test123456!',
        username: `testuser${Date.now()}`,
        firstName: 'Test',
        lastName: 'User',
      };

      // Registration
      await signUp(page, userData);

      // Should be redirected to dashboard
      await expect(page).toHaveURL('/dashboard');
      await expect(page.locator('[data-testid="welcome-message"]')).toContainText('Welcome, Test!');

      // Complete onboarding steps
      await page.click('[data-testid="start-onboarding"]');

      // Step 1: Skill assessment
      await page.click('[data-testid="skill-level-intermediate"]');
      await page.click('[data-testid="next-step"]');

      // Step 2: Goal setting
      await page.check('[data-testid="goal-improve-tactics"]');
      await page.check('[data-testid="goal-learn-openings"]');
      await page.click('[data-testid="next-step"]');

      // Step 3: Preferred learning style
      await page.click('[data-testid="learning-style-interactive"]');
      await page.click('[data-testid="complete-onboarding"]');

      // Should see personalized dashboard
      await expect(page.locator('[data-testid="personalized-dashboard"]')).toBeVisible();
      await expect(page.locator('[data-testid="recommended-activities"]')).toBeVisible();
    });

    test('should handle email verification flow', async ({ page }) => {
      const userData = {
        email: `verification-test-${Date.now()}@example.com`,
        password: 'Test123456!',
        username: `verifyuser${Date.now()}`,
        firstName: 'Verify',
        lastName: 'User',
      };

      await signUp(page, userData);

      // Should show email verification notice
      await expect(page.locator('[data-testid="email-verification-notice"]')).toBeVisible();

      // Simulate clicking verification link (in real tests, you'd check email)
      await page.goto(`/auth/verify-email?token=test-verification-token&email=${userData.email}`);

      // Should show success message and unlock features
      await expect(page.locator('[data-testid="verification-success"]')).toBeVisible();
      await expect(page.locator('[data-testid="premium-features-unlocked"]')).toBeVisible();
    });
  });

  test.describe('Chess Gameplay Experience', () => {
    test('should play a complete chess game with AI', async ({ page }) => {
      // Sign in as existing user
      await signIn(page, 'testuser@example.com', 'test123456');

      // Start new game against AI
      await page.click('[data-testid="play-ai-button"]');

      // Configure game settings
      await page.selectOption('[data-testid="time-control"]', '10+0');
      await page.selectOption('[data-testid="ai-difficulty"]', 'intermediate');
      await page.click('[data-testid="start-game"]');

      // Wait for game to load
      await page.waitForSelector('[data-testid="chess-board"]');

      const chessBoard = new ChessBoardPage(page);

      // Make opening moves
      await chessBoard.makeMove('e2', 'e4');
      await expect(page.locator('[data-testid="move-history"]')).toContainText('1. e4');

      // Wait for AI response
      await page.waitForSelector('[data-testid="ai-thinking"]');
      await page.waitForSelector('[data-testid="ai-move-complete"]', { timeout: 10000 });

      // Verify AI made a move
      const moveHistory = page.locator('[data-testid="move-history"]');
      await expect(moveHistory).toContainText('1...');

      // Continue game
      await chessBoard.makeMove('g1', 'f3');
      await page.waitForSelector('[data-testid="ai-move-complete"]', { timeout: 10000 });

      // Check game state
      const currentPosition = await chessBoard.getCurrentPosition();
      expect(currentPosition).toBeValidFen();

      // Resign game
      await page.click('[data-testid="game-menu"]');
      await page.click('[data-testid="resign-game"]');
      await page.click('[data-testid="confirm-resign"]');

      // Should show game result
      await expect(page.locator('[data-testid="game-result"]')).toContainText('You resigned');
    });

    test('should analyze game with AI coach explanations', async ({ page }) => {
      await signIn(page, 'testuser@example.com', 'test123456');

      // Load analysis mode
      await page.click('[data-testid="analyze-game"]');

      // Import a game via PGN
      await page.click('[data-testid="import-pgn"]');
      const samplePgn = '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. c3 f5?! 5. d4 fxe4 6. dxc5 exf3 7. Qxf3';
      await page.fill('[data-testid="pgn-input"]', samplePgn);
      await page.click('[data-testid="load-game"]');

      const chessBoard = new ChessBoardPage(page);

      // Navigate to move 4...f5
      await page.click('[data-testid="move-4-black"]');

      // Request AI explanation
      await page.click('[data-testid="explain-move"]');
      await page.waitForSelector('[data-testid="ai-explanation"]', { timeout: 10000 });

      // Should show explanation with move evaluation
      await expect(page.locator('[data-testid="ai-explanation"]')).toContainText('f5');
      await expect(page.locator('[data-testid="move-evaluation"]')).toBeVisible();

      // Check for tactical analysis
      await page.click('[data-testid="show-tactics"]');
      await expect(page.locator('[data-testid="tactical-analysis"]')).toBeVisible();

      // Verify position analysis
      await chessBoard.waitForAnalysis();
      const evaluation = await page.textContent('[data-testid="position-evaluation"]');
      expect(evaluation).toMatch(/[+-]?\d+(\.\d+)?/); // Should show numeric evaluation
    });

    test('should solve daily puzzle with hints and explanations', async ({ page }) => {
      await signIn(page, 'testuser@example.com', 'test123456');

      // Navigate to daily puzzle
      await page.click('[data-testid="daily-puzzle"]');
      await page.waitForSelector('[data-testid="puzzle-board"]');

      const chessBoard = new ChessBoardPage(page);

      // Read puzzle description
      await expect(page.locator('[data-testid="puzzle-theme"]')).toBeVisible();
      const theme = await page.textContent('[data-testid="puzzle-theme"]');
      expect(theme).toMatch(/mate|tactics|endgame|opening/i);

      // Try incorrect move first
      await chessBoard.makeMove('e2', 'e4'); // Assuming this is wrong

      // Should show feedback
      await expect(page.locator('[data-testid="move-feedback"]')).toContainText('Try again');

      // Request hint
      await page.click('[data-testid="get-hint"]');
      await expect(page.locator('[data-testid="puzzle-hint"]')).toBeVisible();

      // Make correct move (would be provided by puzzle data)
      const puzzleData = await page.evaluate(() => window.puzzleData);
      const correctMove = puzzleData.solution[0];

      await chessBoard.makeMove(correctMove.from, correctMove.to);

      // Should show success
      await expect(page.locator('[data-testid="puzzle-solved"]')).toBeVisible();
      await expect(page.locator('[data-testid="puzzle-explanation"]')).toBeVisible();

      // Rating should update
      const newRating = await page.textContent('[data-testid="puzzle-rating"]');
      expect(parseInt(newRating)).toBeGreaterThan(0);
    });
  });

  test.describe('Subscription and Payment Flow', () => {
    test('should upgrade to premium subscription', async ({ page }) => {
      await signIn(page, 'testuser@example.com', 'test123456');

      // Navigate to subscription page
      await page.click('[data-testid="upgrade-button"]');
      await expect(page).toHaveURL('/subscription');

      // View plan details
      await page.click('[data-testid="premium-plan"]');
      await expect(page.locator('[data-testid="plan-features"]')).toBeVisible();

      // Start checkout process
      await page.click('[data-testid="select-premium"]');

      // Fill payment form (test mode)
      await page.fill('[data-testid="card-number"]', '4242424242424242');
      await page.fill('[data-testid="card-expiry"]', '12/28');
      await page.fill('[data-testid="card-cvc"]', '123');
      await page.fill('[data-testid="cardholder-name"]', 'Test User');

      // Complete payment
      await page.click('[data-testid="complete-payment"]');

      // Wait for payment processing
      await page.waitForSelector('[data-testid="payment-success"]', { timeout: 15000 });

      // Should redirect to success page
      await expect(page.locator('[data-testid="subscription-active"]')).toBeVisible();
      await expect(page.locator('[data-testid="premium-features"]')).toBeVisible();
    });

    test('should handle payment failure gracefully', async ({ page }) => {
      await signIn(page, 'testuser@example.com', 'test123456');

      await page.click('[data-testid="upgrade-button"]');
      await page.click('[data-testid="select-premium"]');

      // Use declined test card
      await page.fill('[data-testid="card-number"]', '4000000000000002');
      await page.fill('[data-testid="card-expiry"]', '12/28');
      await page.fill('[data-testid="card-cvc"]', '123');
      await page.fill('[data-testid="cardholder-name"]', 'Test User');

      await page.click('[data-testid="complete-payment"]');

      // Should show error message
      await expect(page.locator('[data-testid="payment-error"]')).toBeVisible();
      await expect(page.locator('[data-testid="retry-payment"]')).toBeVisible();

      // User should remain on free plan
      await page.goto('/dashboard');
      await expect(page.locator('[data-testid="free-plan-indicator"]')).toBeVisible();
    });
  });

  test.describe('Social Features and Multiplayer', () => {
    test('should send and accept friend request', async ({ page, context }) => {
      // User 1: Send friend request
      await signIn(page, 'user1@example.com', 'test123456');

      await page.click('[data-testid="find-friends"]');
      await page.fill('[data-testid="search-users"]', 'user2@example.com');
      await page.click('[data-testid="search-button"]');

      await page.click('[data-testid="send-friend-request"]');
      await expect(page.locator('[data-testid="request-sent"]')).toBeVisible();

      // User 2: Accept friend request
      const page2 = await context.newPage();
      await signIn(page2, 'user2@example.com', 'test123456');

      await page2.click('[data-testid="notifications"]');
      await expect(page2.locator('[data-testid="friend-request"]')).toBeVisible();

      await page2.click('[data-testid="accept-friend-request"]');
      await expect(page2.locator('[data-testid="friend-added"]')).toBeVisible();

      // Verify friendship on both sides
      await page.reload();
      await page.click('[data-testid="friends-list"]');
      await expect(page.locator('[data-testid="friend-user2"]')).toBeVisible();

      await page2.click('[data-testid="friends-list"]');
      await expect(page2.locator('[data-testid="friend-user1"]')).toBeVisible();
    });

    test('should play real-time multiplayer game', async ({ page, context }) => {
      // User 1: Create game
      await signIn(page, 'user1@example.com', 'test123456');

      await page.click('[data-testid="play-friend"]');
      await page.click('[data-testid="create-game"]');
      await page.selectOption('[data-testid="time-control"]', '5+3');
      await page.click('[data-testid="create-room"]');

      const gameUrl = await page.url();
      const gameId = gameUrl.split('/').pop();

      // User 2: Join game
      const page2 = await context.newPage();
      await signIn(page2, 'user2@example.com', 'test123456');
      await page2.goto(`/game/${gameId}`);

      // Both players should see game starting
      await expect(page.locator('[data-testid="game-starting"]')).toBeVisible();
      await expect(page2.locator('[data-testid="game-starting"]')).toBeVisible();

      // Play moves in real-time
      const chessBoard1 = new ChessBoardPage(page);
      const chessBoard2 = new ChessBoardPage(page2);

      // White plays first
      await chessBoard1.makeMove('e2', 'e4');

      // Black should see the move immediately
      await page2.waitForTimeout(1000);
      const blackPosition = await chessBoard2.getCurrentPosition();
      expect(blackPosition).toContain('4P3'); // Pawn on e4

      // Black responds
      await chessBoard2.makeMove('e7', 'e5');

      // White should see the response
      await page.waitForTimeout(1000);
      const whitePosition = await chessBoard1.getCurrentPosition();
      expect(whitePosition).toContain('4p3'); // Black pawn on e5

      // Check time is ticking
      const whiteTime = await page.textContent('[data-testid="white-clock"]');
      const blackTime = await page2.textContent('[data-testid="black-clock"]');
      expect(whiteTime).toMatch(/\d+:\d+/);
      expect(blackTime).toMatch(/\d+:\d+/);
    });
  });

  test.describe('Mobile Responsiveness', () => {
    test('should work on mobile devices', async ({ page }) => {
      // Set mobile viewport
      await page.setViewportSize({ width: 375, height: 667 });

      await signIn(page, 'testuser@example.com', 'test123456');

      // Mobile navigation should be visible
      await expect(page.locator('[data-testid="mobile-nav"]')).toBeVisible();

      // Chess board should adapt to mobile
      await page.click('[data-testid="play-button"]');
      const chessBoard = page.locator('[data-testid="chess-board"]');
      await expect(chessBoard).toBeVisible();

      // Board should be responsive
      const boardBounds = await chessBoard.boundingBox();
      expect(boardBounds?.width).toBeLessThan(375);

      // Touch gestures should work
      const chessPage = new ChessBoardPage(page);
      await chessPage.makeMove('e2', 'e4');

      // Mobile menu should work
      await page.click('[data-testid="mobile-menu-button"]');
      await expect(page.locator('[data-testid="mobile-menu"]')).toBeVisible();
    });
  });

  test.describe('Accessibility', () => {
    test('should be accessible to screen readers', async ({ page }) => {
      await signIn(page, 'testuser@example.com', 'test123456');

      // Check for ARIA labels
      await expect(page.locator('[aria-label="Chess board"]')).toBeVisible();
      await expect(page.locator('[aria-label="Main navigation"]')).toBeVisible();

      // Check keyboard navigation
      await page.keyboard.press('Tab');
      await page.keyboard.press('Tab');
      await page.keyboard.press('Enter');

      // Focus should be managed properly
      const focusedElement = await page.locator(':focus');
      await expect(focusedElement).toBeVisible();

      // High contrast mode
      await page.click('[data-testid="accessibility-settings"]');
      await page.click('[data-testid="high-contrast-mode"]');

      // Colors should change
      const boardBg = await page.locator('[data-testid="chess-board"]').evaluate(
        el => getComputedStyle(el).backgroundColor
      );
      expect(boardBg).toBeDefined();
    });

    test('should announce moves to screen readers', async ({ page }) => {
      await signIn(page, 'testuser@example.com', 'test123456');

      await page.click('[data-testid="analyze-game"]');

      const chessBoard = new ChessBoardPage(page);
      await chessBoard.makeMove('e2', 'e4');

      // Should have live region for move announcements
      await expect(page.locator('[aria-live="polite"]')).toContainText('pawn to e4');
    });
  });

  test.describe('Performance', () => {
    test('should load quickly', async ({ page }) => {
      const startTime = Date.now();

      await page.goto('/');
      await page.waitForLoadState('networkidle');

      const loadTime = Date.now() - startTime;
      expect(loadTime).toBeLessThan(3000); // Less than 3 seconds

      // Core Web Vitals
      const metrics = await page.evaluate(() => {
        return {
          fcp: performance.getEntriesByName('first-contentful-paint')[0]?.startTime,
          lcp: performance.getEntriesByType('largest-contentful-paint')[0]?.startTime,
        };
      });

      expect(metrics.fcp).toBeLessThan(1800); // FCP < 1.8s
      expect(metrics.lcp).toBeLessThan(2500); // LCP < 2.5s
    });

    test('should handle large game analysis efficiently', async ({ page }) => {
      await signIn(page, 'testuser@example.com', 'test123456');

      // Load a long game (100+ moves)
      const longGamePgn = await ChessTestFixtures.getLongGamePgn();

      await page.click('[data-testid="analyze-game"]');
      await page.click('[data-testid="import-pgn"]');
      await page.fill('[data-testid="pgn-input"]', longGamePgn);

      const startTime = Date.now();
      await page.click('[data-testid="load-game"]');
      await page.waitForSelector('[data-testid="game-loaded"]');

      const loadTime = Date.now() - startTime;
      expect(loadTime).toBeLessThan(5000); // Should load within 5 seconds

      // Navigation should remain responsive
      await page.click('[data-testid="move-50"]');
      await page.waitForTimeout(100);

      // Memory usage should be reasonable
      const memoryInfo = await page.evaluate(() => (performance as any).memory);
      if (memoryInfo) {
        expect(memoryInfo.usedJSHeapSize).toBeLessThan(100 * 1024 * 1024); // < 100MB
      }
    });
  });
});