import { test as base, expect } from '@playwright/test';
import UserService from '../api/services/UserService';
import RepositoryService from '../api/services/RepositoryService';
import LabelService from '../api/services/LabelService';
import IssueService from '../api/services/IssueService';
import MilestoneService from '../api/services/MilestoneService';
import { UserFactory } from '../api/factory/user.factory';
import { RepoFactory } from '../api/factory/repo.factory';
import { TestUserCreate, UserResponse } from '../api/DTO/user.dto';
import { RepoResponse } from '../api/DTO/repo.dto';
import { IssueResponse } from '../api/DTO/issue.dto';
import { readToken, uniqueSuffix } from '../test-data/users';

type ApiFixtures = {
    userService: UserService;
    repoService: RepositoryService;
    anonUserService: UserService;
    anonRepoService: RepositoryService;
    labelService: LabelService;
    anonLabelService: LabelService;
    issueService: IssueService;
    milestoneService: MilestoneService;
    anonMilestoneService: MilestoneService;
    tempUser: TestUserCreate & { response: UserResponse };
    tempUserToken: string;
    tempRepo: RepoResponse;
    tempIssue: IssueResponse;
};

export const test = base.extend<ApiFixtures>({
    userService: async ({ request }, use) => use(new UserService(request, readToken())),
    repoService: async ({ request }, use) => use(new RepositoryService(request, readToken())),
    anonUserService: async ({ request }, use) => use(new UserService(request)),
    anonRepoService: async ({ request }, use) => use(new RepositoryService(request)),
    labelService: async ({ request }, use) => use(new LabelService(request, readToken())),
    anonLabelService: async ({ request }, use) => use(new LabelService(request)),
    issueService: async ({ request }, use) => use(new IssueService(request, readToken())),
    milestoneService: async ({ request }, use) => use(new MilestoneService(request, readToken())),
    anonMilestoneService: async ({ request }, use) => use(new MilestoneService(request)),

    tempUser: async ({ userService }, use) => {
        const user = UserFactory.create();
        const res = await userService.createUserAsAdmin(user);
        expect(res.status(), 'create temp user').toBe(201);
        await use({ ...user, response: await res.json() });
        await userService.deleteUserAsAdmin(user.username);
    },

    // the token is deleted together with tempUser
    tempUserToken: async ({ userService, tempUser }, use) => {
        const res = await userService.createAccessTokenWithBasicAuth(tempUser.username, tempUser.password, `token-${uniqueSuffix()}`, [
            'write:repository',
            'write:issue',
            'read:user',
        ]);
        expect(res.status(), 'create temp user token').toBe(201);
        const body: { sha1: string } = await res.json();
        await use(body.sha1);
    },

    tempRepo: async ({ repoService }, use) => {
        const res = await repoService.createRepo(RepoFactory.create());
        expect(res.status(), 'create temp repo').toBe(201);
        const repo: RepoResponse = await res.json();
        await use(repo);
        await repoService.deleteRepo(repo.owner.login, repo.name);
    },

    // the issue is deleted together with tempRepo
    tempIssue: async ({ issueService, tempRepo }, use) => {
        const res = await issueService.createIssue(tempRepo.owner.login, tempRepo.name, { title: 'Issue created by API tests' });
        expect(res.status(), 'create temp issue').toBe(201);
        const issue: IssueResponse = await res.json();
        await use(issue);
    },
});

export { expect };
