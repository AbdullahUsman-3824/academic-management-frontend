import { useState } from "react";
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Snackbar,
  TextField,
  type AlertColor,
} from "@mui/material";
import { useRecordPayment, useVouchers } from "../hooks/useFinanceQueries";
import PendingPayments from "../components/PendingPayments";
import { errorText } from "../errorText";
import type { FeeVoucher } from "../../../api/finance";
import { ButtonLoader, TableSkeleton } from "../../../components/loading";
import StatusBadge from "../components/StatusBadge";
import { formatInstitutionCurrency, formatInstitutionDate, institutionDateKey } from "../../../shared/institution/InstitutionSettingsProvider";

const money = (v: string | number) => formatInstitutionCurrency(v);
const d10 = (v?: string | null) => formatInstitutionDate(v);

function isActive(v: FeeVoucher): boolean {
  return v.status === "ISSUED" && v.effectiveStatus !== "EXPIRED" && !v.blocked &&
    institutionDateKey(v.dueDate) >= institutionDateKey(new Date());
}

const paisa = (v: string | number) => Math.round(Number(v) * 100);
const received = (v: FeeVoucher) => v.receivedAmount ?? "0";
const pending = (v: FeeVoucher) => v.pendingAmount ?? "0";
// What can still be recorded: money waiting for approval is already spoken for.
const remaining = (v: FeeVoucher) =>
  Math.max(0, paisa(v.remainingAmount ?? v.totalAmount) - paisa(pending(v))) / 100;

