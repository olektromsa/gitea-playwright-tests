import { test, expect } from '@playwright/test';

test('Install Gitea with basic settings', async ({ page }) => {
    test.setTimeout(120_000);

    // wait for Gitea container to start
    await expect(async () => {
        const response = await page.goto('/');
        expect(response?.ok()).toBe(true);
    }).toPass({ timeout: 60_000, intervals: [2_000, 5_000] });

    const wizardHeading = page.getByRole('heading', { name: 'Initial Configuration' });
    test.skip(!(await wizardHeading.isVisible()), 'Gitea is already installed');

    // registration is disabled by default in new Gitea versions
    await page.locator('input[name="disable_registration"]').uncheck();
    await page.locator('input[name="enable_update_checker"]').uncheck();

    await page.getByRole('button', { name: 'Install Gitea' }).click();

    // Gitea restarts after install
    await expect(async () => {
        await page.goto('/user/login');
        await expect(page.getByRole('heading', { name: 'Sign In' })).toBeVisible({ timeout: 5_000 });
    }).toPass({ timeout: 90_000, intervals: [2_000, 5_000] });
});
