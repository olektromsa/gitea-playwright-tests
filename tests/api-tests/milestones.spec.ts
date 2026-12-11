import { test, expect } from '../../fixtures/api.fixture';
import MilestoneService from '../../api/services/MilestoneService';
import IssueService from '../../api/services/IssueService';
import { MilestoneFactory } from '../../api/factory/milestone.factory';
import { MilestoneListQuery, MilestoneRequest, MilestoneResponse } from '../../api/DTO/milestone.dto';
import { IssueRequest, IssueResponse } from '../../api/DTO/issue.dto';
import { RepoResponse } from '../../api/DTO/repo.dto';
import { uniqueSuffix } from '../../test-data/users';

// Milestones and issues are removed together with tempRepo.

const WRITE_PERMISSION_ERROR = 'user should have a permission to write to a repo';

async function createMilestone(milestoneService: MilestoneService, repo: RepoResponse, data: MilestoneRequest): Promise<MilestoneResponse> {
    const response = await milestoneService.createMilestone(repo.owner.login, repo.name, data);
    expect(response.status(), `create milestone ${data.title}`).toBe(201);
    return response.json();
}

async function getMilestone(milestoneService: MilestoneService, repo: RepoResponse, id: number | string): Promise<MilestoneResponse> {
    const response = await milestoneService.getMilestone(repo.owner.login, repo.name, id);
    expect(response.status(), `get milestone ${id}`).toBe(200);
    return response.json();
}

async function listMilestoneTitles(milestoneService: MilestoneService, repo: RepoResponse, query: MilestoneListQuery = { state: 'all' }): Promise<string[]> {
    const response = await milestoneService.listMilestones(repo.owner.login, repo.name, query);
    expect(response.status()).toBe(200);
    const milestones: MilestoneResponse[] = await response.json();
    return milestones.map(milestone => milestone.title);
}

async function createIssue(issueService: IssueService, repo: RepoResponse, data: IssueRequest): Promise<IssueResponse> {
    const response = await issueService.createIssue(repo.owner.login, repo.name, data);
    expect(response.status(), `create issue ${data.title}`).toBe(201);
    return response.json();
}

async function listIssueTitles(issueService: IssueService, repo: RepoResponse, milestones: string): Promise<string[]> {
    const response = await issueService.listIssues(repo.owner.login, repo.name, { state: 'all', milestones });
    expect(response.status()).toBe(200);
    const issues: IssueResponse[] = await response.json();
    return issues.map(issue => issue.title);
}

