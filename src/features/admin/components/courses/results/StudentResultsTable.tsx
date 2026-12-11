import { Fragment, useState } from "react";
import type { ResultValue } from "../../../types/result.types";
import { ResultBadge } from "./ResultBadges";

export interface ResultTableCourse {
  courseEnrollmentId: string;
  courseCode: string;
  courseName: string;
  /** Value to display (for Preview this already includes local edits). */
  result: ResultValue | null;
  /** true when the admin changed this result locally (Preview only). */
  changed?: boolean;
}

export interface ResultTableRow {
  studentId: string;
  registrationNumber: string;
  name: string;
  section: string;
  passCount: number;
  failCount: number;
  /** Only used when `showPending` is true. */
  pendingCount?: number;
  courses: ResultTableCourse[];
}

type Props = {
  rows: ResultTableRow[];
  /** Preview shows a Pending column; History does not. */
  showPending?: boolean;
  /** Preview: PASS/FAIL selectable. History: read-only badges. */
  editable?: boolean;
  disabled?: boolean;
  onChangeResult?: (courseEnrollmentId: string, value: ResultValue) => void;
  pageSize?: number;
};

/**
 * Student-wise results table shared by Preview and History.
 * All sections are shown together; each student expands to show their own
 * (possibly different) list of courses. Search + client-side pagination.
 */
export default function StudentResultsTable({
  rows,
  showPending = false,
  editable = false,
  disabled = false,
  onChangeResult,
  pageSize = 25,
}: Props) {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set());

  const q = search.trim().toLowerCase();
  const filtered = q
    ? rows.filter(
        (r) =>
          r.name.toLowerCase().includes(q) ||
          r.registrationNumber.toLowerCase().includes(q),
      )
    : rows;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * pageSize;
  const pageRows = filtered.slice(start, start + pageSize);
  const colSpan = showPending ? 7 : 6;

  const toggle = (id: string) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <>
      <div className="card-head">
        <h2>Student Results</h2>
        <input
          type="search"
          className="result-search"
          style={{ maxWidth: 280 }}
          placeholder="Search name or registration no."
          aria-label="Search students"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
      </div>

      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Registration No.</th>
              <th>Student Name</th>
              <th>Section</th>
              <th>Passed</th>
              <th>Failed</th>
              {showPending && <th>Pending</th>}
              <th>Courses</th>
            </tr>
          </thead>
          <tbody>
            {pageRows.map((row) => {
              const isOpen = expanded.has(row.studentId);
              return (
                <Fragment key={row.studentId}>
                  <tr>
                    <td>{row.registrationNumber}</td>
                    <td className="subj-title">{row.name}</td>
                    <td>{row.section}</td>
                    <td>{row.passCount}</td>
                    <td>{row.failCount}</td>
                    {showPending && (
                      <td>
                        {row.pendingCount ? (
                          <span className="status pending">{row.pendingCount}</span>
                        ) : (
                          0
                        )}
                      </td>
                    )}
                    <td>
                      <button
                        type="button"
                        className="btn secondary result-expand-btn"
                        aria-expanded={isOpen}
                        onClick={() => toggle(row.studentId)}
                      >
                        {isOpen ? "Hide" : "View"} ({row.courses.length})
                        <span aria-hidden="true"> {isOpen ? "▴" : "▾"}</span>
                      </button>
                    </td>
                  </tr>
                  {isOpen && (
                    <tr className="result-course-row">
                      <td colSpan={colSpan}>
                        <CourseDetails
                          courses={row.courses}
                          studentName={row.name}
                          editable={editable}
                          disabled={disabled}
                          onChangeResult={onChangeResult}
                        />
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
            {pageRows.length === 0 && (
              <tr>
                <td
                  colSpan={colSpan}
                  style={{ textAlign: "center", color: "var(--ink-faint)", padding: 32 }}
                >
                  {q ? "No students match your search." : "No students to display."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="card-body pager-row">
        <span className="meta">
          {filtered.length} student{filtered.length === 1 ? "" : "s"}
        </span>
        <div className="inline-actions">
          <button
            type="button"
            className="btn secondary"
            disabled={currentPage <= 1}
            onClick={() => setPage(currentPage - 1)}
          >
            Previous
          </button>
          <span className="meta">
            {currentPage} / {totalPages}
          </span>
          <button
            type="button"
            className="btn secondary"
            disabled={currentPage >= totalPages}
            onClick={() => setPage(currentPage + 1)}
          >
            Next
          </button>
        </div>
      </div>
    </>
  );
}

function CourseDetails({
  courses,
  studentName,
  editable,
  disabled,
  onChangeResult,
}: {
  courses: ResultTableCourse[];
  studentName: string;
  editable: boolean;
  disabled: boolean;
  onChangeResult?: (courseEnrollmentId: string, value: ResultValue) => void;
}) {
  if (courses.length === 0) {
    return <div className="meta">No courses for this student.</div>;
  }
  return (
    <table className="result-courses">
      <thead>
        <tr>
          <th>Course Code</th>
          <th>Course Name</th>
          <th>Result</th>
        </tr>
      </thead>
      <tbody>
        {courses.map((course) => (
          <tr
            key={course.courseEnrollmentId}
            className={course.changed ? "result-row--changed" : undefined}
          >
            <td>{course.courseCode}</td>
            <td>{course.courseName}</td>
            <td>
              {editable ? (
                <div className="result-edit-cell">
                  <PassFailToggle
                    label={`${course.courseCode} for ${studentName}`}
                    value={course.result}
                    disabled={disabled}
                    onChange={(v) => onChangeResult?.(course.courseEnrollmentId, v)}
                  />
                  {course.result === null && (
                    <span className="status pending">Pending</span>
                  )}
                  {course.changed && <span className="result-edited">edited</span>}
                </div>
              ) : (
                <ResultBadge result={course.result} />
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function PassFailToggle({
  label,
  value,
  disabled,
  onChange,
}: {
  label: string;
  value: ResultValue | null;
  disabled: boolean;
  onChange: (value: ResultValue) => void;
}) {
  return (
    <div className="pf-toggle" role="radiogroup" aria-label={`Result for ${label}`}>
      {(["PASS", "FAIL"] as const).map((option) => (
        <button
          key={option}
          type="button"
          role="radio"
          aria-checked={value === option}
          disabled={disabled}
          className={`pf-toggle__btn${value === option ? ` is-${option.toLowerCase()}` : ""}`}
          onClick={() => value !== option && onChange(option)}
        >
          {option}
        </button>
      ))}
    </div>
  );
}