import { useFinanceDashboard } from "../hooks/useFinanceQueries";

const money = (value: string | number | null | undefined) =>
  Number(value ?? 0).toLocaleString("en-PK", { maximumFractionDigits: 2 });
const date = (value?: string | null) =>
  value ? new Date(value).toLocaleDateString("en-PK", { day: "2-digit", month: "short", year: "numeric" }) : "—";

interface ReportsPageProps {
  title?: string;
}

function Metric({ label, value, hint, tone }: { label: string; value: string; hint?: string; tone?: string }) {
  return (
    <section className="card" style={{ flex: "1 1 200px", minWidth: 180 }}>
      <div className="card-body">
        <div className="today">{label}</div>
        <div style={{ color: tone ?? "#1f2937", fontSize: 23, fontWeight: 800, marginTop: 5 }}>{value}</div>
        {hint && <div className="today" style={{ marginTop: 4 }}>{hint}</div>}
      </div>
    </section>
  );
}

export default function ReportsPage({ title = "Finance Reports" }: ReportsPageProps) {
  const { data, isLoading, isError, isFetching, refetch } = useFinanceDashboard();

  return (
    <>
      <div className="topbar">
        <div>
          <h1>{title}</h1>
          <div className="today">Collections, outstanding fees, payment status, and batch performance at a glance.</div>
        </div>
        <button className="btn secondary" type="button" onClick={() => void refetch()} disabled={isFetching}>
          {isFetching ? "Refreshing…" : "Refresh"}
        </button>
      </div>

      {isLoading && <div className="empty-note" role="status">Loading finance overview…</div>}
      {isError && (
        <div className="card" role="alert"><div className="card-body">
          <strong>Could not load the finance overview.</strong>
          <div className="today" style={{ marginTop: 6 }}>Check your connection or access, then try again.</div>
          <button className="btn" style={{ marginTop: 12 }} type="button" onClick={() => void refetch()}>Try again</button>
        </div></div>
      )}

      {data && (
        <>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 14 }}>
            <Metric label="Collected today" value={`PKR ${money(data.collectedToday)}`} tone="#145c43" />
            <Metric label="Collected this month" value={`PKR ${money(data.collectedThisMonth)}`} tone="#145c43" hint={`${data.pendingPayments.count} payment(s) awaiting verification`} />
            <Metric label="Outstanding fees" value={`PKR ${money(data.outstanding)}`} tone="#b42318" hint={`${data.totalRecords - data.paidRecords} unpaid or partially paid record(s)`} />
            <Metric label="Fee defaulters" value={String(data.defaultersTotal)} tone="#b54708" hint="Unpaid with expired voucher" />
          </div>

          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 14 }}>
            <Metric label="Verified transactions this month" value={String(data.byMethod.reduce((sum, item) => sum + item.count, 0))} hint="Across all payment methods" />
            <Metric label="Pending verification" value={`PKR ${money(data.pendingPayments.amount)}`} hint={`${data.pendingPayments.count} payment(s)`} />
            <Metric label="Paid fee records" value={String(data.feeStatus.paid)} hint="Fully settled" tone="#145c43" />
            <Metric label="Partially paid" value={String(data.feeStatus.partial)} hint="Balance remains" tone="#b54708" />
            <Metric label="Unpaid fee records" value={String(data.feeStatus.unpaid)} hint="No payment recorded" tone="#b42318" />
            <Metric label="Reissued vouchers" value={String(data.reissuedChallans)} hint="Voucher count" />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 420px), 1fr))", gap: 14, marginBottom: 14 }}>
            <section className="card"><div className="card-body">
              <h2 style={{ fontSize: 17, margin: "0 0 10px" }}>Collection this month</h2>
              {data.collectionTrend.length === 0 ? <div className="empty-note">No verified collections yet this month.</div> : (
                <div className="table-scroll"><table className="table"><thead><tr><th>Date</th><th>Payments</th><th>Collected</th></tr></thead>
                  <tbody>{data.collectionTrend.map((item) => <tr key={item.date}><td>{date(item.date)}</td><td>{item.count}</td><td className="amount">PKR {money(item.amount)}</td></tr>)}</tbody>
                </table></div>
              )}
            </div></section>
            <section className="card"><div className="card-body">
              <h2 style={{ fontSize: 17, margin: "0 0 10px" }}>Collections by payment method</h2>
              {data.byMethod.length === 0 ? <div className="empty-note">No verified collections yet this month.</div> : (
                <div className="table-scroll"><table className="table"><thead><tr><th>Method</th><th>Transactions</th><th>Amount</th></tr></thead>
                  <tbody>{data.byMethod.map((item) => <tr key={item.method}><td>{item.method}</td><td>{item.count}</td><td className="amount">PKR {money(item.amount)}</td></tr>)}</tbody>
                </table></div>
              )}
            </div></section>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 420px), 1fr))", gap: 14, marginBottom: 14 }}>
            <section className="card"><div className="card-body">
              <h2 style={{ fontSize: 17, margin: "0 0 10px" }}>Outstanding by due date</h2>
              <div className="today" style={{ marginBottom: 8 }}>Total outstanding: <strong>PKR {money(data.duesAging.total)}</strong></div>
              <div className="table-scroll"><table className="table"><thead><tr><th>Due status</th><th>Fee records</th><th>Amount</th></tr></thead>
                <tbody>{data.duesAging.buckets.map((item) => <tr key={item.label}><td>{item.label}</td><td>{item.count}</td><td className="amount">PKR {money(item.amount)}</td></tr>)}</tbody>
              </table></div>
            </div></section>
            <section className="card"><div className="card-body">
              <h2 style={{ fontSize: 17, margin: "0 0 10px" }}>Fee performance by batch</h2>
              {data.byBatch.length === 0 ? <div className="empty-note">No fee records yet.</div> : (
                <div className="table-scroll"><table className="table"><thead><tr><th>Batch</th><th>Students</th><th>Collected</th><th>Outstanding</th></tr></thead>
                  <tbody>{data.byBatch.map((item) => <tr key={item.batchId}><td>{item.batch}</td><td>{item.students}</td><td className="amount">PKR {money(item.collected)}</td><td className="amount">PKR {money(item.outstanding)}</td></tr>)}</tbody>
                </table></div>
              )}
            </div></section>
          </div>

          <section className="card"><div className="card-body">
            <h2 style={{ fontSize: 17, margin: "0 0 4px" }}>Students needing follow-up</h2>
            <div className="today" style={{ marginBottom: 10 }}>Showing up to 10 of {data.defaultersTotal} students with unpaid fees and an expired voucher.</div>
            {data.defaulters.length === 0 ? <div className="empty-note">There are no current fee defaulters.</div> : (
              <div className="table-scroll"><table className="table"><thead><tr><th>Registration no.</th><th>Student</th><th>Batch</th><th>Voucher</th><th>Expired</th><th>Days</th><th>Outstanding</th></tr></thead>
                <tbody>{data.defaulters.map((item) => <tr key={item.recordId}><td>{item.stdRegNumber}</td><td>{item.name}</td><td>{item.batch}</td><td>{item.voucherNo}</td><td>{date(item.expiredOn)}</td><td>{item.daysExpired}</td><td className="amount">PKR {money(item.outstanding)}</td></tr>)}</tbody>
              </table></div>
            )}
          </div></section>
        </>
      )}
    </>
  );
}
