import { test as base, expect } from '@playwright/test';
import UserService from '../api/services/UserService';
import RepositoryService from '../api/services/RepositoryService';
import { UserFactory } from '../api/factory/user.factory';
import { RepoFactory } from '../api/factory/repo.factory';
import { TestUserCreate, UserResponse } from '../api/DTO/user.dto';
import { RepoResponse } from '../api/DTO/repo.dto';
import { readToken } from '../test-data/users';

type ApiFixtures = {
    userService: UserService;
    repoService: RepositoryService;
    anonUserService: UserService;
    anonRepoService: RepositoryService;
    tempUser: TestUserCreate & { response: UserResponse };
    tempRepo: RepoResponse;
};

export const test = base.extend<ApiFixtures>({
    userService: async ({ request }, use) => use(new UserService(request, readToken())),
    repoService: async ({ request }, use) => use(new RepositoryService(request, readToken())),
    anonUserService: async ({ request }, use) => use(new UserService(request)),
    anonRepoService: async ({ request }, use) => use(new RepositoryService(request)),

    tempUser: async ({ userService }, use) => {
        const user = UserFactory.create();
        const res = await userService.createUserAsAdmin(user);
        expect(res.status(), 'create temp user').toBe(201);
        await use({ ...user, response: await res.json() });
        await userService.deleteUserAsAdmin(user.username);
    },

    tempRepo: async ({ repoService }, use) => {
        const res = await repoService.createRepo(RepoFactory.create());
        expect(res.status(), 'create temp repo').toBe(201);
        const repo: RepoResponse = await res.json();
        await use(repo);
        await repoService.deleteRepo(repo.owner.login, repo.name);
    },
});

export { expect };
