import { expect, Locator } from '@playwright/test';
import BasePage from '../BasePage';

export default class ApplicationsSettingsPage extends BasePage {
    private readonly generateNewTokenHeading: Locator = this.page.getByRole('heading', { name: 'Generate New Token' });
    private readonly tokenNameInput: Locator = this.page.locator('#name');
    private readonly writeScopeRadios: Locator = this.page.locator('input[type="radio"][name^="scope-"][value^="write:"]');
    private readonly generateTokenButton: Locator = this.page.getByRole('button', { name: 'Generate Token' });
    private readonly newTokenValue: Locator = this.page.locator('#new-access-token-value');

    async openPage() {
        await this.page.goto('/user/settings/applications');
    }

    private async openGenerateTokenForm() {
        if (await this.tokenNameInput.isVisible()) {
            return;
        }
        // the form is collapsed under a heading when the user already has tokens
        if (await this.generateNewTokenHeading.isVisible()) {
            await this.generateNewTokenHeading.click();
        } else {
            await this.generateTokenButton.click();
        }
        await expect(this.tokenNameInput).toBeVisible();
    }

    async generateTokenWithAllScopes(tokenName: string): Promise<string> {
        await this.openGenerateTokenForm();
        await this.tokenNameInput.fill(tokenName);
        const count = await this.writeScopeRadios.count();
        expect(count, 'token scopes are listed').toBeGreaterThan(0);
        for (let i = 0; i < count; i++) {
            await this.writeScopeRadios.nth(i).check();
        }
        await this.generateTokenButton.click();
        await expect(this.newTokenValue).toHaveText(/^[0-9a-f]{40}$/);
        return (await this.newTokenValue.textContent())!.trim();
    }
}
