import { useState } from "react";
import {
  useCourseResults,
  useStudentHistory,
  useStudentSearch,
} from "../../../hooks/useResultQueries";
import ClassCourseFilters from "./ClassCourseFilters";
import { ErrorBlock } from "./ManageResultsPanel";
import { ResultBadge, SemesterStateBadge } from "./ResultBadges";
import { useClassCourseSelection } from "./useClassCourseSelection";

type HistoryMode = "course" | "student";

const errorMessage = (error: unknown, fallback: string) =>
  error instanceof Error ? error.message : fallback;

/** View History — read-only. Two modes: course-wise and student-wise. */
export default function ResultHistoryPanel() {
  const [mode, setMode] = useState<HistoryMode>("course");

  return (
    <>
      <div className="tabs-row" role="tablist" aria-label="History view">
        {(
          [
            ["course", "Course-wise History"],
            ["student", "Student-wise History"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={mode === key}
            className={`tab-btn${mode === key ? " active" : ""}`}
            onClick={() => setMode(key)}
          >
            {label}
          </button>
        ))}
      </div>
      {mode === "course" ? <CourseWiseHistory /> : <StudentWiseHistory />}
    </>
  );
}

// ── A. Course-wise ───────────────────────────────────────────────────────────

function CourseWiseHistory() {
  const selection = useClassCourseSelection();
  const resultsQuery = useCourseResults(selection.courseKey);
  const data = resultsQuery.data;

  const passCount = data?.entries.filter((e) => e.result === "pass").length ?? 0;
  const failCount = data?.entries.filter((e) => e.result === "fail").length ?? 0;

  return (
    <>
      <div className="card-head">
        <ClassCourseFilters selection={selection} />
      </div>

      {selection.batchesQuery.isError && (
        <ErrorBlock
          message={errorMessage(selection.batchesQuery.error, "Unable to load batches.")}
          onRetry={() => selection.batchesQuery.refetch()}
        />
      )}
      {selection.classCoursesQuery.isError && (
        <ErrorBlock
          message={errorMessage(
            selection.classCoursesQuery.error,
            "Unable to load courses.",
          )}
          onRetry={() => selection.classCoursesQuery.refetch()}
        />
      )}

      {!selection.courseKey && !selection.batchesQuery.isError && (
        <div className="card-body meta">
          Select a batch, semester, section and course to view saved results.
        </div>
      )}

      {resultsQuery.isLoading && selection.courseKey && (
        <div className="card-body meta">Loading results…</div>
      )}
      {resultsQuery.isError && (
        <ErrorBlock
          message={errorMessage(resultsQuery.error, "Unable to load results.")}
          onRetry={() => resultsQuery.refetch()}
        />
      )}

      {data && (
        <>
          <div
            className="card-head"
            style={{ borderTop: "1px solid var(--line)" }}
          >
            <div>
              <h2>
                {data.course.code} · {data.course.name}
              </h2>
              <span className="meta">
                {data.entries.length} students
                {data.submitted
                  ? ` · ${passCount} pass · ${failCount} fail`
                  : " · results not submitted"}
              </span>
            </div>
            <div className="card-head-meta">
              {selection.selectedSemester && (
                <span className="meta">
                  {selection.selectedSemester.sessionName}
                </span>
              )}
              <SemesterStateBadge status={data.semesterStatus} />
            </div>
          </div>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Student Name</th>
                  <th>Registration No.</th>
                  <th>Result</th>
                </tr>
              </thead>
              <tbody>
                {data.entries.map((entry, index) => (
                  <tr key={entry.studentId}>
                    <td>{index + 1}</td>
                    <td className="subj-title">{entry.studentName}</td>
                    <td>{entry.registrationNo}</td>
                    <td>
                      <ResultBadge result={entry.result} />
                    </td>
                  </tr>
                ))}
                {data.entries.length === 0 && (
                  <tr>
                    <td
                      colSpan={4}
                      style={{
                        textAlign: "center",
                        color: "var(--ink-faint)",
                        padding: 32,
                      }}
                    >
                      No students found for this class and course.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}

// ── B. Student-wise ──────────────────────────────────────────────────────────

function StudentWiseHistory() {
  const [searchInput, setSearchInput] = useState("");
  const [studentId, setStudentId] = useState<string | null>(null);
  const [semesterFilter, setSemesterFilter] = useState("all");

  const searchQuery = useStudentSearch(searchInput);
  const historyQuery = useStudentHistory(studentId);
  const history = historyQuery.data;

  const trimmed = searchInput.trim();
  const showSuggestions = trimmed.length >= 2 && !studentId;

  const visibleSemesters = (history?.semesters ?? []).filter(
    (s) => semesterFilter === "all" || s.semesterId === semesterFilter,
  );

  const allCourses = history?.semesters.flatMap((s) => s.courses) ?? [];
  const passTotal = allCourses.filter((c) => c.result === "pass").length;
  const failTotal = allCourses.filter((c) => c.result === "fail").length;
  const pendingTotal = allCourses.filter((c) => c.result === null).length;

  return (
    <>
      <div className="card-head">
        <label className="result-filter result-filter--wide">
          <span>Student</span>
          <input
            type="search"
            className="result-search"
            placeholder="Search by name or registration number…"
            value={searchInput}
            onChange={(e) => {
              setSearchInput(e.target.value);
              setStudentId(null);
              setSemesterFilter("all");
            }}
            aria-label="Search student"
          />
        </label>
        {history && (
          <label className="result-filter">
            <span>Semester</span>
            <select
              className="select"
              value={semesterFilter}
              onChange={(e) => setSemesterFilter(e.target.value)}
            >
              <option value="all">All semesters</option>
              {history.semesters.map((s) => (
                <option key={s.semesterId} value={s.semesterId}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {showSuggestions && (
        <div className="card-body">
          {searchQuery.isLoading && <p className="meta">Searching…</p>}
          {searchQuery.isError && (
            <ErrorBlock
              message={errorMessage(searchQuery.error, "Unable to search students.")}
              onRetry={() => searchQuery.refetch()}
            />
          )}
          {searchQuery.data && searchQuery.data.length === 0 && (
            <p className="meta">No students match “{trimmed}”.</p>
          )}
          {searchQuery.data && searchQuery.data.length > 0 && (
            <ul className="result-suggestions">
              {searchQuery.data.map((student) => (
                <li key={student.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setStudentId(student.id);
                      setSearchInput(student.name);
                    }}
                  >
                    <span className="subj-title">{student.name}</span>
                    <span className="meta">
                      {student.registrationNo} · {student.batchName} ·{" "}
                      {student.sectionName}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {!studentId && trimmed.length < 2 && (
        <div className="card-body meta">
          Search for a student to view their results across all semesters.
        </div>
      )}

      {studentId && historyQuery.isLoading && (
        <div className="card-body meta">Loading student history…</div>
      )}
      {historyQuery.isError && (
        <ErrorBlock
          message={errorMessage(historyQuery.error, "Unable to load student history.")}
          onRetry={() => historyQuery.refetch()}
        />
      )}

      {history && (
        <>
          <div
            className="card-head"
            style={{ borderTop: "1px solid var(--line)" }}
          >
            <div>
              <h2>{history.student.name}</h2>
              <span className="meta">
                {history.student.registrationNo} · {history.student.batchName} ·{" "}
                {history.student.sectionName}
              </span>
            </div>
            <span className="meta">
              {passTotal} passed · {failTotal} failed · {pendingTotal} pending
              (all semesters)
            </span>
          </div>

          {visibleSemesters.map((semester) => (
            <section key={semester.semesterId} className="result-semester">
              <div className="result-semester__head">
                <h3>{semester.label}</h3>
                <span className="meta">{semester.sessionName}</span>
                <SemesterStateBadge status={semester.status} />
              </div>
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Code</th>
                      <th>Course</th>
                      <th>Credit Hours</th>
                      <th>Result</th>
                    </tr>
                  </thead>
                  <tbody>
                    {semester.courses.map((course) => (
                      <tr key={course.courseId}>
                        <td>{course.code}</td>
                        <td className="subj-title">{course.name}</td>
                        <td>{course.creditHours}</td>
                        <td>
                          <ResultBadge result={course.result} />
                        </td>
                      </tr>
                    ))}
                    {semester.courses.length === 0 && (
                      <tr>
                        <td colSpan={4} className="meta">
                          No courses in this semester.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          ))}
          {visibleSemesters.length === 0 && (
            <div className="card-body meta">No semesters to show.</div>
          )}
        </>
      )}
    </>
  );
}