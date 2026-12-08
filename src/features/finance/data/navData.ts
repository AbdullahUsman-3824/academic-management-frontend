export const financePaths = {
  root: "/",
  dashboard: "/",
  feePlans: "/fee-plans",
  feeAssignment: "/fee-assignment",
  feeRecords: "/fee-records",
  feeVouchers: "/fee-vouchers",
  studentFees: "/student-fees",
  feeDefaulters: "/fee-defaulters",
  students: "/students",
  vouchers: "/vouchers",
  payments: "/payments",
};

export const financeNavItems = [
  { label: "Dashboard", path: financePaths.dashboard },
  { label: "Fee Structure", path: financePaths.feePlans },
  { label: "Fee Vouchers", path: financePaths.feeVouchers },
  { label: "Student Fees", path: financePaths.studentFees },
  { label: "Fee Defaulters", path: financePaths.feeDefaulters },
  { label: "Payments", path: financePaths.payments },
];
