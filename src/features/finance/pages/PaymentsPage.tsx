import { useState } from "react";
import { Alert, Button, Chip, Snackbar, type AlertColor } from "@mui/material";
import { useRecordPayment, useVouchers, useVerifyPayment } from "../hooks/useFinanceQueries";
import type { FeeVoucher } from "../../../api/finance";

const money = (v: string | number) => Number(v).toLocaleString("en-PK", { minimumFractionDigits: 2 });
const d10 = (v?: string | null) => (v ? v.slice(0, 10) : "—");

function isActive(v: FeeVoucher): boolean {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return v.status === "ISSUED" && v.effectiveStatus !== "EXPIRED" && !v.blocked &&
    new Date(v.dueDate).getTime() >= today.getTime();
}

export default function PaymentsPage() {
  const vouchers = useVouchers({ status: "ISSUED", limit: 100 });
  const recordPayment = useRecordPayment();
  const verifyPayment = useVerifyPayment();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ text: string; severity: AlertColor } | null>(null);
  const rows = (vouchers.data?.data ?? []).filter(isActive);

  const markPaid = async (voucher: FeeVoucher) => {
    const studentFeeRecordId = voucher.studentFeeRecord?.id ?? voucher.studentFeeRecordId;
    setBusyId(voucher.id);
    try {
      // The bank has already received the money. Create the bank payment entry,
      // then immediately verify it so existing settlement logic updates the
      // installment, fee record, challan and reports together.
      const payment = await recordPayment.mutateAsync({
        studentFeeRecordId,
        voucherId: voucher.id,
        amount: Number(voucher.totalAmount),
        method: "BANK",
        paidAt: new Date().toISOString(),
        remarks: "Bank deposit verified against the student's paid challan.",
      });
      await verifyPayment.mutateAsync(payment.id);
      setNotice({ text: `Voucher ${voucher.voucherNo} marked paid.`, severity: "success" });
    } catch (e) {
      const err = e as { response?: { data?: { message?: string | string[] } }; message?: string };
      const message = err.response?.data?.message;
      setNotice({
        text: Array.isArray(message) ? message.join(", ") : message ?? err.message ?? "Could not update voucher status.",
        severity: "error",
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <div className="topbar">
        <div>
          <h1>Payments</h1>
          <div className="today">
            Students deposit fees at the bank and bring their paid challan here. Confirm the challan to update its status.
          </div>
        </div>
      </div>

      {vouchers.isLoading && <div className="empty-note">Loading active vouchers…</div>}
      {vouchers.isError && <div className="empty-note">Could not load active vouchers.</div>}
      {rows.length > 0 && (
        <div className="card">
          <div className="card-body">
            <div className="table-scroll">
              <table className="table">
                <thead><tr><th>Student</th><th>Registration</th><th>Challan</th><th>Due</th><th>Amount</th><th>Status</th><th></th></tr></thead>
                <tbody>
                  {rows.map((v) => (
                    <tr key={v.id}>
                      <td>{v.snapshotJson?.student?.name ?? "—"}</td>
                      <td>{v.snapshotJson?.student?.regNo ?? "—"}</td>
                      <td>{v.voucherNo}{v.installment ? ` · Installment ${v.installment.sequence}` : ""}</td>
                      <td>{d10(v.snapshotJson?.dueDate ?? v.dueDate)}</td>
                      <td>{money(v.totalAmount)} PKR</td>
                      <td><Chip size="small" label="Awaiting challan verification" color="warning" /></td>
                      <td>
                        <Button size="small" variant="contained" disabled={busyId !== null} onClick={() => void markPaid(v)}>
                          {busyId === v.id ? "Updating…" : "Confirm paid"}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
      {!vouchers.isLoading && !vouchers.isError && rows.length === 0 && (
        <div className="empty-note">No active challans are waiting for verification.</div>
      )}

      <Snackbar open={!!notice} autoHideDuration={4500} onClose={() => setNotice(null)} anchorOrigin={{ vertical: "bottom", horizontal: "center" }}>
        <Alert onClose={() => setNotice(null)} severity={notice?.severity ?? "info"} variant="filled">{notice?.text}</Alert>
      </Snackbar>
    </>
  );
}
