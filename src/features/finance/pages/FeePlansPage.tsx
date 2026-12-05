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
  type AlertColor,
} from "@mui/material";
import { useAuth } from "../../../hooks/useAuth";
import {
  useArchiveFeePlan,
  useAssignFee,
  useBatchOptions,
  useCopyFeePlan,
  useCreateFeePlan,
  useFeePlans,
  useUpdateFeePlan,
} from "../hooks/useFinanceQueries";
import type { BatchFeePlan, FeePlanStatus } from "../../../api/finance";

const STATUS_COLOR: Record<FeePlanStatus, "default" | "success" | "warning"> = {
  DRAFT: "warning",
  ACTIVE: "success",
  ARCHIVED: "default",
};

const money = (v: string | number) =>
  Number(v).toLocaleString("en-PK", { minimumFractionDigits: 2 });

type FormMode = "create" | "copy" | "edit";

interface PlanFormState {
  name: string;
  batchId: string;
  totalAmount: string;
}

const emptyForm: PlanFormState = {
  name: "",
  batchId: "",
  totalAmount: "",
};

export default function FeePlansPage() {
  const { user } = useAuth();
  const isAdmin = user?.portal === "admin";
  // Creating fee records / installments is a Finance action, not Admin.
  const isFinance = user?.portal === "finance";

  const list = useFeePlans({ limit: 100 });
  const options = useBatchOptions(isAdmin);

  const createPlan = useCreateFeePlan();
  const updatePlan = useUpdateFeePlan();
  const archivePlan = useArchiveFeePlan();
  const copyPlan = useCopyFeePlan();
  const assignFee = useAssignFee();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [mode, setMode] = useState<FormMode>("create");
  const [sourcePlanId, setSourcePlanId] = useState<string | null>(null);
  const [editPlanId, setEditPlanId] = useState<string | null>(null);
  const [form, setForm] = useState<PlanFormState>(emptyForm);
  const [snack, setSnack] = useState<{ msg: string; severity: AlertColor } | null>(
    null,
  );

  const openCreate = () => {
    setMode("create");
    setSourcePlanId(null);
    setEditPlanId(null);
    setForm(emptyForm);
    setDialogOpen(true);
  };

  const openCopy = (plan: BatchFeePlan) => {
    setMode("copy");
    setSourcePlanId(plan.id);
    setEditPlanId(null);
    setForm({
      ...emptyForm,
      name: plan.name ?? "",
      totalAmount: String(plan.totalAmount),
    });
    setDialogOpen(true);
  };

  const openEdit = (plan: BatchFeePlan) => {
    setMode("edit");
    setSourcePlanId(null);
    setEditPlanId(plan.id);
    setForm({
      name: plan.name ?? "",
      batchId: plan.batchId,
      totalAmount: String(plan.totalAmount),
    });
    setDialogOpen(true);
  };

  const setField = (key: keyof PlanFormState, value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  const submit = async () => {
    const payload = {
      name: form.name.trim() || undefined,
      totalAmount: Number(form.totalAmount),
    };

    try {
      if (mode === "create") {
        await createPlan.mutateAsync({
          ...payload,
          batchId: form.batchId,
        });
        setSnack({ msg: "Fee plan created (DRAFT)", severity: "success" });
      } else if (mode === "edit" && editPlanId) {
        await updatePlan.mutateAsync({ id: editPlanId, payload });
        setSnack({ msg: "Fee plan updated", severity: "success" });
      } else if (sourcePlanId) {
        await copyPlan.mutateAsync({
          sourcePlanId,
          batchId: form.batchId,
          ...payload,
        });
        setSnack({ msg: "Fee plan copied (DRAFT)", severity: "success" });
      }
      setDialogOpen(false);
    } catch (e) {
      setSnack({
        msg: (e as { message?: string })?.message ?? "Action failed",
        severity: "error",
      });
    }
  };

  const activate = async (plan: BatchFeePlan) => {
    try {
      await updatePlan.mutateAsync({ id: plan.id, payload: { status: "ACTIVE" } });
      setSnack({ msg: "Fee plan activated", severity: "success" });
    } catch {
      setSnack({ msg: "Could not activate plan", severity: "error" });
    }
  };

  const reactivate = async (plan: BatchFeePlan) => {
    try {
      await updatePlan.mutateAsync({ id: plan.id, payload: { status: "DRAFT" } });
      setSnack({
        msg: "Fee plan reactivated as DRAFT — edit it, then activate",
        severity: "success",
      });
    } catch {
      setSnack({ msg: "Could not reactivate plan", severity: "error" });
    }
  };

  const archive = async (plan: BatchFeePlan) => {
    if (!window.confirm(`Archive fee plan for ${plan.batch?.name}?`)) return;
    try {
      await archivePlan.mutateAsync(plan.id);
      setSnack({ msg: "Fee plan archived", severity: "info" });
    } catch {
      setSnack({ msg: "Could not archive plan", severity: "error" });
    }
  };

  const assign = async (plan: BatchFeePlan) => {
    if (
      !window.confirm(
        `Assign this fee to ALL students in ${plan.batch?.name}?`,
      )
    )
      return;
    try {
      const res = await assignFee.mutateAsync({
        feePlanId: plan.id,
        assignAllInBatch: true,
      });
      setSnack({
        msg: `Assigned: ${res.created} created, ${res.skipped} skipped`,
        severity: "success",
      });
    } catch (e) {
      setSnack({
        msg: (e as { message?: string })?.message ?? "Assign failed",
        severity: "error",
      });
    }
  };

  const busy =
    createPlan.isPending ||
    copyPlan.isPending ||
    updatePlan.isPending ||
    assignFee.isPending;

  return (
    <>
      <div className="topbar">
        <div>
          <h1>Batch Fee Plans</h1>
          <div className="today">
            Fixed fee per batch. Assign to students to create fee records and
            installments.
          </div>
        </div>
        {isAdmin && (
          <button type="button" className="btn" onClick={openCreate}>
            + New Fee Plan
          </button>
        )}
      </div>

      {list.isLoading && <div className="empty-note">Loading fee plans…</div>}
      {list.isError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          Could not load fee plans.
        </Alert>
      )}

      {list.data && list.data.data.length > 0 && (
        <div className="card">
          <div className="card-body">
            <div className="table-scroll">
              <table className="table">
                <thead>
                  <tr>
                    <th>Batch</th>
                    <th>Name</th>
                    <th>Total (PKR)</th>
                    <th>Status</th>
                    <th>Assigned</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {list.data.data.map((plan) => (
                    <tr key={plan.id}>
                      <td>{plan.batch?.name ?? "—"}</td>
                      <td>{plan.name ?? "—"}</td>
                      <td>{money(plan.totalAmount)}</td>
                      <td>
                        <Chip
                          size="small"
                          label={plan.status}
                          color={STATUS_COLOR[plan.status]}
                        />
                      </td>
                      <td>{plan._count?.feeRecords ?? 0}</td>
                      <td>
                        <Box
                          sx={{
                            display: "flex",
                            gap: 1,
                            flexWrap: "wrap",
                            justifyContent: "flex-end",
                          }}
                        >
                          {isFinance && plan.status === "ACTIVE" && (
                            <Button
                              size="small"
                              variant="contained"
                              disabled={assignFee.isPending}
                              onClick={() => assign(plan)}
                            >
                              Assign to batch
                            </Button>
                          )}
                          {isAdmin && plan.status === "DRAFT" && (
                            <Button
                              size="small"
                              variant="outlined"
                              onClick={() => activate(plan)}
                            >
                              Activate
                            </Button>
                          )}
                          {isAdmin && plan.status === "ARCHIVED" && (
                            <Button
                              size="small"
                              variant="outlined"
                              onClick={() => reactivate(plan)}
                            >
                              Reactivate
                            </Button>
                          )}
                          {isAdmin && (
                            <Button
                              size="small"
                              onClick={() => openEdit(plan)}
                            >
                              Edit
                            </Button>
                          )}
                          {isAdmin && (
                            <Button
                              size="small"
                              onClick={() => openCopy(plan)}
                            >
                              Copy
                            </Button>
                          )}
                          {isAdmin && plan.status !== "ARCHIVED" && (
                            <Button
                              size="small"
                              color="error"
                              onClick={() => archive(plan)}
                            >
                              Archive
                            </Button>
                          )}
                        </Box>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {list.data && list.data.data.length === 0 && !list.isLoading && (
        <div className="empty-note">No fee plans yet.</div>
      )}

      {/* Create / Copy dialog */}
      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          {mode === "create"
            ? "New Fee Plan"
            : mode === "edit"
              ? "Edit Fee Plan"
              : "Copy Fee Plan"}
        </DialogTitle>
        <DialogContent dividers>
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
              gap: 2,
              pt: 1,
            }}
          >
            <TextField
              select
              label="Batch"
              value={form.batchId}
              onChange={(e) => setField("batchId", e.target.value)}
              disabled={options.isLoading || mode === "edit"}
            >
              {options.data?.map((b) => (
                <MenuItem key={b.id} value={b.id}>
                  {b.name}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              label="Name (optional)"
              value={form.name}
              onChange={(e) => setField("name", e.target.value)}
            />
            <TextField
              label="Total amount (PKR)"
              type="number"
              value={form.totalAmount}
              onChange={(e) => setField("totalAmount", e.target.value)}
            />
          </Box>
          <Box sx={{ mt: 1.5, fontSize: 12.5, color: "text.secondary" }}>
            A fee plan is a degree-wide template for the batch — the active
            academic session and the batch's current semester are applied
            automatically. Payment due dates are set per semester by the Finance
            portal (see the Due Dates tab), not here.
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            disabled={busy || !form.batchId || !form.totalAmount}
            onClick={submit}
          >
            {mode === "create" ? "Create plan" : "Copy plan"}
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
