import test, { expect } from "@playwright/test";

test('install Gitea with basic settings', async ({ page }) => {
    test.setTimeout(120_000);
    // Fresh container: wait until Gitea is up and shows the Initial Configuration wizard
    // (SQLite is preselected in the Docker image).
    await expect(async () => {
        await page.goto('/');
        await expect(page.getByRole('heading', { name: 'Initial Configuration' })).toBeVisible({ timeout: 5_000 });
    }).toPass({ timeout: 60_000, intervals: [2_000, 5_000] });

    // Recent Gitea versions disable self-registration by default — keep it enabled,
    // so the setup project can register the test user (the first user becomes admin).
    await page.locator('input[name="disable_registration"]').uncheck();
    await page.locator('input[name="enable_update_checker"]').uncheck();

    await page.getByRole('button', { name: 'Install Gitea' }).click();

    // After installation Gitea restarts; poll until the sign-in page is served.
    await expect(async () => {
        await page.goto('/user/login');
        await expect(page.getByRole('heading', { name: 'Sign In' })).toBeVisible({ timeout: 5_000 });
    }).toPass({ timeout: 90_000, intervals: [2_000, 5_000] });
});
