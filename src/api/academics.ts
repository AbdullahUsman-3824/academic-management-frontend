import apiClient from "./client";

/** The lightweight session record the operational screens need. */
export interface ActiveAcademicSession {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  status: string;
  academicYear: { id: string; name: string } | null;
}

export const academicSessionsApi = {
  /** `GET /academics/sessions/active` — the single ACTIVE session, or null. */
  active: (): Promise<ActiveAcademicSession | null> =>
    apiClient
      .get("/academics/sessions/active")
      .then((r) => r.data ?? null),
};
