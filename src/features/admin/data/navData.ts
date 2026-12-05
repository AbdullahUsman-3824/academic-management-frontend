export const adminPaths = {
  root: "/",
  dashboard: "/",
  academics: "/academics",
  // Academic sub-routes
  academicsYears: "/academics/years",
  academicsSessions: "/academics/sessions",
  academicsBatches: "/academics/batches",
  academicsSetup: "/academics/setup",
  academicsYearEdit: (id: string) => `/academics/years/${id}/edit`,
  academicsSessionEdit: (id: string) => `/academics/sessions/${id}/edit`,
  academicsBatchView: (id: string) => `/academics/batches/${id}`,
  academicsBatchEdit: (id: string) => `/academics/batches/${id}/edit`,
  // Other sections
  students: "/students",
  studentNew: "/students/new",
  studentView: (id: string) => `/students/${id}`,
  studentEdit: (id: string) => `/students/${id}/edit`,
  faculty: "/faculty",
  users: "/users",
  courses: "/courses",
  batchCourses: "/batch-courses",
  // Finance management (fee plans + fee records + scholarships in one page)
  finance: "/finance",
  financeReports: "/finance/reports",
};

export const adminNavItems = [
  { label: "Dashboard", path: adminPaths.dashboard },
  { label: "Academic Management", path: adminPaths.academics },
  { label: "Student Management", path: adminPaths.students },
  { label: "Faculty Management", path: adminPaths.faculty },
  { label: "Course Management", path: adminPaths.courses },
  { label: "Finance Management", path: adminPaths.finance },
  { label: "Finance Reports", path: adminPaths.financeReports },
];
