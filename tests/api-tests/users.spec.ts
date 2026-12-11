import { test, expect } from '../../fixtures/api.fixture';
import { UserFactory } from '../../api/factory/user.factory';
import { UserResponse } from '../../api/DTO/user.dto';
import { ADMIN_USER } from '../../test-data/users';

test.describe('Users API', () => {
    test('current user is the admin created in setup', async ({ userService }) => {
        const res = await userService.getCurrentUser();
        expect(res.status()).toBe(200);
        const me: UserResponse = await res.json();
        expect(me.login).toBe(ADMIN_USER.username);
        expect(me.email).toBe(ADMIN_USER.email);
        expect(me.is_admin).toBe(true);
    });

    test('admin can create a user', async ({ userService }) => {
        const user = UserFactory.create();
        const res = await userService.createUserAsAdmin(user);
        expect(res.status()).toBe(201);
        const body: UserResponse = await res.json();
        expect(body).toMatchObject({ login: user.username, email: user.email, is_admin: false });
        expect(body.id).toBeGreaterThan(0);
        expect(Date.parse(body.created)).not.toBeNaN();
        await userService.deleteUserAsAdmin(user.username);
    });

    test('created user appears in admin user list', async ({ userService, tempUser }) => {
        const res = await userService.listUsersAsAdmin();
        expect(res.status()).toBe(200);
        const logins = (await res.json() as UserResponse[]).map(u => u.login);
        expect(logins).toContain(tempUser.username);
    });

    test('admin can delete a user', async ({ userService }) => {
        const user = UserFactory.create();
        expect((await userService.createUserAsAdmin(user)).status()).toBe(201);
        expect((await userService.deleteUserAsAdmin(user.username)).status()).toBe(204);
        const logins = (await (await userService.listUsersAsAdmin()).json() as UserResponse[]).map(u => u.login);
        expect(logins).not.toContain(user.username);
    });

    test('creating a user with an existing username is rejected', async ({ userService, tempUser }) => {
        const res = await userService.createUserAsAdmin(UserFactory.create({ username: tempUser.username }));
        expect(res.status()).toBe(409);
        expect((await res.json()).message).toMatch(/already exists/i);
    });

    test('creating a user with an invalid email is rejected', async ({ userService }) => {
        const res = await userService.createUserAsAdmin(UserFactory.create({ email: 'not-an-email' }));
        expect(res.status()).toBe(422);
    });

    test('anonymous request to admin endpoint is unauthorized', async ({ anonUserService }) => {
        const res = await anonUserService.listUsersAsAdmin();
        expect(res.status()).toBe(401);
    });
});

test.describe('User blocking API', () => {
    test('block, verify and unblock a user', async ({ userService, tempUser }) => {
        await test.step('block', async () => {
            expect((await userService.blockUser(tempUser.username)).status()).toBe(204);
        });
        await test.step('user is reported as blocked and listed', async () => {
            expect((await userService.checkUserBlocked(tempUser.username)).status()).toBe(204);
            const blocked = (await (await userService.listBlockedUsers()).json() as UserResponse[]).map(u => u.login);
            expect(blocked).toContain(tempUser.username);
        });
        await test.step('unblock', async () => {
            expect((await userService.unblockUser(tempUser.username)).status()).toBe(204);
            expect((await userService.checkUserBlocked(tempUser.username)).status()).toBe(404);
        });
    });

    test('a user that was never blocked is not reported as blocked', async ({ userService, tempUser }) => {
        expect((await userService.checkUserBlocked(tempUser.username)).status()).toBe(404);
    });
});

test.describe('Avatar API', () => {
    test.describe.configure({ mode: 'serial' }); // both tests change the same admin avatar

    test('upload avatar', async ({ userService }) => {
        expect((await userService.uploadAvatar()).status()).toBe(204);
    });

    test('delete avatar', async ({ userService }) => {
        await userService.uploadAvatar();
        expect((await userService.deleteAvatar()).status()).toBe(204);
    });
});
