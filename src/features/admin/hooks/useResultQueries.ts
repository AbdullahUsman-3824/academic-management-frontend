import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { resultsApi } from "../api/results.api";
import type {
  ClassKey,
  CourseKey,
  SaveCourseResultsPayload,
} from "../types/result.types";

export const resultKeys = {
  all: ["results"] as const,
  batches: () => [...resultKeys.all, "batches"] as const,
  semesters: (batchId: string) =>
    [...resultKeys.all, "semesters", batchId] as const,
  sections: (batchId: string) =>
    [...resultKeys.all, "sections", batchId] as const,
  classCourses: (key: ClassKey) =>
    [...resultKeys.all, "class-courses", key] as const,
  courseResults: (key: CourseKey) =>
    [...resultKeys.all, "course-results", key] as const,
  studentSearch: (query: string) =>
    [...resultKeys.all, "student-search", query] as const,
  studentHistory: (studentId: string) =>
    [...resultKeys.all, "student-history", studentId] as const,
};

export function useResultBatches() {
  return useQuery({
    queryKey: resultKeys.batches(),
    queryFn: resultsApi.getBatches,
  });
}

export function useResultSemesters(batchId: string | null) {
  return useQuery({
    queryKey: resultKeys.semesters(batchId ?? ""),
    queryFn: () => resultsApi.getSemesters(batchId!),
    enabled: !!batchId,
  });
}

export function useResultSections(batchId: string | null) {
  return useQuery({
    queryKey: resultKeys.sections(batchId ?? ""),
    queryFn: () => resultsApi.getSections(batchId!),
    enabled: !!batchId,
  });
}

export function useClassCourses(key: ClassKey | null) {
  return useQuery({
    queryKey: resultKeys.classCourses(
      key ?? { batchId: "", semesterId: "", sectionId: "" },
    ),
    queryFn: () => resultsApi.getClassCourses(key!),
    enabled: !!key,
  });
}

export function useCourseResults(key: CourseKey | null) {
  return useQuery({
    queryKey: resultKeys.courseResults(
      key ?? { batchId: "", semesterId: "", sectionId: "", courseId: "" },
    ),
    queryFn: () => resultsApi.getCourseResults(key!),
    enabled: !!key,
  });
}

export function useSaveCourseResults() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: SaveCourseResultsPayload) =>
      resultsApi.saveCourseResults(payload),
    // Course status, semester completion, and history all derive from the same
    // saved results, so refresh everything under the "results" key.
    onSuccess: () => qc.invalidateQueries({ queryKey: resultKeys.all }),
  });
}

export function useStudentSearch(query: string) {
  const trimmed = query.trim();
  return useQuery({
    queryKey: resultKeys.studentSearch(trimmed),
    queryFn: () => resultsApi.searchStudents(trimmed),
    enabled: trimmed.length >= 2,
  });
}

export function useStudentHistory(studentId: string | null) {
  return useQuery({
    queryKey: resultKeys.studentHistory(studentId ?? ""),
    queryFn: () => resultsApi.getStudentHistory(studentId!),
    enabled: !!studentId,
  });
}