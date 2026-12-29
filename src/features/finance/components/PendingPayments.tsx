import { useState } from "react";
import { Alert, Snackbar, type AlertColor } from "@mui/material";
import type { PaymentRecord } from "../../../api/finance";
import ConfirmationDialog from "../../../components/modals/ConfirmationDialog";
import { TableSkeleton } from "../../../components/loading";
import { useAuth } from "../../../hooks/useAuth";
import { useIsAdmin } from "../../../hooks/useIsAdmin";
import {
  formatInstitutionCurrency,
  formatInstitutionDate,
} from "../../../shared/institution/InstitutionSettingsProvider";
import { errorText } from "../errorText";
import { usePayments, useRejectPayment, useVerifyPayment } from "../hooks/useFinanceQueries";

const HEADERS = ["Student", "Challan", "Paid on", "Method / reference", "Amount", "Recorded by", ""];

/**
 * Recorded payments waiting to be approved or rejected. Finance officers cannot
 * approve their own; admins can.
 */
export default function PendingPayments() {
  const { user } = useAuth();
  const isAdmin = useIsAdmin();
  const payments = usePayments({ status: "PENDING", limit: 100 });
  const verify = useVerifyPayment();
  const reject = useRejectPayment();
  const [target, setTarget] = useState<{ payment: PaymentRecord; approve: boolean } | null>(null);
  const [notice, setNotice] = useState<{ text: string; severity: AlertColor } | null>(null);

  const rows = payments.data?.data ?? [];
  const total = payments.data?.meta?.total ?? rows.length;
  const busy = verify.isPending || reject.isPending;

  const decide = async () => {
    if (!target) return;
    const amount = formatInstitutionCurrency(target.payment.amount);
    try {
      await (target.approve ? verify : reject).mutateAsync(target.payment.id);
      setNotice({
        text: `Payment of ${amount} ${target.approve ? "approved" : "rejected"}.`,
        severity: target.approve ? "success" : "info",
      });
    } catch (e) {
      setNotice({ text: errorText(e, "Could not update the payment."), severity: "error" });
    } finally {
      setTarget(null);
    }
  };

  return (
    <>
      <div className="card-head">
        <span className="meta">
          {payments.isLoading
            ? "Loading…"
            : `${total} payment${total === 1 ? "" : "s"} pending approval${
                total > rows.length ? ` · showing ${rows.length}` : ""
              }`}
        </span>
      </div>

      {payments.isLoading && (
        <TableSkeleton label="Loading pending payments" headers={HEADERS} rightAligned={[4]} rows={3} />
      )}

      {payments.isError && (
        <div className="card-body">
          <div className="notice error" role="alert" style={{ marginBottom: 12 }}>
            Could not load pending payments.
          </div>
          <button type="button" className="btn secondary" onClick={() => void payments.refetch()}>
            Retry
          </button>
        </div>
      )}

      {payments.isSuccess && rows.length === 0 && (
        <div
          className="card-body"
          style={{ textAlign: "center", color: "var(--ink-faint)", fontStyle: "italic" }}
        >
          No payments are waiting for approval.
        </div>
      )}

      {rows.length > 0 && (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Student</th>
                <th>Challan</th>
                <th className="col-hide-sm">Paid on</th>
                <th>Method / reference</th>
                <th className="num">Amount</th>
                <th>Recorded by</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => {
                const student = p.studentFeeRecord?.student;
                const recorder = p.receivedBy?.username ?? p.receivedByName;
                const own = !!recorder && recorder === user?.username;
                return (
                  <tr key={p.id}>
                    <td>
                      <div className="subj-title">
                        {student ? `${student.firstName} ${student.lastName ?? ""}`.trim() : "—"}
                      </div>
                      <div className="subj-sub">{student?.stdRegNumber}</div>
                    </td>
                    <td className="code">{p.voucher?.voucherNo ?? "—"}</td>
                    <td className="col-hide-sm" style={{ whiteSpace: "nowrap" }}>
                      {formatInstitutionDate(p.paidAt)}
                    </td>
                    <td>
                      <div>{p.method}</div>
                      <div className="subj-sub code">{p.transactionRef}</div>
                    </td>
                    <td className="num">
                      {formatInstitutionCurrency(p.amount)}
                      {Number(p.fineAmount) > 0 && (
                        <div className="subj-sub">
                          adds a fine of {formatInstitutionCurrency(p.fineAmount)}
                        </div>
                      )}
                    </td>
                    <td>{own ? "You" : recorder ?? "—"}</td>
                    <td>
                      <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                        {(isAdmin || !own) && (
                          <button
                            type="button"
                            className="btn"
                            style={{ padding: "4px 10px", fontSize: 12 }}
                            disabled={busy}
                            onClick={() => setTarget({ payment: p, approve: true })}
                          >
                            Approve
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn secondary"
                          style={{ padding: "4px 10px", fontSize: 12 }}
                          disabled={busy}
                          onClick={() => setTarget({ payment: p, approve: false })}
                        >
                          Reject
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmationDialog
        open={!!target}
        title={target?.approve ? "Approve payment" : "Reject payment"}
        message={
          target?.approve
            ? `Confirm that ${formatInstitutionCurrency(target.payment.amount)} was really received${
                target.payment.transactionRef
                  ? ` under reference ${target.payment.transactionRef}`
                  : ""
              }. It will be applied to the student's fee.`
            : "The payment will not count towards the student's fee."
        }
        confirmLabel={target?.approve ? "Approve payment" : "Reject payment"}
        tone={target?.approve ? "primary" : "danger"}
        loading={busy}
        onCancel={() => setTarget(null)}
        onConfirm={() => void decide()}
      />

      <Snackbar
        open={!!notice}
        autoHideDuration={6000}
        onClose={() => setNotice(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert onClose={() => setNotice(null)} severity={notice?.severity ?? "info"} variant="filled">
          {notice?.text}
        </Alert>
      </Snackbar>
    </>
  );
}
