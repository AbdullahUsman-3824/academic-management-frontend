import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { academicSessionsApi } from "../../../api/academics";
import {
  auditLogApi,
  feePlansApi,
  feeRecordsApi,
  financeOptionsApi,
  scholarshipsApi,
  studentSearchApi,
  vouchersApi,
  paymentsApi,
  reportsApi,
  type AssignSessionPayload,
  type AuditLogParams,
  type ClassScopePayload,
  type GrantScholarshipPayload,
  type IssueCustomVoucherPayload,
  type IssueVoucherPayload,
  type PaymentStatus,
  type RecordPaymentPayload,
  type ReissueVoucherPayload,
  type Scholarship,
  type ScholarshipStatus,
  type SplitInstallmentsPayload,
  type StudentSearchParams,
  type UpdateScholarshipPayload,
  type UpsertFeeStructurePayload,
  type VoucherStatus,
} from "../../../api/finance";

export const financeKeys = {
  plans: ["finance", "fee-plans"] as const,  structure: (batchId: string) =>
    [...financeKeys.plans, "batch", batchId] as const,
  assignmentPreview: (sessionId: string) =>
    ["finance", "assignment-preview", sessionId] as const,
  records: ["finance", "fee-records"] as const,
  recordList: (filters: Record<string, unknown>) =>
    [...financeKeys.records, "list", filters] as const,
  feeHistory: ["finance", "fee-history"] as const,
  scholarships: ["finance", "scholarships"] as const,
  scholarshipList: (filters: Record<string, unknown>) =>
    [...financeKeys.scholarships, "list", filters] as const,
  currentFee: ["finance", "current-fee"] as const,
  vouchers: ["finance", "vouchers"] as const,
  voucherList: (filters: Record<string, unknown>) =>
    [...financeKeys.vouchers, "list", filters] as const,
  payments: ["finance", "payments"] as const,
  paymentList: (filters: Record<string, unknown>) =>
    [...financeKeys.payments, "list", filters] as const,
  options: ["finance", "options"] as const,
  students: ["finance", "students"] as const,
  reports: ["finance", "reports"] as const,
};

export const academicKeys = {
  activeSession: ["academics", "active-session"] as const,
};

/** The ACTIVE academic session — operational context for fee screens. */
export function useActiveAcademicSession() {
  return useQuery({
    queryKey: academicKeys.activeSession,
    queryFn: academicSessionsApi.active,
    staleTime: 5 * 60 * 1000,
  });
}

// --- Queries ---------------------------------------------------------------

export function useFeeStructures() {
  return useQuery({
    queryKey: financeKeys.plans,
    queryFn: () => feePlansApi.list(),
  });
}

export function useFeeStructure(batchId: string | null) {
  return useQuery({
    queryKey: financeKeys.structure(batchId ?? ""),
    enabled: !!batchId,
    queryFn: () => feePlansApi.forBatch(batchId!),
    placeholderData: (prev) => prev,
  });
}

export function useAssignmentPreview(sessionId: string | null) {
  return useQuery({
    queryKey: financeKeys.assignmentPreview(sessionId ?? ""),
    enabled: !!sessionId,
    queryFn: () => feeRecordsApi.assignmentPreview(sessionId!),
    placeholderData: (prev) => prev,
  });
}

export function useFeeRecords(params?: {
  page?: number;
  limit?: number;
  batchId?: string;
  semesterId?: string;
}, enabled = true) {
  return useQuery({
    queryKey: financeKeys.recordList(params ?? {}),
    enabled,
    placeholderData: keepPreviousData,   // <-- add
    queryFn: () => feeRecordsApi.list(params as never),
  });
}

export function useFeeRecord(id: string | null, enabled = true) {
  return useQuery({
    queryKey: [...financeKeys.records, "detail", id ?? ""] as const,
    enabled: enabled && !!id,
    queryFn: () => feeRecordsApi.get(id!),
    placeholderData: (prev) => prev,
  });
}

