import { Fragment, useState } from "react";
import type {
  AcademicYearEntry,
  AcademicYearInput,
  InitializationSchema,
} from "../../types/initialization.types";
import { extractErrorMessage } from "../../helpers/student.helpers";
import ConfirmationDialog from "../../../../components/modals/ConfirmationDialog";
import {
  useAddAcademicYear,
  useDeleteAcademicYear,
  useUpdateAcademicYear,
} from "../../hooks/useInitializationQueries";
import { AcademicYearDialog } from "./AcademicYearDialog";

const errorText = (error: unknown, fallback: string) => {
  const message = extractErrorMessage(error, fallback);
  return Array.isArray(message) ? message.join(" ") : message;
};

const prettyDate = (value: string) => {
  const date = new Date(`${value.slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString(undefined, {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
};

const statusClass = (status: string) => {
  switch (status) {
    case "ACTIVE":
      return "is-active";
    case "UPCOMING":
      return "is-upcoming";
    case "COMPLETED":
      return "is-completed";
    default:
      return "is-inactive";
  }
};

export function AcademicStructureCard({
  years,
  schema,
  disabled,
}: {
  years: AcademicYearEntry[];
  schema: InitializationSchema;
  disabled: boolean;
}) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<AcademicYearEntry | null>(null);
  const [deleting, setDeleting] = useState<AcademicYearEntry | null>(null);
  const [error, setError] = useState<string | null>(null);

  const add = useAddAcademicYear();
  const update = useUpdateAcademicYear();
  const remove = useDeleteAcademicYear();
  const busy = add.isPending || update.isPending || remove.isPending;

  const sessionCount = years.reduce((total, year) => total + year.sessions.length, 0);

  const openAdd = () => {
    setError(null);
    setEditing(null);
    setDialogOpen(true);
  };

  const openEdit = (year: AcademicYearEntry) => {
    setError(null);
    setEditing(year);
    setDialogOpen(true);
  };

  const handleSubmit = (input: AcademicYearInput) => {
    setError(null);
    const onSuccess = () => setDialogOpen(false);
    const onError = (err: unknown) =>
      setError(errorText(err, "Failed to save the academic year."));
    if (editing) {
      update.mutate({ id: editing.id, input }, { onSuccess, onError });
    } else {
      add.mutate(input, { onSuccess, onError });
    }
  };

  const handleDelete = () => {
    if (!deleting) return;
    setError(null);
    remove.mutate(deleting.id, {
      onSuccess: () => setDeleting(null),
      onError: (err) => {
        setDeleting(null);
        setError(errorText(err, "Failed to delete the academic year."));
      },
    });
  };

  return (
    <section className="init-card init-card--wide">
      <div className="init-card__head">
        <div>
          <div className="init-card__title">
            Academic Structure
            <span className="init-required">Required</span>
          </div>
          <div className="init-card__meta">
            {years.length} year{years.length === 1 ? "" : "s"} · {sessionCount} session
            {sessionCount === 1 ? "" : "s"} staged
          </div>
        </div>
        <button
          type="button"
          className="btn secondary small"
          onClick={openAdd}
          disabled={disabled || busy}
        >
          Add academic year
        </button>
      </div>

      <p className="init-card__purpose">
        Each academic year carries its sessions and the batch for that year. The batch name,
        start and end dates, program duration and section capacity are derived automatically;
        only its current semester and status are set here.
      </p>

      {error && <div className="notice error">{error}</div>}

      {disabled && (
        <div className="init-card__locked">
          Academic structure editing is locked while initialization is running or after it
          has completed.
        </div>
      )}

      {years.length === 0 ? (
        <div className="notice info">
          No academic years yet. Add the institution's first academic year to begin.
        </div>
      ) : (
        <div className="table-scroll">
          <table className="init-academic-table">
            <thead>
              <tr>
                <th>Academic year / session</th>
                <th>Start</th>
                <th>End</th>
                <th>Status</th>
                <th>Batch</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {years.map((year) => (
                <Fragment key={year.id}>
                  <tr className="init-year-row">
                    <td>
                      <span className="subj-title">{year.name}</span>
                      <span className="init-row-tag">Year</span>
                      <div className="init-row-sub">
                        {year.sessions.length} session{year.sessions.length === 1 ? "" : "s"}
                      </div>
                    </td>
                    <td>{prettyDate(year.startDate)}</td>
                    <td>{prettyDate(year.endDate)}</td>
                    <td>
                      <span className={`init-status ${statusClass(year.status)}`}>
                        {year.status}
                      </span>
                    </td>
                    <td>
                      Semester {year.batch.currentSemester}
                      <span className={`init-status ${statusClass(year.batch.status)}`}>
                        {year.batch.status}
                      </span>
                    </td>
                    <td>
                      <div className="init-row-actions">
                        <button
                          type="button"
                          className="btn secondary small"
                          onClick={() => openEdit(year)}
                          disabled={disabled || busy}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn secondary small"
                          onClick={() => setDeleting(year)}
                          disabled={disabled || busy}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                  {year.sessions.map((session) => (
                    <tr className="init-session-row" key={session.id}>
                      <td>
                        <span className="init-session-name">{session.name}</span>
                        <span className="init-row-tag">Session</span>
                      </td>
                      <td>{prettyDate(session.startDate)}</td>
                      <td>{prettyDate(session.endDate)}</td>
                      <td>
                        <span className={`init-status ${statusClass(session.status)}`}>
                          {session.status}
                        </span>
                      </td>
                      <td className="init-muted">—</td>
                      <td />
                    </tr>
                  ))}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <AcademicYearDialog
        open={dialogOpen}
        year={editing}
        yearStatuses={schema.academic.yearStatuses}
        sessionStatuses={schema.academic.sessionStatuses}
        batchStatuses={schema.academic.batchStatuses}
        semesters={schema.academic.semesters}
        loading={add.isPending || update.isPending}
        error={error}
        onClose={() => setDialogOpen(false)}
        onSubmit={handleSubmit}
      />

      <ConfirmationDialog
        open={deleting !== null}
        title={`Remove ${deleting?.name ?? "academic year"}?`}
        message={`This removes the year and its ${
          deleting?.sessions.length ?? 0
        } session(s) from the staged data. Nothing has been written to the system.`}
        confirmLabel="Remove year"
        loading={remove.isPending}
        onCancel={() => setDeleting(null)}
        onConfirm={handleDelete}
      />
    </section>
  );
}
