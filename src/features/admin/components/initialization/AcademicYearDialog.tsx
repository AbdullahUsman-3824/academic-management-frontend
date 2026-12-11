import { useEffect, useState } from "react";
import AddRounded from "@mui/icons-material/AddRounded";
import CalendarMonthOutlined from "@mui/icons-material/CalendarMonthOutlined";
import DeleteOutlineRounded from "@mui/icons-material/DeleteOutlineRounded";
import EventNoteOutlined from "@mui/icons-material/EventNoteOutlined";
import GroupsOutlined from "@mui/icons-material/GroupsOutlined";
import InfoOutlined from "@mui/icons-material/InfoOutlined";
import type {
  AcademicYearEntry,
  AcademicYearInput,
} from "../../types/initialization.types";
import { ButtonLoader } from "../../../../components/loading";
import { InitializationDialog } from "./DialogShell";

type SessionDraft = {
  name: string;
  startDate: string;
  endDate: string;
  status: string;
};

type YearDraft = {
  name: string;
  startDate: string;
  endDate: string;
  status: string;
  semester: string;
  batchStatus: string;
  sessions: SessionDraft[];
};

const emptySession = (): SessionDraft => ({
  name: "",
  startDate: "",
  endDate: "",
  status: "",
});

const emptyDraft = (): YearDraft => ({
  name: "",
  startDate: "",
  endDate: "",
  status: "",
  semester: "",
  batchStatus: "",
  sessions: [emptySession()],
});

const draftFrom = (year: AcademicYearEntry): YearDraft => ({
  name: year.name,
  startDate: year.startDate.slice(0, 10),
  endDate: year.endDate.slice(0, 10),
  status: year.status,
  semester: String(year.batch.currentSemester),
  batchStatus: year.batch.status,
  sessions: year.sessions.map((session) => ({
    name: session.name,
    startDate: session.startDate.slice(0, 10),
    endDate: session.endDate.slice(0, 10),
    status: session.status,
  })),
});