/** Whole fee picture for one student (finance desk). */
export function useStudentFeeOverview(studentId: string | null) {
  return useQuery({
    queryKey: [...financeKeys.records, "student-overview", studentId ?? ""] as const,
    enabled: !!studentId,
    queryFn: () => feeRecordsApi.studentOverview(studentId!),
  });
}

/**
 * A student's fee history — the records the finance desk reads before taking
 * money or re-planning installments. Each row carries its installments.
 */
export function useStudentFeeHistory(studentId: string | null, enabled = true) {
  return useQuery({
    queryKey: [...financeKeys.feeHistory, studentId ?? ""] as const,
    enabled: enabled && !!studentId,
    queryFn: () => feeRecordsApi.list({ studentId: studentId!, limit: 20 }),
    placeholderData: (prev) => prev,
  });
}

export function useSplitInstallments() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      recordId,
      payload,
    }: {
      recordId: string;
      payload: SplitInstallmentsPayload;
    }) => feeRecordsApi.splitInstallments(recordId, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: financeKeys.records });
      qc.invalidateQueries({ queryKey: financeKeys.feeHistory });
      qc.invalidateQueries({ queryKey: financeKeys.vouchers });
      qc.invalidateQueries({ queryKey: financeKeys.currentFee });
    },
  });
}

export function useFeePlanOptions(enabled = true) {
  return useQuery({
    queryKey: financeKeys.options,
    enabled,
    // Fetch batch + session + semester option lists together.
    queryFn: async () => {
      const [batches, sessions, semesters] = await Promise.all([
        financeOptionsApi.batches(),
        financeOptionsApi.sessions(),
        financeOptionsApi.semesters(),
      ]);
      return { batches, sessions, semesters };
    },
  });
}

export function useBatchOptions(enabled = true) {
  return useQuery({
    queryKey: [...financeKeys.options, "batches"] as const,
    enabled,
    queryFn: () => financeOptionsApi.batches(),
  });
}

export function useSemesterOptions(enabled = true) {
  return useQuery({
    queryKey: [...financeKeys.options, "semesters"] as const,
    enabled,
    queryFn: () => financeOptionsApi.semesters(),
  });
}

// --- Mutations -------------------------------------------------------------

export function useUpsertFeeStructure() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      batchId,
      payload,
    }: {
      batchId: string;
      payload: UpsertFeeStructurePayload;
    }) => feePlansApi.upsert(batchId, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: financeKeys.plans }),
  });
}

export function useActivateFeeStructure() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, updatedAt }: { id: string; updatedAt: string }) =>
      feePlansApi.activate(id, updatedAt),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: financeKeys.plans });
      qc.invalidateQueries({ queryKey: ["finance", "assignment-preview"] });
    },
  });
}

export function useAssignSession() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: AssignSessionPayload) =>
      feeRecordsApi.assignSession(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: financeKeys.records });
      qc.invalidateQueries({ queryKey: financeKeys.plans });
      qc.invalidateQueries({ queryKey: financeKeys.vouchers });
      qc.invalidateQueries({
        queryKey: ["finance", "assignment-preview"],
      });
    },
  });
}

// --- Scholarships (finance + admin) ---------------------------------------

export function useScholarships(params?: {
  page?: number;
  limit?: number;
  studentId?: string;
  status?: ScholarshipStatus;
}) {
  return useQuery({
    queryKey: financeKeys.scholarshipList(params ?? {}),
    queryFn: () => scholarshipsApi.list(params),
  });
}

export function useStudentOptions(
  params: StudentSearchParams | null,
  enabled = true,
) {
  return useQuery({
    queryKey: [...financeKeys.students, params ?? {}] as const,
    enabled: enabled && params !== null,
    queryFn: () => studentSearchApi.list(params ?? undefined),
    placeholderData: (prev) => prev,
  });
}

export function useSections(batchId: string | null) {
  return useQuery({
    queryKey: ["finance-sections", batchId] as const,
    enabled: !!batchId,
    queryFn: () => financeOptionsApi.sections(batchId!),
  });
}

export function useStudentCurrentFee(studentId: string | null) {
  return useQuery({
    queryKey: [...financeKeys.currentFee, studentId ?? ""] as const,
    enabled: !!studentId,
    queryFn: () => scholarshipsApi.currentFee(studentId!),
  });
}

