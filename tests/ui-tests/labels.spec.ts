import { test, expect } from '../../fixtures/ui.fixture';
import { LabelResponse } from '../../api/DTO/label.dto';
import { STORAGE_STATE, uniqueSuffix } from '../../test-data/users';

test.use({ storageState: STORAGE_STATE });

test.describe('Repository labels page tests', () => {
    test('Create a label through the New Label form', { tag: '@LBL-21' }, async ({ labelsPage, labelService, tempRepo }) => {
        const name = `ui-label-${uniqueSuffix()}`;
        await labelsPage.openPage(tempRepo.owner.login, tempRepo.name);
        await labelsPage.clickNewLabel();
        await labelsPage.fillLabelForm({ name, description: 'Created from UI', color: '#e11d21' });
        await labelsPage.clickSave();

        await expect(labelsPage.labelModal).toBeHidden();
        const row = labelsPage.labelRow(name);
        await expect(row).toBeVisible();
        await expect(row).toContainText('Created from UI');
        await expect(labelsPage.labelCountHeader).toHaveText(/^\s*1 labels/);

        const response = await labelService.listLabels(tempRepo.owner.login, tempRepo.name);
        expect(response.status()).toBe(200);
        const labels: LabelResponse[] = await response.json();
        const created = labels.find(label => label.name === name);
        expect(created?.color).toBe('e11d21');
    });

    test('Apply the Default label set to a repository without labels', { tag: '@LBL-22' }, async ({ labelsPage, tempRepo }) => {
        await labelsPage.openPage(tempRepo.owner.login, tempRepo.name);
        await expect(labelsPage.emptyStateText).toBeVisible();

        await labelsPage.selectLabelSet('Default');
        await labelsPage.clickUseLabelSet();

        for (const name of ['bug', 'duplicate', 'enhancement', 'help wanted', 'invalid', 'question', 'wontfix']) {
            await expect(labelsPage.labelRow(name)).toBeVisible();
        }
        await expect(labelsPage.labelCountHeader).toHaveText(/^\s*7 labels/);
    });
});
