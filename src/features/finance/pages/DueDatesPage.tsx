import { useEffect, useState } from "react";
import {
  Alert,
  Button,
  Chip,
  Snackbar,
  TextField,
  type AlertColor,
} from "@mui/material";
import {
  useBatchOptions,
  useSemesterDueDates,
  useSetSemesterDueDate,
} from "../hooks/useFinanceQueries";

/**
 * Payment due date for the semester a batch is currently in. A fee plan is a
 * degree-wide template, so the due date is set here per semester by finance.
 * Saving backfills pending fee records / installments that were assigned
 * before the due date existed (or were corrected later).
 */
export default function DueDatesPage() {
  const { data: batches, isLoading: batchesLoading } = useBatchOptions();
  const [batchId, setBatchId] = useState("");

  // Default to the first batch once options load.
  useEffect(() => {
    if (!batchId && batches && batches.length > 0) {
      setBatchId(batches[0].id);
    }
  }, [batches, batchId]);

  const dueDates = useSemesterDueDates(batchId || null);
  const setDueDate = useSetSemesterDueDate();

  // Local draft of the date input (keyed by semesterId for a uniform shape).
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [snack, setSnack] = useState<{ msg: string; severity: AlertColor } | null>(
    null,
  );

  // Seed the draft whenever the loaded row changes.
  useEffect(() => {
    if (dueDates.data?.data) {
      const next: Record<string, string> = {};
      for (const row of dueDates.data.data) {
        next[row.semesterId] = row.dueDate ? row.dueDate.slice(0, 10) : "";
      }
      setDrafts(next);
    }
  }, [dueDates.data]);

  const row = dueDates.data?.data?.[0] ?? null;

  const save = async (semesterId: string) => {
    const dueDate = drafts[semesterId];
    if (!dueDate) {
      setSnack({ msg: "Pick a due date first", severity: "warning" });
      return;
    }
    try {
      const res = await setDueDate.mutateAsync({ semesterId, dueDate });
      const backfilled = (res.data as { backfilledRecords?: number })
        ?.backfilledRecords;
      setSnack({
        msg:
          backfilled && backfilled > 0
            ? `Due date saved · updated ${backfilled} pending record${
                backfilled === 1 ? "" : "s"
              }`
            : "Due date saved",
        severity: "success",
      });
    } catch (e) {
      setSnack({
        msg: (e as { message?: string })?.message ?? "Could not save due date",
        severity: "error",
      });
    }
  };

  const current = dueDates.data?.batch?.name ?? "—";
  const saved = row?.dueDate ? row.dueDate.slice(0, 10) : "";
  const draft = row ? drafts[row.semesterId] ?? "" : "";
  const dirty = !!row && draft !== saved;

  return (
    <>
      <div className="topbar">
        <div>
          <h1>Semester Due Date</h1>
          <div className="today">
            Fee plans are degree-wide templates — the payment due date is set
            here for the semester the batch is currently running.
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-body">
          <div className="toolbar-grid four-col">
            <label className="field-label">
              Batch
              <select
                className="field-control"
                value={batchId}
                onChange={(e) => setBatchId(e.target.value)}
                disabled={batchesLoading}
              >
                {(batches ?? []).map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      </div>

      {dueDates.isLoading && <div className="empty-note">Loading semester…</div>}
      {dueDates.isError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          Could not load the current semester for this batch.
        </Alert>
      )}

      {dueDates.data && !row && !dueDates.isLoading && (
        <div className="empty-note">
          Batch <strong>{current}</strong> has no current semester set yet.
          Progress the batch in Academic Management first, then the due date can
          be set here.
        </div>
      )}

      {dueDates.data && row && (
        <div className="card">
          <div className="card-body">
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                gap: 12,
              }}
            >
              <div>
                <div className="field-label">Batch</div>
                <div style={{ fontWeight: 600 }}>{current}</div>
              </div>
              <div>
                <div className="field-label">Current semester</div>
                <Chip
                  size="small"
                  color="primary"
                  label={`Semester ${row.number}`}
                />
              </div>
              <div>
                <div className="field-label">Current due date</div>
                <div style={{ fontWeight: 600 }}>{saved || "Not set"}</div>
              </div>
              <label className="field-label">
                Set due date
                <TextField
                  type="date"
                  size="small"
                  InputLabelProps={{ shrink: true }}
                  value={draft}
                  onChange={(e) =>
                    setDrafts((d) => ({ ...d, [row.semesterId]: e.target.value }))
                  }
                />
              </label>
              <Button
                variant="contained"
                disabled={setDueDate.isPending || !draft || !dirty}
                onClick={() => save(row.semesterId)}
              >
                {setDueDate.isPending ? "Saving…" : "Save"}
              </Button>
            </div>
          </div>
        </div>
      )}

      <Snackbar
        open={!!snack}
        autoHideDuration={4000}
        onClose={() => setSnack(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert
          onClose={() => setSnack(null)}
          severity={snack?.severity ?? "info"}
          variant="filled"
        >
          {snack?.msg}
        </Alert>
      </Snackbar>
    </>
  );
}
