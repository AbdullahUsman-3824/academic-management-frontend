import { useMemo, useState } from "react";
import { BackButton } from "../../BackButton";
import {
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
} from "@mui/material";
import {
  useAllocationStudents,
  useCreateCourseEnrollment,
  useStudentOptions,
} from "../../../hooks/useCourseEnrollmentQueries";
import type {
  CreatableEnrollmentType,
  StudentOption,
} from "../../../../../api/courseEnrollments";
import { ButtonLoader, Spinner } from "../../../../../components/loading";
import SearchBar from "./SearchBar";
import {
  dialogBackdropSx,
  dialogPaperSx,
  dialogTitleSx,
  getApiError,
  selectStyle,
} from "./enrollmentUi";

const MAX_RESULTS = 8;

type Props = {
  allocationId: string;
  onBack: () => void;
  /** Called after a successful enrollment. */
  onEnrolled: () => void;
};

export default function AddStudentPanel({
  allocationId,
  onBack,
  onEnrolled,
}: Props) {
  const [query, setQuery] = useState("");
  const [student, setStudent] = useState<StudentOption | null>(null);
  const [type, setType] = useState<CreatableEnrollmentType>("EXTRA");
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // limit=1: we only need the allocation context (course, faculty, ...).
  const context = useAllocationStudents(allocationId, { page: 1, limit: 1 });
  const options = useStudentOptions();
  const create = useCreateCourseEnrollment();

  const matches = useMemo(() => {
    const q = query.toLowerCase();
    if (!q) return [];
    return (options.data ?? [])
      .filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.regNumber.toLowerCase().includes(q),
      )
      .slice(0, MAX_RESULTS);
  }, [options.data, query]);

  const allocation = context.data?.allocation;

  const enroll = async () => {
    if (!student) return;
    setError(null);
    try {
      await create.mutateAsync({
        studentId: student.id,
        allocationId,
        enrollmentType: type,
      });
      setConfirming(false);
      onEnrolled();
    } catch (e) {
      setConfirming(false);
      setError(getApiError(e, "Unable to enroll the student."));
    }
  };

  return (
    <>
      <div className="card-head">
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <BackButton onClick={onBack} />
          <h2>Add Student</h2>
        </div>
      </div>

      <div className="card-body">
        {/* 1–2. Search and select */}
        <label className="field-label" style={{ marginBottom: 8 }}>
          Student
        </label>
        {student ? (
          <div
            className="action-row"
            style={{
              border: "1px solid var(--line)",
              borderRadius: 6,
              padding: "8px 12px",
              justifyContent: "space-between",
            }}
          >
            <div>
              <div className="subj-title">{student.name}</div>
              <div className="subj-sub">{student.regNumber}</div>
            </div>
            <button
              type="button"
              className="btn secondary"
              onClick={() => {
                setStudent(null);
                setQuery("");
              }}
            >
              Change
            </button>
          </div>
        ) : (
          <>
            <SearchBar
              ariaLabel="Search students"
              placeholder="Search student by name or registration number…"
              onSearch={setQuery}
            />
            {options.isLoading && <Spinner size={20} label="Loading students" />}
            {options.isError && (
              <div className="notice error" style={{ marginTop: 8 }}>
                {getApiError(options.error, "Unable to load students.")}
              </div>
            )}
            {query && !options.isLoading && matches.length === 0 && (
              <p className="empty-note" style={{ marginTop: 8 }}>
                No students found.
              </p>
            )}
            {matches.length > 0 && (
              <ul
                style={{
                  listStyle: "none",
                  margin: "8px 0 0",
                  padding: 0,
                  border: "1px solid var(--line)",
                  borderRadius: 6,
                }}
              >
                {matches.map((s) => (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => setStudent(s)}
                      style={{
                        width: "100%",
                        textAlign: "left",
                        padding: "8px 12px",
                        background: "transparent",
                        border: "none",
                        borderBottom: "1px solid var(--line)",
                        cursor: "pointer",
                        font: "inherit",
                        color: "var(--ink)",
                      }}
                    >
                      <strong>{s.name}</strong>{" "}
                      <span className="subj-sub">· {s.regNumber}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}

        {/* 3. Enrollment context summary */}
        {student && (
          <>
            <h3 style={{ margin: "20px 0 8px", fontSize: 14 }}>
              Enrollment summary
            </h3>
            {context.isLoading && <Spinner size={20} label="Loading context" />}
            {allocation && (
              <div className="profile-fields">
                {[
                  [
                    "Course",
                    `${allocation.course.code} - ${allocation.course.name}`,
                  ],
                  ["Batch", allocation.section.batch.name],
                  ["Section", allocation.section.name],
                  ["Faculty", allocation.faculty.name],
                  ["Session", allocation.academicSession.name],
                  ["Semester", String(allocation.semester.number)],
                ].map(([label, value]) => (
                  <div className="profile-field" key={label}>
                    <div className="profile-field__label">{label}</div>
                    <div className="profile-field__value">{value}</div>
                  </div>
                ))}
              </div>
            )}

            {/* 4. Enrollment type */}
            <label
              className="field-label"
              style={{ marginTop: 16, maxWidth: 220 }}
            >
              Enrollment type
              <select
                value={type}
                onChange={(e) =>
                  setType(e.target.value as CreatableEnrollmentType)
                }
                style={selectStyle}
              >
                <option value="EXTRA">Extra</option>
                <option value="REAPPEAR">Reappear</option>
              </select>
            </label>
            {type === "REAPPEAR" && (
              <p className="meta" style={{ marginTop: 6 }}>
                A reappear enrollment requires at least one previous enrollment
                in this course.
              </p>
            )}

            {error && (
              <div className="notice error" style={{ marginTop: 12 }}>
                {error}
              </div>
            )}

            {/* 5. Enroll */}
            <div className="action-row" style={{ marginTop: 16 }}>
              <button
                type="button"
                className="btn"
                disabled={!allocation}
                onClick={() => setConfirming(true)}
              >
                Enroll Student
              </button>
            </div>
          </>
        )}
      </div>

      {confirming && student && allocation && (
        <Dialog
          open
          disablePortal
          onClose={() => !create.isPending && setConfirming(false)}
          fullWidth
          maxWidth="xs"
          slotProps={{
            paper: { sx: dialogPaperSx },
            backdrop: { sx: dialogBackdropSx },
          }}
        >
          <DialogTitle sx={dialogTitleSx}>Confirm enrollment</DialogTitle>
          <DialogContent sx={{ pt: 2.5 }}>
            <p style={{ margin: "16px 0 0", color: "var(--ink-soft)" }}>
              Enroll <strong>{student.name}</strong> ({student.regNumber}) in{" "}
              <strong>
                {allocation.course.code} - {allocation.course.name}
              </strong>
              , Section {allocation.section.name}, as{" "}
              <strong>{type === "EXTRA" ? "Extra" : "Reappear"}</strong>?
            </p>
          </DialogContent>
          <DialogActions sx={{ px: 2.5, pb: 2 }}>
            <button
              type="button"
              className="btn secondary"
              onClick={() => setConfirming(false)}
              disabled={create.isPending}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn"
              onClick={enroll}
              disabled={create.isPending}
            >
              {create.isPending ? (
                <ButtonLoader label="Enrolling student">Enrolling…</ButtonLoader>
              ) : (
                "Enroll Student"
              )}
            </button>
          </DialogActions>
        </Dialog>
      )}
    </>
  );
}
