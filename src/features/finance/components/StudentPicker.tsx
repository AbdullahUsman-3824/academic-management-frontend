import { useEffect, useState, type CSSProperties } from "react";
import { useBatchOptions, useStudentOptions } from "../hooks/useFinanceQueries";
import type { StudentSearchRow } from "../../../api/finance";

// Same filter options as the Student Management list.
const STATUS_FILTERS = [
  { label: "All", value: "all" },
  { label: "Active", value: "active" },
  { label: "Inactive", value: "inactive" },
  { label: "Graduated", value: "graduated" },
];

const faint: CSSProperties = { fontSize: 12, color: "var(--ink-soft)" };

interface StudentPickerProps {
  /** Only fetches while true (e.g. while a dialog is open). */
  active: boolean;
  picked: StudentSearchRow | null;
  onPick: (student: StudentSearchRow) => void;
}

/**
 * The student chooser used across the finance portal: the same Search / Status
 * / Batch / Limit filter bar, result table and pager as Student Management,
 * with a radio per row.
 */
export default function StudentPicker({
  active,
  picked,
  onPick,
}: StudentPickerProps) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [batchFilter, setBatchFilter] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const batches = useBatchOptions(active);
  const students = useStudentOptions(
    {
      page,
      limit,
      ...(search.trim() ? { search: search.trim() } : {}),
      ...(statusFilter !== "all" ? { status: statusFilter } : {}),
      ...(batchFilter ? { batchId: batchFilter } : {}),
    },
    active,
  );

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter, batchFilter, limit]);

  const rows = students.data?.data ?? [];
  const meta = students.data?.meta;
  const currentPage = meta?.page ?? page;
  const totalPages = meta?.totalPages ?? 1;
  const total = meta?.total ?? 0;

  return (
    <>
      <div className="toolbar-grid four-col">
        <label className="field-label">
          Search
          <input
            className="field-control"
            type="search"
            placeholder="Name, reg no"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>

        <label className="field-label">
          Status
          <select
            className="field-control"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            {STATUS_FILTERS.map((sf) => (
              <option key={sf.value} value={sf.value}>
                {sf.label}
              </option>
            ))}
          </select>
        </label>

        <label className="field-label">
          Batch
          <select
            className="field-control"
            value={batchFilter}
            onChange={(e) => setBatchFilter(e.target.value)}
            disabled={batches.isLoading}
          >
            <option value="">All batches</option>
            {(batches.data ?? []).map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </label>

        <label className="field-label narrow">
          Limit
          <select
            className="field-control"
            value={String(limit)}
            onChange={(e) => setLimit(Number(e.target.value))}
          >
            <option value="10">10</option>
            <option value="20">20</option>
            <option value="50">50</option>
          </select>
        </label>
      </div>

      <div className="table-scroll" style={{ marginTop: 12 }}>
        <table className="table">
          <thead>
            <tr>
              <th></th>
              <th>Student</th>
              <th>Reg #</th>
              <th>Batch</th>
              <th>Section</th>
              <th>Semester</th>
            </tr>
          </thead>
          <tbody>
            {students.isLoading && (
              <tr>
                <td colSpan={6}>
                  <span style={faint}>Loading students…</span>
                </td>
              </tr>
            )}
            {!students.isLoading && rows.length === 0 && (
              <tr>
                <td colSpan={6}>
                  <span style={faint}>
                    No students match. Type at least 2 characters, or relax the
                    filters.
                  </span>
                </td>
              </tr>
            )}
            {rows.map((s) => (
              <tr
                key={s.id}
                onClick={() => onPick(s)}
                style={{ cursor: "pointer" }}
              >
                <td style={{ width: 36 }}>
                  <input
                    type="radio"
                    name="finance-student"
                    checked={picked?.id === s.id}
                    onChange={() => onPick(s)}
                  />
                </td>
                <td>{s.fullName}</td>
                <td>{s.stdRegNumber}</td>
                <td>{s.batchName ?? "—"}</td>
                <td>{s.currentSection ?? "—"}</td>
                <td>
                  {s.currentSemester != null
                    ? `Semester ${s.currentSemester}`
                    : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="pager-row" style={{ marginTop: 12 }}>
        <button
          type="button"
          className="btn secondary"
          disabled={currentPage <= 1 || students.isFetching}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
        >
          Previous
        </button>
        <span style={faint}>
          Page {currentPage} of {totalPages} · {total} result
          {total === 1 ? "" : "s"}
        </span>
        <button
          type="button"
          className="btn secondary"
          disabled={currentPage >= totalPages || students.isFetching}
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
        >
          Next
        </button>
      </div>
    </>
  );
}
