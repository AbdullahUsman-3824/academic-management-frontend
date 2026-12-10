import { useCallback, useEffect, useMemo, useState } from "react";
import CloseRounded from "@mui/icons-material/CloseRounded";
import {
  useBatchPreview,
  useEligibleBatches,
  useFinalizeBatch,
} from "../../../hooks/useResultQueries";
import { getResultErrorMessage } from "../../../helpers/result.helpers";
import type { ResultChange, ResultValue } from "../../../types/result.types";
import ConfirmationDialog from "../../../../../components/modals/ConfirmationDialog";
import FinalizeDialog from "./FinalizeDialog";
import ResultErrorBlock from "./ResultErrorBlock";
import ResultNotice, { type NoticeState } from "./ResultNotice";
import StudentResultsTable, { type ResultTableRow } from "./StudentResultsTable";

export default function ResultPreviewPanel({
  academicSessionId,
}: {
  academicSessionId: string;
}) {
  const eligible = useEligibleBatches(academicSessionId || undefined);
  const finalize = useFinalizeBatch();

  const [pick, setPick] = useState("");
  // Local corrections: courseEnrollmentId -> new value. Only values that differ
  // from the server value are kept, so this is exactly the "changes" payload.
  const [edits, setEdits] = useState<Record<string, ResultValue>>({});
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingBatch, setPendingBatch] = useState<string | null>(null);
  const [notice, setNotice] = useState<NoticeState | null>(null);
  const [finalizeError, setFinalizeError] = useState<string | null>(null);
  const dismissNotice = useCallback(() => setNotice(null), []);

  const batches = eligible.data?.batches ?? [];
  // Only batches returned by the API are selectable; a stale pick is ignored.
  const batchId = batches.some((b) => b.id === pick) ? pick : "";
  const preview = useBatchPreview(batchId || null, academicSessionId || undefined);
  const data = preview.data;

  // Switching session invalidates the previous batch pick and every edit.
  useEffect(() => {
    setPick("");
    setEdits({});
    setFinalizeError(null);
    setPendingBatch(null);
  }, [academicSessionId]);

  const original = useMemo(() => {
    const map = new Map<string, ResultValue | null>();
    data?.students.forEach((s) =>
      s.courses.forEach((c) => map.set(c.courseEnrollmentId, c.result)),
    );
    return map;
  }, [data]);

  const changes: ResultChange[] = useMemo(
    () =>
      Object.entries(edits)
        .filter(([id, value]) => original.has(id) && original.get(id) !== value)
        .map(([courseEnrollmentId, result]) => ({ courseEnrollmentId, result })),
    [edits, original],
  );

  // Rows with local edits applied, so counts update as the admin corrects results.
  const rows: ResultTableRow[] = useMemo(
    () =>
      (data?.students ?? []).map((s) => {
        const courses = s.courses.map((c) => {
          const result = edits[c.courseEnrollmentId] ?? c.result;
          return {
            courseEnrollmentId: c.courseEnrollmentId,
            courseCode: c.courseCode,
            courseName: c.courseName,
            result,
            changed: result !== c.result,
          };
        });
        return {
          studentId: s.studentId,
          registrationNumber: s.registrationNumber,
          name: s.name,
          section: s.section,
          passCount: courses.filter((c) => c.result === "PASS").length,
          failCount: courses.filter((c) => c.result === "FAIL").length,
          pendingCount: courses.filter((c) => c.result === null).length,
          courses,
        };
      }),
    [data, edits],
  );

  const totals = useMemo(() => {
    let pass = 0;
    let fail = 0;
    let pending = 0;
    rows.forEach((r) => {
      pass += r.passCount;
      fail += r.failCount;
      pending += r.pendingCount ?? 0;
    });
    return { pass, fail, pending, entered: pass + fail };
  }, [rows]);

  const applyBatchChange = (next: string) => {
    setEdits({});
    setFinalizeError(null);
    setPick(next);
  };

  const handleBatchChange = (next: string) => {
    if (changes.length > 0) {
      setPendingBatch(next);
      return;
    }
    applyBatchChange(next);
  };

  const handleChangeResult = (id: string, value: ResultValue) => {
    setEdits((prev) => {
      const next = { ...prev };
      if (original.get(id) === value) delete next[id];
      else next[id] = value;
      return next;
    });
  };

  const handleFinalize = () => {
    if (!data || finalize.isPending || totals.pending > 0) return; // no duplicates
    const batchName = data.batch.name;
    setFinalizeError(null);
    finalize.mutate(
      {
        batchId: data.batch.id,
        changes,
        academicSessionId: academicSessionId || undefined,
      },
      {
        onSuccess: (res) => {
          setConfirmOpen(false);
          setPick("");
          setEdits({});
          setNotice({
            type: "success",
            message: `${batchName} finalized: ${res.totalStudents} students, ${res.totalResults} results (${res.passCount} PASS, ${res.failCount} FAIL).`,
          });
        },
        onError: (err) => {
          // Keep the preview screen and every local edit so the admin can fix it.
          setConfirmOpen(false);
          setFinalizeError(
            getResultErrorMessage(err, "Unable to finalize results. Please try again."),
          );
        },
      },
    );
  };

  const canFinalize = !!data && totals.pending === 0 && !finalize.isPending;

  return (
    <>
      <div className="card-head" style={{ alignItems: "flex-end" }}>
        <div className="result-filters" style={{ flex: 1 }}>
          <label className="result-filter">
            <span>Batch</span>
            <select
              className="select"
              value={batchId}
              onChange={(e) => handleBatchChange(e.target.value)}
              disabled={
                eligible.isLoading || batches.length === 0 || finalize.isPending
              }
              aria-busy={eligible.isLoading}
            >
              <option value="" disabled>
                {eligible.isLoading
                  ? "Loading batches…"
                  : batches.length === 0
                    ? "No batches available"
                    : "Select batch"}
              </option>
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} · {b.totalStudents} students · {b.pendingResults} pending
                </option>
              ))}
            </select>
          </label>
          {eligible.data?.academicSession && (
            <div className="result-filter">
              <span>Academic Session</span>
              <span className="status current" style={{ alignSelf: "flex-start" }}>
                {eligible.data.academicSession.name}
              </span>
            </div>
          )}
        </div>
        <button
          type="button"
          className="btn result-finalize-btn"
          disabled={!canFinalize}
          onClick={() => setConfirmOpen(true)}
          title={
            totals.pending > 0
              ? "All results must be PASS or FAIL before finalizing"
              : undefined
          }
        >
          Finalize Results
        </button>
      </div>

      <ResultNotice notice={notice} onDismiss={dismissNotice} />

      {finalizeError && (
        <div className="notice error result-persist-notice" role="alert">
          <span>
            <strong>Finalization failed.</strong> {finalizeError} Your edits are
            preserved — correct the issue and try again.
          </span>
          <button
            type="button"
            className="result-notice__close"
            aria-label="Dismiss"
            onClick={() => setFinalizeError(null)}
          >
            <CloseRounded sx={{ fontSize: 16 }} />
          </button>
        </div>
      )}

      {eligible.isError && (
        <ResultErrorBlock
          message={getResultErrorMessage(eligible.error, "Unable to load batches.")}
          onRetry={() => eligible.refetch()}
        />
      )}

      {!eligible.isLoading && !eligible.isError && batches.length === 0 && (
        <div className="card-body meta">
          No batches are waiting for result finalization in the selected session.
        </div>
      )}

      {batches.length > 0 && !batchId && (
        <div className="card-body meta">
          Select a batch to preview its results.
        </div>
      )}

      {batchId && preview.isLoading && (
        <div className="card-body meta">Loading results…</div>
      )}
      {batchId && preview.isError && (
        <ResultErrorBlock
          message={getResultErrorMessage(preview.error, "Unable to load the batch preview.")}
          onRetry={() => preview.refetch()}
        />
      )}

      {data && batchId && (
        <>
          <div className="result-kpis">
            <Kpi label="Batch" value={data.batch.name} />
            <Kpi label="Academic Session" value={data.academicSession.name} />
            <Kpi label="Total Students" value={data.summary.totalStudents} />
            <Kpi label="Total Enrollments" value={data.summary.totalEnrollments} />
            <Kpi label="Entered Results" value={totals.entered} />
            <Kpi label="Pending Results" value={totals.pending} warn={totals.pending > 0} />
          </div>

          <div className="card-head result-actions">
            <span className="meta">
              {totals.pending > 0
                ? `${totals.pending} result${totals.pending === 1 ? "" : "s"} pending — complete them to enable finalization.`
                : "All results entered. Review and finalize the entire batch."}
              {changes.length > 0 &&
                ` · ${changes.length} unsaved edit${changes.length === 1 ? "" : "s"}`}
            </span>
          </div>

          <StudentResultsTable
            key={data.batch.id}
            rows={rows}
            showPending
            editable
            disabled={finalize.isPending}
            onChangeResult={handleChangeResult}
          />

          <FinalizeDialog
            open={confirmOpen}
            batchName={data.batch.name}
            sessionName={data.academicSession.name}
            totalStudents={data.summary.totalStudents}
            totalEnrollments={data.summary.totalEnrollments}
            passCount={totals.pass}
            failCount={totals.fail}
            pendingCount={totals.pending}
            changesCount={changes.length}
            submitting={finalize.isPending}
            onConfirm={handleFinalize}
            onCancel={() => setConfirmOpen(false)}
          />

          <ConfirmationDialog
            open={pendingBatch !== null}
            title="Discard changes?"
            message="You have unsaved result changes. Discard them and switch batch?"
            confirmLabel="Discard & switch"
            onCancel={() => setPendingBatch(null)}
            onConfirm={() => {
              const next = pendingBatch;
              setPendingBatch(null);
              if (next) applyBatchChange(next);
            }}
          />
        </>
      )}
    </>
  );
}

function Kpi({
  label,
  value,
  warn = false,
}: {
  label: string;
  value: string | number;
  warn?: boolean;
}) {
  return (
    <div className={`kpi-card${warn ? " kpi-card--warn" : ""}`}>
      <div className="kpi-label">{label}</div>
      <div className="kpi-value">{value}</div>
    </div>
  );
}