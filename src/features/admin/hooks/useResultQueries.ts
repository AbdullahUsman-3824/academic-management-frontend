import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { resultsApi } from "../api/results.api";
import type { FinalizeBatchPayload } from "../types/result.types";

export const resultKeys = {
  all: ["results"] as const,
  eligibleBatches: (sessionId?: string) =>
    [...resultKeys.all, "eligible-batches", sessionId ?? "default"] as const,
  preview: (batchId: string, sessionId?: string) =>
    [...resultKeys.all, "preview", sessionId ?? "default", batchId] as const,
  historyAll: () => [...resultKeys.all, "history"] as const,
  history: (batchId: string, sessionId: string) =>
    [...resultKeys.all, "history", batchId, sessionId] as const,
};

/** Batches currently eligible for result preview / finalization. */
export function useEligibleBatches(academicSessionId?: string) {
  return useQuery({
    queryKey: resultKeys.eligibleBatches(academicSessionId),
    queryFn: () => resultsApi.getEligibleBatches(academicSessionId),
  });
}

/** Read-only preview of the selected batch (refetched when the batch changes). */
export function useBatchPreview(
  batchId: string | null,
  academicSessionId?: string,
) {
  return useQuery({
    queryKey: resultKeys.preview(batchId ?? "", academicSessionId),
    queryFn: () => resultsApi.getBatchPreview(batchId!, academicSessionId),
    enabled: !!batchId,
  });
}

/** Finalized results — only fetched once BOTH batch and session are chosen. */
export function useBatchHistory(
  batchId: string | null,
  academicSessionId: string | null,
) {
  return useQuery({
    queryKey: resultKeys.history(batchId ?? "", academicSessionId ?? ""),
    queryFn: () => resultsApi.getBatchHistory(batchId!, academicSessionId!),
    enabled: !!batchId && !!academicSessionId,
  });
}

export function useFinalizeBatch() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: FinalizeBatchPayload) => resultsApi.finalizeBatch(payload),
    onSuccess: () => {
      // The finalized batch leaves the eligible list, so its preview cannot be
      // selected anymore; its results now live in History.
      qc.invalidateQueries({ queryKey: [...resultKeys.all, "eligible-batches"] });
      qc.invalidateQueries({ queryKey: [...resultKeys.all, "preview"] });
      qc.invalidateQueries({ queryKey: resultKeys.historyAll() });
    },
  });
}

export function useDownloadResultWorkbook(academicSessionId?: string) {
  return useMutation({
    mutationFn: () => resultsApi.downloadWorkbook(academicSessionId),
    onSuccess: (blob) => {
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "MLC_Bulk_Results.xlsx";
      anchor.click();
      URL.revokeObjectURL(url);
    },
  });
}

export function useImportResultWorkbook(academicSessionId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (file: File) =>
      resultsApi.importWorkbook(file, academicSessionId),
    // Imported drafts change eligible-batch counts and previews.
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [...resultKeys.all, "eligible-batches"] });
      qc.invalidateQueries({ queryKey: [...resultKeys.all, "preview"] });
    },
  });
}
