/**
 * Result Management data layer (Pass/Fail only).
 *
 * ⚠️  MOCK IMPLEMENTATION — the backend has no result endpoints yet.
 * Every function below reads/writes an in-memory store seeded from
 * `data/resultsMockData.ts` and resets on page reload.
 *
 * To integrate the real backend later, replace ONLY the bodies of the
 * functions in `resultsApi` (using `apiClient` like the other files in this
 * folder). Function names, arguments and return types are what the hooks and
 * components depend on, so nothing else needs to change.
 */
import {
  resultKey,
  resultsSeed,
  type MockCourse,
  type MockSemester,
} from "../data/resultsMockData";
import type {
  ClassCoursesResponse,
  ClassKey,
  CourseKey,
  CourseResultsResponse,
  ResultBatch,
  ResultSection,
  ResultSemester,
  ResultStatus,
  ResultStudentSummary,
  SaveCourseResultsPayload,
  StudentHistoryResponse,
} from "../types/result.types";

const MOCK_LATENCY_MS = 250;

// ── In-memory store ───────────────────────────────────────────────────────────
const resultStore = new Map<string, Map<string, ResultStatus>>();
const submittedAtStore = new Map<string, string>();

for (const row of resultsSeed.results) {
  const bucket = resultStore.get(row.key) ?? new Map<string, ResultStatus>();
  bucket.set(row.studentId, row.result);
  resultStore.set(row.key, bucket);
}
for (const row of resultsSeed.submitted) {
  submittedAtStore.set(row.key, row.at);
}

const delay = <T>(value: T): Promise<T> =>
  new Promise((resolve) => setTimeout(() => resolve(value), MOCK_LATENCY_MS));

const reject = (message: string): Promise<never> =>
  new Promise((_resolve, rejectPromise) =>
    setTimeout(() => rejectPromise(new Error(message)), MOCK_LATENCY_MS),
  );

// ── Helpers ───────────────────────────────────────────────────────────────────
const toSemester = (semester: MockSemester): ResultSemester => ({
  id: semester.id,
  number: semester.number,
  label: `Semester ${semester.number}`,
  status: semester.status,
  sessionName: semester.sessionName,
});

const findSemester = (semesterId: string) =>
  resultsSeed.semesters.find((s) => s.id === semesterId);

const coursesOf = (semesterId: string): MockCourse[] =>
  resultsSeed.courses.filter((c) => c.semesterId === semesterId);

const isSubmitted = (key: ClassKey & { courseId: string }) =>
  submittedAtStore.has(resultKey(key.sectionId, key.semesterId, key.courseId));

