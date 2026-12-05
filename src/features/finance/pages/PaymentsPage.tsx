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
  useFeeRecords,
  usePayments,
  useRecordPayment,
  useRejectPayment,
  useReversePayment,
  useVerifyPayment,
  useVouchers,
} from "../hooks/useFinanceQueries";
import type { PaymentRecord, PaymentMethod, PaymentStatus } from "../../../api/finance";

const STATUS_COLOR: Record<PaymentStatus, "warning" | "success" | "error" | "default"> = {
  PENDING: "warning",
  VERIFIED: "success",
  REJECTED: "error",
  REVERSED: "default",
};

const money = (v: string | number) => Number(v).toLocaleString("en-PK");
const d10 = (v?: string | null) => (v ? v.slice(0, 10) : "—");

const METHODS: PaymentMethod[] = ["CASH", "BANK", "JAZZCASH", "EASYPAISA", "ONLINE"];

interface FormState {
  studentFeeRecordId: string;
  installmentId: string;
  voucherId: string;
  amount: string;
  method: PaymentMethod;
  paidAt: string;
  transactionRef: string;
  bankName: string;
  remarks: string;
}

const emptyForm: FormState = {
  studentFeeRecordId: "",
  installmentId: "",
  voucherId: "",
  amount: "",
  method: "CASH",
  paidAt: new Date().toISOString().slice(0, 10),
  transactionRef: "",
  bankName: "",
  remarks: "",
};

