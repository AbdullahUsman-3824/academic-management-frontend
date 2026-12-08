import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Snackbar,
  TextField,
  Typography,
  type AlertColor,
} from "@mui/material";
import {
  useBatchOptions,
  useFeeStructures,
  useUpsertFeeStructure,
} from "../hooks/useFinanceQueries";
import type {
  FeeComponentType,
  FeePlanStatus,
  FeeStructure,
} from "../../../api/finance";

const STATUS_COLOR: Record<FeePlanStatus, "default" | "success" | "warning"> = {
  DRAFT: "warning",
  ACTIVE: "success",
  ARCHIVED: "default",
};

const money = (v: string | number) =>
  Number(v).toLocaleString("en-PK", { minimumFractionDigits: 2 });

const paisa = (v: string) => Math.round(Number(v || 0) * 100);

const dateLabel = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "—";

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

export default function FeePlansPage() {
  const structures = useFeeStructures();
  const batches = useBatchOptions();
  const upsert = useUpsertFeeStructure();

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
      setSnack({ msg: "Fee structure saved", severity: "success" });
    } catch (e) {
      setSnack({
        msg: (e as { message?: string })?.message ?? "Could not save structure",
        severity: "error",
      });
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
    <Box sx={{ display: "grid", gap: 1.5 }}>
      {draft.components.map((row, index) => {
        const problem = componentProblem(row, draft.components);
        return (
          <Box
            key={index}
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "1fr",
                sm: "1.4fr 150px 160px 160px 40px",
              },
              gap: 1,
              alignItems: "center",
              border: "1px solid",
              borderColor: problem ? "error.light" : "transparent",
              borderRadius: 1.5,
              p: problem ? 1 : 0,
            }}
          >
            <TextField
              size="small"
              label="Component name"
              value={row.name}
              onChange={(e) => patchComponent(index, { name: e.target.value })}
            />
            <TextField
              size="small"
              label="Code (optional)"
              value={row.code}
              onChange={(e) => patchComponent(index, { code: e.target.value })}
              helperText={problem ?? "Used by scholarships"}
              FormHelperTextProps={{
                sx: { color: problem ? "error.main" : undefined },
              }}
            />
            <TextField
              select
              size="small"
              label="Applies"
              value={row.type}
              onChange={(e) =>
                patchComponent(index, {
                  type: e.target.value as FeeComponentType,
                })
              }
            >
              <MenuItem value="RECURRING">Every semester</MenuItem>
              <MenuItem value="ONE_TIME">First semester only</MenuItem>
            </TextField>
            <TextField
              size="small"
              type="number"
              label="Amount (PKR)"
              value={row.amount}
              onChange={(e) => patchComponent(index, { amount: e.target.value })}
            />
            <Button
              size="small"
              color="error"
              onClick={() => removeComponent(index)}
              disabled={draft.components.length === 1}
              aria-label={`Remove component ${index + 1}`}
            >
              ✕
            </Button>
          </Box>
        );
      })}

      <Box>
        <Button size="small" onClick={addComponent}>
          + Add component
        </Button>
      </Box>
    </Box>
  );

  const renderEditor = () => (
    <div className="card" style={{ marginBottom: 16 }}>
      <div className="card-body">
        <Box sx={{ display: "grid", gap: 2.5 }}>
          <Box
            sx={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 1,
            }}
          >
            <Box>
              <Typography variant="subtitle2">
                {selected ? "Edit structure" : "Set up structure"}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {selectedBatchName}
                {selected ? ` · v${selected.version}` : ""}
              </Typography>
            </Box>
            <Button onClick={cancelEdit} disabled={upsert.isPending}>
              ← Back to plans
            </Button>
          </Box>

          {selected && selected.feeRecords > 0 && (
            <Alert severity="info">
              {selected.feeRecords} student(s) already use this structure.
              Saving will publish a new version (v{selected.version + 1});
              existing fee records keep their assigned amounts.
            </Alert>
          )}

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
              gap: 2,
            }}
          >
            <TextField
              size="small"
              label="Structure name (optional)"
              value={draft.name}
              onChange={(e) => setField("name", e.target.value)}
            />
            <TextField
              select
              size="small"
              label="Default installments"
              value={draft.installmentCount}
              onChange={(e) => setField("installmentCount", e.target.value)}
              helperText="Pre-selected at assignment; the finance desk can still choose 1–3."
            >
              <MenuItem value="1">1 (single payment)</MenuItem>
              <MenuItem value="2">2 installments</MenuItem>
              <MenuItem value="3">3 installments</MenuItem>
            </TextField>
          </Box>

          <Box>
            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "baseline",
                flexWrap: "wrap",
                gap: 1,
                mb: 1,
              }}
            >
              <Typography variant="subtitle2">Fee components</Typography>
              <Typography variant="body2" color="text.secondary">
                Per semester: PKR {money(recurringPaisa / 100)} · First
                semester: PKR {money((recurringPaisa + oneTimePaisa) / 100)}
              </Typography>
            </Box>
            {renderComponentEditor()}
          </Box>

          <Box>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>
              Late-payment fine
            </Typography>
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr 1fr" },
                gap: 2,
              }}
            >
              <TextField
                size="small"
                type="number"
                label="Grace days"
                value={draft.graceDays}
                onChange={(e) => setField("graceDays", e.target.value)}
                helperText="Days after the due date before the fine starts."
              />
              <TextField
                size="small"
                type="number"
                label="Fine per day (PKR)"
                value={draft.dailyFineAmount}
                onChange={(e) => setField("dailyFineAmount", e.target.value)}
                helperText="Added when finance reissues an expired challan."
              />
              <TextField
                size="small"
                type="number"
                label="Fine cap (PKR, optional)"
                value={draft.fineCap}
                onChange={(e) => setField("fineCap", e.target.value)}
                helperText="Leave blank for no cap."
              />
            </Box>
          </Box>

          <Box
            sx={{
              display: "flex",
              justifyContent: "flex-end",
              gap: 1,
              borderTop: "1px solid",
              borderColor: "divider",
              pt: 2,
            }}
          >
            <Button onClick={cancelEdit} disabled={upsert.isPending}>
              Cancel
            </Button>
            <Button variant="contained" onClick={save} disabled={!canSave}>
              {upsert.isPending ? "Saving…" : "Save structure"}
            </Button>
          </Box>
        </Box>
      </div>
    </div>
  );

  const renderDetails = (s: FeeStructure) => (
    <div className="card" style={{ marginBottom: 16 }}>
      <div className="card-body">
        <Box sx={{ display: "grid", gap: 2 }}>
          <Box
            sx={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 1,
            }}
          >
            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <Button onClick={toList}>← All plans</Button>
              <Box>
                <Box sx={{ fontWeight: 700, fontSize: 15 }}>
                  {s.batch?.name ?? selectedBatchName}
                </Box>
                <Box sx={{ fontSize: 12.5, color: "text.secondary" }}>
                  {s.name} · v{s.version}
                </Box>
              </Box>
              <Chip size="small" label={s.status} color={STATUS_COLOR[s.status]} />
            </Box>
            <Button variant="contained" size="small" onClick={startEdit}>
              Edit structure
            </Button>
          </Box>

          <div className="table-scroll">
            <table className="table">
              <thead>
                <tr>
                  <th>Component</th>
                  <th>Code</th>
                  <th>Applies</th>
                  <th style={{ textAlign: "right" }}>Amount (PKR)</th>
                </tr>
              </thead>
              <tbody>
                {s.components.map((c) => (
                  <tr key={c.id}>
                    <td>{c.name}</td>
                    <td style={{ color: "#6b7280" }}>{c.code}</td>
                    <td>
                      <Chip
                        size="small"
                        variant="outlined"
                        label={
                          c.type === "ONE_TIME" ? "One-time" : "Recurring"
                        }
                        color={c.type === "ONE_TIME" ? "warning" : "default"}
                      />
                    </td>
                    <td style={{ textAlign: "right" }}>{money(c.amount)}</td>
                  </tr>
                ))}
                {s.components.length === 0 && (
                  <tr>
                    <td colSpan={4} className="empty-note">
                      No components configured.
                    </td>
                  </tr>
                )}
                <tr>
                  <td colSpan={3} style={{ fontWeight: 600 }}>
                    Per-semester total (recurring)
                  </td>
                  <td style={{ textAlign: "right", fontWeight: 600 }}>
                    {money(s.recurringTotal)}
                  </td>
                </tr>
                <tr>
                  <td colSpan={3} style={{ fontWeight: 600 }}>
                    First-semester total (recurring + one-time)
                  </td>
                  <td style={{ textAlign: "right", fontWeight: 600 }}>
                    {money(s.firstSemesterTotal)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <Box
            sx={{
              fontSize: 13,
              color: "text.secondary",
              display: "flex",
              flexWrap: "wrap",
              gap: 2,
            }}
          >
            <span>Grace period: {s.graceDays} days</span>
            <span>Late fine: PKR {money(s.dailyFineAmount)} / day</span>
            <span>
              Fine cap: {s.fineCap ? `PKR ${money(s.fineCap)}` : "No cap"}
            </span>
            <span>Default installments: {s.installmentCount}</span>
            <span>Students assigned: {s.feeRecords}</span>
            <span>Updated: {dateLabel(s.updatedAt)}</span>
          </Box>
        </Box>
      </div>
    </div>
  );

  const renderList = () => (
    <div className="card">
      <div className="card-head">
        <h2>All fee plans</h2>
        <span className="meta">
          {structures.isLoading
            ? "Loading…"
            : `${plans.length} plan${plans.length === 1 ? "" : "s"}`}
        </span>
      </div>
      {structures.isLoading && (
        <div className="empty-note">Loading fee plans…</div>
      )}
      {structures.isError && (
        <div className="card-body">
          <Alert severity="error">Could not load fee plans.</Alert>
        </div>
      )}
      {!structures.isLoading && !structures.isError && plans.length > 0 && (
        <div className="card-body">
          <div className="table-scroll">
            <table className="table">
              <thead>
                <tr>
                  <th>Batch</th>
                  <th>Status</th>
                  <th>Version</th>
                  <th style={{ textAlign: "right" }}>Per semester</th>
                  <th style={{ textAlign: "right" }}>First semester</th>
                  <th>Students</th>
                  <th>Updated</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {plans.map((s) => (
                  <tr
                    key={s.id}
                    style={{ cursor: "pointer" }}
                    onClick={() => setSelectedBatchId(s.batchId)}
                  >
                    <td>
                      <div className="subj-title">{s.batch?.name ?? "—"}</div>
                      <div className="subj-sub">{s.name}</div>
                    </td>
                    <td>
                      <Chip
                        size="small"
                        label={s.status}
                        color={STATUS_COLOR[s.status]}
                      />
                    </td>
                    <td>v{s.version}</td>
                    <td style={{ textAlign: "right" }}>
                      {money(s.recurringTotal)}
                    </td>
                    <td style={{ textAlign: "right" }}>
                      {money(s.firstSemesterTotal)}
                    </td>
                    <td>{s.feeRecords}</td>
                    <td>{dateLabel(s.updatedAt)}</td>
                    <td style={{ textAlign: "right" }}>
                      <Button size="small">View</Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {!structures.isLoading &&
        !structures.isError &&
        plans.length === 0 && (
          <div className="empty-note">
            No fee plans yet. Use “New fee plan” to configure a batch's
            degree-wide structure.
          </div>
        )}
    </div>
  );

  return (
    <>
      <div className="topbar">
        <div>
          <h1>Fee Structure</h1>
          <div className="today">
            One versioned structure per batch. Each component applies either
            every semester or to the first semester only.
          </div>
        </div>
        {!editing && !selected && unconfiguredBatches.length > 0 && (
          <button type="button" className="btn" onClick={startCreate}>
            + New fee plan
          </button>
        )}
      </div>

      {editing
        ? renderEditor()
        : selected
          ? renderDetails(selected)
          : renderList()}

      <Dialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>New fee plan</DialogTitle>
        <DialogContent dividers>
          <TextField
            select
            fullWidth
            size="small"
            label="Batch"
            value={createBatchId}
            onChange={(e) => setCreateBatchId(e.target.value)}
            helperText="Only batches without a fee plan are listed."
            sx={{ mt: 1 }}
          >
            {unconfiguredBatches.map((b) => (
              <MenuItem key={b.id} value={b.id}>
                {b.name}
              </MenuItem>
            ))}
          </TextField>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={confirmCreate}
            disabled={!createBatchId}
          >
            Continue
          </Button>
        </DialogActions>
      </Dialog>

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
