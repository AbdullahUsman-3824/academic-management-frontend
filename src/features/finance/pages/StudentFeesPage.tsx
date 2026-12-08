import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useStudentOptions } from "../hooks/useFinanceQueries";
import { financePaths } from "../data/navData";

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
            <label className="field" style={{ flex: "1 1 260px" }}>
              <span>Search</span>
              <input
                type="text"
                value={draft}
                placeholder="Name or registration number"
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") applySearch();
                }}
              />
            </label>
            <button type="button" className="btn" onClick={applySearch}>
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

          {query.isLoading ? (
            <div className="empty-note">Loading students…</div>
          ) : query.isError ? (
            <div className="empty-note">Unable to load students right now.</div>
          ) : rows.length === 0 ? (
            <div className="empty-note">
              {search ? "No student matches this search." : "No students found."}
            </div>
          ) : (
            <>
              <div className="table-scroll">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Reg No</th>
                      <th>Student</th>
                      <th>Batch</th>
                      <th>Semester</th>
                      <th>Section</th>
                      <th>Status</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((s) => (
                      <tr key={s.id}>
                        <td>{s.stdRegNumber}</td>
                        <td>{s.fullName}</td>
                        <td>{s.batchName ?? "—"}</td>
                        <td>{s.currentSemester ?? "—"}</td>
                        <td>{s.currentSection ?? "—"}</td>
                        <td>{s.status}</td>
                        <td>
                          <button
                            type="button"
                            className="btn secondary"
                            onClick={() =>
                              navigate(`${financePaths.students}/${s.id}`)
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

              <div className="pager-row">
                <span className="today">
                  Page {meta?.page ?? page} of {totalPages} ·{" "}
                  {meta?.total ?? rows.length} student(s)
                </span>
                <div style={{ display: "flex", gap: 8 }}>
                  <button
                    type="button"
                    className="btn secondary"
                    disabled={page <= 1 || query.isFetching}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Previous
                  </button>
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
      </div>
    </>
  );
}
