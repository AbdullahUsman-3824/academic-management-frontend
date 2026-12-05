import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  MenuItem,
  Snackbar,
  TextField,
  type AlertColor,
} from "@mui/material";
import {
  useApplyFine,
  useCancelVoucher,
  useFeeRecords,
  useIssueVoucher,
  useReissueVoucher,
  useVouchers,
} from "../hooks/useFinanceQueries";
import { vouchersApi, type FeeVoucher, type VoucherStatus } from "../../../api/finance";

const STATUS_COLOR: Record<VoucherStatus, "success" | "error" | "warning" | "default" | "info"> = {
  ISSUED: "info",
  PAID: "success",
  EXPIRED: "warning",
  CANCELLED: "default",
  REISSUED: "default",
};

const money = (v: string | number) => Number(v).toLocaleString("en-PK");
const d10 = (v?: string | null) => (v ? v.slice(0, 10) : "—");

type Mode = "issue" | "reissue" | "fine";

interface FormState {
  studentFeeRecordId: string;
  installmentId: string;
  validFrom: string;
  validUntil: string;
  includeFine: boolean;
  fineAmount: string;
  bankName: string;
  bankBranch: string;
  iban: string;
  paymentChannel: string;
  reason: string;
}

const emptyForm: FormState = {
  studentFeeRecordId: "",
  installmentId: "",
  validFrom: "",
  validUntil: "",
  includeFine: false,
  fineAmount: "",
  bankName: "",
  bankBranch: "",
  iban: "",
  paymentChannel: "",
  reason: "",
};

