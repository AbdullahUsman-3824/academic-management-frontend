import type { ReactNode } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useStudentFeeOverview } from "../hooks/useFinanceQueries";
import type { VoucherStatus } from "../../../api/finance";
import { KpiSkeleton, TableSkeleton } from "../../admin/components/Skeleton";
import StatusBadge, { type BadgeTone } from "../components/StatusBadge";

const money = (v: string | number | null | undefined) =>
  Number(v ?? 0).toLocaleString("en-PK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
const d10 = (v?: string | null) => (v ? String(v).slice(0, 10) : "—");

type Badge = { label: string; tone: BadgeTone };

const RECORD_STATUS: Record<string, Badge> = {
  PENDING: { label: "Pending", tone: "warn" },
  PARTIAL: { label: "Partially paid", tone: "warn" },
  PAID: { label: "Paid", tone: "ok" },
  OVERDUE: { label: "Overdue", tone: "bad" },
  CANCELLED: { label: "Cancelled", tone: "neutral" },
};

const VOUCHER_STATUS: Record<VoucherStatus | "EXPIRED", Badge> = {
  ISSUED: { label: "Issued", tone: "info" },
  PAID: { label: "Paid", tone: "ok" },
  EXPIRED: { label: "Expired", tone: "bad" },
  CANCELLED: { label: "Cancelled", tone: "neutral" },
  REISSUED: { label: "Reissued", tone: "warn" },
};

const PAYMENT_STATUS: Record<string, Badge> = {
  PENDING: { label: "Pending", tone: "warn" },
  VERIFIED: { label: "Verified", tone: "ok" },
  REJECTED: { label: "Rejected", tone: "bad" },
  REVERSED: { label: "Reversed", tone: "bad" },
};

const badgeFor = (map: Record<string, Badge>, key: string, fallback: BadgeTone) => {
  const b = map[key] ?? { label: key, tone: fallback };
  return <StatusBadge label={b.label} tone={b.tone} />;
};

function Kpi({
  label,
  value,
  sub,
  tone,
}: {
  label: string;
  value: string;
  sub?: string;
  tone?: "ok" | "bad";
}) {
  const color = tone === "ok" ? "var(--green-900)" : tone === "bad" ? "var(--red)" : undefined;
  return (
    <div className="kpi-card">
      <div className="kpi-label">{label}</div>
      <div className="kpi-value" style={{ color }}>{value}</div>
      {sub && <div className="kpi-sub">{sub}</div>}
    </div>
  );
}

function Section({ title, sub, children }: { title: string; sub?: string; children: ReactNode }) {
  return (
    <section className="card" style={{ marginBottom: 16 }}>
      <div className="card-head">
        <h2>{title}</h2>
        {sub && <span className="meta">{sub}</span>}
      </div>
      {children}
    </section>
  );
}

const Empty = ({ children }: { children: ReactNode }) => (
  <div className="card-body" style={{ textAlign: "center", color: "var(--ink-faint)", fontStyle: "italic" }}>
    {children}
  </div>
);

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
          ← Back
        </button>
      </div>

      {query.isLoading && (
        <div role="status" aria-busy="true" aria-label="Loading student fee details">
          <KpiSkeleton count={5} />
          <section className="card" style={{ marginBottom: 16 }}>
            <div className="card-head"><h2>Assigned fee records</h2></div>
            <TableSkeleton
              headers={["Session", "Semester", "Billed", "Scholarship", "Fine", "Paid", "Outstanding", "Installments", "Status"]}
              rightAligned={[2, 3, 4, 5, 6]}
              rows={3}
            />
          </section>
        </div>
      )}

      {query.isError && (
        <div className="notice error" role="alert">
          Unable to load this student's fee details.
          <button
            type="button"
            className="btn secondary sm"
            style={{ marginLeft: 12 }}
            onClick={() => void query.refetch()}
          >
            Retry
          </button>
        </div>
      )}

      {data && (
        <>
          <div className="kpi-grid">
            <Kpi label="Paid to date" value={`PKR ${money(data.summary.paid)}`} tone="ok" />
            <Kpi
              label="Outstanding"
              value={`PKR ${money(data.summary.outstanding)}`}
              tone={Number(data.summary.outstanding) > 0 ? "bad" : undefined}
            />
            <Kpi
              label="Challans"
              value={`${data.summary.vouchers.issued} issued`}
              sub={`${data.summary.vouchers.paid} paid · ${data.summary.vouchers.expired} expired`}
            />
            <Kpi
              label="Installments"
              value={`${data.summary.installments.paid} / ${data.summary.installments.total}`}
              sub={`${data.summary.installments.pending} pending`}
            />
            <Kpi
              label="Future payable"
              value={`PKR ${money(data.future.total)}`}
              sub={
                data.future.available
                  ? `${data.future.semesters.length} semester(s) not assigned yet`
                  : "Not projected"
              }
            />
          </div>

          <Section title="Assigned fee records">
            {data.records.length === 0 ? (
              <Empty>No fee has been assigned to this student yet.</Empty>
            ) : (
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Session</th>
                      <th>Semester</th>
                      <th className="num">Billed</th>
                      <th className="num">Scholarship</th>
                      <th className="num">Fine</th>
                      <th className="num">Paid</th>
                      <th className="num">Outstanding</th>
                      <th>Installments</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.records.map((r) => {
                      const paidInstallments = r.installments.filter(
                        (i) => i.status === "PAID",
                      ).length;
                      return (
                        <tr key={r.id}>
                          <td>
                            <div className="subj-title">{r.sessionName ?? "—"}</div>
                            {r.academicYear && <div className="subj-sub">{r.academicYear}</div>}
                          </td>
                          <td>{r.semesterNumber ?? "—"}</td>
                          <td className="num">{money(r.totalAmount)}</td>
                          <td className="num">{money(r.discountAmount)}</td>
                          <td className="num">{money(r.fineAmount)}</td>
                          <td className="num">{money(r.paidAmount)}</td>
                          <td className="num" style={Number(r.outstanding) > 0 ? { color: "var(--red)", fontWeight: 600 } : undefined}>
                            {money(r.outstanding)}
                          </td>
                          <td>
                            {r.installmentCount > 0
                              ? `${paidInstallments} / ${r.installmentCount}`
                              : "—"}
                          </td>
                          <td>{badgeFor(RECORD_STATUS, r.status, "neutral")}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Section>

          <Section title="Fee challans" sub={`${voucherRows.length} total`}>
            {voucherRows.length === 0 ? (
              <Empty>No challan has been issued to this student.</Empty>
            ) : (
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Challan No</th>
                      <th>Semester</th>
                      <th>Installment</th>
                      <th className="num">Total</th>
                      <th>Due date</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {voucherRows.map((v) => (
                      <tr key={v.id}>
                        <td className="code">{v.voucherNo}</td>
                        <td>{v.semesterNumber ?? "—"}</td>
                        <td>{v.installmentSequence ? `#${v.installmentSequence}` : "—"}</td>
                        <td className="num">{money(v.totalAmount)}</td>
                        <td>{d10(v.dueDate)}</td>
                        <td>{badgeFor(VOUCHER_STATUS, v.status, "neutral")}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Section>

          <Section title="Payments" sub={`${data.payments.length} recorded`}>
            {data.payments.length === 0 ? (
              <Empty>No payment has been recorded for this student.</Empty>
            ) : (
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Paid on</th>
                      <th className="num">Amount</th>
                      <th>Method</th>
                      <th className="col-hide-sm">Reference</th>
                      <th>Challan</th>
                      <th className="col-hide-sm">Installment</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.payments.map((p) => (
                      <tr key={p.id}>
                        <td>{d10(p.paidAt)}</td>
                        <td className="num">{money(p.amount)}</td>
                        <td>{p.method}</td>
                        <td className="code col-hide-sm">{p.transactionRef ?? "—"}</td>
                        <td className="code">{p.voucherNo ?? "—"}</td>
                        <td className="col-hide-sm">{p.installmentSequence ? `#${p.installmentSequence}` : "—"}</td>
                        <td>{badgeFor(PAYMENT_STATUS, p.status, "warn")}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Section>

          <Section title="Future payments — not assigned yet">
            {!data.future.available ? (
              <Empty>{data.future.note ?? "A projected fee could not be calculated."}</Empty>
            ) : data.future.semesters.length === 0 ? (
              <Empty>Every semester of the programme has already been assigned.</Empty>
            ) : (
              <>
                <div className="card-body" style={{ paddingBottom: 0 }}>
                  <div className="notice info" style={{ marginBottom: 12 }}>
                    Projected from the batch fee structure and this student's active
                    scholarships. These semesters have no fee record yet.
                  </div>
                </div>
                <div className="table-scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>Semester</th>
                        <th className="num">Billed</th>
                        <th className="num">Scholarship</th>
                        <th className="num">Payable</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.future.semesters.map((s) => (
                        <tr key={s.semesterNumber}>
                          <td>Semester {s.semesterNumber}</td>
                          <td className="num">{money(s.totalAmount)}</td>
                          <td className="num">{money(s.discountAmount)}</td>
                          <td className="num">{money(s.netAmount)}</td>
                        </tr>
                      ))}
                      <tr className="row-total">
                        <td colSpan={3}>Total</td>
                        <td className="num">{money(data.future.total)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </Section>
        </>
      )}
    </>
  );
}