export default function PaymentsPage() {
  const vouchers = useVouchers({ status: "ISSUED", limit: 100 });
  const [payVoucher, setPayVoucher] = useState<FeeVoucher | null>(null);
  const [notice, setNotice] = useState<{ text: string; severity: AlertColor } | null>(null);
  const rows = (vouchers.data?.data ?? []).filter(isActive);

  return (
    <>
      <div className="topbar">
        <div>
          <h1>Payments</h1>
          <div className="today">
            Students deposit fees at the bank and bring their paid challan here. Record the full or partial amount received; another person then approves it.
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <span className="meta">
            {vouchers.isLoading
              ? "Loading…"
              : `${rows.length} active challan${rows.length === 1 ? "" : "s"}`}
          </span>
          <button
            type="button"
            className="btn secondary"
            onClick={() => void vouchers.refetch()}
            disabled={vouchers.isFetching}
          >
            {vouchers.isFetching ? "Refreshing…" : "Refresh"}
          </button>
        </div>

        {vouchers.isLoading && (
          <TableSkeleton
            label="Loading active challans"
            headers={["Student", "Registration", "Challan", "Due", "Amount", "Received", "Remaining", "Status", ""]}
            rightAligned={[4, 5, 6]}
            rows={5}
          />
        )}

        {vouchers.isError && (
          <div className="card-body">
            <div className="notice error" role="alert" style={{ marginBottom: 12 }}>
              Could not load active vouchers.
            </div>
            <button type="button" className="btn secondary" onClick={() => void vouchers.refetch()}>
              Retry
            </button>
          </div>
        )}

        {!vouchers.isLoading && !vouchers.isError && rows.length > 0 && (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Student</th>
                  <th className="col-hide-sm">Registration</th>
                  <th>Challan</th>
                  <th className="col-hide-sm">Due</th>
                  <th className="num col-hide-sm">Amount</th>
                  <th className="num col-hide-sm">Received</th>
                  <th className="num">Remaining</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((v) => (
                  <tr key={v.id}>
                    <td className="subj-title">{v.snapshotJson?.student?.name ?? "—"}</td>
                    <td className="code col-hide-sm">{v.snapshotJson?.student?.regNo ?? "—"}</td>
                    <td>
                      <div className="code">{v.voucherNo}</div>
                      {v.installment && (
                        <div className="subj-sub">Installment {v.installment.sequence}</div>
                      )}
                    </td>
                    <td className="col-hide-sm">{d10(v.snapshotJson?.dueDate ?? v.dueDate)}</td>
                    <td className="num col-hide-sm">{money(v.totalAmount)}</td>
                    <td className="num col-hide-sm">{money(received(v))}</td>
                    <td className="num">{money(remaining(v))}</td>
                    <td>
                      <StatusBadge
                        label={
                          paisa(pending(v)) > 0
                            ? `${money(pending(v))} pending approval`
                            : paisa(received(v)) > 0
                              ? "Partially paid"
                              : "Awaiting payment"
                        }
                        tone="warn"
                      />
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <button
                        type="button"
                        className="btn"
                        style={{ padding: "4px 10px", fontSize: 12 }}
                        disabled={remaining(v) <= 0}
                        onClick={() => setPayVoucher(v)}
                      >
                        Record payment
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!vouchers.isLoading && !vouchers.isError && rows.length === 0 && (
          <div
            className="card-body"
            style={{ textAlign: "center", color: "var(--ink-faint)", fontStyle: "italic" }}
          >
            No active challans are waiting for payment.
          </div>
        )}
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <PendingPayments />
      </div>

      {payVoucher && (
        <RecordPaymentDialog
          voucher={payVoucher}
          onClose={() => setPayVoucher(null)}
          onRecorded={(text) => {
            setPayVoucher(null);
            setNotice({ text, severity: "success" });
          }}
        />
      )}

      <Snackbar open={!!notice} autoHideDuration={4500} onClose={() => setNotice(null)} anchorOrigin={{ vertical: "bottom", horizontal: "center" }}>
        <Alert onClose={() => setNotice(null)} severity={notice?.severity ?? "info"} variant="filled">{notice?.text}</Alert>
      </Snackbar>
    </>
  );
}

function RecordPaymentDialog({
  voucher,
  onClose,
  onRecorded,
}: {
  voucher: FeeVoucher;
  onClose: () => void;
  onRecorded: (text: string) => void;
}) {
  const recordPayment = useRecordPayment();
  const [amount, setAmount] = useState(String(remaining(voucher)));
  const [reference, setReference] = useState("");
  // Kept for every retry of this dialog, so a lost answer cannot record it twice.
  const [requestId] = useState(() => crypto.randomUUID?.());
  const [error, setError] = useState<string | null>(null);

  const busy = recordPayment.isPending;
  const remainingPaisa = paisa(remaining(voucher));
  const amountPaisa = paisa(amount);
  const problem = !/^\d+(\.\d{1,2})?$/.test(amount.trim()) || amountPaisa <= 0
    ? "Enter an amount greater than zero, with at most 2 decimals."
    : amountPaisa > remainingPaisa
      ? `The amount cannot exceed the remaining ${money(remaining(voucher))}.`
      : null;
  const referenceMissing = reference.replace(/[^a-z0-9]/gi, "").length < 4;
  const leftPaisa = remainingPaisa - amountPaisa;

  const submit = async () => {
    setError(null);
    try {
      const recorded = await recordPayment.mutateAsync({
        studentFeeRecordId: voucher.studentFeeRecord?.id ?? voucher.studentFeeRecordId,
        voucherId: voucher.id,
        amount: amountPaisa / 100,
        method: "BANK",
        transactionRef: reference.trim(),
        requestId,
        paidAt: new Date().toISOString(),
        remarks: "Bank deposit recorded from the student's paid challan.",
      });
      onRecorded(
        `${money(recorded.amount)} recorded for ${voucher.voucherNo}. It counts once another person approves it.`,
      );
    } catch (e) {
      setError(errorText(e, "Could not record the payment."));
    }
  };

  return (
    <Dialog open onClose={busy ? undefined : onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Record payment for {voucher.voucherNo}</DialogTitle>
      <DialogContent dividers>
        <div style={{ display: "grid", gap: 16 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 6, fontSize: 13 }}>
            <span>Student</span>
            <b>{voucher.snapshotJson?.student?.name ?? "—"}</b>
            <span>Voucher total</span>
            <b>{money(voucher.totalAmount)}</b>
            <span>Received so far</span>
            <b>{money(received(voucher))}</b>
            {paisa(pending(voucher)) > 0 && (
              <>
                <span>Pending approval</span>
                <b>{money(pending(voucher))}</b>
              </>
            )}
            <span>Remaining</span>
            <b>{money(remaining(voucher))}</b>
          </div>
          <TextField
            label="Amount received"
            size="small"
            required
            autoFocus
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            disabled={busy}
            error={!!problem}
            helperText={
              problem ??
              (leftPaisa > 0
                ? `Partial payment: ${money(leftPaisa / 100)} will remain.`
                : "This settles the voucher in full once approved.")
            }
            slotProps={{ htmlInput: { inputMode: "decimal" } }}
          />
          <TextField
            label="Bank deposit reference"
            size="small"
            required
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            disabled={busy}
            helperText="The transaction or slip number printed by the bank. Each one can be used once."
            slotProps={{ htmlInput: { maxLength: 100, autoComplete: "off" } }}
          />
          {error && (
            <Alert severity="error">{error}</Alert>
          )}
        </div>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={busy}>Cancel</Button>
        <Button variant="contained" onClick={() => void submit()} disabled={busy || !!problem || referenceMissing}>
          {busy ? (
            <ButtonLoader label="Recording payment">Recording…</ButtonLoader>
          ) : (
            "Record payment"
          )}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
