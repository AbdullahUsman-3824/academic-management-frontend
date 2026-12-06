import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { resultsApi } from "../api/results.api";
import type { FinalizeBatchPayload } from "../types/result.types";

export const resultKeys = {
  all: ["results"] as const,
  eligibleBatches: () => [...resultKeys.all, "eligible-batches"] as const,
  preview: (batchId: string) => [...resultKeys.all, "preview", batchId] as const,
  historyAll: () => [...resultKeys.all, "history"] as const,
  history: (batchId: string, sessionId: string) =>
    [...resultKeys.all, "history", batchId, sessionId] as const,
};

/** Batches currently eligible for result preview / finalization. */
export function useEligibleBatches() {
  return useQuery({
    queryKey: resultKeys.eligibleBatches(),
    queryFn: resultsApi.getEligibleBatches,
  });
}

/** Read-only preview of the selected batch (refetched when the batch changes). */
export function useBatchPreview(batchId: string | null) {
  return useQuery({
    queryKey: resultKeys.preview(batchId ?? ""),
    queryFn: () => resultsApi.getBatchPreview(batchId!),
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
    onSuccess: (_data, { batchId }) => {
      // The batch is finalized: it must leave the eligible list and can no
      // longer be previewed. Its results now live in History.
      qc.removeQueries({ queryKey: resultKeys.preview(batchId) });
      qc.invalidateQueries({ queryKey: resultKeys.eligibleBatches() });
      qc.invalidateQueries({ queryKey: resultKeys.historyAll() });
    },
  });
}

export function useDownloadResultWorkbook() {
  return useMutation({
    mutationFn: () => resultsApi.downloadWorkbook(),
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

export function useImportResultWorkbook() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => resultsApi.importWorkbook(file),
    // Imported drafts change eligible-batch counts and previews.
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: resultKeys.eligibleBatches() });
      qc.invalidateQueries({ queryKey: [...resultKeys.all, "preview"] });
    },
  });
}