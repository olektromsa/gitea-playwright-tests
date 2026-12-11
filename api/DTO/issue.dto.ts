export interface IssueRequest {
  title: string;
  body?: string;
  labels?: number[];
  milestone?: number;
}

export interface IssuePatch {
  title?: string;
  state?: 'open' | 'closed';
  milestone?: number;
}

export interface IssueListQuery {
  state?: 'open' | 'closed' | 'all';
  milestones?: string;
}

export interface IssueResponse {
  id: number;
  number: number;
  title: string;
  state: string;
  labels: { id: number; name: string }[];
  milestone: { id: number; title: string } | null;
}
