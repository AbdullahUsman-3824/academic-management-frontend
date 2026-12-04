import { useState } from "react";
import ManageResultsPanel from "./ManageResultsPanel";
import ResultsHistoryModal from "./ResultHistoryModal";

/** Top-level "Results" tab: result entry plus a Results History preview. */
export default function ResultsTab() {
  const [showHistory, setShowHistory] = useState(false);

  return (
    <>
      <ManageResultsPanel onPreviewHistory={() => setShowHistory(true)} />
      {showHistory && (
        <ResultsHistoryModal onClose={() => setShowHistory(false)} />
      )}
    </>
  );
}