export function useGrantScholarship() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: GrantScholarshipPayload) =>
      scholarshipsApi.grant(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: financeKeys.scholarships }),
  });
}

/** Approving or revoking a scholarship re-prices the open fee and its challans. */
function invalidateRepricedFees(qc: QueryClient) {
  for (const queryKey of [
    financeKeys.scholarships,
    financeKeys.records,
    financeKeys.currentFee,
    financeKeys.vouchers,
    financeKeys.reports,
  ]) {
    void qc.invalidateQueries({ queryKey });
  }
}

export function useDecideScholarship() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ scholarship, approve }: { scholarship: Scholarship; approve: boolean }) =>
      approve
        ? scholarshipsApi.approve(scholarship.id, scholarship.updatedAt)
        : scholarshipsApi.reject(scholarship.id),
    onSuccess: () => invalidateRepricedFees(qc),
  });
}

export function useUpdateScholarship() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateScholarshipPayload }) =>
      scholarshipsApi.update(id, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: financeKeys.scholarships }),
  });
}

export function useRevokeScholarship() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string }) =>
      scholarshipsApi.revoke(id, reason),
    onSuccess: () => invalidateRepricedFees(qc),
  });
}

export function useKeepScholarship() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => scholarshipsApi.keep(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: financeKeys.scholarships }),
  });
}

// --- Vouchers / Challans (finance) ----------------------------------------

export function useVouchers(params?: {
  page?: number;
  limit?: number;
  studentFeeRecordId?: string;
  studentId?: string;
  status?: VoucherStatus;
}, enabled = true) {
  return useQuery({
    queryKey: financeKeys.voucherList(params ?? {}),
    enabled,
    queryFn: () => vouchersApi.list(params),
  });
}

export function useIssueVoucher() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: IssueVoucherPayload) => vouchersApi.issue(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: financeKeys.vouchers });
      qc.invalidateQueries({ queryKey: financeKeys.records });
      qc.invalidateQueries({ queryKey: financeKeys.feeHistory });
    },
  });
}

/** Challan for an amount of the desk's choice; changes the installments too. */
export function useIssueCustomVoucher() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: IssueCustomVoucherPayload) =>
      vouchersApi.issueCustom(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: financeKeys.vouchers });
      qc.invalidateQueries({ queryKey: financeKeys.records });
      qc.invalidateQueries({ queryKey: financeKeys.feeHistory });
    },
  });
}

/** Backend-computed cost of reissuing: outstanding, accrued fine, new total. */
export function useReissuePreview(voucherId: string | null) {
  return useQuery({
    queryKey: [
      ...financeKeys.vouchers,
      "reissue-preview",
      voucherId ?? "",
    ] as const,
    enabled: !!voucherId,
    queryFn: () => vouchersApi.reissuePreview(voucherId!),
  });
}

export function useReissueVoucher() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: ReissueVoucherPayload }) =>
      vouchersApi.reissue(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: financeKeys.vouchers });
      qc.invalidateQueries({ queryKey: financeKeys.records });
      qc.invalidateQueries({ queryKey: financeKeys.feeHistory });
    },
  });
}

export function useApplyFine() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: { fineAmount?: number; remarks?: string } }) =>
      vouchersApi.applyFine(id, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: financeKeys.vouchers }),
  });
}

export function useCancelVoucher() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => vouchersApi.cancel(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: financeKeys.vouchers });
      qc.invalidateQueries({ queryKey: financeKeys.records });
      qc.invalidateQueries({ queryKey: financeKeys.feeHistory });
    },
  });
}

// --- Class-level challan control (finance portal) --------------------------

export function useVoucherClasses() {
  return useQuery({
    queryKey: [...financeKeys.vouchers, "classes"] as const,
    queryFn: () => vouchersApi.classes(),
  });
}

function useInvalidateVoucherState() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: financeKeys.vouchers });
    qc.invalidateQueries({ queryKey: financeKeys.payments });
    qc.invalidateQueries({ queryKey: financeKeys.records });
  };
}

