import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDefaulters } from "../hooks/useFinanceQueries";
import { financePaths } from "../data/navData";
import { CardSkeleton, TableSkeleton } from "../../../components/loading";
import { formatInstitutionCurrency, formatInstitutionDate } from "../../../shared/institution/InstitutionSettingsProvider";

const money = formatInstitutionCurrency;
const d10 = (v?: string | null) => formatInstitutionDate(v);

export default function FeeDefaultersPage() {
  const navigate = useNavigate();
  const query = useDefaulters();
  const [search, setSearch] = useState("");
  const [batch, setBatch] = useState("all");

  const rows = useMemo(() => query.data ?? [], [query.data]);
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
  const longestOverdue = visible.reduce((max, r) => Math.max(max, Number(r.daysExpired) || 0), 0);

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

      {query.isLoading ? (
        <CardSkeleton count={3} />
      ) : (
        <div className="kpi-grid">
          <div className="kpi-card">
            <div className="kpi-label">Defaulters</div>
            <div className="kpi-value warn" style={{ color: "var(--gold-700)" }}>{visible.length}</div>
            <div className="kpi-sub">Matching current filters</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Outstanding</div>
            <div className="kpi-value" style={{ color: "var(--red)" }}>{money(totalOutstanding)}</div>
            <div className="kpi-sub">Across expired challans</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Longest overdue</div>
            <div className="kpi-value">{longestOverdue} days</div>
            <div className="kpi-sub">Since challan expiry</div>
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-head">
          <span className="meta">
            {query.isLoading ? "Loading…" : `${visible.length} of ${rows.length} shown`}
          </span>
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <input
              className="field-control"
              type="search"
              value={search}
              placeholder="Name, reg no or challan no"
              aria-label="Search defaulters"
              style={{ width: 230, padding: "6px 10px", fontSize: 13 }}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select
              className="field-control"
              value={batch}
              aria-label="Filter by batch"
              style={{ padding: "6px 10px", fontSize: 13 }}
              onChange={(e) => setBatch(e.target.value)}
            >
              <option value="all">All batches</option>
              {batches.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="btn secondary"
              onClick={() => query.refetch()}
              disabled={query.isFetching}
            >
              {query.isFetching ? "Refreshing…" : "Refresh"}
            </button>
          </div>
        </div>

        {query.isLoading ? (
          <TableSkeleton
            label="Loading defaulters"
            headers={["Reg No", "Student", "Batch", "Expired challan", "Expired on", "Days expired", "Outstanding", ""]}
            rightAligned={[6]}
            rows={6}
          />
        ) : query.isError ? (
          <div className="card-body">
            <div className="notice error" role="alert" style={{ marginBottom: 12 }}>
              Unable to load defaulters right now.
            </div>
            <button type="button" className="btn secondary" onClick={() => void query.refetch()}>
              Retry
            </button>
          </div>
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Reg No</th>
                  <th>Student</th>
                  <th className="col-hide-sm">Batch</th>
                  <th className="col-hide-sm">Expired challan</th>
                  <th className="col-hide-sm">Expired on</th>
                  <th>Days expired</th>
                  <th className="num">Outstanding</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {visible.length === 0 && (
                  <tr>
                    <td
                      colSpan={8}
                      style={{ textAlign: "center", color: "var(--ink-faint)", fontStyle: "italic" }}
                    >
                      {rows.length === 0
                        ? "No defaulters — every expired challan has been settled."
                        : "No defaulters match the current filters."}
                    </td>
                  </tr>
                )}
                {visible.map((d) => (
                  <tr key={d.recordId}>
                    <td className="code">{d.stdRegNumber}</td>
                    <td className="subj-title">{d.name}</td>
                    <td className="col-hide-sm">{d.batch}</td>
                    <td className="code col-hide-sm">{d.voucherNo}</td>
                    <td className="col-hide-sm">{d10(d.expiredOn)}</td>
                    <td>
                      <span className="status overdue">{d.daysExpired}d</span>
                    </td>
                    <td className="num">{money(d.outstanding)}</td>
                    <td style={{ textAlign: "right" }}>
                      <button
                        type="button"
                        className="btn secondary"
                        style={{ padding: "4px 10px", fontSize: 12 }}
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
    </>
  );
}
