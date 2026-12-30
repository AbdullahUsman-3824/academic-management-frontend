import { formatInstitutionCurrency, formatInstitutionDate, useInstitutionSettings } from "../../../shared/institution/InstitutionSettingsProvider";
import { useState } from "react";
import { Alert, Snackbar, type AlertColor } from "@mui/material";
import { ButtonLoader, TableSkeleton } from "../../../components/loading";
import ConfirmationDialog from "../../../components/modals/ConfirmationDialog";
import { useAuth } from "../../../hooks/useAuth";
import { useIsAdmin } from "../../../hooks/useIsAdmin";
import { errorText } from "../errorText";
import {
  useActivateFeeStructure,
  useBatchOptions,
  useFeeStructures,
  useUpsertFeeStructure,
} from "../hooks/useFinanceQueries";
import type {
  FeeComponentType,
  FeePlanStatus,
  FeeStructure,
} from "../../../api/finance";

/** Maps plan status onto the shared `.status` badge colours. */
const STATUS_CLASS: Record<FeePlanStatus, string> = {
  DRAFT: "pending",
  ACTIVE: "active",
  ARCHIVED: "closed",
};

const StatusBadge = ({ status }: { status: FeePlanStatus }) => (
  <span className={`status ${STATUS_CLASS[status]}`}>{status}</span>
);

const money = (v: string | number | null | undefined) => formatInstitutionCurrency(v);

const paisa = (v: string) => Math.round(Number(v || 0) * 100);

const dateLabel = (iso: string | null) => formatInstitutionDate(iso);

interface ComponentDraft {
  code: string;
  name: string;
  type: FeeComponentType;
  amount: string;
}

interface Draft {
  name: string;
  components: ComponentDraft[];
  graceDays: string;
  dailyFineAmount: string;
  fineCap: string;
  installmentCount: string;
}

const emptyComponent = (): ComponentDraft => ({
  code: "",
  name: "",
  type: "RECURRING",
  amount: "",
});

const draftFromStructure = (s: FeeStructure): Draft => ({
  name: s.name ?? "",
  components: s.components.length
    ? s.components.map((c) => ({
        code: c.code,
        name: c.name,
        type: c.type,
        amount: String(Number(c.amount)),
      }))
    : [emptyComponent()],
  graceDays: String(s.graceDays),
  dailyFineAmount: String(Number(s.dailyFineAmount)),
  fineCap: s.fineCap ? String(Number(s.fineCap)) : "",
  installmentCount: String(s.installmentCount),
});

const emptyDraft = (): Draft => ({
  name: "",
  components: [emptyComponent()],
  graceDays: "0",
  dailyFineAmount: "0",
  fineCap: "",
  installmentCount: "1",
});

/** Returns a problem message for a component row, or null when it is usable. */
const componentProblem = (
  row: ComponentDraft,
  rows: ComponentDraft[],
): string | null => {
  if (!row.name.trim()) return null; // blank rows are ignored
  if (paisa(row.amount) <= 0) return "Enter an amount greater than 0.";
  const code = row.code.trim().toLowerCase();
  if (
    code &&
    rows.some(
      (other) =>
        other !== row &&
        other.name.trim() &&
        other.code.trim().toLowerCase() === code,
    )
  ) {
    return "Component codes must be unique.";
  }
  return null;
};

interface FeePlansPageProps {
  /** Rendered inside the Finance Management card (no page header / outer card). */
  embedded?: boolean;
}

