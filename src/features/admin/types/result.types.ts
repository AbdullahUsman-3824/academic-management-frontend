/** Backend result values. `null` on a course means "no result entered yet". */
export type ResultValue = "PASS" | "FAIL";

/** Standard success envelope used by the Results APIs. */
export interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  data: T;
}

export interface ResultAcademicSession {
  id: string;
  name: string;
}

// ── Eligible batches ─────────────────────────────────────────────────────────
export interface EligibleBatch {
  id: string;
  name: string;
  totalStudents: number;
  totalEnrollments: number;
  enteredResults: number;
  pendingResults: number;
}

export interface EligibleBatchesData {
  academicSession: ResultAcademicSession | null;
  batches: EligibleBatch[];
}

// ── Preview ──────────────────────────────────────────────────────────────────
export interface PreviewCourse {
  courseEnrollmentId: string;
  courseCode: string;
  courseName: string;
  result: ResultValue | null;
}

export interface PreviewStudent {
  studentId: string;
  registrationNumber: string;
  name: string;
  section: string;
  summary: { passCount: number; failCount: number; pendingCount: number };
  courses: PreviewCourse[];
}

export interface BatchPreviewData {
  batch: { id: string; name: string };
  academicSession: ResultAcademicSession;
  summary: {
    totalStudents: number;
    totalEnrollments: number;
    enteredResults: number;
    pendingResults: number;
  };
  students: PreviewStudent[];
}

// ── Finalize ─────────────────────────────────────────────────────────────────
export interface ResultChange {
  courseEnrollmentId: string;
  result: ResultValue;
}

export interface FinalizeBatchPayload {
  batchId: string;
  changes: ResultChange[];
  /** Results work for any active/completed session, not just the active one. */
  academicSessionId?: string;
}

export interface FinalizeBatchData {
  batchId: string;
  academicSessionId: string;
  totalStudents: number;
  totalResults: number;
  passCount: number;
  failCount: number;
  finalizedAt: string;
}

// ── History ──────────────────────────────────────────────────────────────────
export interface HistoryCourse {
  courseEnrollmentId: string;
  courseCode: string;
  courseName: string;
  result: ResultValue;
}

export interface HistoryStudent {
  studentId: string;
  registrationNumber: string;
  name: string;
  section: string;
  summary: { passCount: number; failCount: number };
  courses: HistoryCourse[];
}

export interface BatchHistoryData {
  batch: { id: string; name: string };
  academicSession: ResultAcademicSession;
  finalizedAt: string | null;
  finalizedBy: { id: string; name: string } | null;
  summary: {
    totalStudents: number;
    totalEnrollments: number;
    passCount: number;
    failCount: number;
  };
  students: HistoryStudent[];
}

// ── Bulk entry ───────────────────────────────────────────────────────────────
export interface BulkImportRowError {
  sheet: string;
  row: number;
  courseEnrollmentId: string;
  errors: string[];
}

export interface BulkImportSummary {
  totalRows: number;
  resultsSubmitted: number;
  created: number;
  updated: number;
  skippedBlank: number;
  skippedFinalized: number;
  rejected: number;
  errors: BulkImportRowError[];
}