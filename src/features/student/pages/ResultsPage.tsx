import { useStudentResults } from "../hooks/useStudentQueries";
import type { StudentSemesterResult } from "../types/student.types";
import { formatInstitutionDate } from "../../../shared/institution/InstitutionSettingsProvider";
import { TableSkeleton } from "../../../components/loading";

const d10 = (v?: string | null) => formatInstitutionDate(v);

function SemesterCard({ r }: { r: StudentSemesterResult }) {
  const allPassed = r.summary.failed === 0;

  return (
    <div className="card" style={{ marginBottom: 14 }}>
      <div className="card-body">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "baseline",
            gap: 10,
            flexWrap: "wrap",
          }}
        >
          <div>
            <strong>Semester {r.semesterNumber}</strong>
            <div className="today">
              {r.sessionName}
              {r.finalizedAt ? ` · Finalized ${d10(r.finalizedAt)}` : ""}
            </div>
          </div>
          <span className={`status ${allPassed ? "ok" : "overdue"}`}>
            {r.summary.passed} passed · {r.summary.failed} failed
          </span>
        </div>

        <div className="table-scroll" style={{ marginTop: 10 }}>
          <table className="table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Course</th>
                <th>Credit hours</th>
                <th>Result</th>
              </tr>
            </thead>
            <tbody>
              {r.courses.map((c) => (
                <tr key={c.enrollmentId}>
                  <td>{c.courseCode}</td>
                  <td>{c.courseName}</td>
                  <td>{c.creditHours}</td>
                  <td>
                    <span
                      className={`status ${c.result === "PASS" ? "ok" : "overdue"}`}
                    >
                      {c.result === "PASS" ? "Pass" : "Fail"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="today" style={{ marginTop: 8 }}>
          {r.summary.totalCourses} courses · {r.summary.creditHours} credit hours
        </div>
      </div>
    </div>
  );
}

function ResultsPage() {
  const { data, isLoading, isError } = useStudentResults();
  const semesters = data ?? [];

  return (
    <>
      <div className="topbar">
        <div>
          <h1>Results</h1>
          <div className="today">
            Finalized subject-wise results by semester.
          </div>
        </div>
      </div>

      {isLoading && (
        <div className="card" aria-busy="true">
          <div className="card-body">
            <TableSkeleton label="Loading results" columns={5} rows={4} />
          </div>
        </div>
      )}
      {isError && (
        <div className="card">
          <div className="card-body">
            Unable to load results right now. Please try again later.
          </div>
        </div>
      )}
      {!isLoading && !isError && semesters.length === 0 && (
        <div className="card">
          <div className="card-body">
            No results have been published yet. They will appear here once the
            Examination office finalizes them.
          </div>
        </div>
      )}

      {semesters.map((r) => (
        <SemesterCard key={`${r.sessionName}-${r.semesterNumber}`} r={r} />
      ))}
    </>
  );
}

export default ResultsPage;
