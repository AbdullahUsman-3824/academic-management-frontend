import { formatInstitutionDate } from "../../../shared/institution/InstitutionSettingsProvider";

/** Pulls the most useful message out of an Axios / backend error. */
export function getResultErrorMessage(error: unknown, fallback: string): string {
  const e = error as {
    response?: {
      data?: { message?: string | string[]; errors?: unknown };
    };
    message?: string;
  };
  const data = e?.response?.data;
  const message = Array.isArray(data?.message)
    ? data?.message.join("; ")
    : data?.message;

  // Some validation errors come back as `errors: string[]` next to `message`.
  const details = Array.isArray(data?.errors)
    ? data.errors.filter((x): x is string => typeof x === "string")
    : [];

  if (message && details.length) return `${message}: ${details.join("; ")}`;
  return message ?? (details.length ? details.join("; ") : undefined) ?? e?.message ?? fallback;
}

export const formatDateTime = (iso: string | null | undefined) =>
  formatInstitutionDate(iso, undefined, true);
