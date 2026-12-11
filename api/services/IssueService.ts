import { APIResponse } from '@playwright/test';
import BaseService from './BaseService';
import { IssueListQuery, IssuePatch, IssueRequest } from '../DTO/issue.dto';

export default class IssueService extends BaseService {
    createIssue(owner: string, repo: string, issue: IssueRequest): Promise<APIResponse> {
        return this.request.post(`/api/v1/repos/${owner}/${repo}/issues`, { headers: this.headers, data: issue });
    }
    getIssue(owner: string, repo: string, index: number): Promise<APIResponse> {
        return this.request.get(`/api/v1/repos/${owner}/${repo}/issues/${index}`, { headers: this.headers });
    }
    updateIssue(owner: string, repo: string, index: number, patch: IssuePatch): Promise<APIResponse> {
        return this.request.patch(`/api/v1/repos/${owner}/${repo}/issues/${index}`, { headers: this.headers, data: patch });
    }
    listIssues(owner: string, repo: string, query: IssueListQuery = {}): Promise<APIResponse> {
        return this.request.get(`/api/v1/repos/${owner}/${repo}/issues`, { headers: this.headers, params: { type: 'issues', ...query } });
    }
}
