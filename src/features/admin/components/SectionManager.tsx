import { useState } from "react";
import AddRounded from "@mui/icons-material/AddRounded";
import { extractErrorMessage } from "../helpers/student.helpers";
import ConfirmationDialog from "../../../components/modals/ConfirmationDialog";
import { ButtonLoader } from "../../../components/loading";
import {
  useSections,
  useCreateSection,
  useUpdateSection,
  useDeleteSection,
  useDeactivateSection,
  useReactivateSection,
} from "../hooks/useAcademicQueries";
import type { SectionItem } from "../types/academics.types";

type PendingAction = {
  type: "delete" | "deactivate";
  section: SectionItem;
};

export function SectionManager({ batchId }: { batchId: string }) {
  const { data, isLoading } = useSections(batchId);
  const sections = data ?? [];

  const createMutation = useCreateSection();
  const updateMutation = useUpdateSection();
  const deleteMutation = useDeleteSection();
  const deactivateMutation = useDeactivateSection();
  const reactivateMutation = useReactivateSection();

  const [newName, setNewName] = useState("");
  const [copyFrom, setCopyFrom] = useState("");
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(
    null,
  );

  const isActive = (section: SectionItem) => section.isActive !== false;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    createMutation.mutate(
      {
        batchId,
        dto: {
          name: newName.trim() || undefined,
          ...(copyFrom ? { copyAllocationsFromSectionId: copyFrom } : {}),
        },
      },
      {
        onSuccess: (created) => {
          setNewName("");
          setCopyFrom("");
          setNotice(
            `Section ${created?.name ?? ""} created${
              copyFrom
                ? " with course allocations copied from the selected section."
                : "."
            }`,
          );
        },
        onError: (err) =>
          setError(extractErrorMessage(err, "Failed to create section.")),
      },
    );
  };

  const startRename = (id: string, current: string) => {
    setRenamingId(id);
    setRenameValue(current);
  };

  const submitRename = (id: string) => {
    if (!renameValue.trim()) return;
    setError(null);
    setNotice(null);
    updateMutation.mutate(
      { batchId, sectionId: id, dto: { name: renameValue.trim() } },
      {
        onSuccess: () => setRenamingId(null),
        onError: (err) =>
          setError(extractErrorMessage(err, "Failed to rename section.")),
      },
    );
  };

  const confirmPendingAction = () => {
    if (!pendingAction) return;
    const { type, section } = pendingAction;
    setError(null);
    setNotice(null);

    if (type === "delete") {
      deleteMutation.mutate(
        { batchId, sectionId: section.id },
        {
          onSuccess: () => setPendingAction(null),
          onError: (err) => {
            setPendingAction(null);
            setError(extractErrorMessage(err, "Failed to delete section."));
          },
        },
      );
      return;
    }

    deactivateMutation.mutate(
      { batchId, sectionId: section.id },
      {
        onSuccess: () => {
          setPendingAction(null);
          setNotice(`Section ${section.name} deactivated.`);
        },
        onError: (err) => {
          setPendingAction(null);
          setError(extractErrorMessage(err, "Failed to deactivate section."));
        },
      },
    );
  };

  const handleReactivate = (section: SectionItem) => {
    setError(null);
    setNotice(null);
    reactivateMutation.mutate(
      { batchId, sectionId: section.id },
      {
        onSuccess: () => setNotice(`Section ${section.name} reactivated.`),
        onError: (err) =>
          setError(extractErrorMessage(err, "Failed to reactivate section.")),
      },
    );
  };

  const busy =
    deleteMutation.isPending ||
    deactivateMutation.isPending ||
    reactivateMutation.isPending;

  return (
    <div style={{ padding: "16px 20px" }}>
      <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 10 }}>
        Sections in this batch
      </div>

      {error && (
        <p style={{ color: "crimson", fontSize: 12.5, marginBottom: 10 }}>
          {error}
        </p>
      )}
      {notice && (
        <p style={{ color: "var(--green-900)", fontSize: 12.5, marginBottom: 10 }}>
          {notice}
        </p>
      )}

      {isLoading ? (
        <p style={{ color: "var(--ink-faint)", fontSize: 13 }}>Loading sections…</p>
      ) : (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 14 }}>
          {sections.length === 0 && (
            <p style={{ color: "var(--ink-faint)", fontSize: 13 }}>
              No sections yet — the first student registered into this batch will
              auto-create section "A".
            </p>
          )}
          {sections.map((s) => (
            <div
              key={s.id}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                border: "1px solid var(--line)",
                borderRadius: 6,
                padding: "4px 8px",
                background: "#fff",
                opacity: isActive(s) ? 1 : 0.65,
              }}
            >
              {renamingId === s.id ? (
                <>
                  <input
                    autoFocus
                    value={renameValue}
                    onChange={(e) => setRenameValue(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") submitRename(s.id);
                      if (e.key === "Escape") setRenamingId(null);
                    }}
                    style={{
                      width: 60,
                      padding: "2px 6px",
                      border: "1px solid var(--line)",
                      borderRadius: 4,
                      fontSize: 12.5,
                    }}
                  />
                  <button
                    type="button"
                    className="btn"
                    style={{ padding: "2px 8px", fontSize: 11 }}
                    onClick={() => submitRename(s.id)}
                    disabled={updateMutation.isPending}
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    className="btn secondary"
                    style={{ padding: "2px 8px", fontSize: 11 }}
                    onClick={() => setRenamingId(null)}
                  >
                    ✕
                  </button>
                </>
              ) : (
                <>
                  <span style={{ fontWeight: 600, fontSize: 13 }}>{s.name}</span>
                  <span className={`status ${isActive(s) ? "active" : "inactive"}`}>
                    {isActive(s) ? "ACTIVE" : "INACTIVE"}
                  </span>
                  <button
                    type="button"
                    className="btn secondary"
                    style={{ padding: "2px 8px", fontSize: 11 }}
                    onClick={() => startRename(s.id, s.name)}
                  >
                    Rename
                  </button>
                  {isActive(s) ? (
                    <button
                      type="button"
                      className="btn secondary"
                      style={{ padding: "2px 8px", fontSize: 11 }}
                      disabled={busy || sections.length <= 1}
                      title={
                        sections.length <= 1
                          ? "At least one active section must remain"
                          : "Keeps history, but stops new students/allocations"
                      }
                      onClick={() =>
                        setPendingAction({ type: "deactivate", section: s })
                      }
                    >
                      Deactivate
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn secondary"
                      style={{ padding: "2px 8px", fontSize: 11 }}
                      disabled={busy}
                      onClick={() => handleReactivate(s)}
                    >
                      Reactivate
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn secondary"
                    style={{ padding: "2px 8px", fontSize: 11, color: "crimson" }}
                    disabled={busy || sections.length <= 1}
                    title={
                      sections.length <= 1
                        ? "Can't delete the only section in a batch"
                        : "Fails if the section has any records/allocations/assessments/marks/results"
                    }
                    onClick={() =>
                      setPendingAction({ type: "delete", section: s })
                    }
                  >
                    Delete
                  </button>
                </>
              )}
            </div>
          ))}
        </div>
      )}

      <form onSubmit={handleCreate} style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
        <input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="Name (optional — leave blank for auto A/B/C…)"
          maxLength={10}
          style={{
            padding: "6px 10px",
            borderRadius: 5,
            border: "1px solid var(--line)",
            fontSize: 13,
            width: 280,
          }}
        />
        <select
          value={copyFrom}
          onChange={(e) => setCopyFrom(e.target.value)}
          style={{
            padding: "6px 10px",
            borderRadius: 5,
            border: "1px solid var(--line)",
            fontSize: 13,
            minWidth: 220,
          }}
        >
          <option value="">Start empty (no allocations)</option>
          {sections
            .filter((s) => isActive(s))
            .map((s) => (
              <option key={s.id} value={s.id}>
                Copy allocations from {s.name}
              </option>
            ))}
        </select>
        <button type="submit" className="btn" disabled={createMutation.isPending}>
          {createMutation.isPending ? (
            <ButtonLoader label="Adding section">Adding…</ButtonLoader>
          ) : (
            <>
              <AddRounded sx={{ fontSize: 18 }} />
              Add Section
            </>
          )}
        </button>
      </form>
      <p style={{ fontSize: 11.5, color: "var(--ink-faint)", marginTop: 6 }}>
        Copying duplicates course allocations (course + faculty) into the new
        section only — no students, assessments, marks or results are copied.
        Everything is validated against the active session and faculty workload.
      </p>

      <ConfirmationDialog
        open={pendingAction !== null}
        title={
          pendingAction?.type === "delete"
            ? `Delete section ${pendingAction?.section.name}?`
            : `Deactivate section ${pendingAction?.section.name}?`
        }
        message={
          pendingAction?.type === "delete"
            ? "Deletion only succeeds when the section has no academic records, allocations, enrollments, assessments, marks, results or transfer history. Deactivate it instead to preserve history."
            : "The section will stop accepting new students, allocations and enrollments. Existing records, marks, results and transfer history stay intact and visible."
        }
        confirmLabel={pendingAction?.type === "delete" ? "Delete" : "Deactivate"}
        onConfirm={confirmPendingAction}
        onCancel={() => setPendingAction(null)}
      />
    </div>
  );
}
