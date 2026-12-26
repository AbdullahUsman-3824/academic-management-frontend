import apiClient from "./client";

export type AnnouncementAudience = "ALL" | "STUDENTS" | "FACULTY";

export interface Announcement {
  id: string;
  title: string;
  body: string;
  audience: AnnouncementAudience;
  createdAt: string;
  updatedAt: string;
  /** Admin list only. */
  createdBy?: { username: string } | null;
}

export interface AnnouncementPage {
  data: Announcement[];
  meta: { page: number; limit: number; total: number; totalPages: number };
}

export interface AnnouncementPayload {
  title: string;
  body: string;
  audience: AnnouncementAudience;
}

export const announcementsApi = {
  /** Announcements addressed to the signed-in user's role. */
  feed: (params: { page?: number; limit?: number }): Promise<AnnouncementPage> =>
    apiClient.get("/announcements/feed", { params }).then((r) => r.data),

  list: (params: {
    page?: number;
    limit?: number;
    audience?: AnnouncementAudience;
  }): Promise<AnnouncementPage> =>
    apiClient.get("/announcements", { params }).then((r) => r.data),

  create: (payload: AnnouncementPayload): Promise<Announcement> =>
    apiClient.post("/announcements", payload).then((r) => r.data.data),

  update: (id: string, payload: AnnouncementPayload): Promise<Announcement> =>
    apiClient.patch(`/announcements/${id}`, payload).then((r) => r.data.data),

  remove: (id: string): Promise<void> =>
    apiClient.delete(`/announcements/${id}`).then(() => undefined),
};
