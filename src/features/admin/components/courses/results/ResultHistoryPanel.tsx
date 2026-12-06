import { useMemo, useState } from "react";
import {
  useAcademicSessions,
  useBatches,
} from "../../../hooks/useAcademicQueries";
import { useBatchHistory } from "../../../hooks/useResultQueries";
import {
  formatDateTime,
  getResultErrorMessage,
} from "../../../helpers/result.helpers";
import ResultErrorBlock from "./ResultErrorBlock";
import StudentResultsTable, { type ResultTableRow } from "./StudentResultsTable";

/** Read-only view of finalized results for ANY batch + academic session. */
export default function ResultHistoryPanel() {
  const [batchId, setBatchId] = useState("");
  const [sessionId, setSessionId] = useState("");

  // Full batch / session lists (not /results/eligible-batches) so inactive,
  // completed and passed-out batches and past sessions stay selectable.
  const batchesQuery = useBatches("all");
  const sessionsQuery = useAcademicSessions();
  const batches = batchesQuery.data ?? [];
  const sessions = sessionsQuery.data ?? [];

  const history = useBatchHistory(batchId || null, sessionId || null);
  const data = history.data;

  const rows: ResultTableRow[] = useMemo(
    () =>
      (data?.students ?? []).map((s) => ({
        studentId: s.studentId,
        registrationNumber: s.registrationNumber,
        name: s.name,
        section: s.section,
        passCount: s.summary.passCount,
        failCount: s.summary.failCount,
        courses: s.courses.map((c) => ({
          courseEnrollmentId: c.courseEnrollmentId,
          courseCode: c.courseCode,
          courseName: c.courseName,
          result: c.result,
        })),
      })),
    [data],
  );

  return (
    <>
      <div className="card-head" style={{ alignItems: "flex-end" }}>
        <div className="result-filters">
          <label className="result-filter">
            <span>Batch</span>
            <select
              className="select"
              value={batchId}
              onChange={(e) => setBatchId(e.target.value)}
              disabled={batchesQuery.isLoading || batches.length === 0}
              aria-busy={batchesQuery.isLoading}
            >
              <option value="" disabled>
                {batchesQuery.isLoading ? "Loading batches…" : "Select batch"}
              </option>
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </label>

          <label className="result-filter">
            <span>Academic Session</span>
            <select
              className="select"
              value={sessionId}
              onChange={(e) => setSessionId(e.target.value)}
              disabled={sessionsQuery.isLoading || sessions.length === 0}
              aria-busy={sessionsQuery.isLoading}
            >
              <option value="" disabled>
                {sessionsQuery.isLoading ? "Loading sessions…" : "Select session"}
              </option>
              {sessions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {batchesQuery.isError && (
        <ResultErrorBlock
          message={getResultErrorMessage(batchesQuery.error, "Unable to load batches.")}
          onRetry={() => batchesQuery.refetch()}
        />
      )}
      {sessionsQuery.isError && (
        <ResultErrorBlock
          message={getResultErrorMessage(sessionsQuery.error, "Unable to load academic sessions.")}
          onRetry={() => sessionsQuery.refetch()}
        />
      )}

      {(!batchId || !sessionId) && (
        <div className="card-body meta">
          Select a batch and an academic session to view finalized results.
        </div>
      )}

      {batchId && sessionId && history.isLoading && (
        <div className="card-body meta">Loading results…</div>
      )}
      {batchId && sessionId && history.isError && (
        <ResultErrorBlock
          message={getResultErrorMessage(history.error, "Unable to load result history.")}
          onRetry={() => history.refetch()}
        />
      )}

      {data && batchId && sessionId && (
        <>
          <div className="result-kpis">
            <Kpi label="Batch" value={data.batch.name} />
            <Kpi label="Academic Session" value={data.academicSession.name} />
            <Kpi label="Finalized At" value={formatDateTime(data.finalizedAt)} small />
            <Kpi label="Finalized By" value={data.finalizedBy?.name ?? "—"} />
            <Kpi label="Total Students" value={data.summary.totalStudents} />
            <Kpi label="Total Enrollments" value={data.summary.totalEnrollments} />
            <Kpi label="Total PASS" value={data.summary.passCount} />
            <Kpi label="Total FAIL" value={data.summary.failCount} />
          </div>

          {data.students.length === 0 ? (
            <div className="card-body meta" style={{ textAlign: "center" }}>
              No finalized results exist for this batch in the selected academic
              session.
            </div>
          ) : (
            <StudentResultsTable key={`${batchId}:${sessionId}`} rows={rows} />
          )}
        </>
      )}
    </>
  );
}

function Kpi({
  label,
  value,
  small = false,
}: {
  label: string;
  value: string | number;
  small?: boolean;
}) {
  return (
    <div className="kpi-card">
      <div className="kpi-label">{label}</div>
      <div className="kpi-value" style={small ? { fontSize: 15 } : undefined}>
        {value}
      </div>
    </div>
  );
}