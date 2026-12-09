export interface AdminDashboardOverview {
  generatedAt: string;
  students: { total: number; active: number; inactive: number; graduated: number };
  faculty: { total: number; active: number };
  academics: {
    activeSession: {
      id: string;
      name: string;
      academicYear: string;
      startDate: string;
      endDate: string;
    } | null;
    activeBatches: Array<{
      id: string;
      name: string;
      currentSemester: number | null;
      activeStudents: number;
      activeSections: number;
    }>;
    activeSections: number;
    ongoingSemesters: number;
    studentsBySemester: Array<{
      semesterNumber: number;
      activeStudentRecords: number;
    }>;
  };
  results: {
    pass: number;
    fail: number;
    pendingFinalization: number;
    sessionsWithPendingResults: Array<{
      id: string;
      name: string;
      pendingCount: number;
    }>;
  };
}