export default function PaymentsPage() {
  const { user } = useAuth();
  const isAdmin = user?.portal === "admin";

  const list = usePayments({ limit: 100 });
  const records = useFeeRecords({ limit: 200 });
  const vouchers = useVouchers({ limit: 200 });

  const recordPay = useRecordPayment();
  const verify = useVerifyPayment();
  const reject = useRejectPayment();
  const reverse = useReversePayment();

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [snack, setSnack] = useState<{ msg: string; severity: AlertColor } | null>(null);

  const selectedRecord = records.data?.data.find((r) => r.id === form.studentFeeRecordId);
  const issuedVouchers = (vouchers.data?.data ?? []).filter(
    (v) => v.status === "ISSUED" && (!form.studentFeeRecordId || v.studentFeeRecordId === form.studentFeeRecordId),
  );

  const setField = <K extends keyof FormState>(k: K, v: FormState[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  const openRecord = () => {
    setForm(emptyForm);
    setOpen(true);
  };

  const submit = async () => {
    try {
      await recordPay.mutateAsync({
        studentFeeRecordId: form.studentFeeRecordId,
        installmentId: form.installmentId || undefined,
        voucherId: form.voucherId || undefined,
        amount: Number(form.amount),
        method: form.method,
        paidAt: form.paidAt,
        transactionRef: form.transactionRef || undefined,
        bankName: form.bankName || undefined,
        remarks: form.remarks || undefined,
      });
      setSnack({ msg: "Payment recorded", severity: "success" });
      setOpen(false);
    } catch (e) {
      setSnack({ msg: (e as { message?: string })?.message ?? "Failed", severity: "error" });
    }
  };

  const act = async (
    fn: { mutateAsync: (id: string) => Promise<unknown> },
    id: string,
    ok: string,
  ) => {
    try {
      await fn.mutateAsync(id);
      setSnack({ msg: ok, severity: "success" });
    } catch (e) {
      setSnack({ msg: (e as { message?: string })?.message ?? "Failed", severity: "error" });
    }
  };

  const canSubmit = !!form.studentFeeRecordId && !!form.amount && !!form.paidAt;
  const busy = recordPay.isPending || verify.isPending || reject.isPending || reverse.isPending;

  return (
    <>
      <div className="topbar">
        <div>
          <h1>Payments</h1>
          <div className="today">
            Cash is applied immediately; bank / wallet / online payments wait for
            verification. Reversal is admin-only.
          </div>
        </div>
        <button type="button" className="btn" onClick={openRecord}>
          + Record Payment
        </button>
      </div>

      {list.isLoading && <div className="empty-note">Loading payments…</div>}
      {list.data && list.data.data.length > 0 && (
        <div className="card">
          <div className="card-body">
            <div className="table-scroll">
              <table className="table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Student</th>
                    <th>Challan</th>
                    <th>Amount</th>
                    <th>Method</th>
                    <th>Status</th>
                    <th>By</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {list.data.data.map((p: PaymentRecord) => (
                    <tr key={p.id}>
                      <td>{d10(p.paidAt)}</td>
                      <td>{p.studentFeeRecord?.student?.stdRegNumber ?? "—"}</td>
                      <td>{p.voucher?.voucherNo ?? "—"}</td>
                      <td>{money(p.amount)}</td>
                      <td>{p.method}</td>
                      <td>
                        <Chip size="small" label={p.status} color={STATUS_COLOR[p.status] ?? "default"} />
                      </td>
                      <td>{p.receivedBy?.username ?? "—"}</td>
                      <td>
                        <Box sx={{ display: "flex", gap: 1, justifyContent: "flex-end", flexWrap: "wrap" }}>
                          {p.status === "PENDING" && (
                            <>
                              <Button size="small" variant="contained" disabled={busy} onClick={() => act(verify, p.id, "Payment verified")}>
                                Verify
                              </Button>
                              <Button size="small" color="error" disabled={busy} onClick={() => act(reject, p.id, "Payment rejected")}>
                                Reject
                              </Button>
                            </>
                          )}
                          {p.status === "VERIFIED" && isAdmin && (
                            <Button size="small" disabled={busy} onClick={() => act(reverse, p.id, "Payment reversed")}>
                              Reverse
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
        <div className="empty-note">No payments yet.</div>
      )}

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Record Payment</DialogTitle>
        <DialogContent dividers>
          <Box sx={{ display: "grid", gap: 2, pt: 1, gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" } }}>
            <TextField
              select
              label="Fee record (student)"
              value={form.studentFeeRecordId}
              onChange={(e) => setForm({ ...emptyForm, method: form.method, paidAt: form.paidAt, studentFeeRecordId: e.target.value })}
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
              label="Challan (optional)"
              value={form.voucherId}
              onChange={(e) => setField("voucherId", e.target.value)}
              disabled={!form.studentFeeRecordId}
              sx={{ gridColumn: { sm: "1 / span 2" } }}
            >
              <MenuItem value="">No challan</MenuItem>
              {issuedVouchers.map((v) => (
                <MenuItem key={v.id} value={v.id}>
                  {v.voucherNo} — {money(v.totalAmount)} (valid to {d10(v.validUntil)})
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              label="Installment (optional)"
              value={form.installmentId}
              onChange={(e) => setField("installmentId", e.target.value)}
              disabled={!selectedRecord}
            >
              <MenuItem value="">Whole record</MenuItem>
              {selectedRecord?.installments?.map((i) => (
                <MenuItem key={i.id} value={i.id}>
                  #{i.sequence} — {money(i.amount)} ({i.status})
                </MenuItem>
              ))}
            </TextField>
            <TextField label="Amount (PKR)" type="number" value={form.amount} onChange={(e) => setField("amount", e.target.value)} />
            <TextField select label="Method" value={form.method} onChange={(e) => setField("method", e.target.value as PaymentMethod)}>
              {METHODS.map((m) => (
                <MenuItem key={m} value={m}>{m}</MenuItem>
              ))}
            </TextField>
            <TextField label="Paid on" type="date" InputLabelProps={{ shrink: true }} value={form.paidAt} onChange={(e) => setField("paidAt", e.target.value)} />
            <TextField label="Transaction ref (optional)" value={form.transactionRef} onChange={(e) => setField("transactionRef", e.target.value)} />
            <TextField label="Bank (optional)" value={form.bankName} onChange={(e) => setField("bankName", e.target.value)} sx={{ gridColumn: { sm: "1 / span 2" } }} />
            <TextField label="Remarks (optional)" value={form.remarks} onChange={(e) => setField("remarks", e.target.value)} multiline minRows={2} sx={{ gridColumn: { sm: "1 / span 2" } }} />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button variant="contained" disabled={recordPay.isPending || !canSubmit} onClick={submit}>
            Record
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={!!snack} autoHideDuration={4000} onClose={() => setSnack(null)} anchorOrigin={{ vertical: "bottom", horizontal: "center" }}>
        <Alert onClose={() => setSnack(null)} severity={snack?.severity ?? "info"} variant="filled">
          {snack?.msg}
        </Alert>
      </Snackbar>
    </>
  );
}
