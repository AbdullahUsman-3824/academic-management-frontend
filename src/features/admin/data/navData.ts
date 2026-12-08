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
      { label: "Academic Management", path: adminPaths.academics },
      { label: "Course Management", path: adminPaths.courses },
      { label: "Finance Management", path: adminPaths.finance },
    ],
  },
  {
    label: "People",
    items: [
      { label: "Student Management", path: adminPaths.students },
      { label: "Faculty Management", path: adminPaths.faculty },
      { label: "Finance", path: adminPaths.users },
    ],
  },
];

export const adminNavItems = adminNavSections.flatMap(
  (section) => section.items,
);
