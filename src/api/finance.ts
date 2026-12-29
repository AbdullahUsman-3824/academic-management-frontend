import apiClient from "./client";

// ---------------------------------------------------------------------------
// Types (mirror the backend finance DTOs / responses)
// ---------------------------------------------------------------------------

export type FeePlanStatus = "DRAFT" | "ACTIVE" | "ARCHIVED";
export type FeeRecordStatus =
  | "PENDING"
  | "PARTIAL"
  | "PAID"
  | "OVERDUE"
  | "CANCELLED";

export type FeeComponentType = "RECURRING" | "ONE_TIME";

/** One flat line of the degree-wide fee structure. */
export interface FeeComponent {
  id: string;
  code: string;
  name: string;
  type: FeeComponentType;
  /** Prisma Decimal serialises to a string over JSON. */
  amount: string;
  displayOrder: number;
}

export interface FeeComponentRow {
  name: string;
  amount: string;
}

/** A batch's degree-wide fee structure (flat components, versioned). */
export interface FeeStructure {
  id: string;
  batchId: string;
  name: string;
  version: number;
  currency: string;
  status: FeePlanStatus;
  graceDays: number;
  dailyFineAmount: string;
  fineCap: string | null;
  installmentCount: number;
  components: FeeComponent[];
  recurringTotal: string;
  firstSemesterTotal: string;
  challanRows: FeeComponentRow[];
  batch?: { id: string; name: string };
  feeRecords: number;
  updatedAt: string | null;
  /** Who saved the draft; someone else has to put it into force. */
  proposedById: string | null;
  /** List only: the structure in force while this draft waits for approval. */
  current?: FeeStructure | null;
}

export interface BatchStructureResponse {
  batch: { id: string; name: string; programDuration: number };
  structure: FeeStructure | null;
}

export interface FeeInstallment {
  id: string;
  sequence: number;
  amount: string;
  fineAmount: string;
  paidAmount: string;
  status: string;
}

export interface StudentFeeRecord {
  id: string;
  totalAmount: string;
  discountAmount: string;
  fineAmount: string;
  paidAmount: string;
  netAmount: string;
  installmentCount: number;
  status: FeeRecordStatus;
  studentId: string;
  student?: {
    id: string;
    stdRegNumber: string;
    firstName: string;
    lastName: string;
    batch?: { id: string; name: string } | null;
  };
  studentAcademicRecord?: {
    id: string;
    section: { id: string; name: string } | null;
    semester: { id: string; number: number } | null;
    academicSession: {
      id: string;
      name: string;
      academicYear: { id: string; name: string } | null;
    };
  } | null;
  vouchers?: Array<{
    id: string;
    voucherNo: string;
    installmentId: string | null;
    type: VoucherType;
    amountDue: string;
    fineAmount: string;
    totalAmount: string;
    dueDate: string;
    status: VoucherStatus;
  }>;
  batchFeePlan?: { id: string; name: string };
  installments?: FeeInstallment[];
}

export interface SplitInstallmentsPayload {
  count: 2 | 3;
  /** Optional exact amounts (PKR). Omit to split evenly. */
  amounts?: number[];
}

export interface UpsertFeeComponentPayload {
  /** Optional — the backend slugifies it from the name when omitted. */
  code?: string;
  name: string;
  type: FeeComponentType;
  amount: number;
}

export interface UpsertFeeStructurePayload {
  name?: string;
  components: UpsertFeeComponentPayload[];
  graceDays?: number;
  dailyFineAmount?: number;
  fineCap?: number;
  installmentCount?: number;
}

// ── Session-wide assignment ────────────────────────────────────────────────

export interface AssignmentPreviewRow {
  batchId: string;
  batchName: string;
  semesterNumber: number | null;
  students: number;
  assigned: number;
  studentsWithChallans: number;
  studentsMissingChallans: number;
  structureExists: boolean;
  structureStatus: string | null;
  recurring: string;
  oneTime: string;
  feePerStudent: string;
}

