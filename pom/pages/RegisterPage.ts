import { Locator } from '@playwright/test';
import BasePage from '../BasePage';

export default class RegisterPage extends BasePage {
    private readonly userNameField: Locator = this.page.locator('#user_name');
    private readonly emailField: Locator = this.page.locator('#email');
    private readonly passwordField: Locator = this.page.locator('#password');
    private readonly confirmPasswordField: Locator = this.page.locator('#retype');
    private readonly registerButton: Locator = this.page.getByRole('button', { name: 'Register Account' });
    private readonly signInNowLink: Locator = this.page.getByRole('link', { name: 'Sign in now!' });
    readonly errorMessage: Locator = this.page.locator('.flash-error');

    async openPage() {
        await this.page.goto('/user/sign_up');
    }
    async register(username: string, email: string, password: string, confirmPassword = password) {
        await this.userNameField.fill(username);
        await this.emailField.fill(email);
        await this.passwordField.fill(password);
        await this.confirmPasswordField.fill(confirmPassword);
        await this.registerButton.click();
    }
    /** Kept for the setup project. */
    async registerNewUser(username: string, email: string, password: string) {
        await this.register(username, email, password);
    }
    async clickSignInNowLink() {
        await this.signInNowLink.click();
    }
}
