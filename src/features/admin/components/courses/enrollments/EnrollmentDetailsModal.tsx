import { useState } from "react";
import { Dialog, DialogContent, DialogTitle } from "@mui/material";
import { useEnrollmentDetails } from "../../../hooks/useCourseEnrollmentQueries";
import { Spinner } from "../../../../../components/loading";
import DropEnrollmentDialog from "./DropEnrollmentDialog";
import {
  TypeBadge,
  dialogBackdropSx,
  dialogPaperSx,
  dialogTitleSx,
  formatDate,
  getApiError,
} from "./enrollmentUi";

type Props = {
  enrollmentId: string;
  /** Row status from the list ("enrolled", "dropped", ...). */
  status: string;
  /** False when the selected session is not ACTIVE. */
  canModify: boolean;
  onClose: () => void;
};

export default function EnrollmentDetailsModal({
  enrollmentId,
  status,
  canModify,
  onClose,
}: Props) {
  const [showDrop, setShowDrop] = useState(false);
  const { data, isLoading, isError, error } = useEnrollmentDetails(enrollmentId);
  const alreadyDropped = status.toLowerCase() === "dropped";

  const rows: Array<[string, string | number]> = data
    ? [
        ["Course", data.course.name],
        ["Course Code", data.course.code],
        ["Academic Session", data.academicSession.name],
        ["Semester", data.student.semester],
        ["Section", data.section.name],
        ["Attempt", data.attempt],
        ["Enrolled On", formatDate(data.enrollmentDate)],
      ]
    : [];

  return (
    <>
      <Dialog
        open
        disablePortal
        onClose={onClose}
        fullWidth
        maxWidth="sm"
        slotProps={{
          paper: { sx: dialogPaperSx },
          backdrop: { sx: dialogBackdropSx },
        }}
      >
        <DialogTitle
          sx={{
            ...dialogTitleSx,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          Enrollment Details
          {data && <TypeBadge type={data.enrollmentType} />}
        </DialogTitle>
        <DialogContent sx={{ pt: 2.5 }}>
          {isLoading && <Spinner padded caption="Loading enrollment…" />}
          {isError && (
            <div className="notice error" style={{ marginTop: 16 }}>
              {getApiError(error, "Unable to load enrollment details.")}
            </div>
          )}
          {data && (
            <>
              <div style={{ margin: "16px 0" }}>
                <div className="subj-title">{data.student.name}</div>
                <div className="subj-sub">{data.student.regNumber}</div>
              </div>

              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Field</th>
                      <th>Value</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map(([label, value]) => (
                      <tr key={label}>
                        <td>{label}</td>
                        <td>{value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="action-row" style={{ marginTop: 16 }}>
                <button
                  type="button"
                  className="btn danger"
                  style={{ flex: 1 }}
                  disabled={!canModify || alreadyDropped}
                  onClick={() => setShowDrop(true)}
                  title={
                    !canModify
                      ? "Enrollments can only be changed in an ACTIVE session"
                      : alreadyDropped
                        ? "Already dropped"
                        : undefined
                  }
                >
                  {alreadyDropped ? "Dropped" : "Drop Enrollment"}
                </button>
                <button type="button" className="btn secondary" onClick={onClose}>
                  Close
                </button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {showDrop && data && (
        <DropEnrollmentDialog
          enrollmentId={enrollmentId}
          studentName={data.student.name}
          courseLabel={`${data.course.code} - ${data.course.name}`}
          onClose={() => setShowDrop(false)}
          onDropped={() => {
            setShowDrop(false);
            onClose();
          }}
        />
      )}
    </>
  );
}