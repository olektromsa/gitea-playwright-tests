import * as fs from 'fs';
import * as path from 'path';
import { APIRequestContext } from '@playwright/test';

export const ADMIN_USER = {
    username: 'qa_user',
    email: 'qa_user@example.com',
    password: 'Test123!',
} as const;

export const AUTH_DIR = path.resolve(process.cwd(), '.auth');
export const STORAGE_STATE = path.join(AUTH_DIR, 'qa_user.json');
const TOKEN_FILE = path.join(AUTH_DIR, 'token.json');

export function saveToken(token: string): void {
    fs.mkdirSync(AUTH_DIR, { recursive: true });
    fs.writeFileSync(TOKEN_FILE, JSON.stringify({ token }, null, 2), 'utf-8');
}

export function readToken(): string {
    if (!fs.existsSync(TOKEN_FILE)) {
        throw new Error(`API token not found at ${TOKEN_FILE}. Run the "setup" project first.`);
    }
    return JSON.parse(fs.readFileSync(TOKEN_FILE, 'utf-8')).token;
}

export async function hasValidSession(request: APIRequestContext): Promise<boolean> {
    if (!fs.existsSync(TOKEN_FILE) || !fs.existsSync(STORAGE_STATE)) {
        return false;
    }
    const response = await request.get('/api/v1/user', {
        headers: { Authorization: `token ${readToken()}` },
    });
    return response.ok();
}

export const uniqueSuffix = (): string => `${Date.now()}${Math.floor(Math.random() * 1000)}`;
