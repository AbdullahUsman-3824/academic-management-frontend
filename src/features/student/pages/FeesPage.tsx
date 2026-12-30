import { useStudentActiveVoucher, useStudentFeeHistory, useStudentFeeStatus } from "../hooks/useStudentQueries";
import { myVoucherPrintUrl } from "../api/student.api";
import type { StudentFeeRecordItem } from "../types/student.types";
import { formatInstitutionCurrency, formatInstitutionDate } from "../../../shared/institution/InstitutionSettingsProvider";
import { CardSkeleton, Skeleton } from "../../../components/loading";

const money = (v: string | number | null | undefined) => formatInstitutionCurrency(v);
const d10 = (v?: string | null) => formatInstitutionDate(v);

const STATUS_LABEL: Record<string, string> = {
  PENDING: "Pending",
  PARTIAL: "Partially paid",
  PAID: "Paid",
  OVERDUE: "Overdue",
  CANCELLED: "Cancelled",
};

function RecordCard({ r }: { r: StudentFeeRecordItem }) {
  return (
    <div className="card" style={{ marginBottom: 14 }}>
      <div className="card-body">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10, flexWrap: "wrap" }}>
          <div>
            <strong>{r.planName ?? "Fee record"}</strong>
            <div className="today">
              {r.sessionName ?? "—"}
              {r.semesterNumber != null ? ` · Semester ${r.semesterNumber}` : ""}
            </div>
          </div>
          <span className={`status ${r.status === "PAID" ? "active" : r.status === "OVERDUE" ? "inactive" : "pending"}`}>
            {STATUS_LABEL[r.status] ?? r.status}
          </span>
        </div>

        <table className="table" style={{ marginTop: 10 }}>
          <tbody>
            <tr><td>Total</td><td className="amount">{money(r.totalAmount)}</td></tr>
            {Number(r.discountAmount) > 0 && (
              <tr><td>Discount / scholarship</td><td className="amount">− {money(r.discountAmount)}</td></tr>
            )}
            {Number(r.fineAmount) > 0 && (
              <tr><td>Late fine</td><td className="amount">+ {money(r.fineAmount)}</td></tr>
            )}
            <tr><td>Paid</td><td className="amount">{money(r.paidAmount)}</td></tr>
            <tr><td><strong>Outstanding</strong></td><td className="amount"><strong>{money(r.outstanding)}</strong></td></tr>
          </tbody>
        </table>

        {r.installments.length > 0 && (
          <div className="table-scroll" style={{ marginTop: 10 }}>
            <table className="table">
              <thead>
                <tr><th>Installment</th><th>Amount</th><th>Paid</th><th>Status</th></tr>
              </thead>
              <tbody>
                {r.installments.map((i) => (
                  <tr key={i.id}>
                    <td>#{i.sequence}</td>
                    <td className="amount">{money(Number(i.amount) + Number(i.fineAmount))}</td>
                    <td className="amount">{money(i.paidAmount)}</td>
                    <td>{STATUS_LABEL[i.status] ?? i.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function FeesPage() {
  const status = useStudentFeeStatus();
  const voucher = useStudentActiveVoucher();
  const history = useStudentFeeHistory();

  const active = voucher.data;

  return (
    <>
      <div className="topbar">
        <div>
          <h1>Fees</h1>
          <div className="today">Your fee status, current challan and payment history.</div>
        </div>
      </div>

      {/* Latest challan — expired ones stay visible (status only, not downloadable). */}
      {voucher.isLoading && (
        <div className="card" style={{ marginBottom: 14 }} aria-busy="true">
          <div className="card-body" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <Skeleton width={130} height={20} shape="pill" />
            <Skeleton width="32%" height={16} />
            <Skeleton width="55%" height={10} />
            <Skeleton width="40%" height={10} />
          </div>
        </div>
      )}
      {active && (
        <div
          className="card"
          style={{
            marginBottom: 14,
            borderColor: active.state === "EXPIRED" ? "#b91c1c" : "#145c43",
          }}
        >
          <div className="card-body">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", flexWrap: "wrap", gap: 10 }}>
              <div>
                <span className={`status ${active.state === "EXPIRED" ? "inactive" : "active"}`}>
                  {active.state === "EXPIRED" ? "Expired challan" : "Active challan"}
                </span>
                <h3 style={{ margin: "8px 0 2px" }}>{active.voucherNo}</h3>
                <div className="today">
                  Total payable <strong>{money(active.totalAmount)}</strong>
                  {active.installmentSequence != null ? ` · Installment #${active.installmentSequence}` : ""}
                  {Number(active.fineAmount) > 0 && ` · includes fine ${money(active.fineAmount)}`}
                </div>
                <div className="today">Due date {d10(active.dueDate)}</div>
              </div>
              {active.state === "ACTIVE" && (
                <button
                  type="button"
                  className="btn"
                  onClick={() => window.open(myVoucherPrintUrl(active.id), "_blank", "noopener")}
                >
                  Print / Download challan
                </button>
              )}
            </div>
            {active.state === "EXPIRED" && (
              <p style={{ marginTop: 10, marginBottom: 0, color: "#b91c1c" }}>
                {active.message ??
                  "This challan has expired and can no longer be downloaded. Please contact the Finance office to get a new challan with the late fine."}
              </p>
            )}
          </div>
        </div>
      )}
      {voucher.data === null && !voucher.isLoading && (
        <div className="card" style={{ marginBottom: 14 }}>
          <div className="card-body">
            <span className="status pending">No active challan</span>
            <p style={{ marginTop: 8, color: "#6b7280" }}>
              You currently have no challan issued. If a payment is due, please collect
              a challan from the Finance department.
            </p>
          </div>
        </div>
      )}

      {/* Totals */}
      {status.data && (
        <div className="card" style={{ marginBottom: 14 }}>
          <div className="card-body" style={{ display: "flex", gap: 28, flexWrap: "wrap" }}>
            <div>
              <div className="today">Total outstanding</div>
              <strong style={{ fontSize: 20 }}>{money(status.data.totals.outstanding)}</strong>
            </div>
            <div>
              <div className="today">Total paid</div>
              <strong style={{ fontSize: 20 }}>{money(status.data.totals.paid)}</strong>
            </div>
            {Number(status.data.totals.fine) > 0 && (
              <div>
                <div className="today">Late fines</div>
                <strong style={{ fontSize: 20 }}>{money(status.data.totals.fine)}</strong>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Records */}
      {status.isLoading && <CardSkeleton count={2} label="Loading fee information" />}
      {status.data && status.data.records.length === 0 && (
        <div className="empty-note">No fee records have been assigned to you yet.</div>
      )}
      {status.data?.records.map((r) => <RecordCard key={r.id} r={r} />)}

      {/* Payment history */}
      {history.data && history.data.length > 0 && (
        <div className="card">
          <div className="card-body">
            <h3 style={{ marginTop: 0 }}>Payment history</h3>
            <div className="table-scroll">
              <table className="table">
                <thead>
                  <tr><th>Date</th><th>Challan</th><th>Amount</th><th>Method</th><th>Status</th><th>Reference</th></tr>
                </thead>
                <tbody>
                  {history.data.map((p) => (
                    <tr key={p.id}>
                      <td>{d10(p.paidAt)}</td>
                      <td>{p.voucherNo ?? "—"}</td>
                      <td className="amount">{money(p.amount)}</td>
                      <td>{p.method}</td>
                      <td>{p.status}</td>
                      <td>{p.transactionRef ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default FeesPage;
