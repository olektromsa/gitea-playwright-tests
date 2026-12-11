import * as fs from 'fs';
import * as path from 'path';
import { APIResponse } from '@playwright/test';
import BaseService from './BaseService';
import { TestUserCreate } from '../DTO/user.dto';

export default class UserService extends BaseService {
    getCurrentUser(): Promise<APIResponse> {
        return this.request.get('/api/v1/user', { headers: this.headers });
    }

    listUsersAsAdmin(): Promise<APIResponse> {
        return this.request.get('/api/v1/admin/users', { headers: this.headers });
    }
    createUserAsAdmin(user: TestUserCreate): Promise<APIResponse> {
        return this.request.post('/api/v1/admin/users', { headers: this.headers, data: user });
    }
    deleteUserAsAdmin(username: string): Promise<APIResponse> {
        return this.request.delete(`/api/v1/admin/users/${username}?purge=true`, { headers: this.headers });
    }

    // POST /users/{username}/tokens accepts only basic auth
    createAccessTokenWithBasicAuth(username: string, password: string, name: string, scopes: string[]): Promise<APIResponse> {
        const basic = Buffer.from(`${username}:${password}`).toString('base64');
        return this.request.post(`/api/v1/users/${username}/tokens`, {
            headers: { 'Content-Type': 'application/json', Authorization: `Basic ${basic}` },
            data: { name, scopes },
        });
    }

    blockUser(username: string): Promise<APIResponse> {
        return this.request.put(`/api/v1/user/blocks/${username}`, { headers: this.headers });
    }
    unblockUser(username: string): Promise<APIResponse> {
        return this.request.delete(`/api/v1/user/blocks/${username}`, { headers: this.headers });
    }
    checkUserBlocked(username: string): Promise<APIResponse> {
        return this.request.get(`/api/v1/user/blocks/${username}`, { headers: this.headers });
    }
    listBlockedUsers(): Promise<APIResponse> {
        return this.request.get('/api/v1/user/blocks', { headers: this.headers });
    }

    uploadAvatar(imagePath = path.resolve(process.cwd(), 'images/Jeff.jpg')): Promise<APIResponse> {
        const image = fs.readFileSync(imagePath, { encoding: 'base64' });
        return this.request.post('/api/v1/user/avatar', { headers: this.headers, data: { image } });
    }
    deleteAvatar(): Promise<APIResponse> {
        return this.request.delete('/api/v1/user/avatar', { headers: this.headers });
    }
}
