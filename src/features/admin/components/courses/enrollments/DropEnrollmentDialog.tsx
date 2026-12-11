import { useState } from "react";
import { ButtonLoader } from "../../../../../components/loading";
import {
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
} from "@mui/material";
import { useDropCourseEnrollment } from "../../../hooks/useCourseEnrollmentQueries";
import {
  dialogBackdropSx,
  dialogPaperSx,
  dialogTitleSx,
  getApiError,
} from "./enrollmentUi";

const MAX_REASON = 500;

type Props = {
  enrollmentId: string;
  studentName: string;
  courseLabel: string;
  onClose: () => void;
  /** Called after a successful drop. */
  onDropped: () => void;
};

export default function DropEnrollmentDialog({
  enrollmentId,
  studentName,
  courseLabel,
  onClose,
  onDropped,
}: Props) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const drop = useDropCourseEnrollment();
  const trimmed = reason.trim();

  const submit = async () => {
    if (!trimmed) return;
    setError(null);
    try {
      await drop.mutateAsync({ id: enrollmentId, reason: trimmed });
      onDropped();
    } catch (e) {
      setError(getApiError(e, "Unable to drop this enrollment."));
    }
  };

  return (
    <Dialog
      open
      disablePortal
      onClose={() => !drop.isPending && onClose()}
      fullWidth
      maxWidth="xs"
      slotProps={{
        paper: { sx: dialogPaperSx },
        backdrop: { sx: dialogBackdropSx },
      }}
    >
      <DialogTitle sx={dialogTitleSx}>Drop enrollment?</DialogTitle>
      <DialogContent sx={{ pt: 2.5 }}>
        <p style={{ margin: "16px 0 12px", color: "var(--ink-soft)" }}>
          <strong>{studentName}</strong> will be dropped from{" "}
          <strong>{courseLabel}</strong>.
        </p>
        <label className="field-label">
          Reason (required)
          <textarea
            className="field-control"
            rows={4}
            maxLength={MAX_REASON}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Student requested withdrawal"
            style={{ resize: "vertical" }}
          />
          <span style={{ fontWeight: 400, alignSelf: "flex-end" }}>
            {reason.length}/{MAX_REASON}
          </span>
        </label>
        {error && <div className="notice error" style={{ marginTop: 12 }}>{error}</div>}
      </DialogContent>
      <DialogActions sx={{ px: 2.5, pb: 2 }}>
        <button
          type="button"
          className="btn secondary"
          onClick={onClose}
          disabled={drop.isPending}
        >
          Cancel
        </button>
        <button
          type="button"
          className="btn danger"
          onClick={submit}
          disabled={!trimmed || drop.isPending}
        >
          {drop.isPending ? (
            <ButtonLoader label="Dropping enrollment">Dropping…</ButtonLoader>
          ) : (
            "Drop Enrollment"
          )}
        </button>
      </DialogActions>
    </Dialog>
  );
}