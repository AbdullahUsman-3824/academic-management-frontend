import { useState, type FormEvent } from "react";
import AddRounded from "@mui/icons-material/AddRounded";
import ConfirmationDialog from "../../../../components/modals/ConfirmationDialog";
import { ButtonLoader, TableSkeleton } from "../../../../components/loading";
import type { Announcement, AnnouncementAudience } from "../../../../api/announcements";
import { formatInstitutionDate } from "../../../../shared/institution/InstitutionSettingsProvider";
import {
  useAnnouncements,
  useDeleteAnnouncement,
  useSaveAnnouncement,
} from "../../../announcements/useAnnouncements";

const AUDIENCE_LABEL: Record<AnnouncementAudience, string> = {
  ALL: "Students and faculty",
  STUDENTS: "Students",
  FACULTY: "Faculty",
};
const AUDIENCES = Object.keys(AUDIENCE_LABEL) as AnnouncementAudience[];
const TITLE_MAX = 150;
const BODY_MAX = 5000;

function errorText(err: unknown): string {
  const e = err as {
    response?: { data?: { message?: string | string[] } };
    message?: string;
  };
  const message = e.response?.data?.message;
  return Array.isArray(message)
    ? message.join(", ")
    : message ?? e.message ?? "Something went wrong.";
}

