import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import * as api from "../api/users.api";
import type { CreateFinanceUserPayload } from "../types/user.types";

// ── Query Key Factory ────────────────────────────────────────
export const userKeys = {
  all: ["admin-users"] as const,
  users: () => [...userKeys.all, "users"] as const,
  roles: () => [...userKeys.all, "roles"] as const,
};

// ── Query Hooks ──────────────────────────────────────────────
export function useRoles() {
  return useQuery({
    queryKey: userKeys.roles(),
    queryFn: api.getRoles,
    staleTime: 5 * 60_000,
  });
}

export function useUsers() {
  return useQuery({
    queryKey: userKeys.users(),
    queryFn: api.getUsers,
    staleTime: 30_000,
    placeholderData: (prev) => prev,
  });
}

// ── Mutation Hooks ───────────────────────────────────────────
export function useCreateUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateFinanceUserPayload) => api.createUser(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: userKeys.users() });
    },
  });
}

export function useDeleteUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.deleteUser(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: userKeys.users() });
    },
  });
}
