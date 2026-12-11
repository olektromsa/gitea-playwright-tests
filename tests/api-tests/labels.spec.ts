import { test, expect } from '../../fixtures/api.fixture';
import LabelService from '../../api/services/LabelService';
import { LabelFactory } from '../../api/factory/label.factory';
import { LabelRequest, LabelResponse } from '../../api/DTO/label.dto';
import { RepoResponse } from '../../api/DTO/repo.dto';
import { uniqueSuffix } from '../../test-data/users';

// Labels, issues and their links are removed together with tempRepo.

async function createLabel(labelService: LabelService, repo: RepoResponse, data: LabelRequest): Promise<LabelResponse> {
    const response = await labelService.createLabel(repo.owner.login, repo.name, data);
    expect(response.status(), `create label ${data.name}`).toBe(201);
    return response.json();
}

async function listLabelNames(labelService: LabelService, repo: RepoResponse): Promise<string[]> {
    const response = await labelService.listLabels(repo.owner.login, repo.name);
    expect(response.status()).toBe(200);
    const labels: LabelResponse[] = await response.json();
    return labels.map(label => label.name);
}

async function listIssueLabelNames(labelService: LabelService, repo: RepoResponse, index: number): Promise<string[]> {
    const response = await labelService.listIssueLabels(repo.owner.login, repo.name, index);
    expect(response.status()).toBe(200);
    const labels: LabelResponse[] = await response.json();
    return labels.map(label => label.name);
}

