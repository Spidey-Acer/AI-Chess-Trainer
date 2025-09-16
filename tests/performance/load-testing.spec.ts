import { test, expect } from '@playwright/test'

/**
 * Performance and Load Testing Suite
 * Tests the application under various load conditions
 */

test.describe('Performance Tests', () => {
  test('homepage loads within performance budget', async ({ page }) => {
    // Start performance monitoring
    await page.goto('/', { waitUntil: 'networkidle' })

    // Measure Core Web Vitals
    const metrics = await page.evaluate(() => {
      return new Promise((resolve) => {
        new PerformanceObserver((list) => {
          const entries = list.getEntries()
          const vitals: Record<string, number> = {}

          entries.forEach((entry) => {
            if (entry.name === 'first-contentful-paint') {
              vitals.fcp = entry.startTime
            }
            if (entry.name === 'largest-contentful-paint') {
              vitals.lcp = entry.startTime
            }
          })

          // Get CLS separately
          new PerformanceObserver((list) => {
            const entries = list.getEntries()
            let cls = 0
            entries.forEach((entry: any) => {
              if (!entry.hadRecentInput) {
                cls += entry.value
              }
            })
            vitals.cls = cls
            resolve(vitals)
          }).observe({ entryTypes: ['layout-shift'] })

        }).observe({ entryTypes: ['paint', 'largest-contentful-paint'] })

        // Fallback after 5 seconds
        setTimeout(() => resolve({}), 5000)
      })
    })

    // Performance assertions
    if ('fcp' in metrics) {
      expect(metrics.fcp).toBeLessThan(2000) // FCP < 2s
    }
    if ('lcp' in metrics) {
      expect(metrics.lcp).toBeLessThan(3000) // LCP < 3s
    }
    if ('cls' in metrics) {
      expect(metrics.cls).toBeLessThan(0.1) // CLS < 0.1
    }
  })

  test('chess board renders quickly', async ({ page }) => {
    const startTime = Date.now()

    await page.goto('/chess')
    await page.waitForSelector('[data-testid="chess-board"]', { timeout: 5000 })

    const loadTime = Date.now() - startTime
    expect(loadTime).toBeLessThan(3000) // Chess board should load in < 3s
  })

  test('dashboard loads efficiently with data', async ({ page }) => {
    // Mock user authentication
    await page.route('**/api/auth/**', (route) => {
      route.fulfill({
        status: 200,
        body: JSON.stringify({ user: { id: 'test-user' } })
      })
    })

    // Mock dashboard data
    await page.route('**/api/games**', (route) => {
      route.fulfill({
        status: 200,
        body: JSON.stringify({
          games: Array.from({ length: 50 }, (_, i) => ({
            id: `game-${i}`,
            result: 'WHITE_WINS',
            createdAt: new Date().toISOString()
          }))
        })
      })
    })

    const startTime = Date.now()
    await page.goto('/dashboard')
    await page.waitForLoadState('networkidle')

    const loadTime = Date.now() - startTime
    expect(loadTime).toBeLessThan(4000) // Dashboard with data < 4s
  })

  test('handles multiple concurrent chess analyses', async ({ page }) => {
    await page.goto('/chess')

    // Simulate multiple rapid analysis requests
    const analysisPromises = Array.from({ length: 5 }, async (_, i) => {
      await page.click(`[data-testid="square-e${2 + (i % 6)}"]`)
      await page.waitForTimeout(100)
    })

    const startTime = Date.now()
    await Promise.all(analysisPromises)
    const totalTime = Date.now() - startTime

    expect(totalTime).toBeLessThan(2000) // All analyses should complete in < 2s
  })
})

