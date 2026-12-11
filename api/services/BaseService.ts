import { APIRequestContext } from '@playwright/test';

export default abstract class BaseService {
    constructor(protected readonly request: APIRequestContext, private readonly token?: string) {}

    protected get headers(): Record<string, string> {
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (this.token) headers.Authorization = `token ${this.token}`;
        return headers;
    }
}
