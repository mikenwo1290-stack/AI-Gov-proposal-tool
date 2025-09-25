import { test, expect } from '@playwright/test';

test.describe('UX Refresh - New Proposal Page', () => {
  test('should display stepper with correct steps', async ({ page }) => {
    await page.goto('/new');
    
    // Check that stepper is visible
    await expect(page.locator('[data-testid="stepper"]')).toBeVisible();
    
    // Check that all 6 steps are present
    const steps = page.locator('[data-testid="stepper"] .step');
    await expect(steps).toHaveCount(6);
    
    // Check step titles
    await expect(steps.nth(0)).toContainText('Basics');
    await expect(steps.nth(1)).toContainText('Brief');
    await expect(steps.nth(2)).toContainText('Instruction Set');
    await expect(steps.nth(3)).toContainText('AI Draft');
    await expect(steps.nth(4)).toContainText('Template');
    await expect(steps.nth(5)).toContainText('Generate');
  });

  test('should show coverage meter on template step', async ({ page }) => {
    await page.goto('/new');
    
    // Navigate to template step (step 5)
    for (let i = 0; i < 4; i++) {
      await page.click('button:has-text("Next")');
      await page.waitForTimeout(500);
    }
    
    // Check that coverage meter is visible
    await expect(page.locator('[data-testid="coverage-meter"]')).toBeVisible();
    
    // Check that placeholder mapping section is visible
    await expect(page.locator('text=Placeholder Mapping')).toBeVisible();
  });

  test('should have proper focus states and keyboard navigation', async ({ page }) => {
    await page.goto('/new');
    
    // Test keyboard navigation
    await page.keyboard.press('Tab');
    await expect(page.locator(':focus')).toBeVisible();
    
    // Test that focus is visible
    const focusedElement = page.locator(':focus');
    await expect(focusedElement).toHaveCSS('outline', /2px solid/);
  });
});

test.describe('UX Refresh - Upload Page', () => {
  test('should display hero header and dropzone', async ({ page }) => {
    await page.goto('/upload');
    
    // Check hero header
    await expect(page.locator('h1')).toContainText('Train on past proposals');
    
    // Check dropzone is present
    await expect(page.locator('[data-testid="file-dropzone"]')).toBeVisible();
    
    // Check recent uploads section
    await expect(page.locator('text=Recent Uploads')).toBeVisible();
  });

  test('should show status chips and progress bars', async ({ page }) => {
    await page.goto('/upload');
    
    // Check that status chips are visible
    await expect(page.locator('[data-testid="status-chip"]')).toBeVisible();
    
    // Check that progress bars are visible for processing documents
    await expect(page.locator('[data-testid="progress-bar"]')).toBeVisible();
  });
});

test.describe('UX Refresh - Templates Page', () => {
  test('should display two-column layout with template preview', async ({ page }) => {
    await page.goto('/templates');
    
    // Check two-column layout
    await expect(page.locator('[data-testid="template-list"]')).toBeVisible();
    await expect(page.locator('[data-testid="template-preview"]')).toBeVisible();
    
    // Check placeholder badges
    await expect(page.locator('[data-testid="placeholder-badge"]')).toBeVisible();
    
    // Check test fill drawer button
    await expect(page.locator('button:has-text("Test Fill")')).toBeVisible();
  });

  test('should show coverage meter', async ({ page }) => {
    await page.goto('/templates');
    
    // Check that coverage meter is visible
    await expect(page.locator('[data-testid="coverage-meter"]')).toBeVisible();
  });
});
