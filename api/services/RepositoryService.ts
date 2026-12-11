import { APIResponse } from '@playwright/test';
import BaseService from './BaseService';
import { RepoPatch, RepoRequest } from '../DTO/repo.dto';

export default class RepositoryService extends BaseService {
    createRepo(repo: RepoRequest): Promise<APIResponse> {
        return this.request.post('/api/v1/user/repos', { headers: this.headers, data: repo });
    }
    listMyRepos(): Promise<APIResponse> {
        return this.request.get('/api/v1/user/repos', { headers: this.headers });
    }
    getRepo(owner: string, name: string): Promise<APIResponse> {
        return this.request.get(`/api/v1/repos/${owner}/${name}`, { headers: this.headers });
    }
    patchRepo(owner: string, name: string, patch: RepoPatch): Promise<APIResponse> {
        return this.request.patch(`/api/v1/repos/${owner}/${name}`, { headers: this.headers, data: patch });
    }
    deleteRepo(owner: string, name: string): Promise<APIResponse> {
        return this.request.delete(`/api/v1/repos/${owner}/${name}`, { headers: this.headers });
    }
    addCollaborator(owner: string, name: string, username: string, permission: 'read' | 'write' | 'admin'): Promise<APIResponse> {
        return this.request.put(`/api/v1/repos/${owner}/${name}/collaborators/${username}`, { headers: this.headers, data: { permission } });
    }
}
