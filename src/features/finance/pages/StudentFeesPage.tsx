import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useStudentOptions } from "../hooks/useFinanceQueries";
import { financePaths } from "../data/navData";
import { TableSkeleton } from "../../admin/components/Skeleton";
import StatusBadge, { type BadgeTone } from "../components/StatusBadge";

const STUDENT_TONE: Record<string, BadgeTone> = {
  active: "ok",
  inactive: "bad",
  graduated: "neutral",
};

export default function StudentFeesPage() {
  const navigate = useNavigate();
  const [draft, setDraft] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const limit = 10;

  const query = useStudentOptions({ page, limit, search: search || undefined });
  const rows = query.data?.data ?? [];
  const meta = query.data?.meta;
  const totalPages = meta?.totalPages ?? 1;
  const currentPage = meta?.page ?? page;
  const total = meta?.total ?? rows.length;

  const applySearch = () => {
    setPage(1);
    setSearch(draft.trim());
  };

  return (
    <>
      <div className="topbar">
        <div>
          <h1>Student Fees</h1>
          <div className="today">
            Find any student to see their paid history, challans, installments
            and projected future fees.
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <span className="meta">
            {query.isLoading ? "Loading…" : `${total} student${total === 1 ? "" : "s"}`}
          </span>
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <input
              className="field-control"
              type="search"
              value={draft}
              placeholder="Name or registration number"
              aria-label="Search students"
              style={{ width: 240, padding: "6px 10px", fontSize: 13 }}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") applySearch();
              }}
            />
            <button type="button" className="btn secondary" onClick={applySearch}>
              Search
            </button>
            {search && (
              <button
                type="button"
                className="btn secondary"
                onClick={() => {
                  setDraft("");
                  setSearch("");
                  setPage(1);
                }}
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {query.isLoading ? (
          <TableSkeleton
            label="Loading students"
            headers={["Reg No", "Student", "Batch", "Semester", "Section", "Status", ""]}
            rows={limit}
          />
        ) : query.isError ? (
          <div className="card-body">
            <div className="notice error" role="alert" style={{ marginBottom: 12 }}>
              Unable to load students right now.
            </div>
            <button type="button" className="btn secondary" onClick={() => void query.refetch()}>
              Retry
            </button>
          </div>
        ) : (
          <>
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Reg No</th>
                    <th>Student</th>
                    <th className="col-hide-sm">Batch</th>
                    <th className="col-hide-sm">Semester</th>
                    <th className="col-hide-sm">Section</th>
                    <th>Status</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {rows.length === 0 && (
                    <tr>
                      <td
                        colSpan={7}
                        style={{ textAlign: "center", color: "var(--ink-faint)", fontStyle: "italic" }}
                      >
                        {search ? "No student matches this search." : "No students found."}
                      </td>
                    </tr>
                  )}
                  {rows.map((s) => (
                    <tr key={s.id}>
                      <td className="code">{s.stdRegNumber}</td>
                      <td className="subj-title">{s.fullName}</td>
                      <td className="col-hide-sm">{s.batchName ?? "—"}</td>
                      <td className="col-hide-sm">{s.currentSemester ?? "—"}</td>
                      <td className="col-hide-sm">{s.currentSection ?? "—"}</td>
                      <td>
                        <StatusBadge
                          label={s.status ? s.status.charAt(0).toUpperCase() + s.status.slice(1).toLowerCase() : "—"}
                          tone={STUDENT_TONE[String(s.status).toLowerCase()] ?? "neutral"}
                        />
                      </td>
                      <td style={{ textAlign: "right" }}>
                        <button
                          type="button"
                          className="btn secondary"
                          style={{ padding: "4px 10px", fontSize: 12 }}
                          onClick={() => navigate(`${financePaths.students}/${s.id}`)}
                        >
                          View fee
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="card-body" style={{ borderTop: "1px solid var(--line)" }}>
              <div className="pager-row">
                <button
                  type="button"
                  className="btn secondary"
                  disabled={page <= 1 || query.isFetching}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </button>
                <span className="meta">
                  Page {currentPage} of {totalPages} · {total} result{total === 1 ? "" : "s"}
                </span>
                <button
                  type="button"
                  className="btn secondary"
                  disabled={page >= totalPages || query.isFetching}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}