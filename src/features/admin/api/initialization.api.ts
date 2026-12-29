import apiClient from "../../../api/client";
import type {
  AcademicYearInput,
  EntityPreview,
  InitializationEntityKey,
  InitializationSchema,
  InitializationStatus,
  ValidationSummary,
} from "../types/initialization.types";

export const initializationApi = {
  getStatus: () =>
    apiClient
      .get<InitializationStatus>("/initialization/status")
      .then((response) => response.data),

  getSchema: () =>
    apiClient
      .get<InitializationSchema>("/initialization/schema")
      .then((response) => response.data),

  start: () =>
    apiClient
      .post<InitializationStatus>("/initialization/start")
      .then((response) => response.data),

  addAcademicYear: (input: AcademicYearInput) =>
    apiClient
      .post<InitializationStatus>("/initialization/academic", input)
      .then((response) => response.data),

  updateAcademicYear: (id: string, input: AcademicYearInput) =>
    apiClient
      .patch<InitializationStatus>(`/initialization/academic/${id}`, input)
      .then((response) => response.data),

  deleteAcademicYear: (id: string) =>
    apiClient
      .delete<InitializationStatus>(`/initialization/academic/${id}`)
      .then((response) => response.data),

  uploadDataset: (entity: InitializationEntityKey, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return apiClient
      .post<EntityPreview>(`/initialization/datasets/${entity}/upload`, form, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((response) => response.data);
  },

  deleteDataset: (entity: InitializationEntityKey) =>
    apiClient
      .delete<InitializationStatus>(`/initialization/datasets/${entity}`)
      .then((response) => response.data),

  preview: (entity: InitializationEntityKey) =>
    apiClient
      .get<EntityPreview>(`/initialization/preview/${entity}`)
      .then((response) => response.data),

  validate: () =>
    apiClient
      .post<ValidationSummary>("/initialization/validate")
      .then((response) => response.data),

  commit: () =>
    apiClient
      .post<{ id: string; status: string }>("/initialization/commit")
      .then((response) => response.data),

  /** First passwords of the imported faculty; the server forgets them after a day. */
  credentials: () =>
    apiClient
      .get<Array<{ name: string; username: string; temporaryPassword: string }>>(
        "/initialization/credentials",
      )
      .then((response) => response.data),

  downloadTemplate: (entity: InitializationEntityKey) =>
    apiClient
      .get<Blob>(`/initialization/templates/${entity}`, {
        responseType: "blob",
      })
      .then((response) => response.data),
};
