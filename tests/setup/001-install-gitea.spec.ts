import { test, expect } from '@playwright/test';

test('Install Gitea with basic settings', async ({ page }) => {
    test.setTimeout(150_000);

    const wizardHeading = page.getByRole('heading', { name: 'Initial Configuration' });
    const exploreLink = page.getByRole('link', { name: 'Explore' });

    // wait for Gitea container to start: it shows either the install wizard or the normal site
    await expect(async () => {
        await page.goto('/');
        await expect(wizardHeading.or(exploreLink)).toBeVisible({ timeout: 5_000 });
    }).toPass({ timeout: 60_000, intervals: [2_000, 5_000] });

    test.skip(!(await wizardHeading.isVisible()), 'Gitea is already installed');

    // a plain `gitea web` suggests MySQL, the Docker image suggests SQLite
    const dbTypeDropdown = page.locator('.ui.dropdown').filter({ has: page.locator('#db_type') });
    if ((await page.locator('#db_type').inputValue()) !== 'sqlite3') {
        await dbTypeDropdown.click();
        await dbTypeDropdown.locator('.item[data-value="sqlite3"]').click();
    }
    await expect(page.locator('#db_type')).toHaveValue('sqlite3');

    // registration is disabled by default in new Gitea versions
    await page.locator('input[name="disable_registration"]').uncheck();
    await page.locator('input[name="enable_update_checker"]').uncheck();

    await page.getByRole('button', { name: 'Install Gitea' }).click();

    // Gitea restarts after install, until then every URL still shows the wizard
    await expect(async () => {
        await page.goto('/user/sign_up');
        await expect(page.locator('#user_name')).toBeVisible({ timeout: 5_000 });
    }).toPass({ timeout: 90_000, intervals: [2_000, 5_000] });
});
