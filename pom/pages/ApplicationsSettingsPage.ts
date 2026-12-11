import { expect, Locator } from '@playwright/test';
import BasePage from '../BasePage';

/** User Settings → Applications: personal access tokens. */
export default class ApplicationsSettingsPage extends BasePage {
    private readonly tokenNameInput: Locator = this.page.locator('#name');
    private readonly writeScopeRadios: Locator = this.page.locator('input[type="radio"][name^="scope-"][value^="write:"]');
    private readonly generateTokenButton: Locator = this.page.getByRole('button', { name: 'Generate Token' });
    private readonly newTokenValue: Locator = this.page.locator('#new-access-token-value');

    async openPage() {
        await this.page.goto('/user/settings/applications');
    }

    /** Generates a token with write access to every scope and returns its value. */
    async generateTokenWithAllScopes(tokenName: string): Promise<string> {
        await this.generateTokenButton.click(); // expands the "Generate New Token" form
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
