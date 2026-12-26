import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  announcementsApi,
  type AnnouncementAudience,
  type AnnouncementPayload,
} from "../../api/announcements";

const announcementKeys = { all: ["announcements"] as const };

export function useAnnouncementFeed(params: { page?: number; limit?: number }) {
  return useQuery({
    queryKey: [...announcementKeys.all, "feed", params],
    queryFn: () => announcementsApi.feed(params),
    placeholderData: (prev) => prev,
  });
}

export function useAnnouncements(params: {
  page?: number;
  limit?: number;
  audience?: AnnouncementAudience;
}) {
  return useQuery({
    queryKey: [...announcementKeys.all, "list", params],
    queryFn: () => announcementsApi.list(params),
    placeholderData: (prev) => prev,
  });
}

function useInvalidateAnnouncements() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: announcementKeys.all });
}

export function useSaveAnnouncement() {
  const onSuccess = useInvalidateAnnouncements();
  return useMutation({
    mutationFn: ({ id, payload }: { id?: string; payload: AnnouncementPayload }) =>
      id ? announcementsApi.update(id, payload) : announcementsApi.create(payload),
    onSuccess,
  });
}

export function useDeleteAnnouncement() {
  const onSuccess = useInvalidateAnnouncements();
  return useMutation({ mutationFn: announcementsApi.remove, onSuccess });
}
