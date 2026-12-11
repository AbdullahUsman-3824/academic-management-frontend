import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { initializationApi } from "../api/initialization.api";
import type {
  AcademicYearInput,
  InitializationEntityKey,
  InitializationStatus,
} from "../types/initialization.types";

export const initializationKeys = {
  all: ["initialization"] as const,
  status: () => [...initializationKeys.all, "status"] as const,
  schema: () => [...initializationKeys.all, "schema"] as const,
  preview: (entity: InitializationEntityKey) =>
    [...initializationKeys.all, "preview", entity] as const,
};

export function useInitializationStatus() {
  return useQuery({
    queryKey: initializationKeys.status(),
    queryFn: initializationApi.getStatus,
    refetchInterval: (query) =>
      (query.state.data as InitializationStatus | undefined)?.run?.status ===
      "RUNNING"
        ? 2000
        : false,
  });
}

export function useInitializationSchema() {
  return useQuery({
    queryKey: initializationKeys.schema(),
    queryFn: initializationApi.getSchema,
    staleTime: Infinity,
  });
}

export function useEntityPreview(
  entity: InitializationEntityKey,
  enabled: boolean,
) {
  return useQuery({
    queryKey: initializationKeys.preview(entity),
    queryFn: () => initializationApi.preview(entity),
    enabled,
    staleTime: 0,
  });
}

function useInvalidateAll() {
  const qc = useQueryClient();
  return () => {
    void qc.invalidateQueries({ queryKey: initializationKeys.all });
  };
}

export function useStartInitialization() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: initializationApi.start,
    onSuccess: invalidate,
  });
}

export function useAddAcademicYear() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: (input: AcademicYearInput) =>
      initializationApi.addAcademicYear(input),
    onSuccess: invalidate,
  });
}

export function useUpdateAcademicYear() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: AcademicYearInput }) =>
      initializationApi.updateAcademicYear(id, input),
    onSuccess: invalidate,
  });
}

export function useDeleteAcademicYear() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: (id: string) => initializationApi.deleteAcademicYear(id),
    onSuccess: invalidate,
  });
}

export function useUploadDataset() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      entity,
      file,
    }: {
      entity: InitializationEntityKey;
      file: File;
    }) => initializationApi.uploadDataset(entity, file),
    onSuccess: (preview, variables) => {
      qc.setQueryData(initializationKeys.preview(variables.entity), preview);
      void qc.invalidateQueries({ queryKey: initializationKeys.status() });
    },
  });
}

export function useDeleteDataset() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (entity: InitializationEntityKey) =>
      initializationApi.deleteDataset(entity),
    onSuccess: (_status, entity) => {
      qc.removeQueries({ queryKey: initializationKeys.preview(entity) });
      void qc.invalidateQueries({ queryKey: initializationKeys.all });
    },
  });
}

export function useValidateInitialization() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: initializationApi.validate,
    onSuccess: invalidate,
  });
}

export function useCommitInitialization() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: initializationApi.commit,
    onSuccess: invalidate,
  });
}

export function useDownloadInitializationTemplate() {
  return useMutation({
    mutationFn: (entity: InitializationEntityKey) =>
      initializationApi.downloadTemplate(entity),
    onSuccess: (blob, entity) => {
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `initialization_${entity}_template.xlsx`;
      anchor.click();
      URL.revokeObjectURL(url);
    },
  });
}