test.describe('Labels API tests', () => {
    test('Create a label with name, color and description', { tag: '@LBL-01' }, async ({ labelService, tempRepo }) => {
        const name = `bug-${uniqueSuffix()}`;
        const createResponse = await labelService.createLabel(tempRepo.owner.login, tempRepo.name, {
            name,
            color: '#e11d21',
            description: 'Something is broken',
        });
        expect(createResponse.status()).toBe(201);
        const created: LabelResponse = await createResponse.json();
        expect(created).toMatchObject({
            name,
            color: 'e11d21',
            description: 'Something is broken',
            exclusive: false,
            is_archived: false,
        });
        expect(typeof created.id).toBe('number');

        const getResponse = await labelService.getLabel(tempRepo.owner.login, tempRepo.name, created.id);
        expect(getResponse.status()).toBe(200);
        const fetched: LabelResponse = await getResponse.json();
        expect(fetched).toMatchObject({
            id: created.id,
            name,
            color: 'e11d21',
            description: 'Something is broken',
        });
    });

    test('List labels returns all repo labels sorted by name with a total count', { tag: '@LBL-02' }, async ({ labelService, tempRepo }) => {
        await createLabel(labelService, tempRepo, { name: 'b-label', color: '#00aabb' });
        await createLabel(labelService, tempRepo, { name: 'a-label', color: '#00aabb' });

        const response = await labelService.listLabels(tempRepo.owner.login, tempRepo.name);
        expect(response.status()).toBe(200);
        expect(response.headers()['x-total-count']).toBe('2');
        const labels: LabelResponse[] = await response.json();
        expect(labels.map(label => label.name)).toEqual(['a-label', 'b-label']);
    });

    test('Label color is stored as lowercase 6-digit hex without `#`', { tag: '@LBL-03' }, async ({ labelService, tempRepo }) => {
        const suffix = uniqueSuffix();
        const shortResponse = await labelService.createLabel(tempRepo.owner.login, tempRepo.name, { name: `short-${suffix}`, color: '#abc' });
        expect(shortResponse.status()).toBe(201);
        const shortLabel: LabelResponse = await shortResponse.json();
        expect(shortLabel.color).toBe('aabbcc');

        const upperResponse = await labelService.createLabel(tempRepo.owner.login, tempRepo.name, { name: `upper-${suffix}`, color: '#AABBCC' });
        expect(upperResponse.status()).toBe(201);
        const upperLabel: LabelResponse = await upperResponse.json();
        expect(upperLabel.color).toBe('aabbcc');
    });

    test('Create a label without a name is rejected', { tag: '@LBL-04' }, async ({ labelService, tempRepo }) => {
        const emptyNameResponse = await labelService.createLabel(tempRepo.owner.login, tempRepo.name, { name: '', color: '#e11d21' });
        expect(emptyNameResponse.status()).toBe(422);
        const emptyNameBody = await emptyNameResponse.json();
        expect(emptyNameBody.message).toContain('[Name]: Required');

        const noNameResponse = await labelService.createLabel(tempRepo.owner.login, tempRepo.name, { color: '#e11d21' });
        expect(noNameResponse.status()).toBe(422);
        const noNameBody = await noNameResponse.json();
        expect(noNameBody.message).toContain('[Name]: Required');

        const names = await listLabelNames(labelService, tempRepo);
        expect(names).toEqual([]);
    });

    test('Create a label without a color is rejected', { tag: '@LBL-05' }, async ({ labelService, tempRepo }) => {
        const name = `no-color-${uniqueSuffix()}`;
        const emptyColorResponse = await labelService.createLabel(tempRepo.owner.login, tempRepo.name, { name, color: '' });
        expect(emptyColorResponse.status()).toBe(422);
        const emptyColorBody = await emptyColorResponse.json();
        expect(emptyColorBody.message).toContain('[Color]: Required');

        const noColorResponse = await labelService.createLabel(tempRepo.owner.login, tempRepo.name, { name });
        expect(noColorResponse.status()).toBe(422);
        const noColorBody = await noColorResponse.json();
        expect(noColorBody.message).toContain('[Color]: Required');
    });

    test('Create a label with an invalid color is rejected', { tag: '@LBL-06' }, async ({ labelService, tempRepo }) => {
        const name = `bad-color-${uniqueSuffix()}`;
        const response = await labelService.createLabel(tempRepo.owner.login, tempRepo.name, { name, color: '#zzz' });
        expect(response.status()).toBe(422);
        const body = await response.json();
        expect(body.message).toContain('invalid color: #zzz');

        const names = await listLabelNames(labelService, tempRepo);
        expect(names).not.toContain(name);
    });

    test('Create a label with a 51-character name is rejected', { tag: '@LBL-07' }, async ({ labelService, tempRepo }) => {
        // Observed on 28.4.0: the API returns 201 and stores the 51-character name (no 50-character limit as in the web form)
        test.fail();
        const name = 'a'.repeat(51);
        const response = await labelService.createLabel(tempRepo.owner.login, tempRepo.name, { name, color: '#e11d21' });
        expect(response.status()).toBe(422);

        const names = await listLabelNames(labelService, tempRepo);
        expect(names).not.toContain(name);
    });

    test("Update a label's name, color and description", { tag: '@LBL-08' }, async ({ labelService, tempRepo }) => {
        const suffix = uniqueSuffix();
        const label = await createLabel(labelService, tempRepo, { name: `old-${suffix}`, color: '#e11d21', description: 'old' });
        const expected = { name: `new-${suffix}`, color: '00aabb', description: 'new' };

        const updateResponse = await labelService.updateLabel(tempRepo.owner.login, tempRepo.name, label.id, {
            name: `new-${suffix}`,
            color: '#00aabb',
            description: 'new',
        });
        expect(updateResponse.status()).toBe(200);
        const updated: LabelResponse = await updateResponse.json();
        expect(updated).toMatchObject(expected);

        const getResponse = await labelService.getLabel(tempRepo.owner.login, tempRepo.name, label.id);
        expect(getResponse.status()).toBe(200);
        const fetched: LabelResponse = await getResponse.json();
        expect(fetched).toMatchObject(expected);
    });

    test('Update a label with an empty name is rejected', { tag: '@LBL-09' }, async ({ labelService, tempRepo }) => {
        // Observed on 28.4.0: PATCH returns 200 and saves an empty name
        test.fail();
        const name = `keep-${uniqueSuffix()}`;
        const label = await createLabel(labelService, tempRepo, LabelFactory.create({ name }));

        const updateResponse = await labelService.updateLabel(tempRepo.owner.login, tempRepo.name, label.id, { name: '' });
        expect(updateResponse.status()).toBe(422);

        const getResponse = await labelService.getLabel(tempRepo.owner.login, tempRepo.name, label.id);
        const fetched: LabelResponse = await getResponse.json();
        expect(fetched.name).toBe(name);
    });

    test('Delete a label', { tag: '@LBL-10' }, async ({ labelService, tempRepo }) => {
        const name = `delete-me-${uniqueSuffix()}`;
        const label = await createLabel(labelService, tempRepo, LabelFactory.create({ name }));

        const deleteResponse = await labelService.deleteLabel(tempRepo.owner.login, tempRepo.name, label.id);
        expect(deleteResponse.status()).toBe(204);

        const getResponse = await labelService.getLabel(tempRepo.owner.login, tempRepo.name, label.id);
        expect(getResponse.status()).toBe(404);

        const names = await listLabelNames(labelService, tempRepo);
        expect(names).not.toContain(name);
    });

    test('Delete a non-existent label returns 404', { tag: '@LBL-11' }, async ({ labelService, tempRepo }) => {
        // Observed on 28.4.0: DELETE returns 204 for an already deleted label id
        test.fail();
        const label = await createLabel(labelService, tempRepo, LabelFactory.create());
        const firstDelete = await labelService.deleteLabel(tempRepo.owner.login, tempRepo.name, label.id);
        expect(firstDelete.status()).toBe(204);

        const response = await labelService.deleteLabel(tempRepo.owner.login, tempRepo.name, label.id);
        expect(response.status()).toBe(404);
    });

    test('Get a non-existent label returns 404', { tag: '@LBL-12' }, async ({ labelService, tempRepo }) => {
        const label = await createLabel(labelService, tempRepo, LabelFactory.create());
        const deleteResponse = await labelService.deleteLabel(tempRepo.owner.login, tempRepo.name, label.id);
        expect(deleteResponse.status()).toBe(204);

        const response = await labelService.getLabel(tempRepo.owner.login, tempRepo.name, label.id);
        expect(response.status()).toBe(404);
        const body = await response.json();
        expect(body.message).toContain('label does not exist');
    });

    test('Create a label without a token is rejected with 401', { tag: '@LBL-13' }, async ({ labelService, anonLabelService, tempRepo }) => {
        const name = `anon-${uniqueSuffix()}`;
        const response = await anonLabelService.createLabel(tempRepo.owner.login, tempRepo.name, { name, color: '#e11d21' });
        expect(response.status()).toBe(401);
        const body = await response.json();
        expect(body.message).toContain('token is required');

        const names = await listLabelNames(labelService, tempRepo);
        expect(names).not.toContain(name);
    });

    test('Anonymous user cannot list labels of a private repository', { tag: '@LBL-14' }, async ({ repoService, labelService, anonLabelService, tempRepo }) => {
        const patchResponse = await repoService.patchRepo(tempRepo.owner.login, tempRepo.name, { private: true });
        expect(patchResponse.status()).toBe(200);
        await createLabel(labelService, tempRepo, LabelFactory.create());

        const response = await anonLabelService.listLabels(tempRepo.owner.login, tempRepo.name);
        expect(response.status()).toBe(404);
    });

    test('Create a label in an archived repository is rejected with 423', { tag: '@LBL-15' }, async ({ repoService, labelService, tempRepo }) => {
        const patchResponse = await repoService.patchRepo(tempRepo.owner.login, tempRepo.name, { archived: true });
        expect(patchResponse.status()).toBe(200);

        const response = await labelService.createLabel(tempRepo.owner.login, tempRepo.name, {
            name: `archived-${uniqueSuffix()}`,
            color: '#e11d21',
        });
        expect(response.status()).toBe(423);
        const body = await response.json();
        expect(body.message).toContain('repo is archived');
    });
});