export interface AssignmentPreview {
  session: { id: string; name: string };
  rows: AssignmentPreviewRow[];
  totals: {
    students: number;
    assigned: number;
    batches: number;
    studentsWithChallans: number;
    studentsMissingChallans: number;
    studentsToIssue: number;
  };
}

export interface AssignSessionPayload {
  academicSessionId: string;
  installmentCount?: number;
  generateVouchers?: boolean;
  /** Mandatory when generateVouchers is true: one due date for every challan. */
  voucherDueDate?: string;
}

export interface AssignSessionResult {
  sessionId: string;
  sessionName: string;
  targeted: number;
  created: number;
  skipped: number;
  vouchersIssued: number;
  voucherError: string | null;
  createdRecords: Array<{
    id: string;
    studentId: string;
    netAmount: string;
    discountAmount: string;
    installments: number;
  }>;
  skippedRecords: Array<{ studentAcademicRecordId: string; reason: string }>;
}

export interface ListResult<T> {
  data: T[];
  meta: { page: number; limit: number; total: number; totalPages: number };
}

export interface FeeRecordSummary {
  totalStudents: number;
  vouchersIssued: number;
  vouchersNotIssued: number;
  pendingPayments: number;
  totalPayable: string;
  outstanding: string;
}

export interface FeeRecordListResult
  extends ListResult<StudentFeeRecord> {
  summary: FeeRecordSummary;
}

// One student's complete fee picture (finance desk).
export interface StudentFeeOverviewVoucher {
  id: string;
  voucherNo: string;
  status: VoucherStatus;
  totalAmount: string;
  dueDate: string;
  installmentSequence: number | null;
}

export interface StudentFeeOverviewRecord {
  id: string;
  semesterNumber: number | null;
  sessionName: string | null;
  academicYear: string | null;
  totalAmount: string;
  discountAmount: string;
  fineAmount: string;
  paidAmount: string;
  netAmount: string;
  outstanding: string;
  status: FeeRecordStatus;
  installmentCount: number;
  installments: FeeInstallment[];
  vouchers: StudentFeeOverviewVoucher[];
}

export interface StudentFeeOverviewPayment {
  id: string;
  amount: string;
  method: string;
  status: string;
  paidAt: string;
  transactionRef: string | null;
  installmentSequence: number | null;
  voucherNo: string | null;
}

export interface FutureSemesterFee {
  semesterNumber: number;
  totalAmount: string;
  discountAmount: string;
  netAmount: string;
}

export interface StudentFeeOverview {
  student: {
    id: string;
    stdRegNumber: string;
    name: string;
    batch: { id: string; name: string; programDuration: number } | null;
  };
  summary: {
    billed: string;
    paid: string;
    outstanding: string;
    discount: string;
    fine: string;
    vouchers: {
      total: number;
      issued: number;
      paid: number;
      expired: number;
      cancelled: number;
      reissued: number;
    };
    installments: { total: number; paid: number; pending: number };
  };
  records: StudentFeeOverviewRecord[];
  payments: StudentFeeOverviewPayment[];
  /** Semesters not assigned yet — projected from the batch structure. */
  future: {
    available: boolean;
    note: string | null;
    semesters: FutureSemesterFee[];
    total: string;
  };
}

// ---------------------------------------------------------------------------
// API
// ---------------------------------------------------------------------------

export const feePlansApi = {
  list: (): Promise<FeeStructure[]> =>
    apiClient.get("/finance/fee-plans").then((r) => r.data.data ?? []),

  forBatch: (batchId: string): Promise<BatchStructureResponse> =>
    apiClient
      .get(`/finance/fee-plans/batch/${batchId}`)
      .then((r) => r.data.data),

  upsert: (
    batchId: string,
    payload: UpsertFeeStructurePayload,
  ): Promise<FeeStructure> =>
    apiClient
      .put(`/finance/fee-plans/batch/${batchId}`, payload)
      .then((r) => r.data.data),

  /** Puts a draft into force; `updatedAt` names the version that was reviewed. */
  activate: (id: string, updatedAt: string): Promise<FeeStructure> =>
    apiClient
      .post(`/finance/fee-plans/${id}/activate`, { updatedAt })
      .then((r) => r.data.data),
};

