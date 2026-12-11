import { test, expect } from '../../fixtures/api.fixture';
import { RepoFactory } from '../../api/factory/repo.factory';
import { RepoResponse } from '../../api/DTO/repo.dto';
import { ADMIN_USER, uniqueSuffix } from '../../test-data/users';

test.describe('Repositories API tests', () => {
    test('Create a repository', async ({ repoService }) => {
        const data = RepoFactory.create({ private: true });
        const response = await repoService.createRepo(data);
        expect(response.status()).toBe(201);
        const repo: RepoResponse = await response.json();
        expect(repo).toMatchObject({
            name: data.name,
            full_name: `${ADMIN_USER.username}/${data.name}`,
            description: data.description,
            private: true,
        });
        await repoService.deleteRepo(ADMIN_USER.username, data.name);
    });

    test('Get a repository by owner and name', async ({ repoService, tempRepo }) => {
        const response = await repoService.getRepo(tempRepo.owner.login, tempRepo.name);
        expect(response.status()).toBe(200);
        const repo: RepoResponse = await response.json();
        expect(repo.id).toBe(tempRepo.id);
        expect(repo.name).toBe(tempRepo.name);
    });

    test('Created repository is listed for the user', async ({ repoService, tempRepo }) => {
        const response = await repoService.listMyRepos();
        expect(response.status()).toBe(200);
        const repos: RepoResponse[] = await response.json();
        const names = repos.map(r => r.name);
        expect(names).toContain(tempRepo.name);
    });

    test('Update repository properties', async ({ repoService, tempRepo }) => {
        const newName = `${tempRepo.name}_renamed`;
        const response = await repoService.patchRepo(tempRepo.owner.login, tempRepo.name, {
            name: newName,
            description: 'Updated by API tests',
            private: true,
        });
        expect(response.status()).toBe(200);
        const repo: RepoResponse = await response.json();
        expect(repo.name).toBe(newName);
        expect(repo.description).toBe('Updated by API tests');
        expect(repo.private).toBe(true);
        // rename back so the fixture can clean up
        await repoService.patchRepo(tempRepo.owner.login, newName, { name: tempRepo.name });
    });

    test('Delete a repository', async ({ repoService }) => {
        const data = RepoFactory.create();
        const createResponse = await repoService.createRepo(data);
        expect(createResponse.status()).toBe(201);

        const deleteResponse = await repoService.deleteRepo(ADMIN_USER.username, data.name);
        expect(deleteResponse.status()).toBe(204);

        const getResponse = await repoService.getRepo(ADMIN_USER.username, data.name);
        expect(getResponse.status()).toBe(404);
    });

    test('Creating a repository with a duplicate name is rejected', async ({ repoService, tempRepo }) => {
        const response = await repoService.createRepo(RepoFactory.create({ name: tempRepo.name }));
        expect(response.status()).toBe(409);
    });

    test('Getting a non-existent repository returns 404', async ({ repoService }) => {
        const response = await repoService.getRepo(ADMIN_USER.username, `missing_${uniqueSuffix()}`);
        expect(response.status()).toBe(404);
    });

    test('Anonymous user cannot create a repository', async ({ anonRepoService }) => {
        const response = await anonRepoService.createRepo(RepoFactory.create());
        expect(response.status()).toBe(401);
    });
});
