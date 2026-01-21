import { test, expect } from '@playwright/test';

test.describe('Wikipedia Live Application', () => {
  test('should load the main page', async ({ page }) => {
    await page.goto('/');

    // Wait for DOM to be loaded (not networkidle due to SSE)
    await page.waitForLoadState('domcontentloaded');

    // Check that the page title is correct
    await expect(page).toHaveTitle(/Wikipedia Live/);
  });

  test('should display the menu button', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');

    // Check that the menu button is visible
    const menuButton = page.locator('button[aria-label="Open menu"]');
    await expect(menuButton).toBeVisible({ timeout: 30000 });
  });

  test('should open the unified panel when menu is clicked', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');

    // Click the menu button
    const menuButton = page.locator('button[aria-label="Open menu"]');
    await expect(menuButton).toBeVisible({ timeout: 30000 });
    await menuButton.click();

    // Check that the panel is visible
    await expect(page.locator('text=Wikipedia Live')).toBeVisible();
    await expect(page.locator('text=Edits / min')).toBeVisible();
  });

  test('should display statistics tab in panel', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');

    // Open the panel
    const menuButton = page.locator('button[aria-label="Open menu"]');
    await expect(menuButton).toBeVisible({ timeout: 30000 });
    await menuButton.click();

    // Check stats tab content
    await expect(page.locator('text=Human vs Bot')).toBeVisible();
    await expect(page.locator('text=By Language')).toBeVisible();
    await expect(page.locator('text=Legend')).toBeVisible();
  });

  test('should display filters tab in panel', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');

    // Open the panel
    const menuButton = page.locator('button[aria-label="Open menu"]');
    await expect(menuButton).toBeVisible({ timeout: 30000 });
    await menuButton.click();

    // Click on Filters tab
    await page.locator('button:has-text("Filters")').click();

    // Check filters content
    await expect(page.getByText('Languages', { exact: true })).toBeVisible();
    await expect(page.locator('text=Hide bot edits')).toBeVisible();
  });

  test('should close panel when clicking close button', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');

    // Open the panel
    const menuButton = page.locator('button[aria-label="Open menu"]');
    await expect(menuButton).toBeVisible({ timeout: 30000 });
    await menuButton.click();

    // Verify panel is open
    await expect(page.locator('text=Wikipedia Live')).toBeVisible();

    // Click the close button (X button in panel header)
    const closeButton = page.locator('[data-testid="close-panel"]');
    await closeButton.click();

    // Wait for panel to close (check aria-hidden is true)
    const panel = page.locator('[data-testid="unified-panel"]');
    await expect(panel).toHaveAttribute('aria-hidden', 'true', { timeout: 5000 });
  });

  test('should show WebGL fallback message on unsupported browsers', async ({
    page,
    browserName,
  }) => {
    // Skip this test as we can't easily simulate WebGL not being supported
    test.skip(true, 'WebGL fallback test requires special browser configuration');
  });

  test('should load globe component', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');

    // Wait for the globe loading message to appear and then disappear
    // or for the canvas to be visible
    const loadingMessage = page.locator('text=Loading Globe...');
    const canvas = page.locator('canvas');

    // Either loading message or canvas should be visible
    await expect(loadingMessage.or(canvas)).toBeVisible({ timeout: 60000 });

    // If loading message was visible, wait for canvas
    if (await loadingMessage.isVisible()) {
      await expect(canvas).toBeVisible({ timeout: 60000 });
    }
  });

  test('should receive edit events and update stats', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');

    // Wait for menu button to be visible
    const menuButton = page.locator('button[aria-label="Open menu"]');
    await expect(menuButton).toBeVisible({ timeout: 30000 });

    // Wait for connection (check for status indicator turning green or badge appearing)
    // The menu button shows edit count when connected
    await page.waitForFunction(
      () => {
        const badge = document.querySelector('button[aria-label="Open menu"] .bg-blue-500');
        return badge !== null;
      },
      { timeout: 120000 }
    );

    // Open panel and verify stats
    await menuButton.click();

    // Wait for stats to show some edits
    await page.waitForFunction(
      () => {
        const counter = document.querySelector('.text-5xl');
        return counter && parseInt(counter.textContent || '0') > 0;
      },
      { timeout: 120000 }
    );
  });

  test('should toggle language filter', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');

    // Open the panel
    const menuButton = page.locator('button[aria-label="Open menu"]');
    await expect(menuButton).toBeVisible({ timeout: 30000 });
    await menuButton.click();

    // Click on Filters tab
    await page.locator('button:has-text("Filters")').click();

    // Click on English checkbox
    const englishLabel = page.locator('label:has-text("English")');
    await expect(englishLabel).toBeVisible();
    await englishLabel.click();

    // Check that filter badge appears on Filters tab
    await expect(page.locator('button:has-text("Filters") .bg-blue-500')).toBeVisible();
  });
});

test.describe('Wikipedia Live - Production URL', () => {
  // These tests run against the production URL
  // Skip if BASE_URL is not set
  // To run: BASE_URL=https://your-domain.com npm run test:e2e
  test.skip(!process.env.BASE_URL, 'Skipping production tests - BASE_URL not set');

  test('should be accessible at production URL', async ({ page }) => {
    const baseUrl = process.env.BASE_URL;
    if (!baseUrl) {
      test.skip();
      return;
    }
    await page.goto(baseUrl);
    await expect(page).toHaveTitle(/Wikipedia Live/);
  });
});
