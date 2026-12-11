import { APIResponse } from '@playwright/test';
import BaseService from './BaseService';
import { IssueLabelsRequest, LabelRequest } from '../DTO/label.dto';

export default class LabelService extends BaseService {
    listLabels(owner: string, repo: string): Promise<APIResponse> {
        return this.request.get(`/api/v1/repos/${owner}/${repo}/labels`, { headers: this.headers });
    }
    getLabel(owner: string, repo: string, id: number): Promise<APIResponse> {
        return this.request.get(`/api/v1/repos/${owner}/${repo}/labels/${id}`, { headers: this.headers });
    }
    createLabel(owner: string, repo: string, label: LabelRequest): Promise<APIResponse> {
        return this.request.post(`/api/v1/repos/${owner}/${repo}/labels`, { headers: this.headers, data: label });
    }
    updateLabel(owner: string, repo: string, id: number, patch: LabelRequest): Promise<APIResponse> {
        return this.request.patch(`/api/v1/repos/${owner}/${repo}/labels/${id}`, { headers: this.headers, data: patch });
    }
    deleteLabel(owner: string, repo: string, id: number): Promise<APIResponse> {
        return this.request.delete(`/api/v1/repos/${owner}/${repo}/labels/${id}`, { headers: this.headers });
    }

    listIssueLabels(owner: string, repo: string, index: number): Promise<APIResponse> {
        return this.request.get(`/api/v1/repos/${owner}/${repo}/issues/${index}/labels`, { headers: this.headers });
    }
    addIssueLabels(owner: string, repo: string, index: number, body: IssueLabelsRequest): Promise<APIResponse> {
        return this.request.post(`/api/v1/repos/${owner}/${repo}/issues/${index}/labels`, { headers: this.headers, data: body });
    }
    removeIssueLabel(owner: string, repo: string, index: number, id: number): Promise<APIResponse> {
        return this.request.delete(`/api/v1/repos/${owner}/${repo}/issues/${index}/labels/${id}`, { headers: this.headers });
    }
}
