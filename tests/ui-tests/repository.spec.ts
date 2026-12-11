import { test, expect } from '../../fixtures/ui.fixture';
import { RepoResponse } from '../../api/DTO/repo.dto';
import { ADMIN_USER, STORAGE_STATE, uniqueSuffix } from '../../test-data/users';

test.use({ storageState: STORAGE_STATE });

test.describe('Create repository (signed in)', () => {
    let repoName: string;

    test.beforeEach(() => {
        repoName = `ui_repo_${uniqueSuffix()}`;
    });

    test.afterEach(async ({ repoService }) => {
        await repoService.deleteRepo(ADMIN_USER.username, repoName);
    });

    test('dashboard "New Repository" link opens the form', async ({ mainPage, page }) => {
        await mainPage.clickNewRepository();
        await expect(page.getByRole('heading', { name: 'New Repository' })).toBeVisible();
    });

    test('create an empty repository', async ({ createRepoPage, repositoryPage, page }) => {
        await expect(createRepoPage.ownerDropdown).toContainText(ADMIN_USER.username);
        await createRepoPage.fillRepositoryName(repoName);
        await createRepoPage.clickCreate();

        await expect(page).toHaveURL(`/${ADMIN_USER.username}/${repoName}`);
        await expect(repositoryPage.emptyRepoGuide).toBeVisible();
    });

    test('create a private repository with description', async ({ createRepoPage, repoService, page }) => {
        const description = 'Private repository created by UI tests';
        await createRepoPage.fillRepositoryName(repoName);
        await createRepoPage.fillDescription(description);
        await createRepoPage.makePrivate();
        await createRepoPage.clickCreate();
        await expect(page).toHaveURL(`/${ADMIN_USER.username}/${repoName}`);

        // verify the persisted state through the API
        const res = await repoService.getRepo(ADMIN_USER.username, repoName);
        expect(res.status()).toBe(200);
        const repo: RepoResponse = await res.json();
        expect(repo).toMatchObject({ private: true, description });
    });

    test('create an initialized repository with .gitignore, license and issue labels', async ({ createRepoPage, repositoryPage, page }) => {
        await createRepoPage.fillRepositoryName(repoName);
        await createRepoPage.selectIssueLabels('Default');
        await createRepoPage.selectGitignore('Node');
        await createRepoPage.selectLicense('MIT');
        await createRepoPage.initializeRepository('main');
        await createRepoPage.clickCreate();

        await expect(page).toHaveURL(`/${ADMIN_USER.username}/${repoName}`);
        for (const file of ['.gitignore', 'LICENSE', 'README.md']) {
            await expect(repositoryPage.file(file)).toBeVisible();
        }
    });

    test('create a repository with SHA-256 object format', async ({ createRepoPage, repoService, page }) => {
        await createRepoPage.fillRepositoryName(repoName);
        await createRepoPage.selectObjectFormat('sha256');
        await createRepoPage.clickCreate();
        await expect(page).toHaveURL(`/${ADMIN_USER.username}/${repoName}`);

        const repo = await (await repoService.getRepo(ADMIN_USER.username, repoName)).json();
        expect(repo.object_format_name).toBe('sha256');
    });

    test('repository name is required', async ({ createRepoPage, page }) => {
        await createRepoPage.clickCreate();
        await createRepoPage.expectValueMissing(createRepoPage.repositoryNameField);
        await expect(page).toHaveURL('/repo/create');
    });

    test('duplicate repository name is rejected', async ({ createRepoPage, repoService }) => {
        expect((await repoService.createRepo({ name: repoName, default_branch: 'main', description: '' })).status()).toBe(201);
        await createRepoPage.fillRepositoryName(repoName);
        await createRepoPage.clickCreate();
        await expect(createRepoPage.errorMessage).toContainText('The repository name is already used.');
    });
});
