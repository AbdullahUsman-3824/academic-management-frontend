import { useEffect, useMemo, useRef, useState } from "react";
import { useAcademicSessions } from "../../../hooks/useAcademicQueries";
import { AcademicSessionStatus } from "../../../types/academics.types";
import BulkResultEntryPanel from "./BulkResultEntryPanel";
import ResultPreviewPanel from "./ResultPreviewPanel";
import ResultHistoryPanel from "./ResultHistoryPanel";

/**
 * Top-level "Results" tab: Bulk Entry and Preview & Finalize live on one page
 * (entry first, preview below). History is opened from a button in a modal.
 * A session selector scopes entry/preview so results can still be processed
 * after the teaching session has been completed.
 */
export default function ResultsTab() {
  const [historyOpen, setHistoryOpen] = useState(false);
  const [academicSessionId, setAcademicSessionId] = useState("");
  const previewRef = useRef<HTMLElement>(null);

  const sessionsQuery = useAcademicSessions();
  // Only active and completed sessions accept result work.
  const sessions = useMemo(
    () =>
      (sessionsQuery.data ?? []).filter(
        (s) =>
          s.status === AcademicSessionStatus.ACTIVE ||
          s.status === AcademicSessionStatus.COMPLETED,
      ),
    [sessionsQuery.data],
  );
  const selectedSession = sessions.find((s) => s.id === academicSessionId);

  // Default to the active session once the list arrives.
  useEffect(() => {
    if (academicSessionId || sessions.length === 0) return;
    const active = sessions.find(
      (s) => s.status === AcademicSessionStatus.ACTIVE,
    );
    if (active) setAcademicSessionId(active.id);
  }, [sessions, academicSessionId]);

  const goToPreview = () =>
    previewRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  // Close the history modal with Escape.
  useEffect(() => {
    if (!historyOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setHistoryOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [historyOpen]);

  return (
    <>
      <div
        style={{
          padding: "16px 18px 20px",
          display: "grid",
          gap: 16,
          background: "var(--paper)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-end",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <span className="meta" style={{ fontSize: 12.5, color: "var(--ink-soft)" }}>
            Upload results in bulk, review and finalize them below, or browse
            finalized results.
          </span>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 10 }}>
            <label className="result-filter">
              <span>Academic Session</span>
              <select
                className="select"
                value={academicSessionId}
                onChange={(e) => setAcademicSessionId(e.target.value)}
                disabled={sessionsQuery.isLoading || sessions.length === 0}
                aria-busy={sessionsQuery.isLoading}
              >
                <option value="" disabled>
                  {sessionsQuery.isLoading
                    ? "Loading sessions…"
                    : sessions.length === 0
                      ? "No active or completed sessions"
                      : "Select session"}
                </option>
                {sessions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.status})
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              className="btn"
              onClick={() => setHistoryOpen(true)}
            >
              History
            </button>
          </div>
        </div>

        {selectedSession?.status === AcademicSessionStatus.COMPLETED && (
          <div className="notice" role="status">
            This session is completed. Result entry and finalization remain
            available; teaching is over but result processing is not.
          </div>
        )}

        <section className="card">
          <BulkResultEntryPanel
            academicSessionId={academicSessionId}
            academicSessionName={selectedSession?.name ?? null}
            onGoToPreview={goToPreview}
          />
        </section>

        <section className="card" ref={previewRef} style={{ scrollMarginTop: 12 }}>
          <div className="card-head">
            <div>
              <h2>Preview &amp; Finalize</h2>
              <span className="meta">
                Pick a batch, correct any result if needed, then finalize.
              </span>
            </div>
          </div>
          <ResultPreviewPanel academicSessionId={academicSessionId} />
        </section>
      </div>

      {historyOpen && (
        <div
          className="modal-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setHistoryOpen(false);
          }}
        >
          <div
            className="card"
            role="dialog"
            aria-modal="true"
            aria-label="Result history"
            style={{
              width: 1180,
              maxWidth: "100%",
              maxHeight: "90vh",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <div className="card-head">
              <div>
                <h2>Result History</h2>
                <span className="meta">
                  Read-only view of finalized results for any batch and session.
                </span>
              </div>
              <button
                type="button"
                className="btn secondary"
                onClick={() => setHistoryOpen(false)}
              >
                Close
              </button>
            </div>
            <div style={{ overflowY: "auto" }}>
              <ResultHistoryPanel />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
