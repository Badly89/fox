export enum UserRole {
  ADMIN = "admin",
  RESPONSIBLE = "responsible",
  VIEWER = "viewer",
}

export enum Permission {
  VIEW_DATA = "view_data",
  EDIT_DATA = "edit_data",
  DELETE_DATA = "delete_data",
  MANAGE_USERS = "manage_users",
  MANAGE_ROLES = "manage_roles",
  EXPORT_DATA = "export_data",
  GROUP_DATA = "group_data",
}

export interface User {
  id: string;
  email: string;
  username: string;
  full_name: string;
  role: UserRole;
  permissions: Permission[];
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface RegisterRequest {
  email: string;
  username: string;
  full_name: string;
  password: string;
  role: UserRole;
}