export function useIssueClassVouchers() {
  const invalidate = useInvalidateVoucherState();
  return useMutation({
    mutationFn: (payload: ClassScopePayload) => vouchersApi.issueClass(payload),
    onSuccess: invalidate,
  });
}

export function useSetClassBlocked() {
  const invalidate = useInvalidateVoucherState();
  return useMutation({
    mutationFn: (payload: ClassScopePayload & { blocked: boolean }) =>
      vouchersApi.setClassBlocked(payload),
    onSuccess: invalidate,
  });
}

// --- Payments (finance) ----------------------------------------------------

export function usePayments(params?: {
  page?: number;
  limit?: number;
  studentFeeRecordId?: string;
  voucherId?: string;
  status?: PaymentStatus;
}) {
  return useQuery({
    queryKey: financeKeys.paymentList(params ?? {}),
    queryFn: () => paymentsApi.list(params),
  });
}

function useInvalidatePaymentState() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: financeKeys.payments });
    qc.invalidateQueries({ queryKey: financeKeys.vouchers });
    qc.invalidateQueries({ queryKey: financeKeys.records });
    qc.invalidateQueries({ queryKey: financeKeys.reports });
  };
}

export function useRecordPayment() {
  const invalidate = useInvalidatePaymentState();
  return useMutation({
    mutationFn: (payload: RecordPaymentPayload) => paymentsApi.record(payload),
    onSuccess: invalidate,
  });
}

export function useVerifyPayment() {
  const invalidate = useInvalidatePaymentState();
  return useMutation({
    mutationFn: (id: string) => paymentsApi.verify(id),
    onSuccess: invalidate,
  });
}

export function useRejectPayment() {
  const invalidate = useInvalidatePaymentState();
  return useMutation({
    mutationFn: (id: string) => paymentsApi.reject(id),
    onSuccess: invalidate,
  });
}

export function useReversePayment() {
  const invalidate = useInvalidatePaymentState();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      paymentsApi.reverse(id, reason),
    onSuccess: invalidate,
  });
}

// --- Reports (finance + admin) --------------------------------------------

export function useFinanceDashboard() {
  return useQuery({
    queryKey: [...financeKeys.reports, "dashboard"] as const,
    queryFn: reportsApi.dashboard,
    staleTime: 60 * 1000,
  });
}

export function useCollectionSummary(params?: { from?: string; to?: string }) {
  return useQuery({
    queryKey: [...financeKeys.reports, "collection", params ?? {}] as const,
    queryFn: () => reportsApi.collectionSummary(params),
    staleTime: 60 * 1000,
  });
}

export function useAuditLog(params: AuditLogParams) {
  return useQuery({
    queryKey: ["finance", "audit-log", params] as const,
    queryFn: () => auditLogApi.list(params),
    placeholderData: keepPreviousData,
  });
}

export function useDuesAging() {
  return useQuery({
    queryKey: [...financeKeys.reports, "aging"] as const,
    queryFn: reportsApi.duesAging,
    staleTime: 60 * 1000,
  });
}

export function useCollectionsReport(range: { from: string; to: string }) {
  return useQuery({
    queryKey: [...financeKeys.reports, "collections", range] as const,
    queryFn: () => reportsApi.collections(range),
    enabled: !!range.from && !!range.to && range.from <= range.to,
    staleTime: 60 * 1000,
  });
}

export function useFeeStatusReport() {
  return useQuery({
    queryKey: [...financeKeys.reports, "fee-status"] as const,
    queryFn: reportsApi.feeStatus,
    staleTime: 60 * 1000,
  });
}

export function useDefaulters() {
  return useQuery({
    queryKey: [...financeKeys.reports, "defaulters"] as const,
    queryFn: reportsApi.defaulters,
    staleTime: 60 * 1000,
  });
}

export function useByBatch() {
  return useQuery({
    queryKey: [...financeKeys.reports, "by-batch"] as const,
    queryFn: reportsApi.byBatch,
    staleTime: 60 * 1000,
  });
}
