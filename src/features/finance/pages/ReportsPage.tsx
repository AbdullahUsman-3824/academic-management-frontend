import { useState } from "react";
import {
  useByBatch,
  useCollectionSummary,
  useDefaulters,
  useDuesAging,
} from "../hooks/useFinanceQueries";

const money = (v: string | number | null | undefined) =>
  Number(v ?? 0).toLocaleString("en-PK");
const d10 = (v?: string | null) => (v ? String(v).slice(0, 10) : "—");

function firstOfMonth(offset = 0): string {
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  return d.toISOString().slice(0, 10);
}

export default function ReportsPage() {
  const [from, setFrom] = useState(firstOfMonth());
  const [to, setTo] = useState(new Date().toISOString().slice(0, 10));

  const summary = useCollectionSummary({ from, to });
  const aging = useDuesAging();
  const defaulters = useDefaulters();
  const byBatch = useByBatch();

  return (
    <>
      <div className="topbar">
        <div>
          <h1>Finance Reports</h1>
          <div className="today">Collections, dues aging, defaulters and per-batch overview.</div>
        </div>
      </div>

      {/* Collection summary */}
      <div className="card" style={{ marginBottom: 14 }}>
        <div className="card-body">
          <div style={{ display: "flex", gap: 12, alignItems: "flex-end", flexWrap: "wrap", marginBottom: 12 }}>
            <label className="field">
              <span>From</span>
              <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
            </label>
            <label className="field">
              <span>To</span>
              <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
            </label>
          </div>
          <h3 style={{ margin: "0 0 8px" }}>Verified collections</h3>
          {summary.isLoading ? (
            <div className="empty-note">Loading…</div>
          ) : (
            <>
              <div className="today">
                Total <strong>PKR {money(summary.data?.total)}</strong> across{" "}
                <strong>{summary.data?.transactionCount ?? 0}</strong> payment(s)
              </div>
              {summary.data && summary.data.byDay.length > 0 && (
                <table className="table" style={{ marginTop: 10 }}>
                  <thead><tr><th>Date</th><th>Transactions</th><th>Amount</th></tr></thead>
                  <tbody>
                    {summary.data.byDay.map((d) => (
                      <tr key={d.date}><td>{d.date}</td><td>{d.count}</td><td className="amount">{money(d.amount)}</td></tr>
                    ))}
                  </tbody>
                </table>
              )}
            </>
          )}
        </div>
      </div>

      {/* Aging */}
      <div className="card" style={{ marginBottom: 14 }}>
        <div className="card-body">
          <h3 style={{ marginTop: 0 }}>Dues aging</h3>
          {aging.isLoading ? (
            <div className="empty-note">Loading…</div>
          ) : (
            <table className="table">
              <thead><tr><th>Bucket</th><th>Students</th><th>Outstanding</th></tr></thead>
              <tbody>
                {aging.data?.buckets.map((b) => (
                  <tr key={b.label}><td>{b.label}</td><td>{b.count}</td><td className="amount">{money(b.amount)}</td></tr>
                ))}
                {aging.data && (
                  <tr><td><strong>Total</strong></td><td></td><td className="amount"><strong>{money(aging.data.total)}</strong></td></tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* By batch */}
      <div className="card" style={{ marginBottom: 14 }}>
        <div className="card-body">
          <h3 style={{ marginTop: 0 }}>By batch</h3>
          {byBatch.isLoading ? (
            <div className="empty-note">Loading…</div>
          ) : byBatch.data && byBatch.data.length === 0 ? (
            <div className="empty-note">No fee records yet.</div>
          ) : (
            <table className="table">
              <thead><tr><th>Batch</th><th>Students</th><th>Collected</th><th>Outstanding</th></tr></thead>
              <tbody>
                {byBatch.data?.map((b) => (
                  <tr key={b.batch}>
                    <td>{b.batch}</td><td>{b.students}</td>
                    <td className="amount">{money(b.collected)}</td>
                    <td className="amount">{money(b.outstanding)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Defaulters */}
      <div className="card">
        <div className="card-body">
          <h3 style={{ marginTop: 0 }}>Defaulters (past due)</h3>
          {defaulters.isLoading ? (
            <div className="empty-note">Loading…</div>
          ) : defaulters.data && defaulters.data.length === 0 ? (
            <div className="empty-note">No defaulters.</div>
          ) : (
            <div className="table-scroll">
              <table className="table">
                <thead><tr><th>Reg No</th><th>Student</th><th>Batch</th><th>Due date</th><th>Days overdue</th><th>Outstanding</th></tr></thead>
                <tbody>
                  {defaulters.data?.map((d) => (
                    <tr key={d.recordId}>
                      <td>{d.stdRegNumber}</td>
                      <td>{d.name}</td>
                      <td>{d.batch}</td>
                      <td>{d10(d.dueDate)}</td>
                      <td>{d.daysOverdue}</td>
                      <td className="amount">{money(d.outstanding)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