export default function VouchersPage() {
  const list = useVouchers({ limit: 100 });
  const records = useFeeRecords({ limit: 200 });

  const issue = useIssueVoucher();
  const reissue = useReissueVoucher();
  const applyFine = useApplyFine();
  const cancel = useCancelVoucher();

  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<Mode>("issue");
  const [target, setTarget] = useState<FeeVoucher | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [snack, setSnack] = useState<{ msg: string; severity: AlertColor } | null>(null);

  const selectedRecord = records.data?.data.find(
    (r) => r.id === form.studentFeeRecordId,
  );

  const setField = <K extends keyof FormState>(k: K, v: FormState[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  const openIssue = () => {
    setMode("issue");
    setTarget(null);
    setForm(emptyForm);
    setOpen(true);
  };

  const openReissue = (v: FeeVoucher) => {
    setMode("reissue");
    setTarget(v);
    setForm({ ...emptyForm, bankName: v.bankName ?? "", bankBranch: v.bankBranch ?? "", iban: v.iban ?? "", paymentChannel: v.paymentChannel ?? "" });
    setOpen(true);
  };

  const openFine = (v: FeeVoucher) => {
    setMode("fine");
    setTarget(v);
    setForm({ ...emptyForm });
    setOpen(true);
  };

  const submit = async () => {
    try {
      if (mode === "issue") {
        await issue.mutateAsync({
          studentFeeRecordId: form.studentFeeRecordId,
          installmentId: form.installmentId || undefined,
          validFrom: form.validFrom,
          validUntil: form.validUntil,
          fineAmount: form.fineAmount ? Number(form.fineAmount) : undefined,
          bankName: form.bankName || undefined,
          bankBranch: form.bankBranch || undefined,
          iban: form.iban || undefined,
          paymentChannel: form.paymentChannel || undefined,
        });
        setSnack({ msg: "Challan issued", severity: "success" });
      } else if (mode === "reissue" && target) {
        await reissue.mutateAsync({
          id: target.id,
          payload: {
            validFrom: form.validFrom,
            validUntil: form.validUntil,
            includeFine: form.includeFine,
            fineAmount: form.fineAmount ? Number(form.fineAmount) : undefined,
            bankName: form.bankName || undefined,
            bankBranch: form.bankBranch || undefined,
            iban: form.iban || undefined,
            paymentChannel: form.paymentChannel || undefined,
            reason: form.reason || undefined,
          },
        });
        setSnack({ msg: "Challan reissued", severity: "success" });
      } else if (mode === "fine" && target) {
        await applyFine.mutateAsync({
          id: target.id,
          payload: {
            fineAmount: form.fineAmount ? Number(form.fineAmount) : undefined,
            remarks: form.reason || undefined,
          },
        });
        setSnack({ msg: "Fine applied", severity: "success" });
      }
      setOpen(false);
    } catch (e) {
      setSnack({
        msg: (e as { message?: string })?.message ?? "Action failed",
        severity: "error",
      });
    }
  };

  const doCancel = async (v: FeeVoucher) => {
    if (!window.confirm(`Cancel challan ${v.voucherNo}?`)) return;
    try {
      await cancel.mutateAsync(v.id);
      setSnack({ msg: "Challan cancelled", severity: "info" });
    } catch {
      setSnack({ msg: "Could not cancel", severity: "error" });
    }
  };

  const canSubmit =
    mode === "fine"
      ? true
      : !!form.validFrom && !!form.validUntil && (mode !== "issue" || !!form.studentFeeRecordId);

  const busy = issue.isPending || reissue.isPending || applyFine.isPending;

  return (
    <>
      <div className="topbar">
        <div>
          <h1>Fee Challans</h1>
          <div className="today">
            Issue challans with a validity window; reissue with a late fine after
            expiry; print for the student.
          </div>
        </div>
        <button type="button" className="btn" onClick={openIssue}>
          + Issue Challan
        </button>
      </div>

      {list.isLoading && <div className="empty-note">Loading challans…</div>}
      {list.data && list.data.data.length > 0 && (
        <div className="card">
          <div className="card-body">
            <div className="table-scroll">
              <table className="table">
                <thead>
                  <tr>
                    <th>Challan #</th>
                    <th>Student</th>
                    <th>Amount</th>
                    <th>Fine</th>
                    <th>Total</th>
                    <th>Valid</th>
                    <th>Status</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {list.data.data.map((v) => (
                    <tr key={v.id}>
                      <td>{v.voucherNo}</td>
                      <td>{v.studentFeeRecord?.student?.stdRegNumber ?? "—"}</td>
                      <td>{money(v.amountDue)}</td>
                      <td>{money(v.fineAmount)}</td>
                      <td>
                        <b>{money(v.totalAmount)}</b>
                      </td>
                      <td>
                        {d10(v.validFrom)} → {d10(v.validUntil)}
                      </td>
                      <td>
                        <Chip
                          size="small"
                          label={v.status}
                          color={STATUS_COLOR[v.status] ?? "default"}
                        />
                      </td>
                      <td>
                        <Box sx={{ display: "flex", gap: 1, justifyContent: "flex-end", flexWrap: "wrap" }}>
                          <Button size="small" onClick={() => window.open(vouchersApi.printUrl(v.id), "_blank")}>
                            Print
                          </Button>
                          {v.status !== "PAID" && (
                            <Button size="small" onClick={() => openFine(v)}>
                              Apply fine
                            </Button>
                          )}
                          {v.status !== "PAID" && (
                            <Button size="small" onClick={() => openReissue(v)}>
                              Reissue
                            </Button>
                          )}
                          {(v.status === "ISSUED" || v.status === "EXPIRED") && (
                            <Button size="small" color="error" onClick={() => doCancel(v)}>
                              Cancel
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
        <div className="empty-note">No challans yet.</div>
      )}

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          {mode === "issue" ? "Issue Challan" : mode === "reissue" ? "Reissue Challan" : "Apply Late Fine"}
        </DialogTitle>
        <DialogContent dividers>
          <Box sx={{ display: "grid", gap: 2, pt: 1, gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" } }}>
            {mode === "issue" && (
              <>
                <TextField
                  select
                  label="Fee record (student)"
                  value={form.studentFeeRecordId}
                  onChange={(e) => setField("studentFeeRecordId", e.target.value)}
                  disabled={records.isLoading}
                  sx={{ gridColumn: { sm: "1 / span 2" } }}
                >
                  {records.data?.data.map((r) => (
                    <MenuItem key={r.id} value={r.id}>
                      {r.student?.stdRegNumber} — {(r.student?.firstName ?? "") + " " + (r.student?.lastName ?? "")} (due {money(r.netAmount)})
                    </MenuItem>
                  ))}
                </TextField>
                <TextField
                  select
                  label="Installment (optional)"
                  value={form.installmentId}
                  onChange={(e) => setField("installmentId", e.target.value)}
                  disabled={!selectedRecord}
                  sx={{ gridColumn: { sm: "1 / span 2" } }}
                >
                  <MenuItem value="">Full outstanding balance</MenuItem>
                  {selectedRecord?.installments?.map((i) => (
                    <MenuItem key={i.id} value={i.id}>
                      #{i.sequence} — {money(i.amount)} (due {d10(i.dueDate)})
                    </MenuItem>
                  ))}
                </TextField>
              </>
            )}
            {mode !== "fine" && (
              <>
                <TextField
                  label="Valid from"
                  type="date"
                  InputLabelProps={{ shrink: true }}
                  value={form.validFrom}
                  onChange={(e) => setField("validFrom", e.target.value)}
                />
                <TextField
                  label="Valid until"
                  type="date"
                  InputLabelProps={{ shrink: true }}
                  value={form.validUntil}
                  onChange={(e) => setField("validUntil", e.target.value)}
                />
              </>
            )}
            {mode === "reissue" && (
              <FormControlLabel
                control={
                  <Checkbox checked={form.includeFine} onChange={(e) => setField("includeFine", e.target.checked)} />
                }
                label="Auto-compute late fine (leave amount blank)"
                sx={{ gridColumn: { sm: "1 / span 2" } }}
              />
            )}
            <TextField
              label={mode === "fine" ? "Fine amount (blank = auto-compute)" : "Fine amount (optional)"}
              type="number"
              value={form.fineAmount}
              onChange={(e) => setField("fineAmount", e.target.value)}
            />
            {mode !== "fine" && (
              <TextField
                label="Payment channel (optional)"
                value={form.paymentChannel}
                onChange={(e) => setField("paymentChannel", e.target.value)}
              />
            )}
            {mode !== "fine" && (
              <>
                <TextField label="Bank" value={form.bankName} onChange={(e) => setField("bankName", e.target.value)} />
                <TextField label="Branch" value={form.bankBranch} onChange={(e) => setField("bankBranch", e.target.value)} />
                <TextField label="IBAN" value={form.iban} onChange={(e) => setField("iban", e.target.value)} sx={{ gridColumn: { sm: "1 / span 2" } }} />
              </>
            )}
            {(mode === "reissue" || mode === "fine") && (
              <TextField
                label={mode === "fine" ? "Remarks" : "Reason"}
                value={form.reason}
                onChange={(e) => setField("reason", e.target.value)}
                multiline
                minRows={2}
                sx={{ gridColumn: { sm: "1 / span 2" } }}
              />
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button variant="contained" disabled={busy || !canSubmit} onClick={submit}>
            {mode === "issue" ? "Issue" : mode === "reissue" ? "Reissue" : "Apply fine"}
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={!!snack}
        autoHideDuration={4000}
        onClose={() => setSnack(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert onClose={() => setSnack(null)} severity={snack?.severity ?? "info"} variant="filled">
          {snack?.msg}
        </Alert>
      </Snackbar>
    </>
  );
}
