export interface IssueRequest {
  title: string;
  body?: string;
  labels?: number[];
}

export interface IssueResponse {
  id: number;
  number: number;
  title: string;
  state: string;
  labels: { id: number; name: string }[];
}
