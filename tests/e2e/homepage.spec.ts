import { test, expect } from '@playwright/test'

test.describe('Homepage', () => {
  test('should load homepage successfully', async ({ page }) => {
    await page.goto('/')

    // Check if the page loads
    await expect(page).toHaveTitle(/ChessMind AI/)

    // Check for main heading
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  })

  test('should navigate to sign up page', async ({ page }) => {
    await page.goto('/')

    // Click sign up button
    const signUpButton = page.getByRole('link', { name: /sign up/i })
    await signUpButton.click()

    // Should navigate to sign up page
    await expect(page).toHaveURL(/\/sign-up/)
  })

  test('should navigate to sign in page', async ({ page }) => {
    await page.goto('/')

    // Click sign in button
    const signInButton = page.getByRole('link', { name: /sign in/i })
    await signInButton.click()

    // Should navigate to sign in page
    await expect(page).toHaveURL(/\/sign-in/)
  })

  test('should have responsive design', async ({ page }) => {
    // Test desktop view
    await page.setViewportSize({ width: 1200, height: 800 })
    await page.goto('/')

    await expect(page.getByTestId('desktop-nav')).toBeVisible()

    // Test mobile view
    await page.setViewportSize({ width: 375, height: 667 })
    await page.reload()

    await expect(page.getByTestId('mobile-menu-trigger')).toBeVisible()
  })

  test('should load without accessibility violations', async ({ page }) => {
    await page.goto('/')

    // Basic accessibility checks
    await expect(page.locator('h1')).toBeVisible()
    await expect(page.locator('main')).toBeVisible()

    // Check for skip link
    await expect(page.getByRole('link', { name: /skip to main content/i })).toBeVisible()
  })
})