import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  courseEnrollmentsApi,
  enrollmentLookupsApi,
  type AllocationStudentsParams,
} from "../../../api/courseEnrollments";
import { allocationApis } from "../api/courses";

export const courseEnrollmentKeys = {
  all: ["course-enrollments"] as const,
  offerings: (academicSessionId: string, sectionId: string) =>
    [...courseEnrollmentKeys.all, "offerings", academicSessionId, sectionId] as const,
  students: (allocationId: string, params: AllocationStudentsParams) =>
    [...courseEnrollmentKeys.all, "students", allocationId, params] as const,
  detail: (id: string) => [...courseEnrollmentKeys.all, "detail", id] as const,
  batches: () => ["enrollment-lookups", "batches"] as const,
  sections: (batchId: string) =>
    ["enrollment-lookups", "sections", batchId] as const,
  studentOptions: () => ["enrollment-lookups", "students"] as const,
};

// ── Queries ──────────────────────────────────────────────────────────────────

export function useCourseOfferings(
  academicSessionId: string | null,
  sectionId: string | null,
) {
  return useQuery({
    queryKey: courseEnrollmentKeys.offerings(
      academicSessionId ?? "",
      sectionId ?? "",
    ),
    queryFn: () =>
      courseEnrollmentsApi.listOfferings({
        academicSessionId: academicSessionId!,
        sectionId: sectionId!,
      }),
    enabled: !!academicSessionId && !!sectionId, // both params are required
  });
}

export function useAllocationStudents(
  allocationId: string | null,
  params: AllocationStudentsParams,
) {
  return useQuery({
    queryKey: courseEnrollmentKeys.students(allocationId ?? "", params),
    queryFn: () => courseEnrollmentsApi.listStudents(allocationId!, params),
    enabled: !!allocationId,
    placeholderData: keepPreviousData,
  });
}

/**
 * courseId -> allocationId for the section's CURRENT session, from the existing
 * GET /allocations/current/:sectionId endpoint.
 */
export type SectionAllocationMap = {
  /** courseId -> allocationId for the selected session. */
  byCourseId: Record<string, string>;
  /** Semester number of the section's allocations in that session. */
  semester?: number;
};

/**
 * courseId -> allocationId for the SELECTED session.
 * - ACTIVE session: GET /allocations/current/:sectionId
 * - any other session: GET /allocations/history/:sectionId, filtered by session
 */
export function useSectionAllocationMap(
  sectionId: string | null,
  sessionId: string | null,
  sessionIsActive: boolean,
) {
  return useQuery({
    queryKey: [
      ...courseEnrollmentKeys.all,
      "allocation-map",
      sectionId ?? "",
      sessionId ?? "",
      sessionIsActive,
    ],
    enabled: !!sectionId && !!sessionId,
    queryFn: async (): Promise<SectionAllocationMap> => {
      const byCourseId: Record<string, string> = {};
      let semester: number | undefined;

      if (sessionIsActive) {
        const res = await allocationApis.getCurrentSectionAllocations(sectionId!);
        semester = res.group?.semester;
        for (const c of res.courses ?? []) {
          if (c.allocation) byCourseId[c.courseId] = c.allocation.id;
        }
        return { byCourseId, semester };
      }

      const res = await allocationApis.getSectionAllocationHistory(sectionId!);
      for (const group of res.history ?? []) {
        for (const c of group.courses ?? []) {
          const match = c.allocations?.find((a) => a.session?.id === sessionId);
          if (match) {
            byCourseId[c.courseId] = match.id;
            semester = group.semester;
          }
        }
      }
      return { byCourseId, semester };
    },
  });
}

export function useEnrollmentDetails(id: string | null) {
  return useQuery({
    queryKey: courseEnrollmentKeys.detail(id ?? ""),
    queryFn: () => courseEnrollmentsApi.getDetails(id!),
    enabled: !!id,
  });
}

export function useEnrollmentBatches() {
  return useQuery({
    queryKey: courseEnrollmentKeys.batches(),
    queryFn: () => enrollmentLookupsApi.batches(),
  });
}

export function useEnrollmentBatchSections(batchId: string | null) {
  return useQuery({
    queryKey: courseEnrollmentKeys.sections(batchId ?? ""),
    queryFn: () => enrollmentLookupsApi.sections(batchId!),
    enabled: !!batchId,
  });
}

export function useStudentOptions(enabled = true) {
  return useQuery({
    queryKey: courseEnrollmentKeys.studentOptions(),
    queryFn: () => enrollmentLookupsApi.students(),
    enabled,
    staleTime: 60_000,
  });
}

// ── Mutations ────────────────────────────────────────────────────────────────

export function useCreateCourseEnrollment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: courseEnrollmentsApi.create,
    onSuccess: () => qc.invalidateQueries({ queryKey: courseEnrollmentKeys.all }),
  });
}

export function useSyncCourseEnrollments() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: courseEnrollmentsApi.sync,
    onSuccess: () => qc.invalidateQueries({ queryKey: courseEnrollmentKeys.all }),
  });
}

export function useDropCourseEnrollment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      courseEnrollmentsApi.drop(id, reason),
    onSuccess: () => qc.invalidateQueries({ queryKey: courseEnrollmentKeys.all }),
  });
}