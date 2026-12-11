import { useState } from "react";
import { Alert, Snackbar, type AlertColor } from "@mui/material";
import ConfirmationDialog from "../../../components/modals/ConfirmationDialog";
import { useRecordPayment, useVouchers, useVerifyPayment } from "../hooks/useFinanceQueries";
import type { FeeVoucher } from "../../../api/finance";
import { TableSkeleton } from "../../../components/loading";
import StatusBadge from "../components/StatusBadge";
import { formatInstitutionCurrency, formatInstitutionDate, institutionDateKey } from "../../../shared/institution/InstitutionSettingsProvider";

const money = (v: string | number) => formatInstitutionCurrency(v);
const d10 = (v?: string | null) => formatInstitutionDate(v);

function isActive(v: FeeVoucher): boolean {
  return v.status === "ISSUED" && v.effectiveStatus !== "EXPIRED" && !v.blocked &&
    institutionDateKey(v.dueDate) >= institutionDateKey(new Date());
}

export default function PaymentsPage() {
  const vouchers = useVouchers({ status: "ISSUED", limit: 100 });
  const recordPayment = useRecordPayment();
  const verifyPayment = useVerifyPayment();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmVoucher, setConfirmVoucher] = useState<FeeVoucher | null>(null);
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
            headers={["Student", "Registration", "Challan", "Due", "Amount", "Status", ""]}
            rightAligned={[4]}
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
                  <th className="num">Amount</th>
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
                    <td className="num">{money(v.totalAmount)}</td>
                    <td><StatusBadge label="Awaiting verification" tone="warn" /></td>
                    <td style={{ textAlign: "right" }}>
                      <button
                        type="button"
                        className="btn"
                        style={{ padding: "4px 10px", fontSize: 12 }}
                        disabled={busyId !== null}
                        onClick={() => setConfirmVoucher(v)}
                      >
                        {busyId === v.id ? "Updating…" : "Confirm paid"}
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

      {/* Recording a payment cannot be undone from here, so ask first. */}
      <ConfirmationDialog
        open={!!confirmVoucher}
        title="Confirm payment received"
        message={
          confirmVoucher
            ? `Mark challan ${confirmVoucher.voucherNo} (${money(confirmVoucher.totalAmount)}) as paid? This records a verified bank payment and updates the student's fee record.`
            : ""
        }
        confirmLabel="Confirm paid"
        onCancel={() => setConfirmVoucher(null)}
        onConfirm={() => {
          const target = confirmVoucher;
          setConfirmVoucher(null);
          if (target) void markPaid(target);
        }}
      />

      <Snackbar open={!!notice} autoHideDuration={4500} onClose={() => setNotice(null)} anchorOrigin={{ vertical: "bottom", horizontal: "center" }}>
        <Alert onClose={() => setNotice(null)} severity={notice?.severity ?? "info"} variant="filled">{notice?.text}</Alert>
      </Snackbar>
    </>
  );
}
