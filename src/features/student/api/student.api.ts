import apiClient from "../../../api/client";
import type {
  ApiResponse,
  StudentActiveVoucher,
  StudentBasicInfo,
  StudentDashboard,
  StudentCourseOption,
  StudentFeeHistoryItem,
  StudentFeeStatus,
  StudentMark,
  StudentMarksParams,
  StudentProfile,
  StudentVoucherDetail,
  StudentVoucherListItem,
} from "../types/student.types";

const BASE = "/students/me";
const FINANCE_ME = "/finance/me";

const apiBase = (): string =>
  (import.meta as ImportMeta & { env: { VITE_API_BASE_URL?: string } }).env
    .VITE_API_BASE_URL ?? "";

/** GET /students/me */
export const getMyBasicInfo = async (): Promise<StudentBasicInfo> => {
  const res = await apiClient.get<ApiResponse<StudentBasicInfo>>(BASE);
  return res.data.data;
};

/** GET /students/me/dashboard */
export const getMyDashboard = async (): Promise<StudentDashboard> => {
  const res = await apiClient.get<ApiResponse<StudentDashboard>>(
    `${BASE}/dashboard`,
  );
  return res.data.data;
};

/** GET /students/me/course-options */
export const getMyCourseOptions = async (): Promise<StudentCourseOption[]> => {
  const res = await apiClient.get<ApiResponse<StudentCourseOption[]>>(
    `${BASE}/course-options`,
  );
  return res.data.data;
};

/** GET /students/me/marks?courseId=&category= */
export const getMyMarks = async (
  params: StudentMarksParams = {},
): Promise<StudentMark[]> => {
  // Only send filters that actually have a value
  const query: Record<string, string> = {};
  if (params.courseId) query.courseId = params.courseId;
  if (params.category) query.category = params.category;

  const res = await apiClient.get<ApiResponse<StudentMark[]>>(`${BASE}/marks`, {
    params: query,
  });
  return res.data.data;
};

/** GET /students/me/results (placeholder on the backend, no payload yet) */
export const getMyResults = async (): Promise<unknown> => {
  const res = await apiClient.get<ApiResponse<unknown> | undefined>(
    `${BASE}/results`,
  );
  // React Query forbids `undefined`, and the placeholder route has no body.
  return res.data?.data ?? null;
};

/** GET /finance/me/fee-status — own fee records + installments + totals */
export const getMyFeeStatus = async (): Promise<StudentFeeStatus> => {
  const res = await apiClient.get<ApiResponse<StudentFeeStatus>>(
    `${FINANCE_ME}/fee-status`,
  );
  return res.data.data;
};

/** GET /finance/me/active-voucher — the in-window challan, or null */
export const getMyActiveVoucher = async (): Promise<StudentActiveVoucher | null> => {
  const res = await apiClient.get<ApiResponse<StudentActiveVoucher | null>>(
    `${FINANCE_ME}/active-voucher`,
  );
  return res.data.data ?? null;
};

/** GET /finance/me/vouchers — every challan ever issued to the student */
export const getMyVouchers = async (): Promise<StudentVoucherListItem[]> => {
  const res = await apiClient.get<ApiResponse<StudentVoucherListItem[]>>(
    `${FINANCE_ME}/vouchers`,
  );
  return res.data.data;
};

/** GET /finance/me/vouchers/:id — one own challan with its reissue chain */
export const getMyVoucher = async (
  id: string,
): Promise<StudentVoucherDetail> => {
  const res = await apiClient.get<ApiResponse<StudentVoucherDetail>>(
    `${FINANCE_ME}/vouchers/${id}`,
  );
  return res.data.data;
};

/** GET /finance/me/fee-history — own payments */
export const getMyFeeHistory = async (): Promise<StudentFeeHistoryItem[]> => {
  const res = await apiClient.get<ApiResponse<StudentFeeHistoryItem[]>>(
    `${FINANCE_ME}/fee-history`,
  );
  return res.data.data;
};

/** Absolute URL for printing the student's own challan (cookie auth). */
export const myVoucherPrintUrl = (id: string): string =>
  `${apiBase()}${FINANCE_ME}/vouchers/${id}/print`;

/** GET /students/me/profile */
export const getMyProfile = async (): Promise<StudentProfile> => {
  const res = await apiClient.get<ApiResponse<StudentProfile>>(
    `${BASE}/profile`,
  );
  return res.data.data;
};