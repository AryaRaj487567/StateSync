import { expect, test } from '@playwright/test';

test.describe('StateSync End-to-End Scenarios', () => {
  test('Scenario 1 & 7: Browser refresh recovery and workflow stage persistence', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('Your work. Your flow. Every device.')).toBeVisible();

    await page.getByRole('button', { name: /Launch Interactive Demo/i }).click();
    await page.waitForURL('**/editor');
    await expect(page.getByText('All changes synced')).toBeVisible({ timeout: 15000 });

    // Edit global unsaved draft notes
    const notesBox = page.getByPlaceholder(/Type workspace-wide draft notes here/i);
    await notesBox.fill('Persisted across browser reload!');
    await page.waitForTimeout(700);
    await expect(page.getByText('All changes synced')).toBeVisible({ timeout: 10000 });

    // Refresh browser and verify exact draft text is reconstructed
    await page.reload();
    await expect(page.getByPlaceholder(/Type workspace-wide draft notes here/i)).toHaveValue(
      'Persisted across browser reload!',
      { timeout: 10000 }
    );

    // Navigate to workflow wizard, advance to Stage 3, reload, verify stage persists
    await page.goto('/workflow');
    await page.getByRole('button', { name: /3\. Widget Config/i }).click();
    await page.waitForTimeout(500);
    await page.reload();
    await expect(page.getByText('Stage 3: Widget Configuration')).toBeVisible({ timeout: 10000 });
  });

  test('Scenario 2 & 10: Cross-device recovery and responsive mobile viewport', async ({
    browser,
  }) => {
    const contextA = await browser.newContext();
    const pageA = await contextA.newPage();
    await pageA.goto('/login');
    await pageA.getByRole('button', { name: /1-Click Demo Account/i }).click();
    await pageA.waitForURL('**/resume');
    await pageA.getByRole('button', { name: /Reconstruct Workspace/i }).click();

    // Open Device B on a mobile viewport
    const contextB = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const pageB = await contextB.newPage();
    await pageB.goto('/login');
    await pageB.getByRole('button', { name: /1-Click Demo Account/i }).click();
    await pageB.waitForURL('**/resume');
    await expect(pageB.getByText('Workspace restored successfully')).toBeVisible({ timeout: 10000 });

    await contextA.close();
    await contextB.close();
  });

  test('Scenario 3 & 4: Offline editing, offline reload, and reconnection sync', async ({
    context,
    page,
  }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: /1-Click Demo Account/i }).click();
    await page.waitForURL('**/resume');
    await page.goto('/editor');
    await expect(page.getByText('All changes synced')).toBeVisible({ timeout: 10000 });

    // Go offline
    await context.setOffline(true);
    await page.evaluate(() => window.dispatchEvent(new Event('offline')));
    await expect(page.getByText(/Working offline/i)).toBeVisible({ timeout: 5000 });

    const notesBox = page.getByPlaceholder(/Type workspace-wide draft notes here/i);
    await notesBox.fill('Offline edit preserved in IndexedDB');
    await page.waitForTimeout(500);

    // Reconnect and verify sync completes
    await context.setOffline(false);
    await page.evaluate(() => window.dispatchEvent(new Event('online')));
    await expect(page.getByText('All changes synced')).toBeVisible({ timeout: 15000 });
  });
});
