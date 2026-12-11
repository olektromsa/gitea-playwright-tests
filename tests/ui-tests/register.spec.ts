import { test, expect } from '../../fixtures/ui.fixture';
import { UserFactory } from '../../api/factory/user.factory';
import { ADMIN_USER } from '../../test-data/users';

test.describe('Registration', () => {
    test('new user can register and is signed in', async ({ registerPage, header, userService }) => {
        const user = UserFactory.create();
        await registerPage.register(user.username, user.email, user.password);
        await header.expectSignedInAs(user.username);
        await userService.deleteUserAsAdmin(user.username);
    });

    test('already taken username is rejected', async ({ registerPage, page }) => {
        const user = UserFactory.create({ username: ADMIN_USER.username });
        await registerPage.register(user.username, user.email, user.password);
        await expect(registerPage.errorMessage).toContainText('The username is already taken.');
        await expect(page).toHaveURL('/user/sign_up');
    });

    test('mismatched password confirmation is rejected', async ({ registerPage, page }) => {
        const user = UserFactory.create();
        await registerPage.register(user.username, user.email, user.password, `${user.password}-typo`);
        await expect(registerPage.errorMessage).toContainText('The passwords do not match.');
        await expect(page).toHaveURL('/user/sign_up');
    });

    test('"Sign in now!" opens the sign-in page', async ({ registerPage, page }) => {
        await registerPage.clickSignInNowLink();
        await expect(page).toHaveURL('/user/login');
    });
});