function AnnouncementsPage() {
  const [audience, setAudience] = useState<AnnouncementAudience | "">("");
  const [page, setPage] = useState(1);
  // null = closed, "new" = publish, otherwise the announcement being edited.
  const [editing, setEditing] = useState<Announcement | "new" | null>(null);
  const [deleting, setDeleting] = useState<Announcement | null>(null);
  const [notice, setNotice] = useState<{ text: string; tone: "success" | "error" } | null>(null);

  const list = useAnnouncements({ page, limit: 20, audience: audience || undefined });
  const remove = useDeleteAnnouncement();
  const rows = list.data?.data ?? [];
  const meta = list.data?.meta;

  const handleDelete = () => {
    if (!deleting) return;
    remove.mutate(deleting.id, {
      onSuccess: () => {
        setNotice({ text: `"${deleting.title}" deleted.`, tone: "success" });
        // The last row of a page was removed: that page no longer exists.
        if (rows.length === 1 && page > 1) setPage(page - 1);
      },
      onError: (e) => setNotice({ text: errorText(e), tone: "error" }),
      onSettled: () => setDeleting(null),
    });
  };

  return (
    <>
      <div className="topbar">
        <div>
          <h1>Announcements</h1>
          <div className="today">
            Publish notices to students, faculty, or both. They appear in their portals at once.
          </div>
        </div>
        <button type="button" className="btn" onClick={() => setEditing("new")}>
          <AddRounded sx={{ fontSize: 18 }} />
          New announcement
        </button>
      </div>

      {notice && (
        <div className={`notice ${notice.tone}`} role={notice.tone === "error" ? "alert" : "status"}>
          {notice.text}
        </div>
      )}

      <div className="card">
        <div className="card-head card-head--toolbar">
          <label className="field-label">
            Audience
            <select
              className="select"
              value={audience}
              onChange={(e) => {
                setAudience(e.target.value as AnnouncementAudience | "");
                setPage(1);
              }}
            >
              <option value="">All</option>
              {AUDIENCES.map((a) => (
                <option key={a} value={a}>
                  {AUDIENCE_LABEL[a]}
                </option>
              ))}
            </select>
          </label>
          {meta && <span className="meta">{meta.total} published</span>}
        </div>

        {list.isLoading ? (
          <TableSkeleton
            label="Loading announcements"
            headers={["Announcement", "Audience", "Published", "Actions"]}
            rows={5}
          />
        ) : list.isError ? (
          <div className="card-body">
            <div className="notice error" role="alert">
              {errorText(list.error)}
            </div>
            <button type="button" className="btn secondary" onClick={() => void list.refetch()}>
              Try again
            </button>
          </div>
        ) : rows.length === 0 ? (
          <div className="card-body">
            {audience ? "No announcements for this audience." : "Nothing published yet."}
          </div>
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Announcement</th>
                  <th>Audience</th>
                  <th className="col-hide-sm">Published</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td style={{ overflowWrap: "anywhere" }}>
                      <div className="subj-title">{row.title}</div>
                      <div className="subj-sub">
                        {row.body.length > 120 ? `${row.body.slice(0, 120)}…` : row.body}
                      </div>
                    </td>
                    <td>
                      <span className="credit-pill">{AUDIENCE_LABEL[row.audience]}</span>
                    </td>
                    <td className="subj-sub col-hide-sm">
                      {formatInstitutionDate(row.createdAt)}
                      {row.createdBy && <div>by {row.createdBy.username}</div>}
                    </td>
                    <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                      <button
                        type="button"
                        className="btn secondary sm"
                        style={{ marginRight: 6 }}
                        aria-label={`Edit ${row.title}`}
                        onClick={() => setEditing(row)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn danger sm"
                        aria-label={`Delete ${row.title}`}
                        onClick={() => setDeleting(row)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {meta && meta.totalPages > 1 && (
          <div className="card-body" style={{ borderTop: "1px solid var(--line)" }}>
            <div className="pager-row">
              <button
                type="button"
                className="btn secondary"
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
              >
                Previous
              </button>
              <span className="meta">
                Page {meta.page} of {meta.totalPages}
              </span>
              <button
                type="button"
                className="btn secondary"
                disabled={page >= meta.totalPages}
                onClick={() => setPage(page + 1)}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {editing && (
        <AnnouncementDialog
          announcement={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={(text) => {
            setEditing(null);
            setNotice({ text, tone: "success" });
          }}
        />
      )}

      <ConfirmationDialog
        open={!!deleting}
        title="Delete announcement"
        message={`"${deleting?.title ?? ""}" will be removed from every portal. This cannot be undone.`}
        confirmLabel="Delete"
        loading={remove.isPending}
        onCancel={() => setDeleting(null)}
        onConfirm={handleDelete}
      />
    </>
  );
}

function AnnouncementDialog({
  announcement,
  onClose,
  onSaved,
}: {
  announcement: Announcement | null;
  onClose: () => void;
  onSaved: (text: string) => void;
}) {
  const save = useSaveAnnouncement();
  const [title, setTitle] = useState(announcement?.title ?? "");
  const [body, setBody] = useState(announcement?.body ?? "");
  const [audience, setAudience] = useState<AnnouncementAudience>(announcement?.audience ?? "ALL");

  const heading = announcement ? "Edit announcement" : "New announcement";
  const submitLabel = announcement ? "Save changes" : "Publish";

  const submit = (e: FormEvent) => {
    e.preventDefault();
    save.mutate(
      {
        id: announcement?.id,
        payload: { title: title.trim(), body: body.trim(), audience },
      },
      {
        onSuccess: () => onSaved(announcement ? "Announcement updated." : "Announcement published."),
      },
    );
  };

  return (
    <div className="modal-overlay">
      <form
        className="card"
        role="dialog"
        aria-modal="true"
        aria-label={heading}
        style={{ width: 560, maxWidth: "100%", maxHeight: "100%", overflowY: "auto" }}
        onSubmit={submit}
        onKeyDown={(e) => {
          if (e.key === "Escape" && !save.isPending) onClose();
        }}
      >
        <div className="card-head">
          <h2>{heading}</h2>
        </div>
        <div className="card-body">
          <div className="form-grid">
            <label className="field-label">
              Audience
              <select
                className="field-control"
                value={audience}
                onChange={(e) => setAudience(e.target.value as AnnouncementAudience)}
                disabled={save.isPending}
              >
                {AUDIENCES.map((a) => (
                  <option key={a} value={a}>
                    {AUDIENCE_LABEL[a]}
                  </option>
                ))}
              </select>
            </label>
            <label className="field-label">
              Title
              <input
                className="field-control"
                value={title}
                maxLength={TITLE_MAX}
                onChange={(e) => setTitle(e.target.value)}
                disabled={save.isPending}
                required
                autoFocus
              />
            </label>
            <label className="field-label">
              Message
              <textarea
                className="field-control"
                rows={8}
                value={body}
                maxLength={BODY_MAX}
                onChange={(e) => setBody(e.target.value)}
                disabled={save.isPending}
                style={{ resize: "vertical", fontFamily: "inherit" }}
                required
              />
            </label>
          </div>
          {save.isError && (
            <div className="notice error" role="alert" style={{ marginTop: 14, marginBottom: 0 }}>
              {errorText(save.error)}
            </div>
          )}
        </div>
        <div
          className="card-body"
          style={{
            borderTop: "1px solid var(--line)",
            display: "flex",
            justifyContent: "flex-end",
            gap: 8,
          }}
        >
          <button type="button" className="btn secondary" onClick={onClose} disabled={save.isPending}>
            Cancel
          </button>
          <button
            type="submit"
            className="btn"
            disabled={save.isPending || !title.trim() || !body.trim()}
          >
            {save.isPending ? <ButtonLoader label="Saving">{submitLabel}</ButtonLoader> : submitLabel}
          </button>
        </div>
      </form>
    </div>
  );
}

export default AnnouncementsPage;