export default function FeePlansPage({ embedded = false }: FeePlansPageProps) {
  const institution = useInstitutionSettings();
  const structures = useFeeStructures();
  const batches = useBatchOptions();
  const upsert = useUpsertFeeStructure();
  const activate = useActivateFeeStructure();
  const { user } = useAuth();
  const isAdmin = useIsAdmin();
  const [approveTarget, setApproveTarget] = useState<FeeStructure | null>(null);

  const [selectedBatchId, setSelectedBatchId] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [createOpen, setCreateOpen] = useState(false);
  const [createBatchId, setCreateBatchId] = useState("");
  const [snack, setSnack] = useState<{
    msg: string;
    severity: AlertColor;
  } | null>(null);

  const plans = structures.data ?? [];
  const planByBatch = new Map(plans.map((p) => [p.batchId, p]));
  const unconfiguredBatches = (batches.data ?? []).filter(
    (b) => !planByBatch.has(b.id),
  );
  const selected = selectedBatchId
    ? planByBatch.get(selectedBatchId) ?? null
    : null;
  const selectedBatchName =
    selected?.batch?.name ??
    (batches.data ?? []).find((b) => b.id === selectedBatchId)?.name ??
    "New fee plan";

  const setField = (key: keyof Draft, value: string) =>
    setDraft((d) => ({ ...d, [key]: value }));

  const patchComponent = (index: number, patch: Partial<ComponentDraft>) =>
    setDraft((d) => ({
      ...d,
      components: d.components.map((c, i) =>
        i === index ? { ...c, ...patch } : c,
      ),
    }));

  const addComponent = () =>
    setDraft((d) => ({ ...d, components: [...d.components, emptyComponent()] }));

  const removeComponent = (index: number) =>
    setDraft((d) => ({
      ...d,
      components: d.components.filter((_, i) => i !== index),
    }));

  const recurringPaisa = draft.components
    .filter((c) => c.name.trim() && c.type === "RECURRING")
    .reduce((sum, c) => sum + paisa(c.amount), 0);
  const oneTimePaisa = draft.components
    .filter((c) => c.name.trim() && c.type === "ONE_TIME")
    .reduce((sum, c) => sum + paisa(c.amount), 0);
  const namedCount = draft.components.filter((c) => c.name.trim()).length;
  const hasProblem = draft.components.some(
    (c) => componentProblem(c, draft.components) !== null,
  );
  const canSave = namedCount > 0 && !hasProblem && !upsert.isPending;

  const startEdit = () => {
    if (!selected) return;
    setDraft(draftFromStructure(selected));
    setEditing(true);
  };

  const cancelEdit = () => {
    setEditing(false);
    setDraft(selected ? draftFromStructure(selected) : emptyDraft());
    if (!selected) setSelectedBatchId(null);
  };

  const save = async () => {
    if (!selectedBatchId) return;
    try {
      await upsert.mutateAsync({
        batchId: selectedBatchId,
        payload: {
          name: draft.name.trim() || undefined,
          components: draft.components
            .filter((c) => c.name.trim() && paisa(c.amount) > 0)
            .map((c) => ({
              code: c.code.trim() || undefined,
              name: c.name.trim(),
              type: c.type,
              amount: Number(c.amount),
            })),
          graceDays: Number(draft.graceDays || 0),
          dailyFineAmount: Number(draft.dailyFineAmount || 0),
          fineCap: draft.fineCap ? Number(draft.fineCap) : undefined,
          installmentCount: Number(draft.installmentCount || 1),
        },
      });
      setEditing(false);
      setSnack({
        msg: isAdmin
          ? "Fee structure saved. It is now in force."
          : "Draft saved. It takes effect once another person approves it.",
        severity: "success",
      });
    } catch (e) {
      setSnack({
        msg: errorText(e, "Could not save structure"),
        severity: "error",
      });
    }
  };

  const approve = async (plan: FeeStructure) => {
    try {
      await activate.mutateAsync({ id: plan.id, updatedAt: plan.updatedAt ?? "" });
      setSnack({ msg: "Fee structure approved and in force.", severity: "success" });
    } catch (e) {
      setSnack({ msg: errorText(e, "Could not approve the structure"), severity: "error" });
    } finally {
      setApproveTarget(null);
    }
  };

  const startCreate = () => {
    setCreateBatchId(unconfiguredBatches[0]?.id ?? "");
    setCreateOpen(true);
  };

  const confirmCreate = () => {
    if (!createBatchId) return;
    setCreateOpen(false);
    setSelectedBatchId(createBatchId);
    setDraft(emptyDraft());
    setEditing(true);
  };

  const toList = () => {
    setEditing(false);
    setSelectedBatchId(null);
  };

  const renderComponentEditor = () => (
    <div style={{ display: "grid", gap: 12 }}>
      {draft.components.map((row, index) => {
        const problem = componentProblem(row, draft.components);
        return (
          <div
            key={index}
            className={`fee-component-row${problem ? " has-problem" : ""}`}
          >
            <label className="field-label">
              Component name
              <input
                className="field-control"
                value={row.name}
                onChange={(e) => patchComponent(index, { name: e.target.value })}
              />
            </label>
            <label className="field-label">
              Code (optional)
              <input
                className={`field-control${problem ? " invalid" : ""}`}
                value={row.code}
                onChange={(e) => patchComponent(index, { code: e.target.value })}
              />
              <span className={`field-hint${problem ? " error" : ""}`}>
                {problem ?? "Used by scholarships"}
              </span>
            </label>
            <label className="field-label">
              Applies
              <select
                className="field-control"
                value={row.type}
                onChange={(e) =>
                  patchComponent(index, {
                    type: e.target.value as FeeComponentType,
                  })
                }
              >
                <option value="RECURRING">Every semester</option>
                <option value="ONE_TIME">First semester only</option>
              </select>
            </label>
            <label className="field-label">
              Amount ({institution.currency})
              <input
                className="field-control"
                type="number"
                value={row.amount}
                onChange={(e) => patchComponent(index, { amount: e.target.value })}
              />
            </label>
            <button
              type="button"
              className="btn secondary sm"
              style={{ color: "var(--red)", marginTop: 22 }}
              onClick={() => removeComponent(index)}
              disabled={draft.components.length === 1}
              aria-label={`Remove component ${index + 1}`}
            >
              ✕
            </button>
          </div>
        );
      })}

      <div>
        <button type="button" className="btn secondary sm" onClick={addComponent}>
          + Add component
        </button>
      </div>
    </div>
  );

  const renderEditor = () => (
    <>
      <div className="card-head">
        <div>
          <h2>{selected ? "Edit structure" : "Set up structure"}</h2>
          <span className="meta">
            {selectedBatchName}
            {selected ? ` · v${selected.version}` : ""}
          </span>
        </div>
        <button
          type="button"
          className="btn secondary sm"
          onClick={cancelEdit}
          disabled={upsert.isPending}
        >
          ← Back to plans
        </button>
      </div>

      <div className="card-body" style={{ display: "grid", gap: 22 }}>
        <div className="notice info" style={{ marginBottom: 0 }}>
          {isAdmin
            ? "Saving puts these changes into force at once."
            : "Saving keeps these changes as a draft. They take effect once another person approves them."}{" "}
          Fees that are already assigned keep their amounts.
        </div>

        <div className="form-grid two-col">
          <label className="field-label">
            Structure name (optional)
            <input
              className="field-control"
              value={draft.name}
              onChange={(e) => setField("name", e.target.value)}
            />
          </label>
          <label className="field-label">
            Default installments
            <select
              className="field-control"
              value={draft.installmentCount}
              onChange={(e) => setField("installmentCount", e.target.value)}
            >
              <option value="1">1 (single payment)</option>
              <option value="2">2 installments</option>
              <option value="3">3 installments</option>
            </select>
            <span className="field-hint">
              Pre-selected at assignment; the finance desk can still choose 1–3.
            </span>
          </label>
        </div>

        <div>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "baseline",
              flexWrap: "wrap",
              gap: 8,
              marginBottom: 10,
            }}
          >
            <div className="section-title" style={{ margin: 0 }}>Fee components</div>
            <span className="meta" style={{ fontSize: 12, color: "var(--ink-soft)" }}>
              Per semester: {money(recurringPaisa / 100)} · First semester:
              {money((recurringPaisa + oneTimePaisa) / 100)}
            </span>
          </div>
          {renderComponentEditor()}
        </div>

        <div>
          <div className="section-title">Late-payment fine</div>
          <div className="toolbar-grid">
            <label className="field-label">
              Grace days
              <input
                className="field-control"
                type="number"
                value={draft.graceDays}
                onChange={(e) => setField("graceDays", e.target.value)}
              />
              <span className="field-hint">
                Days after the due date before the fine starts.
              </span>
            </label>
            <label className="field-label">
              Fine per day ({institution.currency})
              <input
                className="field-control"
                type="number"
                value={draft.dailyFineAmount}
                onChange={(e) => setField("dailyFineAmount", e.target.value)}
              />
              <span className="field-hint">
                Added when finance reissues an expired challan.
              </span>
            </label>
            <label className="field-label">
              Fine cap ({institution.currency}, optional)
              <input
                className="field-control"
                type="number"
                value={draft.fineCap}
                onChange={(e) => setField("fineCap", e.target.value)}
              />
              <span className="field-hint">Leave blank for no cap.</span>
            </label>
          </div>
        </div>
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
        <button
          type="button"
          className="btn secondary"
          onClick={cancelEdit}
          disabled={upsert.isPending}
        >
          Cancel
        </button>
        <button type="button" className="btn" onClick={save} disabled={!canSave}>
          {upsert.isPending ? (
            <ButtonLoader label="Saving structure">Saving…</ButtonLoader>
          ) : (
            isAdmin ? "Save structure" : "Save draft"
          )}
        </button>
      </div>
    </>
  );

  const renderDetails = (s: FeeStructure) => (
    <>
      <div className="card-head">
        <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <button type="button" className="btn secondary sm" onClick={toList}>
            ← All plans
          </button>
          <div>
            <h2>{s.batch?.name ?? selectedBatchName}</h2>
            <span className="meta">
              {s.name} · v{s.version}
            </span>
          </div>
          <StatusBadge status={s.status} />
        </div>
        <div className="inline-actions">
          <button type="button" className="btn secondary" onClick={startEdit}>
            Edit structure
          </button>
          {s.status === "DRAFT" && (isAdmin || (s.proposedById && s.proposedById !== user?.id)) && (
            <button type="button" className="btn" onClick={() => setApproveTarget(s)}>
              Approve
            </button>
          )}
        </div>
      </div>

      {s.status === "DRAFT" && (
        <div className="card-body" style={{ paddingBottom: 0 }}>
          <div className="notice warning" style={{ marginBottom: 12 }}>
            {isAdmin
              ? "This draft is waiting for approval."
              : !s.proposedById
              ? "This draft must be opened and saved again before it can be approved."
              : s.proposedById === user?.id
                ? "You saved this draft. Another person has to approve it."
                : "This draft is waiting for approval."}{" "}
            {s.current
              ? `Until then v${s.current.version} stays in force: ${money(s.current.recurringTotal)} per semester, ${money(s.current.firstSemesterTotal)} in the first.`
              : "Until then no fee can be assigned to this batch."}
          </div>
        </div>
      )}

      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Component</th>
              <th>Code</th>
              <th>Applies</th>
              <th className="num">Amount ({institution.currency})</th>
            </tr>
          </thead>
          <tbody>
            {s.components.map((c) => (
              <tr key={c.id}>
                <td className="subj-title">{c.name}</td>
                <td className="code">{c.code}</td>
                <td>
                  <span className={`status ${c.type === "ONE_TIME" ? "pending" : "closed"}`}>
                    {c.type === "ONE_TIME" ? "One-time" : "Recurring"}
                  </span>
                </td>
                <td className="num">{money(c.amount)}</td>
              </tr>
            ))}
            {s.components.length === 0 && (
              <tr>
                <td
                  colSpan={4}
                  style={{ textAlign: "center", color: "var(--ink-faint)", fontStyle: "italic" }}
                >
                  No components configured.
                </td>
              </tr>
            )}
            <tr className="row-total">
              <td colSpan={3}>Per-semester total (recurring)</td>
              <td className="num">{money(s.recurringTotal)}</td>
            </tr>
            <tr className="row-total">
              <td colSpan={3}>First-semester total (recurring + one-time)</td>
              <td className="num">{money(s.firstSemesterTotal)}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="card-body" style={{ borderTop: "1px solid var(--line)" }}>
        <div className="fee-meta-row">
          <span>Grace period: <strong>{s.graceDays} days</strong></span>
          <span>Late fine: <strong>{money(s.dailyFineAmount)} / day</strong></span>
          <span>Fine cap: <strong>{s.fineCap ? `${money(s.fineCap)}` : "No cap"}</strong></span>
          <span>Default installments: <strong>{s.installmentCount}</strong></span>
          <span>Students assigned: <strong>{s.feeRecords}</strong></span>
          <span>Updated: <strong>{dateLabel(s.updatedAt)}</strong></span>
        </div>
      </div>
    </>
  );

  const showNewButton = !editing && !selected && unconfiguredBatches.length > 0;

  const renderList = () => (
    <>
      <div className="card-head">
        <span className="meta">
          {structures.isLoading
            ? "Loading…"
            : `${plans.length} plan${plans.length === 1 ? "" : "s"}`}
        </span>
        {showNewButton && (
          <button type="button" className="btn" onClick={startCreate}>
            + New fee plan
          </button>
        )}
      </div>

      {structures.isLoading && (
        <TableSkeleton
          label="Loading fee plans"
          headers={["Batch", "Status", "Version", "Per semester", "First semester", "Students", "Updated", ""]}
          rightAligned={[3, 4]}
          rows={5}
        />
      )}

      {structures.isError && (
        <div className="card-body">
          <div className="notice error" role="alert" style={{ marginBottom: 12 }}>
            Could not load fee plans.
          </div>
          <button
            type="button"
            className="btn secondary"
            onClick={() => void structures.refetch()}
          >
            Retry
          </button>
        </div>
      )}

      {!structures.isLoading && !structures.isError && plans.length > 0 && (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Batch</th>
                <th>Status</th>
                <th>Version</th>
                <th className="num">Per semester</th>
                <th className="num">First semester</th>
                <th>Students</th>
                <th>Updated</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {plans.map((s) => (
                <tr key={s.id}>
                  <td>
                    <div className="subj-title">{s.batch?.name ?? "—"}</div>
                    <div className="subj-sub">{s.name}</div>
                  </td>
                  <td>
                    <StatusBadge status={s.status} />
                    {s.current && (
                      <div className="subj-sub">v{s.current.version} in force</div>
                    )}
                  </td>
                  <td>v{s.version}</td>
                  <td className="num">{money(s.recurringTotal)}</td>
                  <td className="num">{money(s.firstSemesterTotal)}</td>
                  <td>{s.feeRecords}</td>
                  <td>{dateLabel(s.updatedAt)}</td>
                  <td style={{ textAlign: "right" }}>
                    <button
                      type="button"
                      className="btn secondary"
                      style={{ padding: "4px 10px", fontSize: 12 }}
                      onClick={() => setSelectedBatchId(s.batchId)}
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!structures.isLoading && !structures.isError && plans.length === 0 && (
        <div
          className="card-body"
          style={{ textAlign: "center", color: "var(--ink-faint)", fontStyle: "italic" }}
        >
          No fee plans yet. Use “New fee plan” to configure a batch's
          degree-wide structure.
        </div>
      )}
    </>
  );

  const content = editing
    ? renderEditor()
    : selected
      ? renderDetails(selected)
      : renderList();

  return (
    <>
      {embedded ? (
        content
      ) : (
        <>
          <div className="topbar">
            <div>
              <h1>Fee Structure</h1>
              <div className="today">
                One versioned structure per batch. Each component applies either
                every semester or to the first semester only.
              </div>
            </div>
          </div>
          <div className="card">{content}</div>
        </>
      )}

      {createOpen && (
        <div
          className="modal-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setCreateOpen(false);
          }}
        >
          <div
            className="card"
            role="dialog"
            aria-modal="true"
            aria-label="New fee plan"
            style={{ width: 420, maxWidth: "100%" }}
          >
            <div className="card-head">
              <h2>New fee plan</h2>
              <button
                type="button"
                className="btn secondary sm"
                onClick={() => setCreateOpen(false)}
              >
                Close
              </button>
            </div>
            <div className="card-body">
              <label className="field-label">
                Batch
                <select
                  className="field-control"
                  value={createBatchId}
                  onChange={(e) => setCreateBatchId(e.target.value)}
                >
                  {unconfiguredBatches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
                <span className="field-hint">
                  Only batches without a fee plan are listed.
                </span>
              </label>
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
              <button
                type="button"
                className="btn secondary"
                onClick={() => setCreateOpen(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn"
                onClick={confirmCreate}
                disabled={!createBatchId}
              >
                Continue
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmationDialog
        open={!!approveTarget}
        tone="primary"
        title="Approve fee structure"
        message={
          approveTarget
            ? `Put v${approveTarget.version} for ${approveTarget.batch?.name ?? "this batch"} into force? Students will be charged ${money(approveTarget.recurringTotal)} per semester and ${money(approveTarget.firstSemesterTotal)} in the first.`
            : ""
        }
        confirmLabel="Approve structure"
        loading={activate.isPending}
        onCancel={() => setApproveTarget(null)}
        onConfirm={() => approveTarget && void approve(approveTarget)}
      />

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
