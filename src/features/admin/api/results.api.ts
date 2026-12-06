/**
 * Result Management API (PASS / FAIL only).
 * Real backend integration — see "Results APIs" documentation.
 * List/detail endpoints respond with `{ success, data }`, so each function
 * unwraps `data` and returns the payload the hooks/components need.
 */
import apiClient from "../../../api/client";
import type {
  ApiEnvelope,
  BatchHistoryData,
  BatchPreviewData,
  BulkImportSummary,
  EligibleBatchesData,
  FinalizeBatchData,
  FinalizeBatchPayload,
} from "../types/result.types";

/** When a blob request fails, the error body is a Blob — read the message out of it. */
async function rethrowBlobError(error: unknown): Promise<never> {
  const e = error as {
    response?: { data?: unknown };
  };
  const body = e?.response?.data;
  if (body instanceof Blob) {
    try {
      const parsed = JSON.parse(await body.text()) as { message?: string | string[] };
      const message = Array.isArray(parsed.message)
        ? parsed.message.join("; ")
        : parsed.message;
      if (message) throw new Error(message);
    } catch (inner) {
      if (inner instanceof Error && inner.name !== "SyntaxError") throw inner;
    }
  }
  throw error;
}

export const resultsApi = {
  getEligibleBatches: () =>
    apiClient
      .get<ApiEnvelope<EligibleBatchesData>>("/results/eligible-batches")
      .then((r) => r.data.data),

  getBatchPreview: (batchId: string) =>
    apiClient
      .get<ApiEnvelope<BatchPreviewData>>(`/results/batches/${batchId}/preview`)
      .then((r) => r.data.data),

  finalizeBatch: ({ batchId, changes }: FinalizeBatchPayload) =>
    apiClient
      .post<ApiEnvelope<FinalizeBatchData>>(`/results/batch/${batchId}/finalize`, {
        changes,
      })
      .then((r) => r.data.data),

  getBatchHistory: (batchId: string, academicSessionId: string) =>
    apiClient
      .get<ApiEnvelope<BatchHistoryData>>(`/results/batches/${batchId}/history`, {
        params: { academicSessionId },
      })
      .then((r) => r.data.data),

  downloadWorkbook: async (): Promise<Blob> => {
    try {
      const { data } = await apiClient.get<Blob>("/results/bulk-entry", {
        responseType: "blob",
      });
      return data;
    } catch (error) {
      return rethrowBlobError(error);
    }
  },

  importWorkbook: async (file: File): Promise<BulkImportSummary> => {
    const form = new FormData();
    form.append("file", file); // field name must be "file"
    try {
      const { data } = await apiClient.post<ApiEnvelope<BulkImportSummary>>(
        "/results/bulk-entry",
        form,
        { headers: { "Content-Type": "multipart/form-data" } },
      );
      return data.data;
    } catch (error) {
      // A partially successful import must never look like a total failure:
      // if the API still sent a summary with the error, surface that summary.
      const summary = (
        error as { response?: { data?: { data?: BulkImportSummary } } }
      )?.response?.data?.data;
      if (summary && typeof summary.totalRows === "number") {
        return { ...summary, errors: summary.errors ?? [] };
      }
      throw error;
    }
  },
};