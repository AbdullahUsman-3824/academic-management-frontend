import apiClient from "./client";

// ── Types ────────────────────────────────────────────────────────────────────

export type CourseEnrollmentType = "regular" | "extra" | "reappear";
export type CreatableEnrollmentType = "EXTRA" | "REAPPEAR";

export interface EnrollmentCounts {
  regular: number;
  extra: number;
  reappear: number;
}

export interface CourseOffering {
  /**
   * NOTE: the docs show `courseId` here, but the students endpoint needs an
   * *allocationId*. If the backend adds `allocationId`, it is used; otherwise
   * we fall back to `courseId` (see `getAllocationId`).
   */
  allocationId?: string;
  courseId: string;
  name: string;
  code: string;
  facultyName: string;
  totalEnrolled: number;
  counts: EnrollmentCounts;
}

export interface CourseOfferingsResponse {
  success: boolean;
  info: {
    session: { id: string; name: string; status: string };
    batch: { id: string; name: string };
    section: { id: string; name: string };
    totalCourses: number;
  };
  courses: CourseOffering[];
}

/** allocationId from the response if present, else looked up by courseId. */
export const getAllocationId = (
  course: CourseOffering,
  allocationByCourseId?: Record<string, string>,
): string | undefined =>
  course.allocationId ?? allocationByCourseId?.[course.courseId];

export interface EnrollmentDetails {
  student: { id: string; name: string; regNumber: string; semester: number };
  course: { id: string; name: string; code: string };
  academicSession: { id: string; name: string };
  section: { id: string; name: string };
  attempt: number;
  enrollmentDate: string;
  enrollmentType: CourseEnrollmentType;
}

export interface AllocationStudentRow {
  id: string;
  student: {
    id: string;
    stdRegNumber: string;
    firstName: string;
    middleName: string | null;
    lastName: string;
    name: string;
    registrationNumber: string;
  };
  enrollmentType: CourseEnrollmentType;
  attemptNumber: number;
  status: string;
  enrolledAt: string;
}

export interface AllocationStudentsResponse {
  success: boolean;
  allocation: {
    allocationId: string;
    allocationType: string;
    allocationStatus: string;
    course: { id: string; name: string; code: string; creditHours: number };
    faculty: { id: string; employeeNumber: string; name: string };
    section: {
      id: string;
      name: string;
      batch: { id: string; name: string };
    };
    semester: { id: string; number: number };
    academicSession: { id: string; name: string };
  };
  totalEnrolled: number;
  counts: EnrollmentCounts;
  data: AllocationStudentRow[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface AllocationStudentsParams {
  page?: number;
  limit?: number;
  search?: string;
  enrollmentType?: CourseEnrollmentType;
}

export interface CreateCourseEnrollmentPayload {
  studentId: string;
  allocationId: string;
  enrollmentType: CreatableEnrollmentType;
}

export interface CreatedEnrollment {
  id: string;
  studentAcademicRecordId: string;
  allocationId: string;
  attemptNumber: number;
  status: string;
  isExtra: boolean;
  enrolledAt: string;
  droppedAt: string | null;
  droppedReason: string | null;
}

export interface SyncEnrollmentsPayload {
  academicSessionId: string;
  sectionId: string;
  semesterNumber: number;
}

export interface SyncEnrollmentsResult {
  totalExpected: number;
  created: number;
  alreadyExisting: number;
  failed: number;
}

export interface DroppedEnrollment {
  id: string;
  status: string;
  droppedAt: string;
  droppedReason: string;
  studentAcademicRecord: {
    student: { id: string; firstName: string; lastName: string };
    academicSession: { id: string; name: string };
    section: { id: string; name: string };
  };
  allocation: {
    batchCourseAssignment: {
      course: { id: string; name: string; code: string };
    };
  };
}

export interface BatchOption {
  id: string;
  name: string;
}
export interface SectionOption {
  id: string;
  name: string;
}
export interface StudentOption {
  id: string;
  name: string;
  regNumber: string;
}

// ── API ──────────────────────────────────────────────────────────────────────

export const courseEnrollmentsApi = {
  listOfferings: (params: { academicSessionId: string; sectionId: string }) =>
    apiClient
      .get<CourseOfferingsResponse>("/course-enrollments", { params })
      .then((r) => r.data),

  getDetails: (id: string) =>
    apiClient
      .get<{
        success: boolean;
        data: EnrollmentDetails;
      }>(`/course-enrollments/${id}`)
      .then((r) => r.data.data),

  listStudents: (allocationId: string, params: AllocationStudentsParams) =>
    apiClient
      .get<AllocationStudentsResponse>(
        `/course-enrollments/${allocationId}/students`,
        { params },
      )
      .then((r) => r.data),

  create: (payload: CreateCourseEnrollmentPayload) =>
    apiClient
      .post<{
        success: boolean;
        data: CreatedEnrollment;
      }>("/course-enrollments", payload)
      .then((r) => r.data.data),

  sync: (payload: SyncEnrollmentsPayload) =>
    apiClient
      .post<{
        success: boolean;
        data: SyncEnrollmentsResult;
      }>("/course-enrollments/sync", payload)
      .then((r) => r.data.data),

  drop: (id: string, reason: string) =>
    apiClient
      .patch<{
        success: boolean;
        data: DroppedEnrollment;
      }>(`/course-enrollments/${id}/drop`, { reason })
      .then((r) => r.data.data),
};

// ── Lookups ──────────────────────────────────────────────────────────────────

export const enrollmentLookupsApi = {
  batches: (status?: "ACTIVE" | "COMPLETED" | "CANCELLED") =>
    apiClient
      .get<BatchOption[]>("/academics/batches/list", {
        params: status ? { status } : undefined,
      })
      .then((r) => r.data),

  sections: (batchId: string) =>
    apiClient
      .get<SectionOption[]>(`/academics/batches/${batchId}/sections`)
      .then((r) => r.data),

  students: () =>
    apiClient
      .get<{ success: boolean; data: StudentOption[] }>("/students/options")
      .then((r) => r.data.data),
};