test.describe('Issue labels API tests', () => {
    test('Add a label to an issue by ID', { tag: '@LBL-16' }, async ({ labelService, tempRepo, tempIssue }) => {
        const name = `bug-${uniqueSuffix()}`;
        const label = await createLabel(labelService, tempRepo, LabelFactory.create({ name }));

        const addResponse = await labelService.addIssueLabels(tempRepo.owner.login, tempRepo.name, tempIssue.number, { labels: [label.id] });
        expect(addResponse.status()).toBe(200);
        const issueLabels: LabelResponse[] = await addResponse.json();
        expect(issueLabels.map(l => l.name)).toContain(name);

        const names = await listIssueLabelNames(labelService, tempRepo, tempIssue.number);
        expect(names).toEqual([name]);
    });

    test('Add labels to an issue with mixed IDs and names is rejected', { tag: '@LBL-17' }, async ({ labelService, tempRepo, tempIssue }) => {
        const suffix = uniqueSuffix();
        const one = await createLabel(labelService, tempRepo, LabelFactory.create({ name: `one-${suffix}` }));
        await createLabel(labelService, tempRepo, LabelFactory.create({ name: `two-${suffix}` }));

        const response = await labelService.addIssueLabels(tempRepo.owner.login, tempRepo.name, tempIssue.number, {
            labels: [one.id, `two-${suffix}`],
        });
        expect(response.status()).toBe(400);
        const body = await response.json();
        expect(body.message).toContain('labels should be an array of strings or integers');

        const names = await listIssueLabelNames(labelService, tempRepo, tempIssue.number);
        expect(names).toEqual([]);
    });

    test('Remove a label from an issue', { tag: '@LBL-18' }, async ({ labelService, tempRepo, tempIssue }) => {
        const suffix = uniqueSuffix();
        const one = await createLabel(labelService, tempRepo, LabelFactory.create({ name: `one-${suffix}` }));
        const two = await createLabel(labelService, tempRepo, LabelFactory.create({ name: `two-${suffix}` }));
        const addResponse = await labelService.addIssueLabels(tempRepo.owner.login, tempRepo.name, tempIssue.number, { labels: [one.id, two.id] });
        expect(addResponse.status()).toBe(200);

        const removeResponse = await labelService.removeIssueLabel(tempRepo.owner.login, tempRepo.name, tempIssue.number, one.id);
        expect(removeResponse.status()).toBe(204);

        const issueLabelNames = await listIssueLabelNames(labelService, tempRepo, tempIssue.number);
        expect(issueLabelNames).toEqual([`two-${suffix}`]);

        const repoLabelNames = await listLabelNames(labelService, tempRepo);
        expect(repoLabelNames).toContain(`one-${suffix}`);
    });

    test('Adding an exclusive scoped label replaces the label of the same scope on an issue', { tag: '@LBL-19' }, async ({ labelService, tempRepo, tempIssue }) => {
        const high = await createLabel(labelService, tempRepo, LabelFactory.create({ name: 'priority/high', exclusive: true }));
        const low = await createLabel(labelService, tempRepo, LabelFactory.create({ name: 'priority/low', exclusive: true }));
        const attachResponse = await labelService.addIssueLabels(tempRepo.owner.login, tempRepo.name, tempIssue.number, { labels: [high.id] });
        expect(attachResponse.status()).toBe(200);

        const addResponse = await labelService.addIssueLabels(tempRepo.owner.login, tempRepo.name, tempIssue.number, { labels: [low.id] });
        expect(addResponse.status()).toBe(200);

        const names = await listIssueLabelNames(labelService, tempRepo, tempIssue.number);
        expect(names).toContain('priority/low');
        expect(names).not.toContain('priority/high');
    });

    test('Deleting a label removes it from issues', { tag: '@LBL-20' }, async ({ labelService, tempRepo, tempIssue }) => {
        const label = await createLabel(labelService, tempRepo, LabelFactory.create({ name: `bug-${uniqueSuffix()}` }));
        const addResponse = await labelService.addIssueLabels(tempRepo.owner.login, tempRepo.name, tempIssue.number, { labels: [label.id] });
        expect(addResponse.status()).toBe(200);

        const deleteResponse = await labelService.deleteLabel(tempRepo.owner.login, tempRepo.name, label.id);
        expect(deleteResponse.status()).toBe(204);

        const issueLabelsResponse = await labelService.listIssueLabels(tempRepo.owner.login, tempRepo.name, tempIssue.number);
        expect(issueLabelsResponse.status()).toBe(200);
        const issueLabels: LabelResponse[] = await issueLabelsResponse.json();
        expect(issueLabels).toEqual([]);
    });
});
