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
import { useRecordPayment, useVouchers, useVerifyPayment } from "../hooks/useFinanceQueries";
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
const remaining = (v: FeeVoucher) => v.remainingAmount ?? v.totalAmount;

function errorText(e: unknown): string {
  const err = e as { response?: { data?: { message?: string | string[] } }; message?: string };
  const message = err.response?.data?.message;
  return Array.isArray(message)
    ? message.join(", ")
    : message ?? err.message ?? "Could not record the payment.";
}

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
            Students deposit fees at the bank and bring their paid challan here. Record the full or partial amount received.
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <span className="meta">
            {vouchers.isLoading
              ? "Loading…"
              : `${rows.length} challan${rows.length === 1 ? "" : "s"} awaiting verification`}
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
                        label={paisa(received(v)) > 0 ? "Partially paid" : "Awaiting verification"}
                        tone="warn"
                      />
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <button
                        type="button"
                        className="btn"
                        style={{ padding: "4px 10px", fontSize: 12 }}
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
            No active challans are waiting for verification.
          </div>
        )}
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
  const verifyPayment = useVerifyPayment();
  const [amount, setAmount] = useState(String(Number(remaining(voucher))));
  // Set once the payment is saved, so retrying a failed verification never
  // records the same money twice.
  const [savedPaymentId, setSavedPaymentId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const busy = recordPayment.isPending || verifyPayment.isPending;
  const remainingPaisa = paisa(remaining(voucher));
  const amountPaisa = paisa(amount);
  const problem = !/^\d+(\.\d{1,2})?$/.test(amount.trim()) || amountPaisa <= 0
    ? "Enter an amount greater than zero, with at most 2 decimals."
    : amountPaisa > remainingPaisa
      ? `The amount cannot exceed the remaining ${money(remaining(voucher))}.`
      : null;
  const leftPaisa = remainingPaisa - amountPaisa;

  const submit = async () => {
    setError(null);
    try {
      let paymentId = savedPaymentId;
      if (!paymentId) {
        // The bank has already received the money. Create the bank payment
        // entry, then verify it so the settlement logic updates the
        // installment, fee record, challan and reports together.
        const payment = await recordPayment.mutateAsync({
          studentFeeRecordId: voucher.studentFeeRecord?.id ?? voucher.studentFeeRecordId,
          voucherId: voucher.id,
          amount: amountPaisa / 100,
          method: "BANK",
          paidAt: new Date().toISOString(),
          remarks: "Bank deposit verified against the student's paid challan.",
        });
        paymentId = payment.id;
        setSavedPaymentId(paymentId);
      }
      await verifyPayment.mutateAsync(paymentId);
      onRecorded(
        leftPaisa > 0
          ? `${money(amountPaisa / 100)} recorded for ${voucher.voucherNo}. ${money(leftPaisa / 100)} still remaining.`
          : `Voucher ${voucher.voucherNo} marked paid.`,
      );
    } catch (e) {
      setError(errorText(e));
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
            disabled={busy || savedPaymentId !== null}
            error={!!problem}
            helperText={
              problem ??
              (leftPaisa > 0
                ? `Partial payment: ${money(leftPaisa / 100)} will remain.`
                : "This settles the voucher in full.")
            }
            slotProps={{ htmlInput: { inputMode: "decimal" } }}
          />
          {error && (
            <Alert severity="error">
              {error}
              {savedPaymentId && " The payment is saved but not verified yet. Try again to verify it."}
            </Alert>
          )}
        </div>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={busy}>Cancel</Button>
        <Button variant="contained" onClick={() => void submit()} disabled={busy || !!problem}>
          {busy ? (
            <ButtonLoader label="Recording payment">Recording…</ButtonLoader>
          ) : savedPaymentId ? (
            "Verify payment"
          ) : (
            "Record payment"
          )}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
