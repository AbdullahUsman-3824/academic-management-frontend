import {
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
} from "@mui/material";

type Props = {
  open: boolean;
  batchName: string;
  sessionName: string;
  totalStudents: number;
  totalEnrollments: number;
  passCount: number;
  failCount: number;
  pendingCount: number;
  changesCount: number;
  submitting: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

export default function FinalizeDialog({
  open,
  batchName,
  sessionName,
  totalStudents,
  totalEnrollments,
  passCount,
  failCount,
  pendingCount,
  changesCount,
  submitting,
  onConfirm,
  onCancel,
}: Props) {
  const incomplete = pendingCount > 0;
  return (
    <Dialog
      open={open}
      disablePortal
      onClose={() => !submitting && onCancel()}
      fullWidth
      maxWidth="xs"
      aria-labelledby="finalize-dialog-title"
      slotProps={{
        paper: {
          sx: {
            border: "1px solid var(--line)",
            borderRadius: 2,
            boxShadow: "0 18px 56px rgba(20, 42, 30, 0.2)",
            backgroundColor: "var(--card)",
            backgroundImage: "none",
            color: "var(--ink)",
            fontFamily: "inherit",
          },
        },
        backdrop: { sx: { backgroundColor: "rgba(18, 33, 26, 0.45)" } },
      }}
    >
      <DialogTitle
        id="finalize-dialog-title"
        sx={{
          color: "var(--green-900)",
          fontSize: 18,
          fontWeight: 700,
          borderBottom: "1px solid var(--line)",
        }}
      >
        Finalize results for {batchName}?
      </DialogTitle>
      <DialogContent sx={{ pt: 2.5 }}>
        <p className="meta" style={{ marginTop: 16 }}>
          Academic session: <strong>{sessionName}</strong>
        </p>

        <dl className="result-dialog-stats">
          <div><dt>Students</dt><dd>{totalStudents}</dd></div>
          <div><dt>Enrollments</dt><dd>{totalEnrollments}</dd></div>
          <div><dt>PASS</dt><dd>{passCount}</dd></div>
          <div><dt>FAIL</dt><dd>{failCount}</dd></div>
          <div><dt>Pending</dt><dd>{pendingCount}</dd></div>
          <div><dt>Edited results</dt><dd>{changesCount}</dd></div>
        </dl>

        {incomplete ? (
          <div className="notice error" role="alert" style={{ marginBottom: 0 }}>
            {pendingCount} result{pendingCount === 1 ? " is" : "s are"} still
            pending. Every enrollment must be PASS or FAIL before the batch can
            be finalized.
          </div>
        ) : (
          <div className="notice success" style={{ marginBottom: 0 }}>
            This finalizes the <strong>entire batch</strong>. Finalized results
            become read-only and are moved to Result History.
          </div>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 2.5, pb: 2 }}>
        <button
          type="button"
          className="btn secondary"
          onClick={onCancel}
          disabled={submitting}
        >
          Cancel
        </button>
        <button
          type="button"
          className="btn"
          onClick={onConfirm}
          disabled={incomplete || submitting}
          aria-busy={submitting}
        >
          {submitting ? "Finalizing…" : "Finalize Results"}
        </button>
      </DialogActions>
    </Dialog>
  );
}