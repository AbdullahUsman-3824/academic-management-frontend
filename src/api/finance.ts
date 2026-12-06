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

export interface FeeComponent {
  name: string;
  amount: number;
}

export interface BatchFeePlan {
  id: string;
  name: string | null;
  // Prisma Decimal serialises to a string over JSON.
  totalAmount: string;
  currency: string;
  installmentCount: number;
  // Legacy: due dates now live per semester (SemesterDueDate), set by finance.
  dueDate: string | null;
  graceDays: number;
  dailyFineAmount: string;
  fineCap: string | null;
  components: FeeComponent[] | null;
  status: FeePlanStatus;
  batchId: string;
  academicSessionId: string;
  semesterId: string;
  batch?: { id: string; name: string };
  academicSession?: { id: string; name: string };
  semester?: { id: string; number: number };
  _count?: { feeRecords: number };
}

export interface FeeInstallment {
  id: string;
  sequence: number;
  amount: string;
  dueDate: string;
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
  dueDate: string;
  status: FeeRecordStatus;
  studentId: string;
  student?: {
    id: string;
    stdRegNumber: string;
    firstName: string;
    lastName: string;
  };
  batchFeePlan?: { id: string; name: string | null; semesterId: string };
  installments?: FeeInstallment[];
}

export interface SplitInstallmentsPayload {
  count: 2 | 3;
  /** Optional exact amounts (PKR). Omit to split evenly. */
  amounts?: number[];
}

export interface CreateFeePlanPayload {
  batchId: string;
  // Optional: the backend resolves the active session and the batch's
  // current semester when these are omitted.
  academicSessionId?: string;
  semesterId?: string;
  name?: string;
  totalAmount: number;
  currency?: string;
  installmentCount?: number;
  // Optional/legacy: due dates are set per semester by the finance portal.
  dueDate?: string;
  graceDays?: number;
  dailyFineAmount?: number;
  fineCap?: number;
  components?: FeeComponent[];
  status?: FeePlanStatus;
}

export interface UpdateFeePlanPayload {
  name?: string;
  totalAmount?: number;
  installmentCount?: number;
  dueDate?: string;
  graceDays?: number;
  dailyFineAmount?: number;
  fineCap?: number;
  components?: FeeComponent[];
  status?: FeePlanStatus;
}

export interface CopyFeePlanPayload {
  sourcePlanId: string;
  batchId: string;
  // Optional: backend resolves the target batch's active session + current
  // semester when omitted.
  academicSessionId?: string;
  semesterId?: string;
  name?: string;
  totalAmount?: number;
  installmentCount?: number;
  dueDate?: string;
  /** Overrides the source plan's challan description rows when provided. */
  components?: FeeComponent[];
}

export interface AssignFeePayload {
  feePlanId: string;
  assignAllInBatch?: boolean;
  studentAcademicRecordIds?: string[];
  installmentCount?: number;
}