// ── API ───────────────────────────────────────────────────────────────────────
export const resultsApi = {
  getBatches: (): Promise<ResultBatch[]> =>
    delay(resultsSeed.batches.map((b) => ({ id: b.id, name: b.name }))),

  getSemesters: (batchId: string): Promise<ResultSemester[]> =>
    delay(
      resultsSeed.semesters
        .filter((s) => s.batchId === batchId)
        .sort((a, b) => a.number - b.number)
        .map(toSemester),
    ),

  getSections: (batchId: string): Promise<ResultSection[]> =>
    delay(
      resultsSeed.sections
        .filter((s) => s.batchId === batchId)
        .map((s) => ({ id: s.id, name: s.name })),
    ),

  /** Courses of the class + per-course and semester-level submission status. */
  getClassCourses: (key: ClassKey): Promise<ClassCoursesResponse> => {
    const semester = findSemester(key.semesterId);
    if (!semester) return reject("Semester not found.");
    const courses = coursesOf(semester.id).map((course) => {
      const k = resultKey(key.sectionId, semester.id, course.id);
      return {
        courseId: course.id,
        code: course.code,
        name: course.name,
        creditHours: course.creditHours,
        submitted: submittedAtStore.has(k),
        submittedAt: submittedAtStore.get(k) ?? null,
      };
    });
    const submittedCount = courses.filter((c) => c.submitted).length;
    return delay({
      semesterStatus: semester.status,
      courses,
      submittedCount,
      totalCount: courses.length,
      semesterComplete: courses.length > 0 && submittedCount === courses.length,
    });
  },

  /** Students of the class with their saved result (null = not marked). */
  getCourseResults: (key: CourseKey): Promise<CourseResultsResponse> => {
    const semester = findSemester(key.semesterId);
    const course = coursesOf(key.semesterId).find(
      (c) => c.id === key.courseId,
    );
    if (!semester || !course) return reject("Course not found for this class.");
    const saved = resultStore.get(
      resultKey(key.sectionId, key.semesterId, key.courseId),
    );
    const entries = resultsSeed.students
      .filter((s) => s.sectionId === key.sectionId)
      .map((student) => ({
        studentId: student.id,
        studentName: student.name,
        registrationNo: student.registrationNo,
        result: saved?.get(student.id) ?? null,
      }));
    return delay({
      course: {
        id: course.id,
        code: course.code,
        name: course.name,
        creditHours: course.creditHours,
      },
      semesterStatus: semester.status,
      submitted: isSubmitted(key),
      entries,
    });
  },

  /** Saves (or updates) results for every student of one course together. */
  saveCourseResults: (payload: SaveCourseResultsPayload): Promise<void> => {
    const semester = findSemester(payload.semesterId);
    if (!semester) return reject("Semester not found.");
    // Edit lock is driven by the semester/session status, not by whether
    // results were already submitted.
    if (semester.status !== "active") {
      return reject("This semester has ended. Results are read-only.");
    }
    const classStudents = resultsSeed.students.filter(
      (s) => s.sectionId === payload.sectionId,
    );
    const marked = new Set(payload.entries.map((e) => e.studentId));
    if (classStudents.some((s) => !marked.has(s.id))) {
      return reject("Mark Pass or Fail for every student before saving.");
    }
    const k = resultKey(payload.sectionId, payload.semesterId, payload.courseId);
    resultStore.set(
      k,
      new Map(payload.entries.map((e) => [e.studentId, e.result])),
    );
    if (!submittedAtStore.has(k)) {
      submittedAtStore.set(k, new Date().toISOString());
    }
    return delay(undefined);
  },

  searchStudents: (query: string): Promise<ResultStudentSummary[]> => {
    const q = query.trim().toLowerCase();
    if (!q) return delay([]);
    return delay(
      resultsSeed.students
        .filter(
          (s) =>
            s.name.toLowerCase().includes(q) ||
            s.registrationNo.toLowerCase().includes(q),
        )
        .slice(0, 12)
        .map(toStudentSummary),
    );
  },

  /** Every semester → course → result for one student. */
  getStudentHistory: (studentId: string): Promise<StudentHistoryResponse> => {
    const student = resultsSeed.students.find((s) => s.id === studentId);
    if (!student) return reject("Student not found.");
    const semesters = resultsSeed.semesters
      .filter((s) => s.batchId === student.batchId)
      .sort((a, b) => a.number - b.number)
      .map((semester) => ({
        semesterId: semester.id,
        number: semester.number,
        label: `Semester ${semester.number}`,
        status: semester.status,
        sessionName: semester.sessionName,
        courses: coursesOf(semester.id).map((course) => ({
          courseId: course.id,
          code: course.code,
          name: course.name,
          creditHours: course.creditHours,
          result:
            resultStore
              .get(resultKey(student.sectionId, semester.id, course.id))
              ?.get(student.id) ?? null,
        })),
      }));
    return delay({ student: toStudentSummary(student), semesters });
  },
};

function toStudentSummary(
  student: (typeof resultsSeed.students)[number],
): ResultStudentSummary {
  return {
    id: student.id,
    name: student.name,
    registrationNo: student.registrationNo,
    batchName:
      resultsSeed.batches.find((b) => b.id === student.batchId)?.name ?? "",
    sectionName:
      resultsSeed.sections.find((s) => s.id === student.sectionId)?.name ?? "",
  };
}