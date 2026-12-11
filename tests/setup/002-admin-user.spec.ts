import { test, expect } from '@playwright/test';
import RegisterPage from '../../pom/pages/RegisterPage';
import Header from '../../pom/modules/Header';
import UserSettingsMenu from '../../pom/modules/UserSettingsMenu';
import ApplicationsSettingsPage from '../../pom/pages/ApplicationsSettingsPage';
import { ADMIN_USER, STORAGE_STATE, saveToken } from '../../test-data/users';

test('Register admin user, save session and API token', async ({ page }) => {
    const registerPage = new RegisterPage(page);
    const header = new Header(page);

    await test.step('Register the first user (becomes admin)', async () => {
        await registerPage.openPage();
        await registerPage.register(ADMIN_USER.username, ADMIN_USER.email, ADMIN_USER.password);
        await header.expectSignedInAs(ADMIN_USER.username);
        await page.context().storageState({ path: STORAGE_STATE });
    });

    await test.step('Generate a personal access token via the UI', async () => {
        await header.openUserSettings();
        await new UserSettingsMenu(page).clickApplicationsMenuItem();
        const token = await new ApplicationsSettingsPage(page).generateTokenWithAllScopes('qa-auto-token');
        saveToken(token);
    });
});
