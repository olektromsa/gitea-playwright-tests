import { test, expect } from '../../fixtures/api.fixture';
import { RepoFactory } from '../../api/factory/repo.factory';
import { RepoResponse } from '../../api/DTO/repo.dto';
import { ADMIN_USER, uniqueSuffix } from '../../test-data/users';

test.describe('Repositories API', () => {
    test('create a repository', async ({ repoService }) => {
        const data = RepoFactory.create({ private: true });
        const res = await repoService.createRepo(data);
        expect(res.status()).toBe(201);
        const repo: RepoResponse = await res.json();
        expect(repo).toMatchObject({
            name: data.name,
            full_name: `${ADMIN_USER.username}/${data.name}`,
            description: data.description,
            private: true,
        });
        await repoService.deleteRepo(ADMIN_USER.username, data.name);
    });

    test('get a repository by owner and name', async ({ repoService, tempRepo }) => {
        const res = await repoService.getRepo(tempRepo.owner.login, tempRepo.name);
        expect(res.status()).toBe(200);
        const repo: RepoResponse = await res.json();
        expect(repo.id).toBe(tempRepo.id);
        expect(repo.name).toBe(tempRepo.name);
    });

    test('created repository is listed for the user', async ({ repoService, tempRepo }) => {
        const res = await repoService.listMyRepos();
        expect(res.status()).toBe(200);
        const names = (await res.json() as RepoResponse[]).map(r => r.name);
        expect(names).toContain(tempRepo.name);
    });

    test('update repository properties', async ({ repoService, tempRepo }) => {
        const newName = `${tempRepo.name}_renamed`;
        const res = await repoService.patchRepo(tempRepo.owner.login, tempRepo.name, {
            name: newName,
            description: 'Updated by API tests',
            private: true,
        });
        expect(res.status()).toBe(200);
        const repo: RepoResponse = await res.json();
        expect(repo).toMatchObject({ name: newName, description: 'Updated by API tests', private: true });
        // rename back so the fixture can clean up
        await repoService.patchRepo(tempRepo.owner.login, newName, { name: tempRepo.name });
    });

    test('delete a repository', async ({ repoService }) => {
        const data = RepoFactory.create();
        expect((await repoService.createRepo(data)).status()).toBe(201);
        expect((await repoService.deleteRepo(ADMIN_USER.username, data.name)).status()).toBe(204);
        expect((await repoService.getRepo(ADMIN_USER.username, data.name)).status()).toBe(404);
    });

    test('creating a repository with a duplicate name is rejected', async ({ repoService, tempRepo }) => {
        const res = await repoService.createRepo(RepoFactory.create({ name: tempRepo.name }));
        expect(res.status()).toBe(409);
    });

    test('getting a non-existent repository returns 404', async ({ repoService }) => {
        const res = await repoService.getRepo(ADMIN_USER.username, `missing_${uniqueSuffix()}`);
        expect(res.status()).toBe(404);
    });

    test('anonymous user cannot create a repository', async ({ anonRepoService }) => {
        const res = await anonRepoService.createRepo(RepoFactory.create());
        expect(res.status()).toBe(401);
    });
});