export function AcademicYearDialog({
  open,
  year,
  yearStatuses,
  sessionStatuses,
  batchStatuses,
  semesters,
  loading,
  error,
  onClose,
  onSubmit,
}: {
  open: boolean;
  year: AcademicYearEntry | null;
  yearStatuses: string[];
  sessionStatuses: string[];
  batchStatuses: string[];
  semesters: Array<{ id: string; number: number }>;
  loading: boolean;
  error: string | null;
  onClose: () => void;
  onSubmit: (input: AcademicYearInput) => void;
}) {
  const [draft, setDraft] = useState<YearDraft>(emptyDraft);
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setDraft(year ? draftFrom(year) : emptyDraft());
      setLocalError(null);
    }
  }, [open, year]);

  const setField = <K extends keyof YearDraft>(key: K, value: YearDraft[K]) =>
    setDraft((prev) => ({ ...prev, [key]: value }));

  const setSession = (index: number, patch: Partial<SessionDraft>) =>
    setDraft((prev) => ({
      ...prev,
      sessions: prev.sessions.map((session, position) =>
        position === index ? { ...session, ...patch } : session,
      ),
    }));

  const addSession = () =>
    setDraft((prev) => ({
      ...prev,
      sessions: [...prev.sessions, emptySession()],
    }));

  const removeSession = (index: number) =>
    setDraft((prev) => ({
      ...prev,
      sessions: prev.sessions.filter((_, position) => position !== index),
    }));

  const submit = () => {
    const sessions = draft.sessions.map((session) => ({
      name: session.name.trim(),
      startDate: session.startDate,
      endDate: session.endDate,
      status: session.status,
    }));
    const incomplete =
      !draft.name.trim() ||
      !draft.startDate ||
      !draft.endDate ||
      !draft.status ||
      !draft.semester ||
      !draft.batchStatus ||
      sessions.some(
        (session) =>
          !session.name ||
          !session.startDate ||
          !session.endDate ||
          !session.status,
      );
    if (incomplete) {
      setLocalError(
        "Complete all year, batch and session fields before saving.",
      );
      return;
    }
    setLocalError(null);
    onSubmit({
      name: draft.name.trim(),
      startDate: draft.startDate,
      endDate: draft.endDate,
      status: draft.status,
      batch: {
        currentSemester: Number(draft.semester),
        status: draft.batchStatus,
      },
      sessions,
    });
  };

  return (
    <InitializationDialog
      open={open}
      title={year ? `Edit ${year.name}` : "Add academic year"}
      onClose={onClose}
      wide
      actions={
        <>
          <button
            type="button"
            className="btn secondary"
            onClick={onClose}
            disabled={loading}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn"
            onClick={submit}
            disabled={loading}
          >
            {loading ? (
              <ButtonLoader label="Saving">Saving</ButtonLoader>
            ) : year ? (
              "Save changes"
            ) : (
              "Add year"
            )}
          </button>
        </>
      }
    >
      <div className="ay-dialog">
        <div className="ay-note">
          <InfoOutlined fontSize="small" aria-hidden />
          <p>
            The batch is created from the year name; program duration and
            section capacity come from System Settings.
          </p>
        </div>

        {(localError || error) && (
          <div className="notice error" role="alert">
            {localError ?? error}
          </div>
        )}

        <section className="ay-panel" aria-labelledby="ay-year-heading">
          <header className="ay-panel__head">
            <span className="ay-panel__icon" aria-hidden>
              <CalendarMonthOutlined fontSize="small" />
            </span>
            <div>
              <h3 id="ay-year-heading">Academic year</h3>
              <p>Name, duration and current status of the year.</p>
            </div>
          </header>
          <div className="ay-grid ay-grid--year">
            <label className="field-label ay-span-full">
              <span>
                Year name <em className="ay-req">*</em>
              </span>
              <input
                className="field-control"
                type="text"
                placeholder="e.g. 2026–2027"
                value={draft.name}
                onChange={(event) => setField("name", event.target.value)}
              />
            </label>
            <label className="field-label">
              <span>
                Start date <em className="ay-req">*</em>
              </span>
              <input
                className="field-control"
                type="date"
                value={draft.startDate}
                onChange={(event) => setField("startDate", event.target.value)}
              />
            </label>
            <label className="field-label">
              <span>
                End date <em className="ay-req">*</em>
              </span>
              <input
                className="field-control"
                type="date"
                value={draft.endDate}
                onChange={(event) => setField("endDate", event.target.value)}
              />
            </label>
            <label className="field-label">
              <span>
                Year status <em className="ay-req">*</em>
              </span>
              <select
                className="field-control"
                value={draft.status}
                onChange={(event) => setField("status", event.target.value)}
              >
                <option value="">Select status</option>
                {yearStatuses.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </section>

        <section className="ay-panel" aria-labelledby="ay-batch-heading">
          <header className="ay-panel__head">
            <span className="ay-panel__icon" aria-hidden>
              <GroupsOutlined fontSize="small" />
            </span>
            <div>
              <h3 id="ay-batch-heading">Batch of this year</h3>
              <p>Where the incoming batch currently stands.</p>
            </div>
          </header>
          <div className="ay-grid">
            <label className="field-label">
              <span>
                Current semester <em className="ay-req">*</em>
              </span>
              <select
                className="field-control"
                value={draft.semester}
                onChange={(event) => setField("semester", event.target.value)}
              >
                <option value="">Select semester</option>
                {semesters.map((semester) => (
                  <option key={semester.id} value={String(semester.number)}>
                    Semester {semester.number}
                  </option>
                ))}
              </select>
            </label>
            <label className="field-label">
              <span>
                Batch status <em className="ay-req">*</em>
              </span>
              <select
                className="field-control"
                value={draft.batchStatus}
                onChange={(event) =>
                  setField("batchStatus", event.target.value)
                }
              >
                <option value="">Select status</option>
                {batchStatuses.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </section>

        <section className="ay-panel" aria-labelledby="ay-sessions-heading">
          <header className="ay-panel__head">
            <span className="ay-panel__icon" aria-hidden>
              <EventNoteOutlined fontSize="small" />
            </span>
            <div>
              <h3 id="ay-sessions-heading">
                Sessions <em className="ay-req">*</em>
              </h3>
              <p>At least one session is required.</p>
            </div>
            <span className="ay-count">
              {draft.sessions.length}{" "}
              {draft.sessions.length === 1 ? "session" : "sessions"}
            </span>
          </header>

          <div className="ay-sessions">
            <div className="ay-session ay-session--header" aria-hidden>
              <span />
              <span>Name</span>
              <span>Start date</span>
              <span>End date</span>
              <span>Status</span>
              <span />
            </div>
            {draft.sessions.map((session, index) => {
              const onlyOne = draft.sessions.length === 1;
              return (
                <div className="ay-session" key={index}>
                  <span className="ay-session__index">{index + 1}</span>
                  <input
                    className="field-control ay-session__name"
                    type="text"
                    aria-label={`Session ${index + 1} name`}
                    placeholder="e.g. Spring 2026"
                    value={session.name}
                    onChange={(event) =>
                      setSession(index, { name: event.target.value })
                    }
                  />
                  <input
                    className="field-control"
                    type="date"
                    aria-label={`Session ${index + 1} start date`}
                    value={session.startDate}
                    onChange={(event) =>
                      setSession(index, { startDate: event.target.value })
                    }
                  />
                  <input
                    className="field-control"
                    type="date"
                    aria-label={`Session ${index + 1} end date`}
                    value={session.endDate}
                    onChange={(event) =>
                      setSession(index, { endDate: event.target.value })
                    }
                  />
                  <select
                    className="field-control"
                    aria-label={`Session ${index + 1} status`}
                    value={session.status}
                    onChange={(event) =>
                      setSession(index, { status: event.target.value })
                    }
                  >
                    <option value="">Status</option>
                    {sessionStatuses.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="ay-icon-btn"
                    onClick={() => removeSession(index)}
                    disabled={loading || onlyOne}
                    aria-label={`Remove session ${index + 1}`}
                    title={
                      onlyOne
                        ? "Each academic year needs at least one session."
                        : "Remove session"
                    }
                  >
                    <DeleteOutlineRounded fontSize="small" />
                  </button>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            className="ay-add"
            onClick={addSession}
            disabled={loading}
          >
            <AddRounded fontSize="small" aria-hidden />
            Add session
          </button>
        </section>
      </div>
    </InitializationDialog>
  );
}