export const feeRecordsApi = {
  assignmentPreview: (academicSessionId: string): Promise<AssignmentPreview> =>
    apiClient
      .get("/finance/fee-records/assignment-preview", {
        params: { academicSessionId },
      })
      .then((r) => r.data.data),

  assignSession: (payload: AssignSessionPayload): Promise<AssignSessionResult> =>
    apiClient
      .post("/finance/fee-records/assign-session", payload)
      .then((r) => r.data.data),

  list: (params?: {
    page?: number;
    limit?: number;
    studentId?: string;
    batchId?: string;
    semesterId?: string;
    academicYearId?: string;
    academicSessionId?: string;
    sectionId?: string;
    status?: FeeRecordStatus;
    search?: string;
  }): Promise<FeeRecordListResult> =>
    apiClient
      .get("/finance/fee-records", {
        params: { page: params?.page ?? 1, limit: params?.limit ?? 20, ...params },
      })
      .then((r) => ({
        data: r.data.data,
        meta: r.data.meta,
        summary: r.data.summary,
      })),

  get: (id: string): Promise<StudentFeeRecord> =>
    apiClient.get(`/finance/fee-records/${id}`).then((r) => r.data.data),

  studentOverview: (studentId: string): Promise<StudentFeeOverview> =>
    apiClient
      .get(`/finance/fee-records/students/${studentId}/overview`)
      .then((r) => r.data.data),

  installments: (id: string): Promise<FeeInstallment[]> =>
    apiClient
      .get(`/finance/fee-records/${id}/installments`)
      .then((r) => r.data.data),

  /** Split the outstanding fee into 2 or 3 parts (finance desk). */
  splitInstallments: (
    id: string,
    payload: SplitInstallmentsPayload,
  ): Promise<FeeInstallment[]> =>
    apiClient
      .post(`/finance/fee-records/${id}/installments`, payload)
      .then((r) => r.data.data),
};

// Option sources for the fee-plan form (finance and admin have read on all of these).
export interface Option {
  id: string;
  name: string;
}
export interface SemesterOption {
  id: string;
  number: number;
}

// Some academics endpoints return a flat array, others a { success, data }
// envelope — accept both.
function unwrapList<T>(body: unknown): T[] {
  if (Array.isArray(body)) return body as T[];
  const d = (body as { data?: unknown } | null)?.data;
  return Array.isArray(d) ? (d as T[]) : [];
}

export const financeOptionsApi = {
  batches: (): Promise<Option[]> =>
    apiClient.get("/academics/batches/list").then((r) => unwrapList<Option>(r.data)),
  sessions: (): Promise<Option[]> =>
    apiClient.get("/academics/sessions/list").then((r) => unwrapList<Option>(r.data)),
  semesters: (): Promise<SemesterOption[]> =>
    apiClient
      .get("/academics/semesters")
      .then((r) => unwrapList<SemesterOption>(r.data)),
  sections: (batchId: string): Promise<Option[]> =>
    apiClient
      .get(`/academics/batches/${batchId}/sections`)
      .then((r) => unwrapList<Option>(r.data)),
};

// Student rows for the scholarship finder — mirrors the backend
// QueryStudentsDto + StudentListItem shape.
export interface StudentSearchRow {
  id: string;
  stdRegNumber: string;
  fullName: string;
  batchName: string | null;
  currentSemester: number | null;
  currentSection: string | null;
  status: string;
}

export type StudentSearchParams = {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  batchId?: string;
  sectionId?: string;
  semesterId?: string;
};

