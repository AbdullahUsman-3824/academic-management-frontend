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
  studentAcademicHistory: (id: string) =>
    `/students/${id}/academic-history`,
  studentEdit: (id: string) => `/students/${id}/edit`,
  faculty: "/faculty",
  users: "/users",
  courses: "/courses",
  batchCourses: "/batch-courses",
  // Finance management (fee plans + fee records + scholarships in one page)
  finance: "/finance",
  announcements: "/announcements",
  settings: "/settings",
  auditLog: "/audit-log",
  initialization: "/initialization",
};

export type AdminNavItem = {
  label: string;
  path: string;
};

export type AdminNavSection = {
  label?: string;
  items: AdminNavItem[];
};

export const adminNavSections: AdminNavSection[] = [
  {
    items: [{ label: "Dashboard", path: adminPaths.dashboard }],
  },
  {
    label: "Management",
    items: [
      { label: "Academic", path: adminPaths.academics },
      { label: "Course", path: adminPaths.courses },
      { label: "Finance", path: adminPaths.finance },
      { label: "Announcements", path: adminPaths.announcements },
    ],
  },
  {
    label: "People",
    items: [
      { label: "Student", path: adminPaths.students },
      { label: "Faculty", path: adminPaths.faculty },
      { label: "Finance Users", path: adminPaths.users },
    ],
  },
  {
    label: "System",
    items: [
      { label: "Data Initialization", path: adminPaths.initialization },
      { label: "Audit Log", path: adminPaths.auditLog },
      { label: "System Settings", path: adminPaths.settings },
    ],
  },
];

export const adminNavItems = adminNavSections.flatMap(
  (section) => section.items,
);
