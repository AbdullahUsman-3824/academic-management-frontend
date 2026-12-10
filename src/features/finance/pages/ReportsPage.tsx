import type { ReactNode } from "react";
import { useFinanceDashboard } from "../hooks/useFinanceQueries";
import { ButtonLoader, Skeleton, TableSkeleton } from "../../../components/loading";
import { useInstitutionSettings, formatInstitutionDate, formatInstitutionCurrency } from "../../../shared/institution/InstitutionSettingsProvider";

const date = (value?: string | null) => formatInstitutionDate(value);

const COLLECTION_KPIS = ["Collected today", "Collected this month", "Outstanding fees", "Fee defaulters"];
const PAYMENT_KPIS = [
  "Verified transactions this month",
  "Pending verification",
  "Reissued vouchers",
  "Paid fee records",
  "Partially paid",
  "Unpaid fee records",
];

interface ReportsPageProps {
  title?: string;
  /** Rendered inside the Finance Management card (no page header / outer card). */
  embedded?: boolean;
}

type Tone = "ok" | "warn" | "bad" | "plain";

function Kpi({ label, value, hint, tone = "plain" }: { label: string; value: string; hint?: string; tone?: Tone }) {
  return (
    <div className="kpi-card">
      <div className="kpi-label">{label}</div>
      <div className={`kpi-value ${tone}`}>{value}</div>
      {hint && <div className="kpi-sub">{hint}</div>}
    </div>
  );
}

function KpiSkeleton({ label }: { label: string }) {
  return (
    <div className="kpi-card" aria-hidden="true">
      <div className="kpi-label">{label}</div>
      <Skeleton width="62%" height={22} />
      <Skeleton width="45%" height={10} style={{ marginTop: 7 }} />
    </div>
  );
}

function Panel({ title, sub, children }: { title: string; sub?: string; children: ReactNode }) {
  return (
    <section className="card report-panel">
      <div className="card-head">
        <h2>{title}</h2>
        {sub && <span className="meta">{sub}</span>}
      </div>
      {children}
    </section>
  );
}

const Empty = ({ children }: { children: ReactNode }) => (
  <div className="card-body empty-note" style={{ fontStyle: "italic", color: "var(--ink-faint)" }}>{children}</div>
);

