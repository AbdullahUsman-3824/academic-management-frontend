export const studentRoutes = {
  root: "/",
  dashboard: "/",
  // subjects: "/subjects",
  results: "/results",
  marks: "/marks",
  fees: "/fees",
  feeVouchers: "/fee-vouchers",
  // announcements: "/announcements",
  profile: "/profile",
};

export const studentNavItems = [
  { label: "Dashboard", path: studentRoutes.dashboard },
  // { label: "Subjects", path: studentRoutes.subjects },
  { label: "Marks", path: studentRoutes.marks },
  { label: "Results", path: studentRoutes.results },
  { label: "Fees", path: studentRoutes.fees },
  { label: "Fee Vouchers", path: studentRoutes.feeVouchers },
  // { label: "Announcements", path: studentRoutes.announcements },
];
