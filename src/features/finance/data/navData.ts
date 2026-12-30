export const financePaths = {
  root: "/",
  dashboard: "/",
  feePlans: "/fee-plans",
  scholarships: "/scholarships",
  feeAssignment: "/fee-assignment",
  feeRecords: "/fee-records",
  feeVouchers: "/fee-vouchers",
  studentFees: "/student-fees",
  feeDefaulters: "/fee-defaulters",
  students: "/students",
  vouchers: "/vouchers",
  payments: "/payments",
  reports: "/reports",
  auditLog: "/audit-log",
};

export const financeNavItems = [
  { label: "Dashboard", path: financePaths.dashboard },
  { label: "Fee Structure", path: financePaths.feePlans },
  { label: "Scholarships", path: financePaths.scholarships },
  { label: "Fee Vouchers", path: financePaths.feeVouchers },
  { label: "Student Fees", path: financePaths.studentFees },
  { label: "Fee Defaulters", path: financePaths.feeDefaulters },
  { label: "Payments", path: financePaths.payments },
  { label: "Reports", path: financePaths.reports },
  { label: "Audit Log", path: financePaths.auditLog },
];
