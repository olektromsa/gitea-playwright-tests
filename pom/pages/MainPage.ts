import { expect, Locator } from '@playwright/test';
import BasePage from '../BasePage';

/** Dashboard shown to a signed-in user at "/". */
export default class MainPage extends BasePage {
    private readonly newRepositoryLink: Locator = this.page.getByRole('link', { name: 'New Repository' });
    readonly noActivityHeading: Locator = this.page.getByRole('heading', { name: 'No Activity' });

    async openPage() {
        await this.page.goto('/');
    }
    async clickNewRepository() {
        await this.newRepositoryLink.click();
        await expect(this.page).toHaveURL('/repo/create');
    }
}
