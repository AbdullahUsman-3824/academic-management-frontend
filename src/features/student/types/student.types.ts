import type { StudentStatus, Gender } from "../../../types/student.types";

/** Envelope used by every successful response */
export interface ApiResponse<T> {
  success: boolean;
  data: T;
}

/** GET /students/me */
export interface StudentBasicInfo {
  id: string;
  stdRegNumber: string;
  fullName: string;
  profileImageUrl: string | null;
  currentSemester: number | null;
  currentSection: string | null;
}

/** An enrolled course as returned inside the dashboard.
 *  Backend currently returns an empty array, so fields are optional. */
export interface StudentDashboardCourse {
  id: string;
  code?: string;
  name?: string;
  creditHours?: number;
}

/** GET /students/me/dashboard */
export interface StudentDashboard {
  studentId: string;
  currentSemester: number | null;
  courses: StudentDashboardCourse[];
  recentAssessments: unknown[]; // empty until backend implements it
  announcements: unknown[]; // empty until backend implements it
}

/** GET /students/me/course-options */
export interface StudentCourseOption {
  id: string;
  code: string;
  name: string;
}

/** GET /students/me/marks */
export interface StudentMark {
  id: string;
  assessment: string;
  marks: {
    total: number;
    obtained: number;
  };
  course: {
    code: string;
    name: string;
  };
}

export interface StudentMarksParams {
  courseId?: string;
  category?: string;
}

/** GET /students/me/results — finalized results only, grouped per semester */
export interface StudentResultCourse {
  enrollmentId: string;
  courseCode: string;
  courseName: string;
  creditHours: number;
  result: "PASS" | "FAIL";
  finalizedAt: string | null;
}

export interface StudentSemesterResult {
  semesterNumber: number;
  sessionName: string;
  finalizedAt: string | null;
  courses: StudentResultCourse[];
  summary: {
    totalCourses: number;
    passed: number;
    failed: number;
    creditHours: number;
  };
}

/** GET /students/me/profile */
export interface StudentProfile {  id: string;
  stdRegNumber: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  batchName: string | null;
  currentSemester: number | null;
  currentSection: string | null;
  status: StudentStatus;
  admissionDate: string | null;
  gender: Gender | null;
  dateOfBirth: string | null;
  cnic: string | null;
  profileImageUrl: string | null;
  address: string | null;
  city: string | null;
  guardianName: string | null;
  guardianRelation: string | null;
  guardianPhone: string | null;
  guardianCnic: string | null;
  username: string;
  accountStatus: string;
  lastLoginAt: string | null;
  currentAcademicSession: string | null;
  createdAt: string;
  updatedAt: string | null;
}

/* ---- Finance self-service (GET /finance/me/*) ---- */

export interface StudentFeeInstallment {
  id: string;
  sequence: number;
  amount: string;
  fineAmount: string;
  paidAmount: string;
  status: string;
}

export interface StudentFeeRecordItem {
  id: string;
  planName: string | null;
  semesterNumber: number | null;
  sessionName: string | null;
  totalAmount: string;
  discountAmount: string;
  fineAmount: string;
  paidAmount: string;
  netAmount: string;
  outstanding: string;
  status: string;
  components: Array<{ name: string; amount: number }>;
  installments: StudentFeeInstallment[];
}

/** GET /finance/me/fee-status */
export interface StudentFeeStatus {
  records: StudentFeeRecordItem[];
  totals: { outstanding: string; paid: string; fine: string };
}

/** GET /finance/me/active-voucher */
export interface StudentActiveVoucher {
  id: string;
  voucherNo: string;
  amountDue: string;
  fineAmount: string;
  totalAmount: string;
  /** The challan's payment deadline. */
  dueDate: string;
  /** EXPIRED once the due date has passed; still downloadable for history. */
  state: "ACTIVE" | "EXPIRED";
  daysLeft: number;
  message: string | null;
  installmentSequence: number | null;
  semesterNumber: number | null;
  sessionName: string | null;
  snapshot: unknown;
}

/** GET /finance/me/vouchers */
export interface StudentVoucherListItem {
  id: string;
  voucherNo: string;
  type: "FULL" | "INSTALLMENT";
  amountDue: string;
  fineAmount: string;
  totalAmount: string;
  dueDate: string;
  status: "ISSUED" | "PAID" | "EXPIRED" | "CANCELLED" | "REISSUED";
  /** True only for a live ISSUED challan that can still be paid. */
  payable: boolean;
  generatedAt: string;
  installmentSequence: number | null;
  semesterNumber: number | null;
  sessionName: string | null;
  reissuedFromId: string | null;
}

/** GET /finance/me/vouchers/:id */
export interface StudentVoucherDetail extends StudentVoucherListItem {
  reissuedFrom: { id: string; voucherNo: string } | null;
  reissuedTo: Array<{ id: string; voucherNo: string; status: string }>;
  snapshot: unknown;
}

/** GET /finance/me/fee-history */
export interface StudentFeeHistoryItem {
  id: string;
  amount: string;
  method: string;
  status: string;
  paidAt: string;
  transactionRef: string | null;
  bankName: string | null;
  remarks: string | null;
  installmentSequence: number | null;
  voucherNo: string | null;
}