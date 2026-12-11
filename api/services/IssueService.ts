import { APIResponse } from '@playwright/test';
import BaseService from './BaseService';
import { IssueRequest } from '../DTO/issue.dto';

export default class IssueService extends BaseService {
    createIssue(owner: string, repo: string, issue: IssueRequest): Promise<APIResponse> {
        return this.request.post(`/api/v1/repos/${owner}/${repo}/issues`, { headers: this.headers, data: issue });
    }
}