export const studentSearchApi = {
  list: (
    params?: StudentSearchParams,
  ): Promise<ListResult<StudentSearchRow>> =>
    apiClient
      .get("/students", { params: params ?? {} })
      .then((r) => ({ data: r.data.data, meta: r.data.meta })),
};

// ---------------------------------------------------------------------------
// Scholarships (finance + admin)
// ---------------------------------------------------------------------------

export type ScholarshipType = "PERCENTAGE" | "FIXED";
export type ScholarshipScope = "ALL_COMPONENTS" | "COMPONENT";
export type ScholarshipStatus = "PENDING" | "ACTIVE" | "REJECTED" | "REVOKED";

export interface Scholarship {
  id: string;
  studentId: string;
  title: string;
  type: ScholarshipType;
  value: string;
  scope: ScholarshipScope;
  componentCode: string | null;
  recurring: boolean;
  effectiveFromSemesterId: string | null;
  effectiveUntilSemesterId: string | null;
  status: ScholarshipStatus;
  reason: string | null;
  approvedById: string | null;
  approvedAt: string | null;
  updatedAt: string;
  /** Set while a second person still has to confirm the revocation. */
  revokeRequestedById: string | null;
  revokeReason: string | null;
  student?: {
    id: string;
    stdRegNumber: string;
    firstName: string;
    lastName: string;
  };
  effectiveFromSemester?: { number: number } | null;
  effectiveUntilSemester?: { number: number } | null;
  approvedBy?: { username: string } | null;
}

export interface GrantScholarshipPayload {
  studentId: string;
  /** Optional — the backend derives a readable title from type + value. */
  title?: string;
  type: ScholarshipType;
  value: number;
  scope?: ScholarshipScope;
  componentCode?: string;
  recurring?: boolean;
  effectiveFromSemesterId?: string;
  effectiveUntilSemesterId?: string;
  reason?: string;
}

/** The fee a student is currently carrying, shown before granting a discount. */
export interface StudentCurrentFee {
  recordId: string;
  planName: string | null;
  semesterNumber: number | null;
  totalAmount: string;
  discountAmount: string;
  paidAmount: string;
  currentPayable: string;
  installmentCount: number;
  status: string;
}

/** Result of a grant that landed on an existing fee record. */
export interface AppliedToFee {
  recordId: string;
  semesterNumber: number | null;
  previousNet: string;
  netAmount: string;
  discountAmount: string;
  status: string;
}

export type UpdateScholarshipPayload = Partial<GrantScholarshipPayload>;

export const scholarshipsApi = {
  list: (params?: {
    page?: number;
    limit?: number;
    studentId?: string;
    status?: ScholarshipStatus;
  }): Promise<ListResult<Scholarship>> =>
    apiClient
      .get("/finance/scholarships", {
        params: { page: params?.page ?? 1, limit: params?.limit ?? 20, ...params },
      })
      .then((r) => ({ data: r.data.data, meta: r.data.meta })),

  get: (id: string): Promise<Scholarship> =>
    apiClient.get(`/finance/scholarships/${id}`).then((r) => r.data.data),

  currentFee: (studentId: string): Promise<StudentCurrentFee | null> =>
    apiClient
      .get("/finance/scholarships/current-fee", { params: { studentId } })
      .then((r) => r.data.data ?? null),

  grant: (payload: GrantScholarshipPayload): Promise<Scholarship> =>
    apiClient.post("/finance/scholarships", payload).then((r) => r.data.data),

  update: (id: string, payload: UpdateScholarshipPayload): Promise<Scholarship> =>
    apiClient.patch(`/finance/scholarships/${id}`, payload).then((r) => r.data.data),

  /** `updatedAt` names the version that was reviewed. */
  approve: (id: string, updatedAt: string): Promise<Scholarship> =>
    apiClient
      .post(`/finance/scholarships/${id}/approve`, { updatedAt })
      .then((r) => r.data.data),

  reject: (id: string): Promise<Scholarship> =>
    apiClient.post(`/finance/scholarships/${id}/reject`).then((r) => r.data.data),

  /** The first call asks for the revocation, a second person's call confirms it. */
  revoke: (
    id: string,
    reason?: string,
  ): Promise<Scholarship & { awaitingConfirmation: boolean }> =>
    apiClient
      .post(`/finance/scholarships/${id}/revoke`, { reason })
      .then((r) => r.data.data),

  /** Turns down a revocation somebody asked for. */
  keep: (id: string): Promise<Scholarship> =>
    apiClient.post(`/finance/scholarships/${id}/keep`).then((r) => r.data.data),
};