export interface AssignFeeResult {
  planId: string;
  targeted: number;
  created: number;
  skipped: number;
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

// ---------------------------------------------------------------------------
// API
// ---------------------------------------------------------------------------

export const feePlansApi = {
  list: (params?: {
    page?: number;
    limit?: number;
    batchId?: string;
    academicSessionId?: string;
    semesterId?: string;
    status?: FeePlanStatus;
  }): Promise<ListResult<BatchFeePlan>> =>
    apiClient
      .get("/finance/fee-plans", {
        params: { page: params?.page ?? 1, limit: params?.limit ?? 20, ...params },
      })
      .then((r) => ({ data: r.data.data, meta: r.data.meta })),

  get: (id: string): Promise<BatchFeePlan> =>
    apiClient.get(`/finance/fee-plans/${id}`).then((r) => r.data.data),

  create: (payload: CreateFeePlanPayload): Promise<BatchFeePlan> =>
    apiClient.post("/finance/fee-plans", payload).then((r) => r.data.data),

  update: (id: string, payload: UpdateFeePlanPayload): Promise<BatchFeePlan> =>
    apiClient
      .patch(`/finance/fee-plans/${id}`, payload)
      .then((r) => r.data.data),

  archive: (id: string): Promise<BatchFeePlan> =>
    apiClient.post(`/finance/fee-plans/${id}/archive`).then((r) => r.data.data),

  copy: (payload: CopyFeePlanPayload): Promise<BatchFeePlan> =>
    apiClient.post("/finance/fee-plans/copy", payload).then((r) => r.data.data),
};

export const feeRecordsApi = {
  assign: (payload: AssignFeePayload): Promise<AssignFeeResult> =>
    apiClient
      .post("/finance/fee-records/assign", payload)
      .then((r) => r.data.data),

  list: (params?: {
    page?: number;
    limit?: number;
    studentId?: string;
    batchId?: string;
    semesterId?: string;
    status?: FeeRecordStatus;
    search?: string;
    /** Inclusive due-date window (YYYY-MM-DD). */
    dueFrom?: string;
    dueTo?: string;
  }): Promise<ListResult<StudentFeeRecord>> =>
    apiClient
      .get("/finance/fee-records", {
        params: { page: params?.page ?? 1, limit: params?.limit ?? 20, ...params },
      })
      .then((r) => ({ data: r.data.data, meta: r.data.meta })),

  get: (id: string): Promise<StudentFeeRecord> =>
    apiClient.get(`/finance/fee-records/${id}`).then((r) => r.data.data),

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

// Option sources for the fee-plan form (admin has read on all of these).
export interface Option {
  id: string;
  name: string;
}
export interface SemesterOption {
  id: string;
  number: number;
}

// ---------------------------------------------------------------------------
// Semester due dates (finance sets one payment due date per semester)
// ---------------------------------------------------------------------------

export interface SemesterDueDateRow {
  semesterId: string;
  number: number;
  isActive: boolean;
  isCurrent: boolean;
  status: string;
  dueDate: string | null;
  updatedAt: string | null;
}

export interface SemesterDueDatesResult {
  batch: { id: string; name: string };
  data: SemesterDueDateRow[];
}

export const semesterDueDatesApi = {
  list: (batchId: string): Promise<SemesterDueDatesResult> =>
    apiClient
      .get("/finance/semester-due-dates", { params: { batchId } })
      .then((r) => r.data),

  set: (
    semesterId: string,
    dueDate: string,
  ): Promise<{ success: boolean; message: string; data: unknown }> =>
    apiClient
      .put("/finance/semester-due-dates", { semesterId, dueDate })
      .then((r) => r.data),
};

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
// Scholarships (admin grants; finance may read)
// ---------------------------------------------------------------------------

export type ScholarshipType = "PERCENTAGE" | "FIXED";
export type ScholarshipScope = "ALL_COMPONENTS" | "COMPONENT";
export type ScholarshipStatus = "ACTIVE" | "REJECTED" | "REVOKED";

export interface Scholarship {
  id: string;
  studentId: string;
  title: string;
  type: ScholarshipType;
  value: string;
  scope: ScholarshipScope;
  componentLabel: string | null;
  recurring: boolean;
  effectiveFromSemesterId: string | null;
  effectiveUntilSemesterId: string | null;
  status: ScholarshipStatus;
  reason: string | null;
  approvedById: string | null;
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
  componentLabel?: string;
  recurring?: boolean;
  effectiveFromSemesterId?: string;
  effectiveUntilSemesterId?: string;
  status?: ScholarshipStatus;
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
  dueDate: string | null;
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

  revoke: (id: string): Promise<Scholarship> =>
    apiClient.post(`/finance/scholarships/${id}/revoke`).then((r) => r.data.data),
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

export interface ChallanSnapshot {
  voucherNo: string;
  issuedAt: string;
  student: { name: string; regNo: string };
  batch: string;
  session: string;
  semesterNumber: number | null;
  installment: { sequence: number; dueDate: string | null } | null;
  components: Array<{ name: string; amount: string }>;
  amountDue: string;
  fineAmount: string;
  totalAmount: string;
  validFrom: string;
  validUntil: string;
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
  dueDate?: string | null;
  accountNumber?: string | null;
  lines?: Array<{ label: string; amount: string }> | null;
}

export interface FeeVoucher {
  id: string;
  voucherNo: string;
  studentFeeRecordId: string;
  installmentId: string | null;
  amountDue: string;
  fineAmount: string;
  totalAmount: string;
  validFrom: string;
  validUntil: string;
  status: VoucherStatus;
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
  validFrom: string;
  validUntil: string;
  fineAmount?: number;
  paymentChannel?: string;
  bankName?: string;
  bankBranch?: string;
  iban?: string;
}

export interface ReissueVoucherPayload {
  validFrom: string;
  validUntil: string;
  includeFine?: boolean;
  fineAmount?: number;
  paymentChannel?: string;
  bankName?: string;
  bankBranch?: string;
  iban?: string;
  reason?: string;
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

  reissue: (id: string, payload: ReissueVoucherPayload): Promise<FeeVoucher> =>
    apiClient
      .post(`/finance/vouchers/${id}/reissue`, payload)
      .then((r) => r.data.data),

  applyFine: (
    id: string,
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
      .get<string>(`/finance/vouchers/${id}/print`, { responseType: "text" })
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

  setClassVisibility: (
    payload: ClassScopePayload & { validFrom: string; validUntil: string },
  ): Promise<{ message: string }> =>
    apiClient
      .post("/finance/vouchers/classes/visibility", payload)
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
      .get<string>("/finance/vouchers/classes/print", {
        params: sectionId ? { batchId, sectionId } : { batchId },
        responseType: "text",
      })
      .then((r) => String(r.data)),

  /** One page (four copies) per live challan of one student. */
  printStudentHtml: (studentId: string): Promise<string> =>
    apiClient
      .get<string>("/finance/vouchers/print-student", {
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
  visibleFrom: string | null;
  visibleUntil: string | null;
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
  method: PaymentMethod;
  transactionRef: string | null;
  bankName: string | null;
  paidAt: string;
  status: PaymentStatus;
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
  transactionRef?: string;
  bankName?: string;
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

  reject: (id: string): Promise<PaymentRecord> =>
    apiClient.post(`/finance/payments/${id}/reject`).then((r) => r.data.data),

  reverse: (id: string): Promise<PaymentRecord> =>
    apiClient.post(`/finance/payments/${id}/reverse`).then((r) => r.data.data),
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
  byMethod: Array<{ method: string; count: number; amount: string }>;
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
  stdRegNumber: string;
  name: string;
  batch: string;
  outstanding: string;
  dueDate: string;
  daysOverdue: number;
}

export interface BatchRow {
  batch: string;
  students: number;
  collected: string;
  outstanding: string;
}

export const reportsApi = {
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
