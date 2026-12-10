import { useState } from "react";
import { ButtonLoader } from "../../../../../components/loading";
import {
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
} from "@mui/material";
import { useSyncCourseEnrollments } from "../../../hooks/useCourseEnrollmentQueries";
import type { SyncEnrollmentsResult } from "../../../../../api/courseEnrollments";
import {
  dialogBackdropSx,
  dialogPaperSx,
  dialogTitleSx,
  getApiError,
} from "./enrollmentUi";

type Props = {
  academicSessionId: string;
  sectionId: string;
  defaultSemester?: number;
  contextLabel: string;
  onClose: () => void;
};

export default function SyncEnrollmentsDialog({
  academicSessionId,
  sectionId,
  defaultSemester,
  contextLabel,
  onClose,
}: Props) {
  const [semester, setSemester] = useState(String(defaultSemester ?? 1));
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SyncEnrollmentsResult | null>(null);
  const sync = useSyncCourseEnrollments();
  const semesterNumber = Number(semester);
  const valid = Number.isInteger(semesterNumber) && semesterNumber >= 1;

  const submit = async () => {
    if (!valid) return;
    setError(null);
    try {
      setResult(
        await sync.mutateAsync({ academicSessionId, sectionId, semesterNumber }),
      );
    } catch (e) {
      setError(getApiError(e, "Unable to synchronize enrollments."));
    }
  };

  return (
    <Dialog
      open
      disablePortal
      onClose={() => !sync.isPending && onClose()}
      fullWidth
      maxWidth="xs"
      slotProps={{
        paper: { sx: dialogPaperSx },
        backdrop: { sx: dialogBackdropSx },
      }}
    >
      <DialogTitle sx={dialogTitleSx}>Synchronize enrollments</DialogTitle>
      <DialogContent sx={{ pt: 2.5 }}>
        {result ? (
          <div style={{ marginTop: 16 }}>
            <div className="notice success">Synchronization complete.</div>
            <div className="stats">
              <div className="stat"><div className="num">{result.totalExpected}</div><div className="lbl">Expected</div></div>
              <div className="stat"><div className="num">{result.created}</div><div className="lbl">Created</div></div>
              <div className="stat"><div className="num">{result.alreadyExisting}</div><div className="lbl">Existing</div></div>
              <div className="stat"><div className="num">{result.failed}</div><div className="lbl">Failed</div></div>
            </div>
          </div>
        ) : (
          <>
            <p style={{ margin: "16px 0 12px", color: "var(--ink-soft)" }}>
              Create missing enrollments for every student in{" "}
              <strong>{contextLabel}</strong>. Existing enrollments are skipped,
              so this is safe to run again.
            </p>
            <label className="field-label">
              Semester number
              <input
                type="number"
                min={1}
                step={1}
                className="field-control"
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
              />
            </label>
            {error && <div className="notice error" style={{ marginTop: 12 }}>{error}</div>}
          </>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 2.5, pb: 2 }}>
        {result ? (
          <button type="button" className="btn" onClick={onClose}>
            Done
          </button>
        ) : (
          <>
            <button
              type="button"
              className="btn secondary"
              onClick={onClose}
              disabled={sync.isPending}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn"
              onClick={submit}
              disabled={!valid || sync.isPending}
            >
              {sync.isPending ? (
                <ButtonLoader label="Syncing enrollments">Syncing…</ButtonLoader>
              ) : (
                "Sync"
              )}
            </button>
          </>
        )}
      </DialogActions>
    </Dialog>
  );
}