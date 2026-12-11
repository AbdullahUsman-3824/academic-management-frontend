import { formatInstitutionDate } from "../../shared/institution/InstitutionSettingsProvider";

export function getInitials(fullName?: string | null): string {
  if (!fullName) return "";
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "";
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function getFirstName(fullName?: string | null): string {
  return fullName?.trim().split(/\s+/)[0] ?? "";
}

export function formatDate(value?: string | null): string {
  return formatInstitutionDate(value);
}

export function formatDateTime(value?: string | null): string {
  return formatInstitutionDate(value, undefined, true);
}

export function capitalize(value?: string | null): string {
  if (!value) return "—";
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function getErrorMessage(error: unknown, fallback = "Something went wrong."): string {
  const e = error as { response?: { data?: { message?: string | string[] } }; message?: string };
  const msg = e?.response?.data?.message;
  if (Array.isArray(msg)) return msg.join(", ");
  return msg ?? e?.message ?? fallback;
}
