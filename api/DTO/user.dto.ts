export interface TestUserCreate {
  email: string;
  username: string;
  password: string;
  must_change_password?: boolean;
}

export interface UserResponse {
  id: number;
  login: string;
  email: string;
  is_admin: boolean;
  avatar_url: string;
  created: string;
}
