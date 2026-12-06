import { useEffect, useState, type CSSProperties } from "react";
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
import StudentPicker from "../components/StudentPicker";
import {
  usePayments,
  useRecordPayment,
  useRejectPayment,
  useReversePayment,
  useStudentFeeHistory,
  useVerifyPayment,
  useVouchers,
} from "../hooks/useFinanceQueries";
import type {
  PaymentRecord,
  PaymentMethod,
  PaymentStatus,
  StudentFeeRecord,
  StudentSearchRow,
} from "../../../api/finance";

const STATUS_COLOR: Record<
  PaymentStatus,
  "warning" | "success" | "error" | "default"
> = {
  PENDING: "warning",
  VERIFIED: "success",
  REJECTED: "error",
  REVERSED: "default",
};

const money = (v: string | number) => Number(v).toLocaleString("en-PK");
const d10 = (v?: string | null) => (v ? v.slice(0, 10) : "—");
const paisa = (v: string | number) => Math.round(Number(v) * 100);

const METHODS: PaymentMethod[] = [
  "CASH",
  "BANK",
  "JAZZCASH",
  "EASYPAISA",
  "ONLINE",
];

const stepTitle: CSSProperties = {
  fontSize: 12.5,
  fontWeight: 700,
  color: "var(--green-900)",
  margin: "0 0 10px",
};

const faint: CSSProperties = { fontSize: 12, color: "var(--ink-soft)" };

/** What is still owed on a fee record. */
function outstandingPaisa(r: StudentFeeRecord): number {
  return Math.max(
    0,
    paisa(r.netAmount) + paisa(r.fineAmount) - paisa(r.paidAmount),
  );
}

