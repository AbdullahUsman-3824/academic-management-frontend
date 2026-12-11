import apiClient from "../../../api/client";
import type {
  AdminRole,
  AdminUser,
  CreateFinanceUserPayload,
} from "../types/user.types";

// Backend returns flat payloads for these endpoints, but we tolerate an
// optional { data: ... } wrapper in case a response interceptor is added later.
function unwrap<T>(body: unknown): T {
  if (body && typeof body === "object" && "data" in (body as Record<string, unknown>)) {
    const d = (body as { data: unknown }).data;
    if (d !== undefined && d !== null) return d as T;
  }
  return body as T;
}

// ── Roles ────────────────────────────────────────────────────
export async function getRoles(): Promise<AdminRole[]> {
  const { data } = await apiClient.get<unknown>("/roles");
  return unwrap<AdminRole[]>(data) ?? [];
}

// ── Users ────────────────────────────────────────────────────
export async function getUsers(): Promise<AdminUser[]> {
  const { data } = await apiClient.get<unknown>("/users");
  return unwrap<AdminUser[]>(data) ?? [];
}

// ── Create user ──────────────────────────────────────────────
export async function createUser(
  payload: CreateFinanceUserPayload,
): Promise<AdminUser> {
  const { data } = await apiClient.post<unknown>("/users", payload);
  return unwrap<AdminUser>(data);
}

// ── Delete user ──────────────────────────────────────────────
export async function deleteUser(id: string): Promise<AdminUser> {
  const { data } = await apiClient.delete<unknown>(`/users/${id}`);
  return unwrap<AdminUser>(data);
}
