import { useState } from "react";
import BulkResultEntryPanel from "./BulkResultEntryPanel";
import ResultPreviewPanel from "./ResultPreviewPanel";
import ResultHistoryPanel from "./ResultHistoryPanel";

type ResultView = "entry" | "preview" | "history";

const VIEWS: ReadonlyArray<readonly [ResultView, string]> = [
  ["entry", "Bulk Entry"],
  ["preview", "Preview & Finalize"],
  ["history", "History"],
];

/**
 * Top-level "Results" tab. Panels are mounted the first time they are opened and
 * then kept mounted (just hidden), so unsaved Preview edits are not lost when the
 * admin switches to Bulk Entry or History and back.
 */
export default function ResultsTab() {
  const [view, setView] = useState<ResultView>("entry");
  const [visited, setVisited] = useState<ReadonlySet<ResultView>>(
    () => new Set<ResultView>(["entry"]),
  );

  const open = (next: ResultView) => {
    setVisited((prev) => new Set(prev).add(next));
    setView(next);
  };

  return (
    <>
      <nav
        className="result-subnav"
        role="tablist"
        aria-label="Result management sections"
      >
        {VIEWS.map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={view === key}
            className={`result-subnav__btn${view === key ? " result-subnav__btn--active" : ""}`}
            onClick={() => open(key)}
          >
            {label}
          </button>
        ))}
      </nav>

      {visited.has("entry") && (
        <div hidden={view !== "entry"}>
          <BulkResultEntryPanel onGoToPreview={() => open("preview")} />
        </div>
      )}
      {visited.has("preview") && (
        <div hidden={view !== "preview"}>
          <ResultPreviewPanel />
        </div>
      )}
      {visited.has("history") && (
        <div hidden={view !== "history"}>
          <ResultHistoryPanel />
        </div>
      )}
    </>
  );
}