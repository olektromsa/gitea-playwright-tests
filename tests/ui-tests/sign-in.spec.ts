import { test, expect } from '../../fixtures/ui.fixture';
import { ADMIN_USER } from '../../test-data/users';

test.describe('Sign in', () => {
    test('sign in with username', async ({ signInPage, header }) => {
        await signInPage.signIn(ADMIN_USER.username, ADMIN_USER.password);
        await header.expectSignedInAs(ADMIN_USER.username);
    });

    test('sign in with email', async ({ signInPage, header }) => {
        await signInPage.signIn(ADMIN_USER.email, ADMIN_USER.password);
        await header.expectSignedInAs(ADMIN_USER.username);
    });

    test('wrong password shows an error and keeps the user signed out', async ({ signInPage, header, page }) => {
        await signInPage.signIn(ADMIN_USER.username, 'wrong-password');
        await expect(signInPage.errorMessage).toHaveText('Username or password is incorrect.');
        await expect(page).toHaveURL('/user/login');
        await expect(header.signInLink).toBeVisible();
    });

    test('empty username is not submitted', async ({ signInPage, page }) => {
        await signInPage.passwordField.fill(ADMIN_USER.password);
        await signInPage.clickSignIn();
        await signInPage.expectValueMissing(signInPage.userNameField);
        await expect(page).toHaveURL('/user/login');
    });

    test('empty password is not submitted', async ({ signInPage, page }) => {
        await signInPage.userNameField.fill(ADMIN_USER.username);
        await signInPage.clickSignIn();
        await signInPage.expectValueMissing(signInPage.passwordField);
        await expect(page).toHaveURL('/user/login');
    });

    test('"Forgot password?" opens the account recovery page', async ({ signInPage, page }) => {
        await signInPage.clickForgotPasswordLink();
        await expect(page).toHaveURL('/user/forgot_password');
    });

    test('"Register now." opens the registration page', async ({ signInPage, page }) => {
        await signInPage.clickRegisterNowLink();
        await expect(page).toHaveURL('/user/sign_up');
    });
});
