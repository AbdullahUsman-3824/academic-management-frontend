import { useCourseResults } from "../../../hooks/useResultQueries";
import ClassCourseFilters from "./ClassCourseFilters";
import { ErrorBlock } from "./ManageResultsPanel";
import { ResultBadge, SemesterStateBadge } from "./ResultBadges";
import { useClassCourseSelection } from "./useClassCourseSelection";

const errorMessage = (error: unknown, fallback: string) =>
  error instanceof Error ? error.message : fallback;

/** Results History — read-only, course-wise only. */
export default function ResultHistoryPanel() {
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