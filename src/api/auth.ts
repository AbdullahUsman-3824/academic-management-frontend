import apiClient from "./client";

export interface LoginRequest {
  username: string;
  password: string;
}

export interface User {
  id: string;
  username: string;
  portal: string; // "ADMIN" | "FACULTY" | "STUDENT" | "FINANCE"
  permissions: string[];
  mustChangePassword: boolean;
}

export interface UpdatePasswordRequest {
  newPassword: string;
  currentPassword?: string;
  targetUserId?: string;
}

export interface LoginResponse {
  user: User;
}

// API Functions

export const login = async (data: LoginRequest): Promise<LoginResponse> => {
  const response = await apiClient.post<LoginResponse>("/auth/login", data);
  return response.data;
};

export const logout = async (): Promise<void> => {
  await apiClient.post("/auth/logout");
};

export const getMe = async (): Promise<User> => {
  const response = await apiClient.get<User>("/auth/me");
  return response.data;
};

export const updatePassword = async (data: UpdatePasswordRequest): Promise<void> => {
  await apiClient.post('/auth/update-password', data);
};

export interface UpdateAccountRequest {
  currentPassword: string;
  newUsername?: string;
  newPassword?: string;
}

export interface UpdateAccountResponse {
  message: string;
  user: User;
}

// Admin only: change the signed-in admin's own username and/or password.
export const updateAccount = async (
  data: UpdateAccountRequest,
): Promise<UpdateAccountResponse> => {
  const response = await apiClient.patch<UpdateAccountResponse>("/auth/update-account", data);
  return response.data;
};