// ---------------------------------------------------------------------------
// Vouchers / Challans (finance)
// ---------------------------------------------------------------------------

export type VoucherStatus =
  | "ISSUED"
  | "PAID"
  | "EXPIRED"
  | "CANCELLED"
  | "REISSUED";

export type VoucherType = "FULL" | "INSTALLMENT";

export interface ChallanSnapshot {
  voucherNo: string;
  issuedAt: string;
  student: { name: string; regNo: string };
  batch: string;
  session: string;
  semesterNumber: number | null;
  installment: { sequence: number; dueDate?: string | null } | null;
  components: Array<{ name: string; amount: string }>;
  amountDue: string;
  fineAmount: string;
  totalAmount: string;
  /** The challan's payment deadline. */
  dueDate?: string | null;
  /** @deprecated legacy snapshots only. */
  validFrom?: string | null;
  /** @deprecated legacy snapshots only. */
  validUntil?: string | null;
  bank: {
    name?: string | null;
    branch?: string | null;
    iban?: string | null;
    channel?: string | null;
  };
  // --- Values for the client's challan form (optional: older snapshots) ---
  fatherName?: string | null;
  mobile?: string | null;
  section?: string | null;
  sessionRange?: string | null;
  accountNumber?: string | null;
  lines?: Array<{ label: string; amount: string }> | null;
}

export interface FeeVoucher {
  id: string;
  voucherNo: string;
  studentFeeRecordId: string;
  installmentId: string | null;
  type: VoucherType;
  amountDue: string;
  fineAmount: string;
  totalAmount: string;
  dueDate: string;
  status: VoucherStatus;
  /** Derived on read: ISSUED past its due date shows as EXPIRED. */
  effectiveStatus?: VoucherStatus;
  /** List only: verified money received against this challan. */
  receivedAmount?: string;
  /** List only: money recorded but not approved yet. */
  pendingAmount?: string;
  /** List only: the most that can still be paid against this challan. */
  remainingAmount?: string;
  /** Stopped by the finance desk for the whole class — hidden from students. */
  blocked?: boolean;
  paymentChannel: string | null;
  bankName: string | null;
  bankBranch: string | null;
  iban: string | null;
  snapshotJson: ChallanSnapshot;
  reissuedFromId: string | null;
  printedAt: string | null;
  studentFeeRecord?: {
    id: string;
    student?: {
      id: string;
      stdRegNumber: string;
      firstName: string;
      lastName: string;
    };
  };
  installment?: { id: string; sequence: number } | null;
}

export interface IssueVoucherPayload {
  studentFeeRecordId: string;
  installmentId?: string;
  /** The payment deadline this challan is issued with (mandatory). */
  dueDate: string;
  fineAmount?: number;
}

export interface IssueCustomVoucherPayload {
  studentFeeRecordId: string;
  installmentId?: string;
  /** What the student pays with this challan; the rest moves on. */
  amount: number;
  dueDate: string;
  reason?: string;
}

export interface ReissueVoucherPayload {
  /** The new payment deadline for the reissued challan (mandatory). */
  dueDate: string;
  fineAmount?: number;
  reason?: string;
}

export interface ReissuePreview {
  amountDue: string;
  fineAmount: string;
  totalAmount: string;
  dueDate: string | null;
}

