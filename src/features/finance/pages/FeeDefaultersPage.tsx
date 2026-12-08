import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDefaulters } from "../hooks/useFinanceQueries";
import { financePaths } from "../data/navData";

const money = (v: string | number | null | undefined) =>
  Number(v ?? 0).toLocaleString("en-PK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
const d10 = (v?: string | null) => (v ? String(v).slice(0, 10) : "—");

export default function FeeDefaultersPage() {
  const navigate = useNavigate();
  const query = useDefaulters();
  const [search, setSearch] = useState("");
  const [batch, setBatch] = useState("all");

  const rows = query.data ?? [];
  const batches = useMemo(
    () => [...new Set(rows.map((r) => r.batch))].sort((a, b) => a.localeCompare(b)),
    [rows],
  );

  const term = search.trim().toLowerCase();
  const visible = rows.filter(
    (r) =>
      (batch === "all" || r.batch === batch) &&
      (!term ||
        r.name.toLowerCase().includes(term) ||
        r.stdRegNumber.toLowerCase().includes(term) ||
        r.voucherNo.toLowerCase().includes(term)),
  );
  const totalOutstanding = visible.reduce((sum, r) => sum + Number(r.outstanding), 0);

  return (
    <>
      <div className="topbar">
        <div>
          <h1>Fee Defaulters</h1>
          <div className="today">
            Students who still owe money after their challan expired. Open a student to see
            their full fee history.
          </div>
        </div>
      </div>

      <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginBottom: 14 }}>
        <div className="card" style={{ flex: "1 1 200px" }}>
          <div className="card-body">
            <div className="today">Defaulters</div>
            <div style={{ fontSize: 24, fontWeight: 800 }}>{visible.length}</div>
          </div>
        </div>
        <div className="card" style={{ flex: "1 1 200px" }}>
          <div className="card-body">
            <div className="today">Outstanding</div>
            <div style={{ fontSize: 24, fontWeight: 800, color: "#b42318" }}>
              PKR {money(totalOutstanding)}
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-body">
          <div
            style={{
              display: "flex",
              gap: 12,
              alignItems: "flex-end",
              flexWrap: "wrap",
              marginBottom: 12,
            }}
          >
            <label className="field" style={{ flex: "1 1 220px" }}>
              <span>Search</span>
              <input
                type="text"
                value={search}
                placeholder="Name, reg no or challan no"
                onChange={(e) => setSearch(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Batch</span>
              <select value={batch} onChange={(e) => setBatch(e.target.value)}>
                <option value="all">All batches</option>
                {batches.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              className="btn secondary"
              onClick={() => query.refetch()}
              disabled={query.isFetching}
            >
              {query.isFetching ? "Refreshing…" : "Refresh"}
            </button>
          </div>

          {query.isLoading ? (
            <div className="empty-note">Loading defaulters…</div>
          ) : query.isError ? (
            <div className="empty-note">Unable to load defaulters right now.</div>
          ) : visible.length === 0 ? (
            <div className="empty-note">
              {rows.length === 0
                ? "No defaulters — every expired challan has been settled."
                : "No defaulters match the current filters."}
            </div>
          ) : (
            <div className="table-scroll">
              <table className="table">
                <thead>
                  <tr>
                    <th>Reg No</th>
                    <th>Student</th>
                    <th>Batch</th>
                    <th>Expired challan</th>
                    <th>Expired on</th>
                    <th>Days expired</th>
                    <th>Outstanding</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {visible.map((d) => (
                    <tr key={d.recordId}>
                      <td>{d.stdRegNumber}</td>
                      <td>{d.name}</td>
                      <td>{d.batch}</td>
                      <td>{d.voucherNo}</td>
                      <td>{d10(d.expiredOn)}</td>
                      <td>{d.daysExpired}</td>
                      <td className="amount">{money(d.outstanding)}</td>
                      <td>
                        <button
                          type="button"
                          className="btn secondary"
                          disabled={!d.studentId}
                          onClick={() =>
                            d.studentId && navigate(`${financePaths.students}/${d.studentId}`)
                          }
                        >
                          View fee
                        </button>
                      </td>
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
