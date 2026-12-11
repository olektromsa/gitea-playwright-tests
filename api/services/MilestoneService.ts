import { APIResponse } from '@playwright/test';
import BaseService from './BaseService';
import { MilestoneListQuery, MilestoneRequest } from '../DTO/milestone.dto';

export default class MilestoneService extends BaseService {
    listMilestones(owner: string, repo: string, query: MilestoneListQuery = {}): Promise<APIResponse> {
        return this.request.get(`/api/v1/repos/${owner}/${repo}/milestones`, { headers: this.headers, params: { ...query } });
    }
    // id is the numeric id or the milestone title
    getMilestone(owner: string, repo: string, id: number | string): Promise<APIResponse> {
        return this.request.get(`/api/v1/repos/${owner}/${repo}/milestones/${encodeURIComponent(id)}`, { headers: this.headers });
    }
    createMilestone(owner: string, repo: string, milestone: MilestoneRequest): Promise<APIResponse> {
        return this.request.post(`/api/v1/repos/${owner}/${repo}/milestones`, { headers: this.headers, data: milestone });
    }
    updateMilestone(owner: string, repo: string, id: number, patch: MilestoneRequest): Promise<APIResponse> {
        return this.request.patch(`/api/v1/repos/${owner}/${repo}/milestones/${id}`, { headers: this.headers, data: patch });
    }
    deleteMilestone(owner: string, repo: string, id: number): Promise<APIResponse> {
        return this.request.delete(`/api/v1/repos/${owner}/${repo}/milestones/${id}`, { headers: this.headers });
    }
}