export const vouchersApi = {
  list: (params?: {
    page?: number;
    limit?: number;
    studentFeeRecordId?: string;
    studentId?: string;
    installmentId?: string;
    status?: VoucherStatus;
  }): Promise<ListResult<FeeVoucher>> =>
    apiClient
      .get("/finance/vouchers", {
        params: { page: params?.page ?? 1, limit: params?.limit ?? 20, ...params },
      })
      .then((r) => ({ data: r.data.data, meta: r.data.meta })),

  get: (id: string): Promise<FeeVoucher> =>
    apiClient.get(`/finance/vouchers/${id}`).then((r) => r.data.data),

  issue: (payload: IssueVoucherPayload): Promise<FeeVoucher> =>
    apiClient.post("/finance/vouchers/issue", payload).then((r) => r.data.data),

  issueCustom: (payload: IssueCustomVoucherPayload): Promise<FeeVoucher> =>
    apiClient
      .post("/finance/vouchers/issue-custom", payload)
      .then((r) => r.data.data),

  reissue: (id: string, payload: ReissueVoucherPayload): Promise<FeeVoucher> =>
    apiClient
      .post(`/finance/vouchers/${id}/reissue`, payload)
      .then((r) => r.data.data),

  reissuePreview: (id: string): Promise<ReissuePreview> =>
    apiClient
      .get(`/finance/vouchers/${id}/reissue-preview`)
      .then((r) => r.data.data),

  applyFine: (
    id: string,
    // A fine below the current one only asks for a waiver and needs remarks.
    payload: { fineAmount?: number; remarks?: string },
  ): Promise<FeeVoucher> =>
    apiClient
      .post(`/finance/vouchers/${id}/apply-fine`, payload)
      .then((r) => r.data.data),

  cancel: (id: string): Promise<FeeVoucher> =>
    apiClient.patch(`/finance/vouchers/${id}/cancel`, {}).then((r) => r.data.data),

  // Printable documents are fetched as text (not opened as an API URL) so a
  // failure such as "no live challan to print" is reported inside the app
  // instead of as a raw JSON page on the API origin.
  printHtml: (id: string): Promise<string> =>
    apiClient
      .post<string>(`/finance/vouchers/${id}/print`, {}, { responseType: "text" })
      .then((r) => String(r.data)),

  // ── Class-level challan control ──────────────────────────────────────────

  classes: (): Promise<VoucherClassRow[]> =>
    apiClient
      .get<{ data?: VoucherClassRow[] }>("/finance/vouchers/classes")
      .then((r) => r.data.data ?? []),

  issueClass: (
    payload: ClassScopePayload,
  ): Promise<{ message: string; data: ClassIssueResult }> =>
    apiClient
      .post("/finance/vouchers/classes/issue", payload)
      .then((r) => r.data),

  setClassBlocked: (
    payload: ClassScopePayload & { blocked: boolean },
  ): Promise<{ message: string }> =>
    apiClient
      .post("/finance/vouchers/classes/block", payload)
      .then((r) => r.data),

  /** One page (four copies) per live challan of a class or whole batch. */
  printClassHtml: (batchId: string, sectionId?: string): Promise<string> =>
    apiClient
      .post<string>("/finance/vouchers/classes/print", {}, {
        params: sectionId ? { batchId, sectionId } : { batchId },
        responseType: "text",
      })
      .then((r) => String(r.data)),

  /** One page (four copies) per live challan of one student. */
  printStudentHtml: (studentId: string): Promise<string> =>
    apiClient
      .post<string>("/finance/vouchers/print-student", {}, {
        params: { studentId },
        responseType: "text",
      })
      .then((r) => String(r.data)),
};

export interface ClassScopePayload {
  batchId: string;
  sectionId?: string;
}

export interface ClassIssueResult {
  issued: number;
  students: number;
  skipped: number;
}