export default function PaymentsPage() {
  const { user } = useAuth();
  const isAdmin = user?.portal === "admin";

  const list = usePayments({ limit: 100 });
  const recordPay = useRecordPayment();
  const verify = useVerifyPayment();
  const reject = useRejectPayment();
  const reverse = useReversePayment();

  const [open, setOpen] = useState(false);
  const [snack, setSnack] = useState<{
    msg: string;
    severity: AlertColor;
  } | null>(null);

  const [picked, setPicked] = useState<StudentSearchRow | null>(null);
  const [recordId, setRecordId] = useState("");
  const [amount, setAmount] = useState("");
  const [fine, setFine] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("CASH");
  const [paidAt, setPaidAt] = useState(new Date().toISOString().slice(0, 10));
  const [voucherId, setVoucherId] = useState("");

  const history = useStudentFeeHistory(picked?.id ?? null, open);
  const rows = history.data?.data ?? [];
  const selected = rows.find((r) => r.id === recordId) ?? null;

  const challans = useVouchers(
    selected
      ? { studentFeeRecordId: selected.id, limit: 20 }
      : { limit: 0 },
  );
  const issuedChallans = (challans.data?.data ?? []).filter(
    (v) => v.status === "ISSUED",
  );

  const outstanding = selected ? outstandingPaisa(selected) : 0;

  // A late fine the finance desk adds while paying; it becomes part of the due.
  const finePaisa = fine === "" ? 0 : Math.round(Number(fine) * 100);
  const effectiveOutstanding = outstanding + finePaisa;

  // Choosing a fee (or changing the fine) pre-fills the amount with what is owed.
  useEffect(() => {
    const row = rows.find((r) => r.id === recordId);
    if (row) setAmount(String((outstandingPaisa(row) + finePaisa) / 100));
  }, [recordId, rows, finePaisa]);

  const openRecord = () => {
    setPicked(null);
    setRecordId("");
    setAmount("");
    setFine("");
    setMethod("CASH");
    setPaidAt(new Date().toISOString().slice(0, 10));
    setVoucherId("");
    setOpen(true);
  };

  const submit = async () => {
    if (!selected) return;
    try {
      await recordPay.mutateAsync({
        studentFeeRecordId: selected.id,
        amount: Number(amount),
        method,
        paidAt,
        voucherId: voucherId || undefined,
        fineAmount: finePaisa > 0 ? Number(fine) : undefined,
      });
      setSnack({ msg: "Payment recorded", severity: "success" });
      setOpen(false);
    } catch (e) {
      setSnack({
        msg: (e as { message?: string })?.message ?? "Failed to record payment",
        severity: "error",
      });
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
      setSnack({
        msg: (e as { message?: string })?.message ?? "Failed",
        severity: "error",
      });
    }
  };

  const enteredPaisa = amount === "" ? null : Math.round(Number(amount) * 100);
  const overPaid =
    !!selected && enteredPaisa !== null && enteredPaisa > effectiveOutstanding;

  const canSubmit =
    !!selected &&
    enteredPaisa !== null &&
    enteredPaisa > 0 &&
    !overPaid &&
    !!paidAt &&
    !recordPay.isPending;

  return (
    <>
      <div className="topbar">
        <div>
          <h1>Payments</h1>
          <div className="today">
            Cash is applied immediately; bank / wallet / online payments wait
            for verification. Reversal is admin-only.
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
                        <Chip
                          size="small"
                          label={p.status}
                          color={STATUS_COLOR[p.status] ?? "default"}
                        />
                      </td>
                      <td>{p.receivedByName ?? p.receivedBy?.username ?? "—"}</td>
                      <td>
                        <Box
                          sx={{
                            display: "flex",
                            gap: 1,
                            justifyContent: "flex-end",
                            flexWrap: "wrap",
                          }}
                        >
                          {p.status === "PENDING" && (
                            <>
                              <Button
                                size="small"
                                variant="contained"
                                disabled={recordPay.isPending}
                                onClick={() =>
                                  act(verify, p.id, "Payment verified")
                                }
                              >
                                Verify
                              </Button>
                              <Button
                                size="small"
                                color="error"
                                onClick={() =>
                                  act(reject, p.id, "Payment rejected")
                                }
                              >
                                Reject
                              </Button>
                            </>
                          )}
                          {p.status === "VERIFIED" && isAdmin && (
                            <Button
                              size="small"
                              onClick={() =>
                                act(reverse, p.id, "Payment reversed")
                              }
                            >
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

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>Record Payment</DialogTitle>
        <DialogContent dividers>
          <div className="admin-portal dialog-scope">
          {/* ── 1 · Select student ── */}
          <div style={stepTitle}>1 · Select student</div>
          <StudentPicker
            active={open}
            picked={picked}
            onPick={(s) => {
              setPicked(s);
              setRecordId("");
              setAmount("");
              setVoucherId("");
            }}
          />

          {/* ── 2 · Fee history ── */}
          {picked && (
            <>
              <div style={{ ...stepTitle, marginTop: 20 }}>
                2 · Fee history — {picked.fullName} ({picked.stdRegNumber})
              </div>

              {history.isFetching && <div style={faint}>Loading fees…</div>}

              {!history.isFetching && rows.length === 0 && (
                <div className="notice">
                  This student has no fee records yet — the admin assigns the
                  batch fee plan first.
                </div>
              )}

              {rows.length > 0 && (
                <div className="table-scroll">
                  <table className="table">
                    <thead>
                      <tr>
                        <th></th>
                        <th>Plan</th>
                        <th>Total</th>
                        <th>Discount</th>
                        <th>Paid</th>
                        <th>Outstanding</th>
                        <th>Due date</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((r) => {
                        const due = outstandingPaisa(r);
                        const payable = due > 0;
                        return (
                          <tr
                            key={r.id}
                            onClick={() => payable && setRecordId(r.id)}
                            style={{ cursor: payable ? "pointer" : "default" }}
                          >
                            <td style={{ width: 36 }}>
                              <input
                                type="radio"
                                name="payment-fee-record"
                                disabled={!payable}
                                checked={recordId === r.id}
                                onChange={() => setRecordId(r.id)}
                              />
                            </td>
                            <td>{r.batchFeePlan?.name ?? "Fee"}</td>
                            <td>{money(r.totalAmount)}</td>
                            <td>{money(r.discountAmount)}</td>
                            <td>{money(r.paidAmount)}</td>
                            <td>
                              <strong>{money(due / 100)}</strong>
                            </td>
                            <td>{d10(r.dueDate)}</td>
                            <td>{r.status}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}

          {/* ── 3 · Payment ── */}
          {selected && (
            <>
              <div style={{ ...stepTitle, marginTop: 20 }}>3 · Payment</div>

              <Box
                sx={{
                  display: "grid",
                  gap: 2,
                  gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
                }}
              >
                <TextField
                  label="Amount (PKR)"
                  type="number"
                  min={0}
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  helperText={`Outstanding PKR ${money(effectiveOutstanding / 100)}`}
                />
                <TextField
                  label="Late fine to add (PKR)"
                  type="number"
                  min={0}
                  step="0.01"
                  value={fine}
                  onChange={(e) => setFine(e.target.value)}
                  helperText="Optional — added to what the student owes, then paid here."
                />
                <TextField
                  select
                  label="Payment method"
                  value={method}
                  onChange={(e) => setMethod(e.target.value as PaymentMethod)}
                >
                  {METHODS.map((m) => (
                    <MenuItem key={m} value={m}>
                      {m}
                    </MenuItem>
                  ))}
                </TextField>
                <TextField
                  label="Payment date"
                  type="date"
                  InputLabelProps={{ shrink: true }}
                  value={paidAt}
                  onChange={(e) => setPaidAt(e.target.value)}
                />
                <TextField
                  select
                  label="Challan number"
                  value={voucherId}
                  onChange={(e) => setVoucherId(e.target.value)}
                  disabled={challans.isFetching}
                >
                  <MenuItem value="">No challan</MenuItem>
                  {issuedChallans.map((v) => (
                    <MenuItem key={v.id} value={v.id}>
                      {v.voucherNo} — {money(v.totalAmount)}
                    </MenuItem>
                  ))}
                </TextField>
              </Box>

              {overPaid && (
                <Alert severity="error" sx={{ mt: 2 }}>
                  The amount cannot exceed the outstanding{" "}
                  {money(effectiveOutstanding / 100)} PKR.
                </Alert>
              )}
             </>
           )}
          </div>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            disabled={!canSubmit}
            onClick={submit}
          >
            {recordPay.isPending ? "Recording…" : "Record"}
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
