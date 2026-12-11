export interface TestUserCreate {
  email: string;
  username: string;
  password: string;
  must_change_password?: boolean;
}

/** Subset of Gitea's User object used in assertions. */
export interface UserResponse {
  id: number;
  login: string;
  email: string;
  is_admin: boolean;
  created: string;
}
