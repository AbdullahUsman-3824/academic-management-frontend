export type ResultStatus = "pass" | "fail";
export type SemesterResultStatus = "active" | "closed";

export interface ResultBatch {
  id: string;
  name: string;
}

export interface ResultSemester {
  id: string;
  number: number;
  label: string;
  /** "active" = current session, results editable. "closed" = session ended, read-only. */
  status: SemesterResultStatus;
  sessionName: string;
}

export interface ResultSection {
  id: string;
  name: string;
}

export interface ClassKey {
  batchId: string;
  semesterId: string;
  sectionId: string;
}

export interface CourseKey extends ClassKey {
  courseId: string;
}

export interface ClassCourse {
  courseId: string;
  code: string;
  name: string;
  creditHours: number;
  /** true once results for this course were saved for the class */
  submitted: boolean;
  submittedAt: string | null;
}

export interface ClassCoursesResponse {
  semesterStatus: SemesterResultStatus;
  courses: ClassCourse[];
  submittedCount: number;
  totalCount: number;
  /** true only when every course in the class has submitted results */
  semesterComplete: boolean;
}

export interface CourseResultEntry {
  studentId: string;
  studentName: string;
  registrationNo: string;
  /** null = not marked yet */
  result: ResultStatus | null;
}

export interface CourseResultsResponse {
  course: { id: string; code: string; name: string; creditHours: number };
  semesterStatus: SemesterResultStatus;
  submitted: boolean;
  entries: CourseResultEntry[];
}

export interface SaveCourseResultsPayload extends CourseKey {
  entries: { studentId: string; result: ResultStatus }[];
}

export interface ResultStudentSummary {
  id: string;
  name: string;
  registrationNo: string;
  batchName: string;
  sectionName: string;
}

export interface StudentHistoryCourse {
  courseId: string;
  code: string;
  name: string;
  creditHours: number;
  /** null = results not submitted for this course yet */
  result: ResultStatus | null;
}

export interface StudentHistorySemester {
  semesterId: string;
  number: number;
  label: string;
  status: SemesterResultStatus;
  sessionName: string;
  courses: StudentHistoryCourse[];
}

export interface StudentHistoryResponse {
  student: ResultStudentSummary;
  semesters: StudentHistorySemester[];
}