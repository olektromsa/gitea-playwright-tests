import { test, expect } from '../../fixtures/api.fixture';
import UserService from '../../api/services/UserService';
import { UserFactory } from '../../api/factory/user.factory';
import { UserResponse } from '../../api/DTO/user.dto';
import { ADMIN_USER } from '../../test-data/users';

test.describe('Users API tests', () => {
    test('Current user is the admin created in setup', async ({ userService }) => {
        const response = await userService.getCurrentUser();
        expect(response.status()).toBe(200);

        const me: UserResponse = await response.json();
        expect(me.login).toBe(ADMIN_USER.username);
        expect(me.email).toBe(ADMIN_USER.email);
        expect(me.is_admin).toBe(true);
    });

    test('Admin can create a user', async ({ userService }) => {
        const user = UserFactory.create();
        const response = await userService.createUserAsAdmin(user);
        expect(response.status()).toBe(201);

        const body: UserResponse = await response.json();
        expect(body.login).toBe(user.username);
        expect(body.email).toBe(user.email);
        expect(body.is_admin).toBe(false);
        expect(body.id).toBeGreaterThan(0);

        await userService.deleteUserAsAdmin(user.username);
    });

    test('Created user appears in admin user list', async ({ userService, tempUser }) => {
        const response = await userService.listUsersAsAdmin();
        expect(response.status()).toBe(200);

        const users: UserResponse[] = await response.json();
        const logins = users.map(user => user.login);
        expect(logins).toContain(tempUser.username);
    });

    test('Admin can delete a user', async ({ userService }) => {
        const user = UserFactory.create();
        const createResponse = await userService.createUserAsAdmin(user);
        expect(createResponse.status()).toBe(201);

        const deleteResponse = await userService.deleteUserAsAdmin(user.username);
        expect(deleteResponse.status()).toBe(204);

        const listResponse = await userService.listUsersAsAdmin();
        const users: UserResponse[] = await listResponse.json();
        const logins = users.map(u => u.login);
        expect(logins).not.toContain(user.username);
    });

    test('Creating a user with an existing username is rejected', async ({ userService, tempUser }) => {
        const duplicate = UserFactory.create({ username: tempUser.username });
        const response = await userService.createUserAsAdmin(duplicate);
        expect(response.status()).toBe(409);

        const body = await response.json();
        expect(body.message).toMatch(/already exists/i);
    });

    test('Creating a user with an invalid email is rejected', async ({ userService }) => {
        const user = UserFactory.create({ email: 'not-an-email' });
        const response = await userService.createUserAsAdmin(user);
        expect(response.status()).toBe(422);
    });

    test('Anonymous request to admin endpoint is unauthorized', async ({ anonUserService }) => {
        const response = await anonUserService.listUsersAsAdmin();
        expect(response.status()).toBe(401);
    });
});

test.describe('Block user API tests', () => {
    test('Block, verify and unblock a user', async ({ userService, tempUser }) => {
        const blockResponse = await userService.blockUser(tempUser.username);
        expect(blockResponse.status()).toBe(204);

        const checkResponse = await userService.checkUserBlocked(tempUser.username);
        expect(checkResponse.status()).toBe(204);

        const listResponse = await userService.listBlockedUsers();
        const blockedUsers: UserResponse[] = await listResponse.json();
        const blockedLogins = blockedUsers.map(u => u.login);
        expect(blockedLogins).toContain(tempUser.username);

        const unblockResponse = await userService.unblockUser(tempUser.username);
        expect(unblockResponse.status()).toBe(204);

        const checkAfterUnblock = await userService.checkUserBlocked(tempUser.username);
        expect(checkAfterUnblock.status()).toBe(404);
    });

    test('User that was never blocked is not reported as blocked', async ({ userService, tempUser }) => {
        const response = await userService.checkUserBlocked(tempUser.username);
        expect(response.status()).toBe(404);
    });
});

test.describe('Avatar API tests', () => {
    async function getAvatarUrl(userService: UserService): Promise<string> {
        const response = await userService.getCurrentUser();
        expect(response.status()).toBe(200);
        const user: UserResponse = await response.json();
        return user.avatar_url;
    }

    test('Upload avatar', async ({ request, tempUserToken }) => {
        const userService = new UserService(request, tempUserToken);
        const defaultAvatar = await getAvatarUrl(userService);

        const response = await userService.uploadAvatar();
        expect(response.status()).toBe(204);
        expect(await getAvatarUrl(userService)).not.toBe(defaultAvatar);
    });

    test('Delete avatar', async ({ request, tempUserToken }) => {
        const userService = new UserService(request, tempUserToken);
        const defaultAvatar = await getAvatarUrl(userService);
        const uploadResponse = await userService.uploadAvatar();
        expect(uploadResponse.status()).toBe(204);

        const response = await userService.deleteAvatar();
        expect(response.status()).toBe(204);
        expect(await getAvatarUrl(userService)).toBe(defaultAvatar);
    });
});
