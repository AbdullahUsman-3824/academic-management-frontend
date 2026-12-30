import { useMemo, useState, type ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import { CardSkeleton, TableSkeleton } from "../../../components/loading";
import {
  formatInstitutionCurrency,
  formatInstitutionDate,
  institutionDateKey,
} from "../../../shared/institution/InstitutionSettingsProvider";
import type { CollectionReportRow, FeeStatusReportRow } from "../../../api/finance";
import StatusBadge, { type BadgeTone } from "../components/StatusBadge";
import { downloadCsv } from "../downloadCsv";
import { useCollectionsReport, useFeeStatusReport } from "../hooks/useFinanceQueries";

const PAGE_SIZE = 50;

const money = (v: string | number) => formatInstitutionCurrency(v);
/** Adds amounts in paisa so long lists never pick up rounding errors. */
const sum = (values: string[]) =>
  values.reduce((total, v) => total + Math.round(Number(v) * 100), 0) / 100;
const unique = (values: string[]) =>
  [...new Set(values)].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
const matches = (term: string, ...fields: Array<string | null>) =>
  !term || fields.some((f) => f?.toLowerCase().includes(term));

type Column<T> = {
  label: string;
  render: (row: T) => ReactNode;
  numeric?: boolean;
  /** Hidden on phones. */
  minor?: boolean;
};

function errorText(err: unknown): string {
  const message = (err as { response?: { data?: { message?: string | string[] } } })?.response?.data
    ?.message;
  return Array.isArray(message) ? message.join(", ") : message ?? "Could not load this report.";
}

function Kpi({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="kpi-card">
      <div className="kpi-label">{label}</div>
      <div className="kpi-value">{value}</div>
      {sub && <div className="kpi-sub">{sub}</div>}
    </div>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: ReadonlyArray<readonly [string, string]>;
}) {
  return (
    <label className="field-label">
      {label}
      <select className="field-control" value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map(([key, text]) => (
          <option key={key} value={key}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}

function SearchField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <label className="field-label">
      Search
      <input
        type="search"
        className="field-control"
        placeholder="Name, reg no, voucher"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

const Filters = ({ children }: { children: ReactNode }) => (
  <div
    className="card-body"
    style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "flex-end" }}
  >
    {children}
  </div>
);

const Kpis = ({ children }: { children: ReactNode }) => (
  <div
    className="kpi-grid"
    style={{ marginTop: 16, gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))" }}
  >
    {children}
  </div>
);

const DateText = ({ value }: { value: string }) => (
  <span style={{ whiteSpace: "nowrap" }}>{formatInstitutionDate(value)}</span>
);

/** Table with a row count, export button and paging. Give it a new `key` when filters change. */
function ReportTable<T>({
  rows,
  columns,
  rowKey,
  empty,
  onExport,
}: {
  rows: T[];
  columns: Column<T>[];
  rowKey: (row: T) => string;
  empty: string;
  onExport: () => void;
}) {
  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const current = Math.min(page, totalPages);
  const visible = rows.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const cellClass = (c: Column<T>) =>
    [c.numeric && "num", c.minor && "col-hide-sm"].filter(Boolean).join(" ") || undefined;

  return (
    <div className="card">
      <div className="card-head">
        <span className="meta">
          {rows.length} row{rows.length === 1 ? "" : "s"}
        </span>
        <button
          type="button"
          className="btn secondary"
          onClick={onExport}
          disabled={rows.length === 0}
        >
          Export to Excel (CSV)
        </button>
      </div>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c.label} className={cellClass(c)}>
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.length === 0 && (
              <tr>
                <td
                  colSpan={columns.length}
                  style={{ textAlign: "center", color: "var(--ink-faint)", fontStyle: "italic" }}
                >
                  {empty}
                </td>
              </tr>
            )}
            {visible.map((row) => (
              <tr key={rowKey(row)}>
                {columns.map((c) => (
                  <td key={c.label} className={cellClass(c)}>
                    {c.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {totalPages > 1 && (
        <div className="card-body" style={{ borderTop: "1px solid var(--line)" }}>
          <div className="pager-row">
            <button
              type="button"
              className="btn secondary"
              disabled={current <= 1}
              onClick={() => setPage(current - 1)}
            >
              Previous
            </button>
            <span className="meta">
              Page {current} of {totalPages}
            </span>
            <button
              type="button"
              className="btn secondary"
              disabled={current >= totalPages}
              onClick={() => setPage(current + 1)}
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function ReportState({
  isLoading,
  error,
  headers,
  onRetry,
}: {
  isLoading: boolean;
  error: unknown;
  headers: string[];
  onRetry: () => void;
}) {
  if (isLoading) {
    return (
      <>
        <CardSkeleton count={3} />
        <div className="card">
          <TableSkeleton label="Loading report" headers={headers} rows={6} />
        </div>
      </>
    );
  }
  return (
    <div className="card">
      <div className="card-body">
        <div className="notice error" role="alert">
          {errorText(error)}
        </div>
        <button type="button" className="btn secondary" onClick={onRetry}>
          Try again
        </button>
      </div>
    </div>
  );
}

const entryLabel = (r: CollectionReportRow) =>
  r.type === "REVERSED" ? "Reversal" : "Payment";

const COLLECTION_COLUMNS: Column<CollectionReportRow>[] = [
  { label: "Date", render: (r) => <DateText value={r.date} /> },
  { label: "Reg No", render: (r) => <span className="code">{r.stdRegNumber}</span> },
  { label: "Student", render: (r) => <span className="subj-title">{r.name}</span> },
  { label: "Batch", render: (r) => r.batch, minor: true },
  { label: "Voucher", render: (r) => <span className="code">{r.voucherNo ?? "—"}</span>, minor: true },
  { label: "Method", render: (r) => r.method, minor: true },
  { label: "Received by", render: (r) => r.receivedBy ?? "—", minor: true },
  { label: "Entry", render: (r) => entryLabel(r) },
  { label: "Amount", render: (r) => money(r.amount), numeric: true },
];

function CollectionsReport() {
  const today = institutionDateKey(new Date());
  const [from, setFrom] = useState(`${today.slice(0, 7)}-01`);
  const [to, setTo] = useState(today);
  const [batch, setBatch] = useState("");
  const [search, setSearch] = useState("");

  const query = useCollectionsReport({ from, to });
  const all = useMemo(() => query.data ?? [], [query.data]);
  // Keep the chosen batch listed even when the new dates have none of its payments.
  const batches = useMemo(
    () => unique([...all.map((r) => r.batch), ...(batch ? [batch] : [])]),
    [all, batch],
  );
  const term = search.trim().toLowerCase();
  const rows = all.filter(
    (r) =>
      (!batch || r.batch === batch) &&
      matches(term, r.name, r.stdRegNumber, r.voucherNo, r.transactionRef),
  );
  const rangeProblem =
    !from || !to
      ? "Choose both dates."
      : from > to
        ? "The start date must not be after the end date."
        : null;

  const exportRows = () =>
    downloadCsv(
      `fee-collection_${from}_to_${to}.csv`,
      ["Date", "Reg No", "Student", "Batch", "Voucher", "Method", "Reference", "Received by", "Entry", "Amount"],
      rows.map((r) => [
        r.date,
        r.stdRegNumber,
        r.name,
        r.batch,
        r.voucherNo,
        r.method,
        r.transactionRef,
        r.receivedBy,
        entryLabel(r),
        r.amount,
      ]),
    );

  return (
    <>
      <div className="card">
        <Filters>
          <label className="field-label">
            From
            <input
              type="date"
              className="field-control"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
          </label>
          <label className="field-label">
            To
            <input
              type="date"
              className="field-control"
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
          </label>
          <FilterSelect
            label="Batch"
            value={batch}
            onChange={setBatch}
            options={[["", "All batches"], ...batches.map((b) => [b, b] as const)]}
          />
          <SearchField value={search} onChange={setSearch} />
        </Filters>
        {rangeProblem && (
          <div className="card-body" style={{ paddingTop: 0 }}>
            <div className="notice error" role="alert" style={{ marginBottom: 0 }}>
              {rangeProblem}
            </div>
          </div>
        )}
      </div>

      {!rangeProblem &&
        (query.data ? (
          <>
            <Kpis>
              <Kpi
                label="Collected"
                value={money(sum(rows.map((r) => r.amount)))}
                sub={`${formatInstitutionDate(from)} to ${formatInstitutionDate(to)}`}
              />
              <Kpi label="Payments" value={String(rows.filter((r) => r.type === "RECEIVED").length)} sub="Verified, reversals subtracted" />
              <Kpi
                label="Students"
                value={String(new Set(rows.map((r) => r.stdRegNumber)).size)}
                sub="Who paid in these dates"
              />
            </Kpis>
            <ReportTable
              key={`${from}|${to}|${batch}|${term}`}
              rows={rows}
              columns={COLLECTION_COLUMNS}
              rowKey={(r) => `${r.paymentId}-${r.type}`}
              empty={
                all.length === 0
                  ? "No verified payments in these dates."
                  : "No payments match these filters."
              }
              onExport={exportRows}
            />
          </>
        ) : (
          <ReportState
            isLoading={query.isLoading}
            error={query.error}
            headers={COLLECTION_COLUMNS.map((c) => c.label)}
            onRetry={() => void query.refetch()}
          />
        ))}
    </>
  );
}

const STATUS_BADGE: Record<FeeStatusReportRow["status"], { label: string; tone: BadgeTone }> = {
  PAID: { label: "Paid", tone: "ok" },
  PARTIAL: { label: "Partially paid", tone: "warn" },
  UNPAID: { label: "Unpaid", tone: "bad" },
};

const STATUS_FILTERS = [
  ["", "All"],
  ["PAID", "Paid"],
  ["PARTIAL", "Partially paid"],
  ["UNPAID", "Unpaid"],
  ["OUTSTANDING", "Any amount outstanding"],
  ["DEFAULTER", "Defaulters"],
] as const;

function matchesStatus(row: FeeStatusReportRow, filter: string): boolean {
  if (!filter) return true;
  if (filter === "OUTSTANDING") return Number(row.outstanding) > 0;
  if (filter === "DEFAULTER") return row.defaulter;
  return row.status === filter;
}

const FEE_STATUS_COLUMNS: Column<FeeStatusReportRow>[] = [
  { label: "Reg No", render: (r) => <span className="code">{r.stdRegNumber}</span> },
  {
    label: "Student",
    render: (r) => (
      <>
        <div className="subj-title">{r.name}</div>
        <div className="subj-sub">{r.batch}</div>
      </>
    ),
  },
  {
    label: "Status",
    render: (r) => (
      <span style={{ display: "inline-flex", flexWrap: "wrap", gap: 4 }}>
        <StatusBadge {...STATUS_BADGE[r.status]} />
        {r.defaulter && <StatusBadge label="Defaulter" tone="bad" />}
      </span>
    ),
  },
  { label: "Outstanding", render: (r) => money(r.outstanding), numeric: true },
  {
    label: "Semester",
    render: (r) => (
      <>
        <div>{r.semester}</div>
        <div className="subj-sub">{r.session}</div>
      </>
    ),
    minor: true,
  },
  {
    label: "Fee + fine",
    render: (r) => money(sum([r.payable, r.fine])),
    numeric: true,
    minor: true,
  },
  { label: "Paid", render: (r) => money(r.paid), numeric: true, minor: true },
  {
    label: "Due date",
    render: (r) => (r.dueDate ? <DateText value={r.dueDate} /> : "No voucher"),
    minor: true,
  },
];

function FeeStatusReport() {
  const [status, setStatus] = useState("");
  const [batch, setBatch] = useState("");
  const [session, setSession] = useState("");
  const [search, setSearch] = useState("");

  const query = useFeeStatusReport();
  const all = useMemo(() => query.data ?? [], [query.data]);
  const batches = useMemo(() => unique(all.map((r) => r.batch)), [all]);
  const sessions = useMemo(() => unique(all.map((r) => r.session)), [all]);
  const term = search.trim().toLowerCase();
  const rows = all.filter(
    (r) =>
      matchesStatus(r, status) &&
      (!batch || r.batch === batch) &&
      (!session || r.session === session) &&
      matches(term, r.name, r.stdRegNumber, r.voucherNo),
  );
  const count = (s: FeeStatusReportRow["status"]) => rows.filter((r) => r.status === s).length;

  const exportRows = () => {
    const name = STATUS_FILTERS.find(([key]) => key === status)?.[1] ?? "All";
    downloadCsv(
      `fee-status_${name.toLowerCase().replace(/ /g, "-")}_${institutionDateKey(new Date())}.csv`,
      [
        "Reg No",
        "Student",
        "Batch",
        "Session",
        "Semester",
        "Fee",
        "Fine",
        "Paid",
        "Outstanding",
        "Status",
        "Defaulter",
        "Voucher",
        "Due date",
      ],
      rows.map((r) => [
        r.stdRegNumber,
        r.name,
        r.batch,
        r.session,
        r.semester,
        r.payable,
        r.fine,
        r.paid,
        r.outstanding,
        STATUS_BADGE[r.status].label,
        r.defaulter ? "Yes" : "No",
        r.voucherNo,
        r.dueDate?.slice(0, 10),
      ]),
    );
  };

  if (!query.data) {
    return (
      <ReportState
        isLoading={query.isLoading}
        error={query.error}
        headers={FEE_STATUS_COLUMNS.map((c) => c.label)}
        onRetry={() => void query.refetch()}
      />
    );
  }

  return (
    <>
      <div className="card">
        <Filters>
          <FilterSelect label="Status" value={status} onChange={setStatus} options={STATUS_FILTERS} />
          <FilterSelect
            label="Batch"
            value={batch}
            onChange={setBatch}
            options={[["", "All batches"], ...batches.map((b) => [b, b] as const)]}
          />
          <FilterSelect
            label="Session"
            value={session}
            onChange={setSession}
            options={[["", "All sessions"], ...sessions.map((s) => [s, s] as const)]}
          />
          <SearchField value={search} onChange={setSearch} />
        </Filters>
      </div>

      <Kpis>
        <Kpi
          label="Outstanding"
          value={money(sum(rows.map((r) => r.outstanding)))}
          sub="Fine included"
        />
        <Kpi label="Paid so far" value={money(sum(rows.map((r) => r.paid)))} />
        <Kpi
          label="Paid / partial / unpaid"
          value={`${count("PAID")} / ${count("PARTIAL")} / ${count("UNPAID")}`}
          sub="Fee records, one per semester"
        />
      </Kpis>
      <ReportTable
        key={`${status}|${batch}|${session}|${term}`}
        rows={rows}
        columns={FEE_STATUS_COLUMNS}
        rowKey={(r) => r.recordId}
        empty={all.length === 0 ? "No fee records yet." : "No fee records match these filters."}
        onExport={exportRows}
      />
    </>
  );
}

const TABS = [
  ["collections", "Fee collection"],
  ["status", "Paid, unpaid and dues"],
] as const;

/** Finance Portal reports: filter on screen, then export exactly the matching rows. */
export default function DetailedReportsPage() {
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") === "status" ? "status" : "collections";

  return (
    <>
      <div className="topbar">
        <div>
          <h1>Reports</h1>
          <div className="today">
            Filter a report, then export the matching rows. Fee status is as of now; fee collection
            follows the dates you choose.
          </div>
        </div>
      </div>
      <nav
        className="acad-nav-tabs"
        role="tablist"
        aria-label="Finance reports"
        style={{ marginBottom: 16 }}
      >
        {TABS.map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            className={`acad-nav-tab${tab === key ? " acad-nav-tab--active" : ""}`}
            onClick={() => setParams(key === "collections" ? {} : { tab: key }, { replace: true })}
          >
            {label}
          </button>
        ))}
      </nav>
      {tab === "collections" ? <CollectionsReport /> : <FeeStatusReport />}
    </>
  );
}
