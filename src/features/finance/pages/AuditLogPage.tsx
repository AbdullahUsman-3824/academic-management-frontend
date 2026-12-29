import { useState } from "react";
import { TableSkeleton } from "../../../components/loading";
import {
  formatInstitutionCurrency,
  formatInstitutionDate,
} from "../../../shared/institution/InstitutionSettingsProvider";
import { useAuth } from "../../../hooks/useAuth";
import type { AuditLogEntry } from "../../../api/finance";
import { errorText } from "../errorText";
import { useAuditLog } from "../hooks/useFinanceQueries";

const HEADERS = ["When", "Who", "Action", "Record", "Amount", "Details"];
const LIMIT = 25;

const FINANCE_RECORDS: ReadonlyArray<readonly [string, string]> = [
  ["BatchFeePlan", "Fee structure"],
  ["StudentFeeRecord", "Fee record"],
  ["FeeInstallment", "Installment"],
  ["FeeVoucher", "Challan"],
  ["PaymentRecord", "Payment"],
  ["Scholarship", "Scholarship"],
];

const words = (text: string) => text.replace(/_/g, " ").toLowerCase();
const recordLabel = (entity: string) =>
  FINANCE_RECORDS.find(([key]) => key === entity)?.[1] ?? entity;

/** A percentage scholarship logs its percentage, not rupees. */
function amountText(entry: AuditLogEntry) {
  if (entry.amount === null) return "—";
  const terms = { ...(entry.beforeJson as object), ...(entry.afterJson as object) };
  return "type" in terms && terms.type === "PERCENTAGE"
    ? `${Number(entry.amount)}%`
    : formatInstitutionCurrency(entry.amount);
}

function Details({ entry }: { entry: AuditLogEntry }) {
  const changes = [
    ["Before", entry.beforeJson],
    ["After", entry.afterJson],
  ] as const;
  return (
    <>
      {entry.remarks}
      {changes.some(([, value]) => !!value) && (
        <details>
          <summary style={{ cursor: "pointer" }}>Show values</summary>
          {changes.map(
            ([label, value]) =>
              !!value && (
                <pre
                  key={label}
                  style={{ margin: "6px 0 0", fontSize: 11.5, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}
                >
                  {label}: {JSON.stringify(value, null, 1)}
                </pre>
              ),
          )}
        </details>
      )}
      {!entry.remarks && !entry.beforeJson && !entry.afterJson && "—"}
    </>
  );
}

/** Who changed which financial record, and when. Read-only. */
export default function AuditLogPage() {
  const { user } = useAuth();
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({ actor: "", entity: "", from: "", to: "" });

  const query = useAuditLog({
    page,
    limit: LIMIT,
    ...(filters.actor.trim() && { actor: filters.actor.trim() }),
    ...(filters.entity && { entity: filters.entity }),
    ...(filters.from && { from: filters.from }),
    ...(filters.to && { to: filters.to }),
  });
  const rows = query.data?.items ?? [];
  const total = query.data?.meta.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / LIMIT));

  const setFilter = (key: keyof typeof filters, value: string) => {
    setFilters((current) => ({ ...current, [key]: value }));
    setPage(1);
  };
  const dateField = (key: "from" | "to", label: string) => (
    <label className="field-label">
      {label}
      <input
        type="date"
        className="field-control"
        value={filters[key]}
        onChange={(e) => setFilter(key, e.target.value)}
      />
    </label>
  );

  return (
    <>
      <div className="topbar">
        <div>
          <h1>Audit Log</h1>
          <div className="today">Every financial change, who made it and when. Entries cannot be edited.</div>
        </div>
      </div>

      <div className="card">
        <div className="card-body">
          <div className="toolbar-grid four-col">
            <label className="field-label">
              Person
              <input
                type="search"
                className="field-control"
                placeholder="Username"
                value={filters.actor}
                onChange={(e) => setFilter("actor", e.target.value)}
              />
            </label>
            <label className="field-label">
              Record
              <select
                className="field-control"
                value={filters.entity}
                onChange={(e) => setFilter("entity", e.target.value)}
              >
                <option value="">All records</option>
                {FINANCE_RECORDS.map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
                {user?.portal?.toUpperCase() === "ADMIN" && <option value="User">User account</option>}
              </select>
            </label>
            {dateField("from", "From")}
            {dateField("to", "To")}
          </div>
        </div>

        {query.isLoading && <TableSkeleton label="Loading audit log" headers={HEADERS} rows={6} />}

        {query.isError && (
          <div className="card-body">
            <div className="notice error" role="alert" style={{ marginBottom: 12 }}>
              {errorText(query.error, "Could not load the audit log.")}
            </div>
            <button type="button" className="btn secondary" onClick={() => void query.refetch()}>
              Retry
            </button>
          </div>
        )}

        {query.isSuccess && (
          <>
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    {HEADERS.map((header) => (
                      <th key={header} className={header === "Amount" ? "num" : undefined}>
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((entry) => (
                    <tr key={entry.id}>
                      <td style={{ whiteSpace: "nowrap" }}>
                        {formatInstitutionDate(entry.createdAt, undefined, true)}
                      </td>
                      <td>{entry.actorName ?? "System"}</td>
                      <td className="subj-title">{words(entry.action)}</td>
                      <td>{recordLabel(entry.entity)}</td>
                      <td className="num">
                        {amountText(entry)}
                      </td>
                      <td className="subj-sub">
                        <Details entry={entry} />
                      </td>
                    </tr>
                  ))}
                  {rows.length === 0 && (
                    <tr>
                      <td colSpan={HEADERS.length} className="empty-note">
                        No entries match these filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="card-body pager-row">
              <button
                type="button"
                className="btn secondary"
                disabled={page <= 1 || query.isFetching}
                onClick={() => setPage(page - 1)}
              >
                Previous
              </button>
              <span className="meta">
                Page {page} of {pages} · {total} entries
              </span>
              <button
                type="button"
                className="btn secondary"
                disabled={page >= pages || query.isFetching}
                onClick={() => setPage(page + 1)}
              >
                Next
              </button>
            </div>
          </>
        )}
      </div>
    </>
  );
}
