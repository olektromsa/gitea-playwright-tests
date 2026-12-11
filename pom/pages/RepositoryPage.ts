import { Locator } from '@playwright/test';
import BasePage from '../BasePage';

export default class RepositoryPage extends BasePage {
    readonly emptyRepoGuide: Locator = this.page.getByRole('heading', { name: 'Quick Guide' });

    async openPage(owner: string, repo: string) {
        await this.page.goto(`/${owner}/${repo}`);
    }
    file(name: string): Locator {
        return this.page.getByRole('link', { name, exact: true }).and(this.page.getByTitle(name, { exact: true }));
    }
}
