import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  feePlansApi,
  feeRecordsApi,
  financeOptionsApi,
  scholarshipsApi,
  studentSearchApi,
  vouchersApi,
  paymentsApi,
  reportsApi,
  semesterDueDatesApi,
  type AssignFeePayload,
  type ClassScopePayload,
  type CopyFeePlanPayload,
  type CreateFeePlanPayload,
  type FeePlanStatus,
  type GrantScholarshipPayload,
  type IssueVoucherPayload,
  type PaymentStatus,
  type RecordPaymentPayload,
  type ReissueVoucherPayload,
  type ScholarshipStatus,
  type SplitInstallmentsPayload,
  type StudentSearchParams,
  type UpdateFeePlanPayload,
  type UpdateScholarshipPayload,
  type VoucherStatus,
} from "../../../api/finance";

export const financeKeys = {
  plans: ["finance", "fee-plans"] as const,
  planList: (filters: Record<string, unknown>) =>
    [...financeKeys.plans, "list", filters] as const,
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
  dueDates: ["finance", "semester-due-dates"] as const,
  dueDatesList: (batchId: string) =>
    [...financeKeys.dueDates, batchId] as const,
};

// --- Queries ---------------------------------------------------------------

export function useFeePlans(params?: {
  page?: number;
  limit?: number;
  status?: FeePlanStatus;
  batchId?: string;
}) {
  return useQuery({
    queryKey: financeKeys.planList(params ?? {}),
    queryFn: () => feePlansApi.list(params),
  });
}

export function useFeeRecords(params?: {
  page?: number;
  limit?: number;
  batchId?: string;
  status?: string;
  search?: string;
  dueFrom?: string;
  dueTo?: string;
}) {
  return useQuery({
    queryKey: financeKeys.recordList(params ?? {}),
    queryFn: () => feeRecordsApi.list(params as never),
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

// --- Mutations -------------------------------------------------------------

export function useCreateFeePlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateFeePlanPayload) => feePlansApi.create(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: financeKeys.plans }),
  });
}

export function useUpdateFeePlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateFeePlanPayload }) =>
      feePlansApi.update(id, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: financeKeys.plans }),
  });
}

export function useArchiveFeePlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => feePlansApi.archive(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: financeKeys.plans }),
  });
}

export function useCopyFeePlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CopyFeePlanPayload) => feePlansApi.copy(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: financeKeys.plans }),
  });
}

export function useAssignFee() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: AssignFeePayload) => feeRecordsApi.assign(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: financeKeys.records });
      qc.invalidateQueries({ queryKey: financeKeys.plans });
    },
  });
}

// --- Scholarships (admin grants) ------------------------------------------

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
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: financeKeys.scholarships });
      // The grant re-prices the student's open fee record.
      qc.invalidateQueries({ queryKey: financeKeys.records });
      qc.invalidateQueries({ queryKey: financeKeys.currentFee });
    },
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
    mutationFn: (id: string) => scholarshipsApi.revoke(id),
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
    onSuccess: () => qc.invalidateQueries({ queryKey: financeKeys.vouchers }),
  });
}

export function useReissueVoucher() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: ReissueVoucherPayload }) =>
      vouchersApi.reissue(id, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: financeKeys.vouchers }),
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
    onSuccess: () => qc.invalidateQueries({ queryKey: financeKeys.vouchers }),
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

export function useSetClassVisibility() {
  const invalidate = useInvalidateVoucherState();
  return useMutation({
    mutationFn: (
      payload: ClassScopePayload & { validFrom: string; validUntil: string },
    ) => vouchersApi.setClassVisibility(payload),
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
    mutationFn: (id: string) => paymentsApi.reverse(id),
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

export function useDuesAging() {
  return useQuery({
    queryKey: [...financeKeys.reports, "aging"] as const,
    queryFn: reportsApi.duesAging,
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

// --- Semester due dates (finance sets one per semester) -------------------

export function useSemesterDueDates(batchId: string | null) {
  return useQuery({
    queryKey: financeKeys.dueDatesList(batchId ?? ""),
    enabled: !!batchId,
    queryFn: () => semesterDueDatesApi.list(batchId!),
  });
}

export function useSetSemesterDueDate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ semesterId, dueDate }: { semesterId: string; dueDate: string }) =>
      semesterDueDatesApi.set(semesterId, dueDate),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: financeKeys.dueDates });
      // Setting a due date backfills pending fee records / installments.
      qc.invalidateQueries({ queryKey: financeKeys.records });
    },
  });
}