export default function ReportsPage({ title = "Finance Reports", embedded = false }: ReportsPageProps) {
  const { data, isLoading, isError, isFetching, refetch } = useFinanceDashboard();
  const institution = useInstitutionSettings();
  const money = formatInstitutionCurrency;

  const institutionDetails = [institution.address, institution.contactEmail, institution.contactPhone, institution.websiteUrl].filter(Boolean).join(" · ");
  const refreshing = isFetching && !isLoading;

  const refreshButton = (
    <button className="btn secondary sm" type="button" onClick={() => void refetch()} disabled={isFetching}>
      {refreshing ? <ButtonLoader label="Refreshing">Refreshing…</ButtonLoader> : "Refresh"}
    </button>
  );

  const body = (
    <>
      <div className="card-head" style={{ background: "#fbfbfa" }}>
        <div>
          <strong>{institution.name}</strong>
          {institutionDetails && <div className="meta">{institutionDetails}</div>}
          {isLoading ? (
            <Skeleton width={300} height={11} style={{ marginTop: 7 }} />
          ) : (
            <span className="meta">
              {embedded
                ? "Collections, outstanding fees, payment status, and batch performance at a glance."
                : "Live overview"}
            </span>
          )}
        </div>
        {refreshButton}
      </div>

      <div className="card-body">
        {isLoading && (
          <div role="status" aria-busy="true" aria-label="Loading finance overview">
            <h3 className="report-section-title">Collections</h3>
            <div className="kpi-grid kpi-grid--4">
              {COLLECTION_KPIS.map((label) => (
                <KpiSkeleton key={label} label={label} />
              ))}
            </div>
            <h3 className="report-section-title">Payments &amp; fee status</h3>
            <div className="kpi-grid">
              {PAYMENT_KPIS.map((label) => (
                <KpiSkeleton key={label} label={label} />
              ))}
            </div>
            <div className="report-grid">
              <section className="card report-panel">
                <div className="card-head"><h2>Collection this month</h2></div>
                <TableSkeleton headers={["Date", "Payments", "Collected"]} rows={4} rightAligned={[2]} />
              </section>
              <section className="card report-panel">
                <div className="card-head"><h2>Collections by payment method</h2></div>
                <TableSkeleton headers={["Method", "Transactions", "Amount"]} rows={4} rightAligned={[2]} />
              </section>
            </div>
          </div>
        )}

        {isError && (
          <div className="notice error" role="alert">
            <div>Could not load the finance overview.</div>
            <div style={{ fontWeight: 400, marginTop: 4 }}>Check your connection or access, then try again.</div>
            <button className="btn secondary sm" style={{ marginTop: 10 }} type="button" onClick={() => void refetch()}>
              Try again
            </button>
          </div>
        )}

        {data && (
          <>
            <h3 className="report-section-title">Collections</h3>
            <div className="kpi-grid kpi-grid--4">
              <Kpi label="Collected today" value={money(data.collectedToday)} tone="ok" />
              <Kpi
                label="Collected this month"
                value={money(data.collectedThisMonth)}
                tone="ok"
                hint={`${data.pendingPayments.count} payment(s) awaiting verification`}
              />
              <Kpi
                label="Outstanding fees"
                value={money(data.outstanding)}
                tone="bad"
                hint={`${data.totalRecords - data.paidRecords} unpaid or partially paid record(s)`}
              />
              <Kpi label="Fee defaulters" value={String(data.defaultersTotal)} tone="warn" hint="Unpaid with expired voucher" />
            </div>

            <h3 className="report-section-title">Payments &amp; fee status</h3>
            <div className="kpi-grid">
              <Kpi
                label="Verified transactions this month"
                value={String(data.byMethod.reduce((sum, item) => sum + item.count, 0))}
                hint="Across all payment methods"
              />
              <Kpi
                label="Pending verification"
                value={money(data.pendingPayments.amount)}
                hint={`${data.pendingPayments.count} payment(s)`}
              />
              <Kpi label="Reissued vouchers" value={String(data.reissuedChallans)} hint="Voucher count" />
              <Kpi label="Paid fee records" value={String(data.feeStatus.paid)} tone="ok" hint="Fully settled" />
              <Kpi label="Partially paid" value={String(data.feeStatus.partial)} tone="warn" hint="Balance remains" />
              <Kpi label="Unpaid fee records" value={String(data.feeStatus.unpaid)} tone="bad" hint="No payment recorded" />
            </div>

            <div className="report-grid">
              <Panel title="Collection this month">
                {data.collectionTrend.length === 0 ? (
                  <Empty>No verified collections yet this month.</Empty>
                ) : (
                  <div className="table-scroll">
                    <table>
                      <thead>
                        <tr><th>Date</th><th>Payments</th><th className="num">Collected</th></tr>
                      </thead>
                      <tbody>
                        {data.collectionTrend.map((item) => (
                          <tr key={item.date}>
                            <td>{date(item.date)}</td>
                            <td>{item.count}</td>
                            <td className="num">{money(item.amount)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Panel>

              <Panel title="Collections by payment method">
                {data.byMethod.length === 0 ? (
                  <Empty>No verified collections yet this month.</Empty>
                ) : (
                  <div className="table-scroll">
                    <table>
                      <thead>
                        <tr><th>Method</th><th>Transactions</th><th className="num">Amount</th></tr>
                      </thead>
                      <tbody>
                        {data.byMethod.map((item) => (
                          <tr key={item.method}>
                            <td className="subj-title">{item.method}</td>
                            <td>{item.count}</td>
                            <td className="num">{money(item.amount)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Panel>
            </div>

            <div className="report-grid">
              <Panel title="Outstanding by due date" sub={`Total ${money(data.duesAging.total)}`}>
                <div className="table-scroll">
                  <table>
                    <thead>
                      <tr><th>Due status</th><th>Fee records</th><th className="num">Amount</th></tr>
                    </thead>
                    <tbody>
                      {data.duesAging.buckets.map((item) => (
                        <tr key={item.label}>
                          <td className="subj-title">{item.label}</td>
                          <td>{item.count}</td>
                          <td className="num">{money(item.amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Panel>

              <Panel title="Fee performance by batch">
                {data.byBatch.length === 0 ? (
                  <Empty>No fee records yet.</Empty>
                ) : (
                  <div className="table-scroll">
                    <table>
                      <thead>
                        <tr><th>Batch</th><th>Students</th><th className="num">Collected</th><th className="num">Outstanding</th></tr>
                      </thead>
                      <tbody>
                        {data.byBatch.map((item) => (
                          <tr key={item.batchId}>
                            <td className="subj-title">{item.batch}</td>
                            <td>{item.students}</td>
                            <td className="num">{money(item.collected)}</td>
                            <td className="num">{money(item.outstanding)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Panel>
            </div>

            <Panel
              title="Students needing follow-up"
              sub={`Showing up to 10 of ${data.defaultersTotal} with unpaid fees and an expired voucher`}
            >
              {data.defaulters.length === 0 ? (
                <Empty>There are no current fee defaulters.</Empty>
              ) : (
                <div className="table-scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>Registration no.</th><th>Student</th><th>Batch</th><th>Voucher</th>
                        <th>Expired</th><th>Days</th><th className="num">Outstanding</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.defaulters.map((item) => (
                        <tr key={item.recordId}>
                          <td className="code">{item.stdRegNumber}</td>
                          <td className="subj-title">{item.name}</td>
                          <td>{item.batch}</td>
                          <td className="code">{item.voucherNo}</td>
                          <td>{date(item.expiredOn)}</td>
                          <td><span className="status overdue">{item.daysExpired}d</span></td>
                          <td className="num">{money(item.outstanding)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Panel>
          </>
        )}
      </div>
    </>
  );

  if (embedded) return body;

  return (
    <>
      <div className="topbar">
        <div>
          <h1>{title}</h1>
          <div className="today">Collections, outstanding fees, payment status, and batch performance at a glance.</div>
        </div>
      </div>
      <div className="card">{body}</div>
    </>
  );
}
