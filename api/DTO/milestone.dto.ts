export interface MilestoneRequest {
  title?: string;
  description?: string;
  due_on?: string | null;
  state?: string;
}

export interface MilestoneResponse {
  id: number;
  title: string;
  description: string;
  state: string;
  open_issues: number;
  closed_issues: number;
  created_at: string;
  updated_at: string | null;
  closed_at: string | null;
  due_on: string | null;
}

export interface MilestoneListQuery {
  state?: string;
  name?: string;
}
