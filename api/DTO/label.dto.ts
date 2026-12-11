export interface LabelRequest {
  name?: string;
  color?: string;
  description?: string;
  exclusive?: boolean;
  is_archived?: boolean;
}

export interface LabelResponse {
  id: number;
  name: string;
  color: string;
  description: string;
  exclusive: boolean;
  is_archived: boolean;
  url: string;
}

export interface IssueLabelsRequest {
  labels: (number | string)[];
}
