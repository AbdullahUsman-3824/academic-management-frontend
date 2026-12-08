import { useEffect, useRef, useState } from "react";
import BulkResultEntryPanel from "./BulkResultEntryPanel";
import ResultPreviewPanel from "./ResultPreviewPanel";
import ResultHistoryPanel from "./ResultHistoryPanel";

/**
 * Top-level "Results" tab: Bulk Entry and Preview & Finalize live on one page
 * (entry first, preview below). History is opened from a button in a modal.
 */
export default function ResultsTab() {
  const [historyOpen, setHistoryOpen] = useState(false);
  const previewRef = useRef<HTMLElement>(null);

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
            alignItems: "center",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <span className="meta" style={{ fontSize: 12.5, color: "var(--ink-soft)" }}>
            Upload results in bulk, review and finalize them below, or browse
            finalized results.
          </span>
          <button
            type="button"
            className="btn"
            onClick={() => setHistoryOpen(true)}
          >
            History
          </button>
        </div>

        <section className="card">
          <BulkResultEntryPanel onGoToPreview={goToPreview} />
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
          <ResultPreviewPanel />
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