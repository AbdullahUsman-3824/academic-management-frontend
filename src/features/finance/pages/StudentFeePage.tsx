import { useNavigate, useParams } from "react-router-dom";
import { Chip } from "@mui/material";
import { useStudentFeeOverview } from "../hooks/useFinanceQueries";
import type { VoucherStatus } from "../../../api/finance";

const money = (v: string | number | null | undefined) =>
  Number(v ?? 0).toLocaleString("en-PK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
const d10 = (v?: string | null) => (v ? String(v).slice(0, 10) : "—");

type ChipColor =
  | "default"
  | "primary"
  | "secondary"
  | "success"
  | "error"
  | "info"
  | "warning";

const RECORD_STATUS: Record<string, { label: string; color: ChipColor }> = {
  PENDING: { label: "Pending", color: "warning" },
  PARTIAL: { label: "Partially paid", color: "warning" },
  PAID: { label: "Paid", color: "success" },
  OVERDUE: { label: "Overdue", color: "error" },
  CANCELLED: { label: "Cancelled", color: "default" },
};

const VOUCHER_STATUS: Record<VoucherStatus | "EXPIRED", { label: string; color: ChipColor }> = {
  ISSUED: { label: "Issued", color: "info" },
  PAID: { label: "Paid", color: "success" },
  EXPIRED: { label: "Expired", color: "error" },
  CANCELLED: { label: "Cancelled", color: "default" },
  REISSUED: { label: "Reissued", color: "warning" },
};

const PAYMENT_STATUS: Record<string, { label: string; color: ChipColor }> = {
  PENDING: { label: "Pending", color: "warning" },
  VERIFIED: { label: "Verified", color: "success" },
  REJECTED: { label: "Rejected", color: "error" },
  REVERSED: { label: "Reversed", color: "error" },
};

function Tile({
  label,
  value,
  sub,
  color,
}: {
  label: string;
  value: string;
  sub?: string;
  color?: string;
}) {
  return (
    <div className="card" style={{ flex: "1 1 200px" }}>
      <div className="card-body">
        <div className="today">{label}</div>
        <div style={{ fontSize: 22, fontWeight: 800, color }}>{value}</div>
        {sub && <div className="today">{sub}</div>}
      </div>
    </div>
  );
}

export default function StudentFeePage() {
  const { studentId } = useParams();
  const navigate = useNavigate();
  const query = useStudentFeeOverview(studentId ?? null);
  const data = query.data;

  const voucherRows =
    data?.records
      .flatMap((r) =>
        r.vouchers.map((v) => ({
          ...v,
          semesterNumber: r.semesterNumber,
        })),
      )
      .sort((a, b) => b.voucherNo.localeCompare(a.voucherNo)) ?? [];

  return (
    <>
      <div className="topbar">
        <div>
          <h1>{data ? data.student.name : "Student fee"}</h1>
          <div className="today">
            {data
              ? [
                  data.student.stdRegNumber,
                  data.student.batch?.name ?? "No batch",
                  data.student.batch
                    ? `${data.student.batch.programDuration} year programme`
                    : null,
                ]
                  .filter(Boolean)
                  .join(" · ")
              : "Fee history, challans, payments and projected future fees."}
          </div>
        </div>
        <button type="button" className="btn secondary" onClick={() => navigate(-1)}>
          Back
        </button>
      </div>

      {query.isLoading && <div className="empty-note">Loading student fee picture…</div>}
      {query.isError && (
        <div className="empty-note">Unable to load this student's fee details.</div>
      )}

      {data && (
        <>
          <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginBottom: 14 }}>
            <Tile label="Paid to date" value={`PKR ${money(data.summary.paid)}`} color="#145c43" />
            <Tile
              label="Outstanding"
              value={`PKR ${money(data.summary.outstanding)}`}
              color={Number(data.summary.outstanding) > 0 ? "#b42318" : undefined}
            />
            <Tile
              label="Challans"
              value={`${data.summary.vouchers.issued} issued`}
              sub={`${data.summary.vouchers.paid} paid · ${data.summary.vouchers.expired} expired`}
            />
            <Tile
              label="Installments"
              value={`${data.summary.installments.paid} / ${data.summary.installments.total}`}
              sub={`${data.summary.installments.pending} pending`}
            />
            <Tile
              label="Future payable"
              value={`PKR ${money(data.future.total)}`}
              sub={
                data.future.available
                  ? `${data.future.semesters.length} semester(s) not assigned yet`
                  : "Not projected"
              }
            />
          </div>

          {/* Assigned fee records */}
          <div className="card" style={{ marginBottom: 14 }}>
            <div className="card-body">
              <h3 style={{ marginTop: 0 }}>Assigned fee records</h3>
              {data.records.length === 0 ? (
                <div className="empty-note">No fee has been assigned to this student yet.</div>
              ) : (
                <div className="table-scroll">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Session</th>
                        <th>Semester</th>
                        <th>Billed</th>
                        <th>Scholarship</th>
                        <th>Fine</th>
                        <th>Paid</th>
                        <th>Outstanding</th>
                        <th>Installments</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.records.map((r) => {
                        const paidInstallments = r.installments.filter(
                          (i) => i.status === "PAID",
                        ).length;
                        const status = RECORD_STATUS[r.status] ?? {
                          label: r.status,
                          color: "default" as ChipColor,
                        };
                        return (
                          <tr key={r.id}>
                            <td>
                              {r.sessionName ?? "—"}
                              {r.academicYear ? ` (${r.academicYear})` : ""}
                            </td>
                            <td>{r.semesterNumber ?? "—"}</td>
                            <td className="amount">{money(r.totalAmount)}</td>
                            <td className="amount">{money(r.discountAmount)}</td>
                            <td className="amount">{money(r.fineAmount)}</td>
                            <td className="amount">{money(r.paidAmount)}</td>
                            <td className="amount">{money(r.outstanding)}</td>
                            <td>
                              {r.installmentCount > 0
                                ? `${paidInstallments} / ${r.installmentCount}`
                                : "—"}
                            </td>
                            <td>
                              <Chip size="small" color={status.color} label={status.label} />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* Challans */}
          <div className="card" style={{ marginBottom: 14 }}>
            <div className="card-body">
              <h3 style={{ marginTop: 0 }}>Fee challans</h3>
              {voucherRows.length === 0 ? (
                <div className="empty-note">No challan has been issued to this student.</div>
              ) : (
                <div className="table-scroll">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Challan No</th>
                        <th>Semester</th>
                        <th>Installment</th>
                        <th>Total</th>
                        <th>Due date</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {voucherRows.map((v) => {
                        const status = VOUCHER_STATUS[v.status] ?? {
                          label: v.status,
                          color: "default" as ChipColor,
                        };
                        return (
                          <tr key={v.id}>
                            <td>{v.voucherNo}</td>
                            <td>{v.semesterNumber ?? "—"}</td>
                            <td>{v.installmentSequence ? `#${v.installmentSequence}` : "—"}</td>
                            <td className="amount">{money(v.totalAmount)}</td>
                            <td>{d10(v.dueDate)}</td>
                            <td>
                              <Chip size="small" color={status.color} label={status.label} />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* Payments */}
          <div className="card" style={{ marginBottom: 14 }}>
            <div className="card-body">
              <h3 style={{ marginTop: 0 }}>Payments</h3>
              {data.payments.length === 0 ? (
                <div className="empty-note">No payment has been recorded for this student.</div>
              ) : (
                <div className="table-scroll">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Paid on</th>
                        <th>Amount</th>
                        <th>Method</th>
                        <th>Reference</th>
                        <th>Challan</th>
                        <th>Installment</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.payments.map((p) => {
                        const status = PAYMENT_STATUS[p.status] ?? {
                          label: p.status,
                          color: "warning" as ChipColor,
                        };
                        return (
                          <tr key={p.id}>
                            <td>{d10(p.paidAt)}</td>
                            <td className="amount">{money(p.amount)}</td>
                            <td>{p.method}</td>
                            <td>{p.transactionRef ?? "—"}</td>
                            <td>{p.voucherNo ?? "—"}</td>
                            <td>{p.installmentSequence ? `#${p.installmentSequence}` : "—"}</td>
                            <td>
                              <Chip size="small" color={status.color} label={status.label} />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* Future projections */}
          <div className="card">
            <div className="card-body">
              <h3 style={{ marginTop: 0 }}>Future payments — not assigned yet</h3>
              {!data.future.available ? (
                <div className="empty-note">
                  {data.future.note ?? "A projected fee could not be calculated."}
                </div>
              ) : data.future.semesters.length === 0 ? (
                <div className="empty-note">
                  Every semester of the programme has already been assigned.
                </div>
              ) : (
                <>
                  <div className="today" style={{ marginBottom: 10 }}>
                    Projected from the batch fee structure and this student's active
                    scholarships. These semesters have no fee record yet.
                  </div>
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Semester</th>
                        <th>Billed</th>
                        <th>Scholarship</th>
                        <th>Payable</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.future.semesters.map((s) => (
                        <tr key={s.semesterNumber}>
                          <td>Semester {s.semesterNumber}</td>
                          <td className="amount">{money(s.totalAmount)}</td>
                          <td className="amount">{money(s.discountAmount)}</td>
                          <td className="amount">{money(s.netAmount)}</td>
                        </tr>
                      ))}
                      <tr>
                        <td>
                          <strong>Total</strong>
                        </td>
                        <td />
                        <td />
                        <td className="amount">
                          <strong>{money(data.future.total)}</strong>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </>
              )}
            </div>
          </div>
        </>
      )}
    </>
  );
}
