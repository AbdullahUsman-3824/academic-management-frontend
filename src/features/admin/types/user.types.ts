// ── Admin · User Management types ────────────────────────────

export interface AdminRole {
  id: string;
  name: string;
  description?: string | null;
}

export interface AdminUser {
  id: string;
  username: string;
  roleId: string;
  status: string;
  lastLoginAt?: string | null;
  createdAt: string;
  updatedAt?: string | null;
  role?: { id: string; name: string } | null;
}

export interface CreateFinanceUserPayload {
  username: string;
  password: string;
  roleId: string;
  status?: string;
}

// Password rules mirror the backend CreateUserDto (@MinLength(8)).
export const MIN_PASSWORD_LENGTH = 8;
