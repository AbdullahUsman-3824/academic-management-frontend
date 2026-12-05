import { useEffect, useState } from "react";
import {
  Alert,
  Box,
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
 * Per-semester payment due dates. A fee plan is a degree-wide template, so the
 * due date is set here — one per semester — by the finance portal. Saving
 * backfills any pending fee records / installments that were assigned before
 * the due date existed.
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

  // Local draft of the date input per semester (keyed by semesterId).
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [snack, setSnack] = useState<{ msg: string; severity: AlertColor } | null>(
    null,
  );

  // Seed the drafts whenever the loaded rows change.
  useEffect(() => {
    if (dueDates.data?.data) {
      const next: Record<string, string> = {};
      for (const row of dueDates.data.data) {
        next[row.semesterId] = row.dueDate ? row.dueDate.slice(0, 10) : "";
      }
      setDrafts(next);
    }
  }, [dueDates.data]);

  const rows = dueDates.data?.data ?? [];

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

  return (
    <>
      <div className="topbar">
        <div>
          <h1>Semester Due Dates</h1>
          <div className="today">
            Set the payment due date for each semester. Fee plans are degree-wide
            templates — the due date lives here, per semester.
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

      {dueDates.isLoading && (
        <div className="empty-note">Loading semesters…</div>
      )}
      {dueDates.isError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          Could not load semesters for this batch.
        </Alert>
      )}

      {dueDates.data && rows.length > 0 && (
        <div className="card">
          <div className="card-body">
            <div className="table-scroll">
              <table className="table">
                <thead>
                  <tr>
                    <th>Semester</th>
                    <th>Status</th>
                    <th>Current due date</th>
                    <th>Set due date</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => {
                    const dirty =
                      (drafts[row.semesterId] ?? "") !==
                      (row.dueDate ? row.dueDate.slice(0, 10) : "");
                    return (
                      <tr key={row.semesterId}>
                        <td>
                          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                            <span>Semester {row.number}</span>
                            {row.isCurrent && (
                              <Chip size="small" color="primary" label="Current" />
                            )}
                          </Box>
                        </td>
                        <td>
                          <Chip
                            size="small"
                            label={row.status}
                            color={row.isActive ? "success" : "default"}
                          />
                        </td>
                        <td>{row.dueDate ? row.dueDate.slice(0, 10) : "—"}</td>
                        <td>
                          <TextField
                            type="date"
                            size="small"
                            InputLabelProps={{ shrink: true }}
                            value={drafts[row.semesterId] ?? ""}
                            onChange={(e) =>
                              setDrafts((d) => ({
                                ...d,
                                [row.semesterId]: e.target.value,
                              }))
                            }
                          />
                        </td>
                        <td>
                          <Button
                            size="small"
                            variant="contained"
                            disabled={
                              setDueDate.isPending ||
                              !drafts[row.semesterId] ||
                              !dirty
                            }
                            onClick={() => save(row.semesterId)}
                          >
                            Save
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {dueDates.data && rows.length === 0 && !dueDates.isLoading && (
        <div className="empty-note">
          No semesters found for this batch yet.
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
