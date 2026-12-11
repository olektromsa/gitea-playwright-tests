import { test, expect } from '../../fixtures/ui.fixture';
import { MilestoneResponse } from '../../api/DTO/milestone.dto';
import { STORAGE_STATE, uniqueSuffix } from '../../test-data/users';

test.use({ storageState: STORAGE_STATE });

test.describe('Repository milestones page tests', () => {
    test('Create a milestone through the New Milestone form', { tag: '@MLS-36' }, async ({ page, milestonesPage, milestoneService, tempRepo }) => {
        const owner = tempRepo.owner.login;
        const title = `ui-milestone-${uniqueSuffix()}`;
        await milestonesPage.openPage(owner, tempRepo.name);
        await milestonesPage.clickNewMilestone();
        await milestonesPage.fillMilestoneForm({ title, dueDate: '2030-03-10', description: 'Created from UI' });
        await milestonesPage.clickCreateMilestone();

        await expect(page).toHaveURL(new RegExp(`/${owner}/${tempRepo.name}/milestones$`));
        await expect(milestonesPage.flash(`The milestone "${title}" has been created.`)).toBeVisible();
        const row = milestonesPage.milestoneRow(title);
        await expect(row).toBeVisible();
        await expect(milestonesPage.milestoneLink(title)).toHaveAttribute('href', new RegExp(`^/${owner}/${tempRepo.name}/milestone/\\d+$`));
        await expect(row).toContainText('Created from UI');
        await expect(milestonesPage.openTab(1)).toBeVisible();

        const response = await milestoneService.listMilestones(owner, tempRepo.name);
        expect(response.status()).toBe(200);
        const milestones: MilestoneResponse[] = await response.json();
        expect(milestones.map(milestone => milestone.title)).toContain(title);
    });

    test('Edit a milestone through the Edit form', { tag: '@MLS-37' }, async ({ milestonesPage, milestoneService, tempRepo }) => {
        const owner = tempRepo.owner.login;
        const suffix = uniqueSuffix();
        const createResponse = await milestoneService.createMilestone(owner, tempRepo.name, { title: `before-${suffix}` });
        expect(createResponse.status()).toBe(201);
        const milestone: MilestoneResponse = await createResponse.json();

        await milestonesPage.openEditPage(owner, tempRepo.name, milestone.id);
        await expect(milestonesPage.title).toHaveValue(`before-${suffix}`);
        await milestonesPage.fillMilestoneForm({ title: `after-${suffix}` });
        await milestonesPage.clickUpdateMilestone();

        await expect(milestonesPage.flash(`Milestone "after-${suffix}" has been updated.`)).toBeVisible();
        await expect(milestonesPage.milestoneLink(`after-${suffix}`)).toBeVisible();
        await expect(milestonesPage.milestoneLink(`before-${suffix}`)).toHaveCount(0);

        const getResponse = await milestoneService.getMilestone(owner, tempRepo.name, milestone.id);
        expect(getResponse.status()).toBe(200);
        const fetched: MilestoneResponse = await getResponse.json();
        expect(fetched.title).toBe(`after-${suffix}`);
    });

    test('Delete a milestone from the Milestones page', { tag: '@MLS-38' }, async ({ milestonesPage, milestoneService, tempRepo }) => {
        const owner = tempRepo.owner.login;
        const title = `ui-delete-${uniqueSuffix()}`;
        const createResponse = await milestoneService.createMilestone(owner, tempRepo.name, { title });
        expect(createResponse.status()).toBe(201);
        const milestone: MilestoneResponse = await createResponse.json();

        await milestonesPage.openPage(owner, tempRepo.name);
        await milestonesPage.clickDelete(title);
        await expect(milestonesPage.deleteModalHeader).toHaveText('Delete Milestone');
        await expect(milestonesPage.deleteModal).toContainText('Deleting a milestone removes it from all related issues. Continue?');
        await milestonesPage.confirmDelete();

        await expect(milestonesPage.flash('The milestone has been deleted.')).toBeVisible();
        await expect(milestonesPage.milestoneLink(title)).toHaveCount(0);

        const getResponse = await milestoneService.getMilestone(owner, tempRepo.name, milestone.id);
        expect(getResponse.status()).toBe(404);
    });
});
