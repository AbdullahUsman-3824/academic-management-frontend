import { useNavigate, useParams } from "react-router-dom";
import { useStudentAcademicHistory } from "../../hooks/useStudentQueries";
import type {
  AcademicHistoryCourse,
  AcademicHistorySemester,
  AcademicRecordStatus,
  EnrollmentStatus,
} from "../../types/student.types";
import { adminPaths } from "../../data/navData";

const ENROLLMENT_STATUS_META: Record<
  EnrollmentStatus,
  { label: string; className: string }
> = {
  COMPLETED: { label: "Completed", className: "ok" },
  FAILED: { label: "Failed", className: "overdue" },
  REAPPEAR: { label: "Reappear", className: "pending" },
  DROPPED: { label: "Dropped", className: "inactive" },
  ENROLLED: { label: "In progress", className: "enrolled" },
};

const RECORD_STATUS_META: Record<
  AcademicRecordStatus,
  { label: string; className: string }
> = {
  ENROLLED: { label: "Enrolled", className: "enrolled" },
  PROMOTED: { label: "Promoted", className: "ok" },
  REPEATED: { label: "Repeated", className: "pending" },
  ON_PROBATION: { label: "On probation", className: "pending" },
  SUSPENDED: { label: "Suspended", className: "overdue" },
  GRADUATED: { label: "Graduated", className: "graduated" },
  DROPPED_OUT: { label: "Dropped out", className: "inactive" },
};

function ResultCell({ course }: { course: AcademicHistoryCourse }) {
  if (course.result === null) {
    if (course.resultStatus === "DRAFT") {
      return <span className="status pending">Pending</span>;
    }
    return <span className="meta">—</span>;
  }

  return (
    <span
      className={`status ${course.result === "PASS" ? "ok" : "overdue"}`}
    >
      {course.result}
      {course.resultStatus === "DRAFT" ? " · draft" : ""}
    </span>
  );
}

function SemesterCard({ semester }: { semester: AcademicHistorySemester }) {
  const recordMeta = RECORD_STATUS_META[semester.recordStatus];
  const s = semester.summary;

  return (
    <div className="card" style={{ marginBottom: 16 }}>
      <div className="card-head">
        <div>
          <h2>
            Semester {semester.semesterNumber} · Section {semester.section}
          </h2>
          <div className="meta">{semester.academicSession}</div>
        </div>
        <span className={`status ${recordMeta.className}`}>
          {recordMeta.label}
        </span>
      </div>

      <div className="card-body">
        <div className="meta" style={{ marginBottom: 10 }}>
          {s.totalCourses} course{s.totalCourses === 1 ? "" : "s"} ·{" "}
          {s.completed} completed · {s.failed} failed · {s.reappeared} reappear ·{" "}
          {s.inProgress} in progress · {s.dropped} dropped
        </div>

        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Code</th>
                <th>Course</th>
                <th>Result</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {semester.courses.map((course) => {
                const statusMeta =
                  ENROLLMENT_STATUS_META[course.enrollmentStatus];
                return (
                  <tr key={course.enrollmentId}>
                    <td className="code">{course.courseCode}</td>
                    <td>
                      <div className="subj-title">{course.courseName}</div>
                      {course.attemptNumber > 1 && (
                        <div className="subj-sub">
                          Attempt {course.attemptNumber}
                        </div>
                      )}
                    </td>
                    <td>
                      <ResultCell course={course} />
                    </td>
                    <td>
                      <span className={`status ${statusMeta.className}`}>
                        {statusMeta.label}
                      </span>
                    </td>
                  </tr>
                );
              })}
              {semester.courses.length === 0 && (
                <tr>
                  <td
                    colSpan={4}
                    style={{
                      textAlign: "center",
                      color: "var(--ink-faint)",
                      fontStyle: "italic",
                    }}
                  >
                    No courses enrolled in this semester.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function StudentAcademicHistoryPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();

  const { data, isLoading, isError, refetch, isFetching } =
    useStudentAcademicHistory(id ?? null);

  const student = data?.student;
  const semesters = data?.semesters ?? [];

  return (
    <>
      <div className="topbar" style={{ marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <button
            type="button"
            className="btn secondary"
            onClick={() => navigate(adminPaths.students)}
          >
            ← Back
          </button>
          <div>
            <h1 style={{ marginBottom: 2 }}>
              {student?.fullName ?? "Academic History"}
            </h1>
            <div className="today">
              {student
                ? [
                    student.stdRegNumber,
                    student.batchName ?? "No batch",
                    "Academic history",
                  ].join(" · ")
                : "Academic history"}
            </div>
          </div>
        </div>
      </div>

      {isLoading && (
        <div className="card">
          <div className="card-body">Loading academic history…</div>
        </div>
      )}

      {!isLoading && isError && (
        <div className="card">
          <div className="card-body">
            <p className="meta">
              Unable to load this student's academic history.
            </p>
            <button
              type="button"
              className="btn secondary"
              disabled={isFetching}
              onClick={() => void refetch()}
            >
              {isFetching ? "Retrying…" : "Try again"}
            </button>
          </div>
        </div>
      )}

      {!isLoading && !isError && semesters.length === 0 && (
        <div className="card">
          <div className="card-body">
            No academic history recorded for this student yet.
          </div>
        </div>
      )}

      {semesters.map((semester) => (
        <SemesterCard
          key={semester.academicRecordId}
          semester={semester}
        />
      ))}
    </>
  );
}

export default StudentAcademicHistoryPage;
