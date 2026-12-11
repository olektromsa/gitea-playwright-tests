import { Locator } from '@playwright/test';
import BasePage from '../BasePage';

export default class SignInPage extends BasePage {
    readonly userNameField: Locator = this.page.locator('#user_name');
    readonly passwordField: Locator = this.page.locator('#password');
    private readonly signInButton: Locator = this.page.getByRole('button', { name: 'Sign In' });
    private readonly forgotPasswordLink: Locator = this.page.getByRole('link', { name: 'Forgot password?' });
    private readonly registerNowLink: Locator = this.page.getByRole('link', { name: 'Register now.' });
    readonly errorMessage: Locator = this.page.locator('.flash-error');

    async openPage() {
        await this.page.goto('/user/login');
    }
    async signIn(login: string, password: string) {
        await this.userNameField.fill(login);
        await this.passwordField.fill(password);
        await this.signInButton.click();
    }
    async clickSignIn() {
        await this.signInButton.click();
    }
    async clickForgotPasswordLink() {
        await this.forgotPasswordLink.click();
    }
    async clickRegisterNowLink() {
        await this.registerNowLink.click();
    }
}