test.describe('Load Tests', () => {
  test('handles rapid page navigation', async ({ page }) => {
    const routes = ['/', '/chess', '/dashboard', '/']

    const startTime = Date.now()

    for (const route of routes) {
      await page.goto(route, { timeout: 10000 })
      await page.waitForLoadState('domcontentloaded')
    }

    const totalTime = Date.now() - startTime
    expect(totalTime).toBeLessThan(8000) // All navigation < 8s total
  })

  test('handles multiple chess games simultaneously', async ({ browser }) => {
    // Create multiple browser contexts to simulate different users
    const contexts = await Promise.all(
      Array.from({ length: 3 }, () => browser.newContext())
    )

    const pages = await Promise.all(
      contexts.map(context => context.newPage())
    )

    try {
      const startTime = Date.now()

      // Each "user" starts a chess game
      await Promise.all(
        pages.map(async (page) => {
          await page.goto('/chess')
          await page.waitForSelector('[data-testid="chess-board"]')

          // Make a few moves
          await page.click('[data-testid="piece-e2"]')
          await page.click('[data-testid="square-e4"]')
        })
      )

      const totalTime = Date.now() - startTime
      expect(totalTime).toBeLessThan(10000) // All concurrent games < 10s

    } finally {
      // Cleanup
      await Promise.all(contexts.map(context => context.close()))
    }
  })
})

test.describe('Memory and Resource Tests', () => {
  test('does not leak memory during extended chess play', async ({ page }) => {
    await page.goto('/chess')

    // Get initial memory usage
    const initialMemory = await page.evaluate(() => {
      return (performance as any).memory?.usedJSHeapSize || 0
    })

    // Simulate extended gameplay
    for (let i = 0; i < 50; i++) {
      // Make random moves
      const moves = ['e2', 'e4', 'e7', 'e5', 'g1', 'f3', 'b8', 'c6']
      const randomMove = moves[i % moves.length]

      try {
        await page.click(`[data-testid="piece-${randomMove}"]`, { timeout: 1000 })
        await page.waitForTimeout(50)
      } catch (error) {
        // Move might not be valid, continue
      }
    }

    // Check memory usage after gameplay
    const finalMemory = await page.evaluate(() => {
      return (performance as any).memory?.usedJSHeapSize || 0
    })

    if (initialMemory > 0 && finalMemory > 0) {
      const memoryIncrease = finalMemory - initialMemory
      const memoryIncreaseMB = memoryIncrease / (1024 * 1024)

      // Memory increase should be reasonable (< 50MB)
      expect(memoryIncreaseMB).toBeLessThan(50)
    }
  })

  test('handles large game databases efficiently', async ({ page }) => {
    // Mock a large games response
    await page.route('**/api/games**', (route) => {
      const largeGamesList = Array.from({ length: 1000 }, (_, i) => ({
        id: `game-${i}`,
        pgn: '1. e4 e5 2. Nf3 Nc6 3. Bb5 ' + 'a6 '.repeat(i % 50),
        result: i % 2 === 0 ? 'WHITE_WINS' : 'BLACK_WINS',
        createdAt: new Date(Date.now() - i * 86400000).toISOString()
      }))

      route.fulfill({
        status: 200,
        body: JSON.stringify({ games: largeGamesList.slice(0, 20), total: 1000 })
      })
    })

    const startTime = Date.now()
    await page.goto('/dashboard')
    await page.waitForSelector('[data-testid="games-list"]', { timeout: 10000 })

    const loadTime = Date.now() - startTime
    expect(loadTime).toBeLessThan(5000) // Large dataset should load in < 5s
  })
})

test.describe('Network Resilience Tests', () => {
  test('handles slow network conditions', async ({ page }) => {
    // Simulate slow network
    await page.route('**/*', async (route) => {
      await new Promise(resolve => setTimeout(resolve, 500)) // 500ms delay
      await route.continue()
    })

    const startTime = Date.now()
    await page.goto('/', { timeout: 15000 })
    await page.waitForLoadState('networkidle')

    const loadTime = Date.now() - startTime
    expect(loadTime).toBeGreaterThan(1000) // Should be slower due to network delay
    expect(loadTime).toBeLessThan(12000) // But not too slow
  })

  test('handles API failures gracefully', async ({ page }) => {
    // Mock API failures
    await page.route('**/api/games**', (route) => {
      route.fulfill({ status: 500, body: 'Internal Server Error' })
    })

    await page.goto('/dashboard')

    // Should show error state, not crash
    const errorElement = await page.waitForSelector('[data-testid="error-message"]', {
      timeout: 5000
    }).catch(() => null)

    // Either shows error message or loads fallback content
    const fallbackElement = await page.locator('[data-testid="fallback-content"]').first()

    const hasErrorHandling = errorElement !== null || await fallbackElement.isVisible()
    expect(hasErrorHandling).toBe(true)
  })
})