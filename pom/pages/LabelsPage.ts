import { expect, Locator } from '@playwright/test';
import BasePage from '../BasePage';

export default class LabelsPage extends BasePage {
    private readonly newLabelButton: Locator = this.page.getByRole('button', { name: 'New Label' });
    readonly labelModal: Locator = this.page.locator('#issue-label-edit-modal');
    private readonly nameField: Locator = this.labelModal.getByPlaceholder('Label name');
    private readonly descriptionField: Locator = this.labelModal.getByPlaceholder('Description', { exact: true });
    private readonly colorField: Locator = this.labelModal.locator('input[name="color"]');
    private readonly saveButton: Locator = this.labelModal.getByRole('button', { name: 'Save' });
    readonly labelCountHeader: Locator = this.page.getByRole('heading').filter({ hasText: /\d+ labels/ });
    readonly emptyStateText: Locator = this.page.getByText("No labels exist yet. Create a label with 'New Label' or use a predefined label set:");
    private readonly labelSetDropdown: Locator = this.page.locator('form .ui.selection.dropdown').filter({ has: this.page.locator('input[name="template_name"]') });
    private readonly useLabelSetButton: Locator = this.page.getByRole('button', { name: 'Use Label Set' });

    async openPage(owner: string, repo: string) {
        await this.page.goto(`/${owner}/${repo}/labels`);
    }
    async clickNewLabel() {
        await this.newLabelButton.click();
        await expect(this.labelModal).toBeVisible();
    }
    async fillLabelForm(label: { name: string; description?: string; color?: string }) {
        await this.nameField.fill(label.name);
        if (label.description !== undefined) await this.descriptionField.fill(label.description);
        if (label.color !== undefined) await this.colorField.fill(label.color);
    }
    async clickSave() {
        await this.saveButton.click();
    }
    async selectLabelSet(set: 'Default' | 'Advanced') {
        await this.labelSetDropdown.click();
        await this.labelSetDropdown.locator(`.item[data-value="${set}"]`).click();
        await expect(this.page.locator('input[name="template_name"]')).toHaveValue(set);
    }
    async clickUseLabelSet() {
        await this.useLabelSetButton.click();
    }
    labelRow(name: string): Locator {
        return this.page.getByRole('listitem').filter({ has: this.page.getByText(name, { exact: true }) });
    }
}
