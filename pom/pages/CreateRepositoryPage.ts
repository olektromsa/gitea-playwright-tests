import { expect, Locator } from '@playwright/test';
import BasePage from '../BasePage';

export default class CreateRepositoryPage extends BasePage {
    readonly ownerDropdown: Locator = this.page.locator('#repo_owner_dropdown');
    readonly repositoryNameField: Locator = this.page.locator('#repo_name');
    private readonly privateCheckbox: Locator = this.page.getByRole('checkbox', { name: 'Make repository private' });
    private readonly descriptionField: Locator = this.page.getByRole('textbox', { name: 'Description' });
    private readonly initRepositoryCheckbox: Locator = this.page.getByRole('checkbox', { name: /Initialize Repository/ });
    private readonly defaultBranchField: Locator = this.page.getByRole('textbox', { name: 'Default Branch' });
    private readonly createRepoButton: Locator = this.page.getByRole('button', { name: 'Create Repository' });
    readonly errorMessage: Locator = this.page.locator('.flash-error');

    /** Fomantic UI dropdown identified by the name of its hidden form input. */
    private dropdown(inputName: string): Locator {
        return this.page.locator('form .ui.dropdown').filter({ has: this.page.locator(`input[name="${inputName}"]`) });
    }
    private async selectDropdownValue(inputName: string, value: string) {
        const dropdown = this.dropdown(inputName);
        await dropdown.click();
        await dropdown.locator(`.item[data-value="${value}"]`).click();
        await this.page.keyboard.press('Escape');
        await expect(this.page.locator(`input[name="${inputName}"]`)).toHaveValue(new RegExp(`(^|,)${value}(,|$)`));
    }

    async openPage() {
        await this.page.goto('/repo/create');
    }
    async fillRepositoryName(name: string) {
        await this.repositoryNameField.fill(name);
    }
    async fillDescription(description: string) {
        await this.descriptionField.fill(description);
    }
    async makePrivate() {
        await this.privateCheckbox.check();
    }
    async selectIssueLabels(set: 'Default' | 'Advanced') {
        await this.selectDropdownValue('issue_labels', set);
    }
    async selectGitignore(template: string) {
        await this.selectDropdownValue('gitignores', template);
    }
    async selectLicense(license: string) {
        await this.selectDropdownValue('license', license);
    }
    async selectObjectFormat(format: 'sha1' | 'sha256') {
        await this.selectDropdownValue('object_format_name', format);
    }
    async initializeRepository(defaultBranch = 'main') {
        await this.initRepositoryCheckbox.check();
        await this.defaultBranchField.fill(defaultBranch);
    }
    async clickCreate() {
        await this.createRepoButton.click();
    }
}
