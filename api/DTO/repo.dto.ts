export interface RepoRequest {
  name: string;
  default_branch: string;
  description: string;
  private?: boolean;
  auto_init?: boolean;
}

export interface RepoPatch {
  name?: string;
  description?: string;
  private?: boolean;
  default_branch?: string;
}

/** Subset of Gitea's Repository object used in assertions. */
export interface RepoResponse {
  id: number;
  name: string;
  full_name: string;
  description: string;
  private: boolean;
  default_branch: string;
  owner: { login: string };
  created_at: string;
}
