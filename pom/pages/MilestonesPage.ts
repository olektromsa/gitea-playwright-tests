import { expect, Locator } from '@playwright/test';
import BasePage from '../BasePage';

export default class MilestonesPage extends BasePage {
    private readonly newMilestoneLink: Locator = this.page.getByRole('link', { name: 'New Milestone' });
    private readonly titleField: Locator = this.page.getByPlaceholder('Title', { exact: true });
    private readonly dueDateField: Locator = this.page.locator('input[name="deadline"]');
    private readonly descriptionField: Locator = this.page.getByRole('textbox', { name: 'Description' });
    private readonly createButton: Locator = this.page.getByRole('button', { name: 'Create Milestone' });
    private readonly updateButton: Locator = this.page.getByRole('button', { name: 'Update Milestone' });
    // the confirm dialog is a visible copy of the hidden #repo-milestone-delete-modal template
    readonly deleteModal: Locator = this.page.locator('.ui.modal').filter({ hasText: 'Delete Milestone', visible: true });
    readonly deleteModalHeader: Locator = this.deleteModal.locator('.header');
    private readonly milestoneList: Locator = this.page.locator('.milestone-list');

    async openPage(owner: string, repo: string) {
        await this.page.goto(`/${owner}/${repo}/milestones`);
    }
    async openEditPage(owner: string, repo: string, id: number) {
        await this.page.goto(`/${owner}/${repo}/milestones/${id}/edit`);
    }
    async clickNewMilestone() {
        await this.newMilestoneLink.click();
        await expect(this.titleField).toBeVisible();
    }
    async fillMilestoneForm(milestone: { title: string; dueDate?: string; description?: string }) {
        await this.titleField.fill(milestone.title);
        if (milestone.dueDate !== undefined) await this.dueDateField.fill(milestone.dueDate);
        if (milestone.description !== undefined) await this.descriptionField.fill(milestone.description);
    }
    async clickCreateMilestone() {
        await this.createButton.click();
    }
    async clickUpdateMilestone() {
        await this.updateButton.click();
    }
    async clickDelete(title: string) {
        await this.milestoneRow(title).getByRole('link', { name: 'Delete', exact: true }).click();
        await expect(this.deleteModal).toBeVisible();
    }
    async confirmDelete() {
        await this.deleteModal.getByRole('button', { name: 'Yes' }).click();
    }
    get title(): Locator {
        return this.titleField;
    }
    flash(text: string): Locator {
        return this.page.getByText(text, { exact: true });
    }
    openTab(count: number): Locator {
        return this.page.getByRole('link', { name: `${count} Open` });
    }
    milestoneLink(title: string): Locator {
        return this.milestoneList.getByRole('link', { name: title, exact: true });
    }
    milestoneRow(title: string): Locator {
        return this.milestoneList.locator(':scope > .item').filter({ has: this.page.getByRole('link', { name: title, exact: true }) });
    }
}