test.describe('Milestones API tests', () => {
    test('Create a milestone with title, description and due date', { tag: '@MLS-01' }, async ({ milestoneService, tempRepo }) => {
        const title = `v1.0-${uniqueSuffix()}`;
        const dueOn = '2030-01-15T12:00:00Z';
        const createResponse = await milestoneService.createMilestone(tempRepo.owner.login, tempRepo.name, {
            title,
            description: 'First release',
            due_on: dueOn,
        });
        expect(createResponse.status()).toBe(201);
        const created: MilestoneResponse = await createResponse.json();
        expect(created).toMatchObject({
            title,
            description: 'First release',
            state: 'open',
            open_issues: 0,
            closed_issues: 0,
            closed_at: null,
        });
        expect(typeof created.id).toBe('number');
        expect(Date.parse(created.due_on ?? '')).toBe(Date.parse(dueOn));

        const fetched = await getMilestone(milestoneService, tempRepo, created.id);
        expect(fetched).toMatchObject({ id: created.id, title, description: 'First release', state: 'open' });
        expect(Date.parse(fetched.due_on ?? '')).toBe(Date.parse(dueOn));
    });

    test('Create a milestone with only a title has no due date and an empty description', { tag: '@MLS-02' }, async ({ milestoneService, tempRepo }) => {
        const title = `plain-${uniqueSuffix()}`;
        const response = await milestoneService.createMilestone(tempRepo.owner.login, tempRepo.name, { title });
        expect(response.status()).toBe(201);
        const created: MilestoneResponse = await response.json();
        expect(created).toMatchObject({ title, description: '', due_on: null, state: 'open' });
    });

    test('Create a milestone in the closed state sets closed_at', { tag: '@MLS-03' }, async ({ milestoneService, tempRepo }) => {
        const response = await milestoneService.createMilestone(tempRepo.owner.login, tempRepo.name, { title: `closed-${uniqueSuffix()}`, state: 'closed' });
        expect(response.status()).toBe(201);
        const created: MilestoneResponse = await response.json();
        expect(created.state).toBe('closed');
        expect(created.closed_at).not.toBeNull();
        expect(Number.isNaN(Date.parse(created.closed_at ?? ''))).toBe(false);
    });

    test('Get a milestone by numeric id and by title', { tag: '@MLS-04' }, async ({ milestoneService, tempRepo }) => {
        const title = `get-me-${uniqueSuffix()}`;
        const milestone = await createMilestone(milestoneService, tempRepo, { title });

        const byId = await getMilestone(milestoneService, tempRepo, milestone.id);
        expect(byId).toMatchObject({ id: milestone.id, title });

        const byTitle = await getMilestone(milestoneService, tempRepo, title);
        expect(byTitle).toMatchObject({ id: milestone.id, title });
    });

    test('List milestones filters by state and returns a total count', { tag: '@MLS-05' }, async ({ milestoneService, tempRepo }) => {
        const suffix = uniqueSuffix();
        const openA = `open-a-${suffix}`;
        const openB = `open-b-${suffix}`;
        const closed = `closed-${suffix}`;
        await createMilestone(milestoneService, tempRepo, { title: openA });
        await createMilestone(milestoneService, tempRepo, { title: openB });
        await createMilestone(milestoneService, tempRepo, { title: closed, state: 'closed' });

        const cases: { query: MilestoneListQuery; expected: string[] }[] = [
            { query: {}, expected: [openA, openB] },
            { query: { state: 'open' }, expected: [openA, openB] },
            { query: { state: 'closed' }, expected: [closed] },
            { query: { state: 'all' }, expected: [openA, openB, closed] },
        ];
        for (const { query, expected } of cases) {
            const response = await milestoneService.listMilestones(tempRepo.owner.login, tempRepo.name, query);
            expect(response.status(), `list ${JSON.stringify(query)}`).toBe(200);
            expect(response.headers()['x-total-count'], `total ${JSON.stringify(query)}`).toBe(String(expected.length));
            const milestones: MilestoneResponse[] = await response.json();
            expect(milestones.map(milestone => milestone.title).sort(), `titles ${JSON.stringify(query)}`).toEqual([...expected].sort());
        }
    });

    test('List milestones filtered by name matches a substring of the title', { tag: '@MLS-06' }, async ({ milestoneService, tempRepo }) => {
        const suffix = uniqueSuffix();
        await createMilestone(milestoneService, tempRepo, { title: `v1.0-${suffix}` });
        await createMilestone(milestoneService, tempRepo, { title: `beta-${suffix}` });

        const titles = await listMilestoneTitles(milestoneService, tempRepo, { name: 'v1' });
        expect(titles).toContain(`v1.0-${suffix}`);
        expect(titles).not.toContain(`beta-${suffix}`);
    });

    test('Create a milestone without a title is rejected (possible product bug)', { tag: '@MLS-08' }, async ({ milestoneService, tempRepo }) => {
        // Observed on 28.4.0: both requests return 201 and create a milestone with an empty title
        test.fail();
        const emptyTitleResponse = await milestoneService.createMilestone(tempRepo.owner.login, tempRepo.name, { title: '' });
        expect(emptyTitleResponse.status()).toBe(422);

        const noTitleResponse = await milestoneService.createMilestone(tempRepo.owner.login, tempRepo.name, { description: 'no title' });
        expect(noTitleResponse.status()).toBe(422);

        const titles = await listMilestoneTitles(milestoneService, tempRepo);
        expect(titles).toEqual([]);
    });

    test('Create a milestone with a 51-character title is rejected (possible product bug)', { tag: '@MLS-09' }, async ({ milestoneService, tempRepo }) => {
        // Observed on 28.4.0: the API returns 201 and stores the 51-character title (no 50-character limit as in the web form)
        test.fail();
        const title = 'a'.repeat(51);
        const response = await milestoneService.createMilestone(tempRepo.owner.login, tempRepo.name, { title });
        expect(response.status()).toBe(422);

        const titles = await listMilestoneTitles(milestoneService, tempRepo);
        expect(titles).not.toContain(title);
    });

    test('Create a milestone with an invalid due date is rejected with 422', { tag: '@MLS-11' }, async ({ milestoneService, tempRepo }) => {
        const title = `bad-date-${uniqueSuffix()}`;
        const response = await milestoneService.createMilestone(tempRepo.owner.login, tempRepo.name, { title, due_on: 'not-a-date' });
        expect(response.status()).toBe(422);
        const body = await response.json();
        expect(body.message).toContain('not-a-date');

        const titles = await listMilestoneTitles(milestoneService, tempRepo);
        expect(titles).not.toContain(title);
    });

    test('Create a milestone with an unknown state is rejected (possible product bug)', { tag: '@MLS-12' }, async ({ milestoneService, tempRepo }) => {
        // Observed on 28.4.0: the API returns 201 and creates an open milestone, the unknown state is ignored
        test.fail();
        const title = `bad-state-${uniqueSuffix()}`;
        const response = await milestoneService.createMilestone(tempRepo.owner.login, tempRepo.name, { title, state: 'foo' });
        expect(response.status()).toBe(422);

        const titles = await listMilestoneTitles(milestoneService, tempRepo);
        expect(titles).not.toContain(title);
    });

    test("Update a milestone's title, description and due date", { tag: '@MLS-13' }, async ({ milestoneService, tempRepo }) => {
        const suffix = uniqueSuffix();
        const milestone = await createMilestone(milestoneService, tempRepo, { title: `old-${suffix}`, description: 'old' });

        const updateResponse = await milestoneService.updateMilestone(tempRepo.owner.login, tempRepo.name, milestone.id, {
            title: `new-${suffix}`,
            description: 'new',
            due_on: '2030-02-20T10:00:00Z',
        });
        expect(updateResponse.status()).toBe(200);
        const updated: MilestoneResponse = await updateResponse.json();
        expect(updated).toMatchObject({ title: `new-${suffix}`, description: 'new' });
        // Only the date part is checked: PATCH stores the end of the day in the server time zone.
        expect(updated.due_on?.slice(0, 10)).toBe('2030-02-20');

        const fetched = await getMilestone(milestoneService, tempRepo, milestone.id);
        expect(fetched).toMatchObject({ title: `new-${suffix}`, description: 'new', due_on: updated.due_on });
        expect(fetched.due_on?.slice(0, 10)).toBe('2030-02-20');
    });

    test('Update a milestone with an empty due date removes the deadline', { tag: '@MLS-14' }, async ({ milestoneService, tempRepo }) => {
        const suffix = uniqueSuffix();
        const dueOn = '2030-01-15T12:00:00Z';
        const first = await createMilestone(milestoneService, tempRepo, { title: `null-due-${suffix}`, due_on: dueOn });
        const second = await createMilestone(milestoneService, tempRepo, { title: `empty-due-${suffix}`, due_on: dueOn });

        for (const [milestone, dueValue] of [[first, null], [second, '']] as const) {
            const updateResponse = await milestoneService.updateMilestone(tempRepo.owner.login, tempRepo.name, milestone.id, { due_on: dueValue });
            expect(updateResponse.status(), `PATCH due_on=${JSON.stringify(dueValue)}`).toBe(200);
            const updated: MilestoneResponse = await updateResponse.json();
            expect(updated.due_on, `PATCH due_on=${JSON.stringify(dueValue)}`).toBeNull();

            const fetched = await getMilestone(milestoneService, tempRepo, milestone.id);
            expect(fetched.due_on, `GET after due_on=${JSON.stringify(dueValue)}`).toBeNull();
        }
    });

    test('Update a milestone with an empty title keeps the old title', { tag: '@MLS-15' }, async ({ milestoneService, tempRepo }) => {
        const title = `keep-${uniqueSuffix()}`;
        const milestone = await createMilestone(milestoneService, tempRepo, { title });

        const updateResponse = await milestoneService.updateMilestone(tempRepo.owner.login, tempRepo.name, milestone.id, { title: '' });
        expect(updateResponse.status()).toBe(200);
        const updated: MilestoneResponse = await updateResponse.json();
        expect(updated.title).toBe(title);

        const fetched = await getMilestone(milestoneService, tempRepo, milestone.id);
        expect(fetched.title).toBe(title);
    });

    test('Close a milestone', { tag: '@MLS-16' }, async ({ milestoneService, tempRepo }) => {
        const title = `to-close-${uniqueSuffix()}`;
        const milestone = await createMilestone(milestoneService, tempRepo, { title });

        const updateResponse = await milestoneService.updateMilestone(tempRepo.owner.login, tempRepo.name, milestone.id, { state: 'closed' });
        expect(updateResponse.status()).toBe(200);
        const updated: MilestoneResponse = await updateResponse.json();
        expect(updated.state).toBe('closed');
        expect(updated.closed_at).not.toBeNull();
        expect(Number.isNaN(Date.parse(updated.closed_at ?? ''))).toBe(false);

        const closedTitles = await listMilestoneTitles(milestoneService, tempRepo, { state: 'closed' });
        expect(closedTitles).toContain(title);
        const openTitles = await listMilestoneTitles(milestoneService, tempRepo, { state: 'open' });
        expect(openTitles).not.toContain(title);
    });

    test('Reopen a closed milestone', { tag: '@MLS-17' }, async ({ milestoneService, tempRepo }) => {
        const title = `reopen-${uniqueSuffix()}`;
        const milestone = await createMilestone(milestoneService, tempRepo, { title, state: 'closed' });

        const updateResponse = await milestoneService.updateMilestone(tempRepo.owner.login, tempRepo.name, milestone.id, { state: 'open' });
        expect(updateResponse.status()).toBe(200);
        const updated: MilestoneResponse = await updateResponse.json();
        expect(updated).toMatchObject({ state: 'open', closed_at: null });

        const openTitles = await listMilestoneTitles(milestoneService, tempRepo, { state: 'open' });
        expect(openTitles).toContain(title);
    });

    test('Update a milestone with an unknown state is rejected (possible product bug)', { tag: '@MLS-18' }, async ({ milestoneService, tempRepo }) => {
        // Observed on 28.4.0: PATCH returns 200 and the milestone stays open, the unknown state is ignored
        test.fail();
        const milestone = await createMilestone(milestoneService, tempRepo, { title: `state-${uniqueSuffix()}` });

        const updateResponse = await milestoneService.updateMilestone(tempRepo.owner.login, tempRepo.name, milestone.id, { state: 'foo' });
        expect(updateResponse.status()).toBe(422);

        const fetched = await getMilestone(milestoneService, tempRepo, milestone.id);
        expect(fetched.state).toBe('open');
    });

    test('Delete a milestone', { tag: '@MLS-19' }, async ({ milestoneService, tempRepo }) => {
        const title = `delete-me-${uniqueSuffix()}`;
        const milestone = await createMilestone(milestoneService, tempRepo, { title });

        const deleteResponse = await milestoneService.deleteMilestone(tempRepo.owner.login, tempRepo.name, milestone.id);
        expect(deleteResponse.status()).toBe(204);

        const getResponse = await milestoneService.getMilestone(tempRepo.owner.login, tempRepo.name, milestone.id);
        expect(getResponse.status()).toBe(404);

        const titles = await listMilestoneTitles(milestoneService, tempRepo);
        expect(titles).not.toContain(title);
    });

    test('Delete an already deleted milestone returns 404', { tag: '@MLS-20' }, async ({ milestoneService, tempRepo }) => {
        const milestone = await createMilestone(milestoneService, tempRepo, MilestoneFactory.create());
        const firstDelete = await milestoneService.deleteMilestone(tempRepo.owner.login, tempRepo.name, milestone.id);
        expect(firstDelete.status()).toBe(204);

        const secondDelete = await milestoneService.deleteMilestone(tempRepo.owner.login, tempRepo.name, milestone.id);
        expect(secondDelete.status()).toBe(404);
    });

    test('Get a non-existent milestone returns 404', { tag: '@MLS-21' }, async ({ milestoneService, tempRepo }) => {
        const milestone = await createMilestone(milestoneService, tempRepo, MilestoneFactory.create());
        const deleteResponse = await milestoneService.deleteMilestone(tempRepo.owner.login, tempRepo.name, milestone.id);
        expect(deleteResponse.status()).toBe(204);

        const getResponse = await milestoneService.getMilestone(tempRepo.owner.login, tempRepo.name, milestone.id);
        expect(getResponse.status()).toBe(404);
    });

    test('Create a milestone without a token is rejected with 401', { tag: '@MLS-23' }, async ({ milestoneService, anonMilestoneService, tempRepo }) => {
        const title = `anon-${uniqueSuffix()}`;
        const response = await anonMilestoneService.createMilestone(tempRepo.owner.login, tempRepo.name, { title });
        expect(response.status()).toBe(401);
        const body = await response.json();
        expect(body.message).toContain('token is required');

        const titles = await listMilestoneTitles(milestoneService, tempRepo);
        expect(titles).not.toContain(title);
    });

    test('Update and delete a milestone without a token are rejected with 401', { tag: '@MLS-24' }, async ({ milestoneService, anonMilestoneService, tempRepo }) => {
        const suffix = uniqueSuffix();
        const title = `protected-${suffix}`;
        const milestone = await createMilestone(milestoneService, tempRepo, { title });

        const updateResponse = await anonMilestoneService.updateMilestone(tempRepo.owner.login, tempRepo.name, milestone.id, { title: `hacked-${suffix}` });
        expect(updateResponse.status()).toBe(401);
        const updateBody = await updateResponse.json();
        expect(updateBody.message).toContain('token is required');

        const deleteResponse = await anonMilestoneService.deleteMilestone(tempRepo.owner.login, tempRepo.name, milestone.id);
        expect(deleteResponse.status()).toBe(401);
        const deleteBody = await deleteResponse.json();
        expect(deleteBody.message).toContain('token is required');

        const fetched = await getMilestone(milestoneService, tempRepo, milestone.id);
        expect(fetched.title).toBe(title);
    });

    test('Read-only collaborator cannot create, update or delete a milestone', { tag: '@MLS-25' }, async ({ request, milestoneService, repoService, tempRepo, tempUser, tempUserToken }) => {
        const suffix = uniqueSuffix();
        const ownedTitle = `owned-${suffix}`;
        const readerTitle = `reader-${suffix}`;
        const milestone = await createMilestone(milestoneService, tempRepo, { title: ownedTitle, description: 'owned' });
        const collaboratorResponse = await repoService.addCollaborator(tempRepo.owner.login, tempRepo.name, tempUser.username, 'read');
        expect(collaboratorResponse.status(), 'add read collaborator').toBe(204);
        const readerService = new MilestoneService(request, tempUserToken);

        const createResponse = await readerService.createMilestone(tempRepo.owner.login, tempRepo.name, { title: readerTitle });
        expect(createResponse.status()).toBe(403);
        const createBody = await createResponse.json();
        expect(createBody.message).toContain(WRITE_PERMISSION_ERROR);

        const updateResponse = await readerService.updateMilestone(tempRepo.owner.login, tempRepo.name, milestone.id, { title: `reader-edit-${suffix}` });
        expect(updateResponse.status()).toBe(403);
        const updateBody = await updateResponse.json();
        expect(updateBody.message).toContain(WRITE_PERMISSION_ERROR);

        const deleteResponse = await readerService.deleteMilestone(tempRepo.owner.login, tempRepo.name, milestone.id);
        expect(deleteResponse.status()).toBe(403);
        const deleteBody = await deleteResponse.json();
        expect(deleteBody.message).toContain(WRITE_PERMISSION_ERROR);

        const fetched = await getMilestone(milestoneService, tempRepo, milestone.id);
        expect(fetched).toMatchObject({ title: ownedTitle, description: 'owned', state: 'open', due_on: null });
        const titles = await listMilestoneTitles(milestoneService, tempRepo);
        expect(titles).not.toContain(readerTitle);
    });

    test('Non-collaborator cannot create a milestone', { tag: '@MLS-26' }, async ({ request, milestoneService, tempRepo, tempUserToken }) => {
        const title = `outsider-${uniqueSuffix()}`;
        const outsiderService = new MilestoneService(request, tempUserToken);

        const response = await outsiderService.createMilestone(tempRepo.owner.login, tempRepo.name, { title });
        expect(response.status()).toBe(403);
        const body = await response.json();
        expect(body.message).toContain(WRITE_PERMISSION_ERROR);

        const titles = await listMilestoneTitles(milestoneService, tempRepo);
        expect(titles).not.toContain(title);
    });

    test('Anonymous user can list milestones of a public repository', { tag: '@MLS-27' }, async ({ milestoneService, anonMilestoneService, tempRepo }) => {
        const title = `public-${uniqueSuffix()}`;
        await createMilestone(milestoneService, tempRepo, { title });

        const titles = await listMilestoneTitles(anonMilestoneService, tempRepo, {});
        expect(titles).toContain(title);
    });

    test('Anonymous user cannot list milestones of a private repository', { tag: '@MLS-28' }, async ({ repoService, milestoneService, anonMilestoneService, tempRepo }) => {
        const patchResponse = await repoService.patchRepo(tempRepo.owner.login, tempRepo.name, { private: true });
        expect(patchResponse.status()).toBe(200);
        await createMilestone(milestoneService, tempRepo, MilestoneFactory.create());

        const response = await anonMilestoneService.listMilestones(tempRepo.owner.login, tempRepo.name);
        expect(response.status()).toBe(404);
    });

    test('Create an issue assigned to a milestone', { tag: '@MLS-29' }, async ({ milestoneService, issueService, tempRepo }) => {
        const suffix = uniqueSuffix();
        const milestone = await createMilestone(milestoneService, tempRepo, { title: `sprint-${suffix}` });

        const issueResponse = await issueService.createIssue(tempRepo.owner.login, tempRepo.name, { title: `issue-${suffix}`, milestone: milestone.id });
        expect(issueResponse.status()).toBe(201);
        const issue: IssueResponse = await issueResponse.json();
        expect(issue.milestone).toMatchObject({ id: milestone.id, title: `sprint-${suffix}` });

        const fetched = await getMilestone(milestoneService, tempRepo, milestone.id);
        expect(fetched).toMatchObject({ open_issues: 1, closed_issues: 0 });
    });

    test('Milestone issue counts follow the state of assigned issues', { tag: '@MLS-30' }, async ({ milestoneService, issueService, tempRepo }) => {
        const suffix = uniqueSuffix();
        const milestone = await createMilestone(milestoneService, tempRepo, { title: `count-${suffix}` });
        const firstIssue = await createIssue(issueService, tempRepo, { title: `first-${suffix}`, milestone: milestone.id });
        await createIssue(issueService, tempRepo, { title: `second-${suffix}`, milestone: milestone.id });

        const before = await getMilestone(milestoneService, tempRepo, milestone.id);
        expect(before).toMatchObject({ open_issues: 2, closed_issues: 0 });

        const closeResponse = await issueService.updateIssue(tempRepo.owner.login, tempRepo.name, firstIssue.number, { state: 'closed' });
        expect(closeResponse.status()).toBe(201);

        const after = await getMilestone(milestoneService, tempRepo, milestone.id);
        expect(after).toMatchObject({ open_issues: 1, closed_issues: 1 });
    });

    test('Remove an issue from a milestone with milestone 0', { tag: '@MLS-31' }, async ({ milestoneService, issueService, tempRepo }) => {
        const suffix = uniqueSuffix();
        const milestone = await createMilestone(milestoneService, tempRepo, { title: `unset-${suffix}` });
        const issue = await createIssue(issueService, tempRepo, { title: `issue-${suffix}`, milestone: milestone.id });

        const updateResponse = await issueService.updateIssue(tempRepo.owner.login, tempRepo.name, issue.number, { milestone: 0 });
        expect(updateResponse.ok()).toBe(true);
        const updated: IssueResponse = await updateResponse.json();
        expect(updated.milestone).toBeNull();

        const fetched = await getMilestone(milestoneService, tempRepo, milestone.id);
        expect(fetched.open_issues).toBe(0);
    });

    test('Deleting a milestone removes it from its issues', { tag: '@MLS-32' }, async ({ milestoneService, issueService, tempRepo }) => {
        const suffix = uniqueSuffix();
        const milestone = await createMilestone(milestoneService, tempRepo, { title: `gone-${suffix}` });
        const issue = await createIssue(issueService, tempRepo, { title: `issue-${suffix}`, milestone: milestone.id });

        const deleteResponse = await milestoneService.deleteMilestone(tempRepo.owner.login, tempRepo.name, milestone.id);
        expect(deleteResponse.status()).toBe(204);

        const issueResponse = await issueService.getIssue(tempRepo.owner.login, tempRepo.name, issue.number);
        expect(issueResponse.status()).toBe(200);
        const fetched: IssueResponse = await issueResponse.json();
        expect(fetched).toMatchObject({ number: issue.number, state: 'open', milestone: null });
    });

    test('Filter issues by milestone id and by milestone title', { tag: '@MLS-33' }, async ({ milestoneService, issueService, tempRepo }) => {
        const suffix = uniqueSuffix();
        const milestone = await createMilestone(milestoneService, tempRepo, { title: `filter-${suffix}` });
        await createIssue(issueService, tempRepo, { title: `in-${suffix}`, milestone: milestone.id });
        await createIssue(issueService, tempRepo, { title: `out-${suffix}` });

        for (const filter of [String(milestone.id), milestone.title]) {
            const titles = await listIssueTitles(issueService, tempRepo, filter);
            expect(titles, `milestones=${filter}`).toContain(`in-${suffix}`);
            expect(titles, `milestones=${filter}`).not.toContain(`out-${suffix}`);
        }
    });

    test('Edit an issue with a non-existent milestone id is rejected with a client error (possible product bug)', { tag: '@MLS-35' }, async ({ issueService, tempRepo, tempIssue }) => {
        // Observed on 28.4.0: PATCH returns 500 with message 'milestone does not exist [id: 99999, repo_id: <id>]'
        test.fail();
        const updateResponse = await issueService.updateIssue(tempRepo.owner.login, tempRepo.name, tempIssue.number, { milestone: 99999 });
        expect(updateResponse.status()).toBeGreaterThanOrEqual(400);
        expect(updateResponse.status()).toBeLessThan(500);
        const body = await updateResponse.json();
        expect(body.message).toMatch(/milestone does not exist/i);

        const issueResponse = await issueService.getIssue(tempRepo.owner.login, tempRepo.name, tempIssue.number);
        expect(issueResponse.status()).toBe(200);
        const fetched: IssueResponse = await issueResponse.json();
        expect(fetched.milestone).toBeNull();
    });
});
