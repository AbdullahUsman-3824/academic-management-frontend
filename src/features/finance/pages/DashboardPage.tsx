import { useFinanceDashboard } from "../hooks/useFinanceQueries";

const money = (v: string | number | null | undefined) =>
  Number(v ?? 0).toLocaleString("en-PK");

interface TileProps {
  label: string;
  value: string;
  accent?: "green" | "red" | "amber" | "blue";
  sub?: string;
}

function Tile({ label, value, accent, sub }: TileProps) {
  const color =
    accent === "green"
      ? "#145c43"
      : accent === "red"
        ? "#b42318"
        : accent === "amber"
          ? "#b54708"
          : "#1f2937";
  return (
    <div className="card" style={{ flex: "1 1 200px" }}>
      <div className="card-body">
        <div className="today">{label}</div>
        <div style={{ fontSize: 24, fontWeight: 800, color }}>{value}</div>
        {sub && <div className="today">{sub}</div>}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { data, isLoading, isError } = useFinanceDashboard();

  return (
    <>
      <div className="topbar">
        <div>
          <h1>Finance Dashboard</h1>
          <div className="today">Live collection, dues and payment overview.</div>
        </div>
      </div>

      {isLoading && <div className="empty-note">Loading dashboard…</div>}
      {isError && (
        <div className="empty-note">Unable to load the dashboard right now.</div>
      )}

      {data && (
        <>
          <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginBottom: 14 }}>
            <Tile label="Collected today" value={`PKR ${money(data.collectedToday)}`} accent="green" />
            <Tile label="Collected this month" value={`PKR ${money(data.collectedThisMonth)}`} accent="green" />
            <Tile label="Total outstanding" value={`PKR ${money(data.outstanding)}`} accent="red" />
            <Tile label="Defaulters" value={String(data.defaultersCount)} accent="amber" sub="past due with a balance" />
          </div>

          <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginBottom: 14 }}>
            <Tile
              label="Pending payments"
              value={String(data.pendingPayments.count)}
              accent="blue"
              sub={`PKR ${money(data.pendingPayments.amount)} awaiting verification`}
            />
            <Tile label="Reissued challans" value={String(data.reissuedChallans)} />
            <Tile
              label="Fee records paid"
              value={`${data.paidRecords} / ${data.totalRecords}`}
            />
          </div>

          <div className="card">
            <div className="card-body">
              <h3 style={{ marginTop: 0 }}>Collection this month by method</h3>
              {data.byMethod.length === 0 ? (
                <div className="empty-note">No verified collections this month yet.</div>
              ) : (
                <table className="table">
                  <thead>
                    <tr><th>Method</th><th>Transactions</th><th>Amount</th></tr>
                  </thead>
                  <tbody>
                    {data.byMethod.map((m) => (
                      <tr key={m.method}>
                        <td>{m.method}</td>
                        <td>{m.count}</td>
                        <td className="amount">{money(m.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </>
      )}
    </>
  );
}