/** One batch + section row of the challan control table. */
export interface VoucherClassRow {
  batchId: string;
  batchName: string;
  sectionId: string;
  sectionName: string;
  semesterNumber: number | null;
  dueDate: string | null;
  students: number;
  studentsWithDue: number;
  outstanding: string;
  challansLive: number;
  challansBlocked: number;
  canIssue: boolean;
}

// ---------------------------------------------------------------------------
// Payments (finance)
// ---------------------------------------------------------------------------

export type PaymentMethod = "CASH" | "BANK" | "JAZZCASH" | "EASYPAISA" | "ONLINE";
export type PaymentStatus = "PENDING" | "VERIFIED" | "REJECTED" | "REVERSED";

export interface PaymentRecord {
  id: string;
  studentFeeRecordId: string;
  voucherId: string | null;
  installmentId: string | null;
  amount: string;
  /** Late fine charged together with this payment once it is approved. */
  fineAmount: string;
  method: PaymentMethod;
  transactionRef: string | null;
  bankName: string | null;
  attachmentUrl: string | null;
  paidAt: string;
  status: PaymentStatus;
  verifiedById: string | null;
  verifiedAt: string | null;
  rejectedById: string | null;
  rejectedAt: string | null;
  rejectionReason: string | null;
  reversedById: string | null;
  reversedAt: string | null;
  reversalReason: string | null;
  remarks: string | null;
  studentFeeRecord?: {
    id: string;
    student?: {
      id: string;
      stdRegNumber: string;
      firstName: string;
      lastName: string;
    };
  };
  voucher?: { id: string; voucherNo: string } | null;
  installment?: { id: string; sequence: number } | null;
  receivedBy?: { username: string } | null;
  /** Cashier username kept on the row so it survives account deletion. */
  receivedByName?: string | null;
}

export interface RecordPaymentPayload {
  studentFeeRecordId: string;
  voucherId?: string;
  installmentId?: string;
  amount: number;
  /** Optional late fine added to the fee record as part of this payment. */
  fineAmount?: number;
  method: PaymentMethod;
  /** Required for everything except cash; one transfer counts only once. */
  transactionRef?: string;
  /** Same id on a retry, so a payment is never recorded twice. */
  requestId?: string;
  bankName?: string;
  attachmentUrl?: string;
  paidAt: string;
  remarks?: string;
}

export const paymentsApi = {
  list: (params?: {
    page?: number;
    limit?: number;
    studentFeeRecordId?: string;
    voucherId?: string;
    installmentId?: string;
    status?: PaymentStatus;
  }): Promise<ListResult<PaymentRecord>> =>
    apiClient
      .get("/finance/payments", {
        params: { page: params?.page ?? 1, limit: params?.limit ?? 20, ...params },
      })
      .then((r) => ({ data: r.data.data, meta: r.data.meta })),

  get: (id: string): Promise<PaymentRecord> =>
    apiClient.get(`/finance/payments/${id}`).then((r) => r.data.data),

  record: (payload: RecordPaymentPayload): Promise<PaymentRecord> =>
    apiClient.post("/finance/payments", payload).then((r) => r.data.data),

  verify: (id: string): Promise<PaymentRecord> =>
    apiClient.post(`/finance/payments/${id}/verify`).then((r) => r.data.data),

  reject: (id: string, reason?: string): Promise<PaymentRecord> =>
    apiClient
      .post(`/finance/payments/${id}/reject`, { reason })
      .then((r) => r.data.data),

  reverse: (id: string, reason: string): Promise<PaymentRecord> =>
    apiClient
      .post(`/finance/payments/${id}/reverse`, { reason })
      .then((r) => r.data.data),
};

// ---------------------------------------------------------------------------
// Reports (finance + admin)
// ---------------------------------------------------------------------------

export interface FinanceDashboard {
  collectedToday: string;
  collectedThisMonth: string;
  outstanding: string;
  defaultersCount: number;
  pendingPayments: { count: number; amount: string };
  reissuedChallans: number;
  totalRecords: number;
  paidRecords: number;
  feeStatus: { paid: number; partial: number; unpaid: number };
  byMethod: Array<{ method: string; count: number; amount: string }>;
  collectionTrend: Array<{ date: string; count: number; amount: string }>;
  duesAging: DuesAging;
  byBatch: BatchRow[];
  /** The ten most overdue students; use defaultersTotal for the full count. */
  defaulters: DefaulterRow[];
  defaultersTotal: number;
}

export interface CollectionSummary {
  range: { from: string; to: string };
  total: string;
  transactionCount: number;
  byDay: Array<{ date: string; count: number; amount: string }>;
}

export interface DuesAging {
  total: string;
  buckets: Array<{ label: string; count: number; amount: string }>;
}

export interface DefaulterRow {
  recordId: string;
  studentId: string | null;
  voucherId: string;
  voucherNo: string;
  stdRegNumber: string;
  name: string;
  batch: string;
  outstanding: string;
  /** The challan's due date. */
  expiredOn: string;
  daysExpired: number;
}

export interface BatchRow {
  batchId: string;
  batch: string;
  students: number;
  collected: string;
  outstanding: string;
}

export interface CollectionReportRow {
  paymentId: string;
  /** A reversed payment also has a REVERSED line with a negative amount. */
  type: "RECEIVED" | "REVERSED";
  /** Calendar day in the institution timezone (YYYY-MM-DD). */
  date: string;
  stdRegNumber: string;
  name: string;
  batch: string;
  voucherNo: string | null;
  method: PaymentMethod;
  transactionRef: string | null;
  receivedBy: string | null;
  amount: string;
}

/** One student in one semester. */
export interface FeeStatusReportRow {
  recordId: string;
  studentId: string;
  stdRegNumber: string;
  name: string;
  batch: string;
  session: string;
  semester: number;
  status: "PAID" | "PARTIAL" | "UNPAID";
  defaulter: boolean;
  payable: string;
  fine: string;
  paid: string;
  outstanding: string;
  /** The newest challan, if one was issued. */
  voucherNo: string | null;
  dueDate: string | null;
}

export interface AuditLogEntry {
  id: string;
  entity: string;
  entityId: string;
  action: string;
  amount: string | null;
  beforeJson: unknown;
  afterJson: unknown;
  remarks: string | null;
  actorName: string | null;
  createdAt: string;
}

export interface AuditLogParams {
  page: number;
  limit: number;
  actor?: string;
  entity?: string;
  from?: string;
  to?: string;
}

export interface AuditLogResult {
  items: AuditLogEntry[];
  meta: { page: number; limit: number; total: number };
}

export const auditLogApi = {
  list: (params: AuditLogParams): Promise<AuditLogResult> =>
    apiClient.get("/finance/audit-log", { params }).then((r) => r.data.data),
};

export const reportsApi = {
  collections: (params: { from: string; to: string }): Promise<CollectionReportRow[]> =>
    apiClient.get("/finance/reports/collections", { params }).then((r) => r.data.data),

  feeStatus: (): Promise<FeeStatusReportRow[]> =>
    apiClient.get("/finance/reports/fee-status").then((r) => r.data.data),

  dashboard: (): Promise<FinanceDashboard> =>
    apiClient.get("/finance/reports/dashboard").then((r) => r.data.data),

  collectionSummary: (params?: { from?: string; to?: string }): Promise<CollectionSummary> =>
    apiClient
      .get("/finance/reports/collection-summary", { params })
      .then((r) => r.data.data),

  duesAging: (): Promise<DuesAging> =>
    apiClient.get("/finance/reports/dues-aging").then((r) => r.data.data),

  defaulters: (): Promise<DefaulterRow[]> =>
    apiClient.get("/finance/reports/defaulters").then((r) => r.data.data),

  byBatch: (): Promise<BatchRow[]> =>
    apiClient.get("/finance/reports/by-batch").then((r) => r.data.data),
};
