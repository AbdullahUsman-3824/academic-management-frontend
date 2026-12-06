import { useEffect, useState, type CSSProperties } from "react";
import { Alert, Chip, Snackbar, type AlertColor } from "@mui/material";
import { useAuth } from "../../../hooks/useAuth";
import {
  useBatchOptions,
  useGrantScholarship,
  useRevokeScholarship,
  useScholarships,
  useStudentCurrentFee,
  useStudentOptions,
} from "../hooks/useFinanceQueries";
import type {
  Scholarship,
  ScholarshipStatus,
  StudentSearchRow,
} from "../../../api/finance";

const STATUS_COLOR: Record<ScholarshipStatus, "success" | "error" | "warning"> =
  {
    ACTIVE: "success",
    REJECTED: "error",
    REVOKED: "warning",
  };

// Same filter options as the Student Management list.
const STATUS_FILTERS: Array<{ label: string; value: string }> = [
  { label: "All", value: "all" },
  { label: "Active", value: "active" },
  { label: "Inactive", value: "inactive" },
  { label: "Graduated", value: "graduated" },
];

const paisa = (v: string | number) => Math.round(Number(v) * 100);

const money = (v: string | number) =>
  Number(v).toLocaleString("en-PK", { maximumFractionDigits: 2 });

const stepTitle: React.CSSProperties = {
  fontSize: 12.5,
  fontWeight: 700,
  color: "var(--green-900)",
  margin: "0 0 10px",
};

const faint: React.CSSProperties = {
  fontSize: 12,
  color: "var(--ink-soft)",
};

export default function ScholarshipsPage() {
  const { user } = useAuth();
  const isAdmin = user?.portal === "admin";

  const list = useScholarships({ limit: 100 });
  const batches = useBatchOptions(isAdmin);
  const grant = useGrantScholarship();
  const revoke = useRevokeScholarship();

  const [open, setOpen] = useState(false);
  const [snack, setSnack] = useState<{
    msg: string;
    severity: AlertColor;
  } | null>(null);

  // ── Student picker (same filters as Student Management) ──────────────────
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [batchFilter, setBatchFilter] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [picked, setPicked] = useState<StudentSearchRow | null>(null);

  // ── Grant fields ─────────────────────────────────────────────────────────
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");

  const listParams = {
    page,
    limit,
    ...(search.trim() ? { search: search.trim() } : {}),
    ...(statusFilter !== "all" ? { status: statusFilter } : {}),
    ...(batchFilter ? { batchId: batchFilter } : {}),
  };

  const students = useStudentOptions(listParams, open);
  const feeQuery = useStudentCurrentFee(picked?.id ?? null);
  const fee = feeQuery.data ?? null;

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter, batchFilter, limit]);

  const openGrant = () => {
    setSearch("");
    setStatusFilter("all");
    setBatchFilter("");
    setPage(1);
    setPicked(null);
    setAmount("");
    setReason("");
    setOpen(true);
  };

  const pickStudent = (s: StudentSearchRow) => {
    setPicked(s);
    setAmount("");
  };

  const rows = students.data?.data ?? [];
  const meta = students.data?.meta;
  const currentPage = meta?.page ?? page;
  const totalPages = meta?.totalPages ?? 1;
  const total = meta?.total ?? 0;

  // ── Amount maths ─────────────────────────────────────────────────────────
  const payablePaisa = fee ? paisa(fee.currentPayable) : 0;
  const paidPaisa = fee ? paisa(fee.paidAmount) : 0;

  const entered =
    amount === "" || Number.isNaN(Number(amount))
      ? null
      : Math.round(Number(amount) * 100);

  let concessionPaisa = 0; // rupees coming off the current payable
  let storedValue: number | null = null; // what the scholarship stores
  let resultingPaisa: number | null = null; // payable after the grant

  if (entered !== null && entered >= 0) {
    if (fee) {
      concessionPaisa = Math.max(0, payablePaisa - entered);
      storedValue = concessionPaisa / 100;
      resultingPaisa = Math.max(paidPaisa, payablePaisa - concessionPaisa);
    } else {
      storedValue = Number(amount);
      concessionPaisa = entered;
    }
  }

  const belowPaid = !!fee && entered !== null && entered < paidPaisa;
  const abovePayable = !!fee && entered !== null && entered > payablePaisa;
  const nothingToGive = entered === null || (storedValue !== null && storedValue <= 0);

  const canGrant =
    !!picked &&
    storedValue !== null &&
    storedValue > 0 &&
    !nothingToGive &&
    !belowPaid &&
    !abovePayable &&
    !grant.isPending &&
    !feeQuery.isFetching;

  const submit = async () => {
    if (!picked || storedValue === null) return;
    try {
      const res = await grant.mutateAsync({
        studentId: picked.id,
        type: "FIXED",
        value: storedValue,
        reason: reason.trim() || undefined,
      });
      const applied = (res as { appliedTo?: { netAmount: string } }).appliedTo;
      setSnack({
        msg: applied
          ? `Scholarship granted · fee is now PKR ${money(applied.netAmount)}`
          : "Scholarship granted · applies to the next fee assignment",
        severity: "success",
      });
      setOpen(false);
    } catch (e) {
      setSnack({
        msg:
          (e as { message?: string })?.message ?? "Could not grant scholarship",
        severity: "error",
      });
    }
  };

  const doRevoke = async (s: Scholarship) => {
    if (!window.confirm(`Revoke "${s.title}" for ${s.student?.stdRegNumber}?`))
      return;
    try {
      await revoke.mutateAsync(s.id);
      setSnack({ msg: "Scholarship revoked", severity: "info" });
    } catch {
      setSnack({ msg: "Could not revoke scholarship", severity: "error" });
    }
  };

  return (
    <>
      <div className="topbar">
        <div>
          <h1>Scholarships &amp; Discounts</h1>
          <div className="today">
            Grant a concession on a student&apos;s current fee.
          </div>
        </div>
        {isAdmin && (
          <button type="button" className="btn" onClick={openGrant}>
            + Grant Scholarship
          </button>
        )}
      </div>

      {list.isLoading && <div className="empty-note">Loading scholarships…</div>}
      {list.data && list.data.data.length > 0 && (
        <div className="card">
          <div className="card-body">
            <div className="table-scroll">
              <table className="table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Reg #</th>
                    <th>Type</th>
                    <th>Concession</th>
                    <th>Reason</th>
                    <th>Status</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {list.data.data.map((s) => (
                    <tr key={s.id}>
                      <td>
                        {(s.student?.firstName ?? "") +
                          " " +
                          (s.student?.lastName ?? "")}
                      </td>
                      <td>{s.student?.stdRegNumber ?? "—"}</td>
                      <td>
                        {s.type === "PERCENTAGE" ? "Percentage" : "Fixed PKR"}
                      </td>
                      <td>
                        {s.type === "PERCENTAGE"
                          ? `${money(s.value)}%`
                          : `PKR ${money(s.value)}`}
                      </td>
                      <td>{s.reason || "—"}</td>
                      <td>
                        <Chip
                          size="small"
                          label={s.status}
                          color={STATUS_COLOR[s.status] ?? "default"}
                        />
                      </td>
                      <td style={{ textAlign: "right" }}>
                        {isAdmin && s.status === "ACTIVE" && (
                          <button
                            type="button"
                            className="btn secondary"
                            onClick={() => doRevoke(s)}
                          >
                            Revoke
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {list.data && list.data.data.length === 0 && !list.isLoading && (
        <div className="empty-note">No scholarships yet.</div>
      )}

      {open && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.4)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
            padding: 16,
          }}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div
            className="card"
            style={{
              width: 940,
              maxWidth: "100%",
              maxHeight: "90vh",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <div className="card-head">
              <h2>Grant Scholarship</h2>
              <button
                type="button"
                className="btn secondary"
                onClick={() => setOpen(false)}
              >
                Close
              </button>
            </div>

            <div className="card-body" style={{ overflowY: "auto" }}>
              {/* ── 1 · Select student (same filters as Student Management) ── */}
              <div style={stepTitle}>1 · Select student</div>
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
                            No students match. Type at least 2 characters, or
                            relax the filters.
                          </span>
                        </td>
                      </tr>
                    )}
                    {rows.map((s) => (
                      <tr
                        key={s.id}
                        onClick={() => pickStudent(s)}
                        style={{ cursor: "pointer" }}
                      >
                        <td style={{ width: 36 }}>
                          <input
                            type="radio"
                            name="scholarship-student"
                            checked={picked?.id === s.id}
                            onChange={() => pickStudent(s)}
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

              {/* ── 2 · Current fee ── */}
              {picked && (
                <>
                  <div style={{ ...stepTitle, marginTop: 20 }}>
                    2 · Current fee — {picked.fullName} ({picked.stdRegNumber})
                  </div>

                  {feeQuery.isFetching && (
                    <div style={faint}>Loading this student&apos;s fee…</div>
                  )}

                  {!feeQuery.isFetching && !fee && (
                    <div className="notice">
                      No open fee for this student yet. Enter the concession
                      directly below — it is applied automatically when their
                      next fee is assigned.
                    </div>
                  )}

                  {fee && (
                    <div className="kpi-grid">
                      <div className="kpi-card">
                        <div className="kpi-label">Semester</div>
                        <div className="kpi-value">
                          {fee.semesterNumber != null
                            ? `Sem ${fee.semesterNumber}`
                            : "—"}
                        </div>
                        <div className="kpi-sub">
                          {fee.planName ?? "Current plan"}
                        </div>
                      </div>
                      <div className="kpi-card">
                        <div className="kpi-label">Total fee</div>
                        <div className="kpi-value">
                          PKR {money(fee.totalAmount)}
                        </div>
                        <div className="kpi-sub">
                          Discount so far PKR {money(fee.discountAmount)}
                        </div>
                      </div>
                      <div className="kpi-card">
                        <div className="kpi-label">Current payable</div>
                        <div className="kpi-value">
                          PKR {money(fee.currentPayable)}
                        </div>
                        <div className="kpi-sub">
                          Paid PKR {money(fee.paidAmount)}
                          {fee.dueDate ? ` · due ${fee.dueDate.slice(0, 10)}` : ""}
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}

              {/* ── 3 · Scholarship ── */}
              {picked && !feeQuery.isFetching && (
                <>
                  <div style={{ ...stepTitle, marginTop: 4 }}>
                    3 · Scholarship
                  </div>

                  <div className="toolbar-grid four-col">
                    <label className="field-label">
                      Scholarship type
                      <input
                        className="field-control"
                        type="text"
                        value="Fixed amount (PKR)"
                        readOnly
                      />
                    </label>

                    <label className="field-label">
                      {fee ? "New payable amount (PKR)" : "Concession (PKR)"}
                      <input
                        className="field-control"
                        type="number"
                        min={0}
                        step="0.01"
                        placeholder={fee ? String(payablePaisa / 100) : "0"}
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                      />
                    </label>

                    <label className="field-label span-2">
                      Reason
                      <input
                        className="field-control"
                        type="text"
                        maxLength={500}
                        placeholder="e.g. Merit — entrance exam topper"
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                      />
                    </label>
                  </div>

                  {(belowPaid || abovePayable) && (
                    <div
                      className="notice error"
                      style={{ marginTop: 14, marginBottom: 0 }}
                    >
                      {belowPaid
                        ? `The new amount cannot be below what has already been paid (PKR ${money(
                            paidPaisa / 100,
                          )}).`
                        : `The new amount cannot be more than the current payable fee (PKR ${money(
                            payablePaisa / 100,
                          )}).`}
                    </div>
                  )}

                  {fee && concessionPaisa > 0 && !belowPaid && (
                    <div
                      className="notice success"
                      style={{ marginTop: 14, marginBottom: 0 }}
                    >
                      Current payable PKR {money(payablePaisa / 100)} → New
                      payable PKR {money((resultingPaisa ?? 0) / 100)} ·
                      concession PKR {money(concessionPaisa / 100)}, applied to
                      this fee now.
                    </div>
                  )}

                  {!fee && storedValue !== null && storedValue > 0 && (
                    <div
                      className="notice success"
                      style={{ marginTop: 14, marginBottom: 0 }}
                    >
                      Concession PKR {money(storedValue)} · applied when this
                      student&apos;s next fee is assigned.
                    </div>
                  )}
                </>
              )}
            </div>

            <div
              className="card-body"
              style={{
                borderTop: "1px solid var(--line)",
                display: "flex",
                justifyContent: "flex-end",
                gap: 8,
              }}
            >
              <button
                type="button"
                className="btn secondary"
                onClick={() => setOpen(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn"
                disabled={!canGrant}
                onClick={submit}
              >
                {grant.isPending ? "Granting…" : "Grant"}
              </button>
            </div>
          </div>
        </div>
      )}

      <Snackbar
        open={!!snack}
        autoHideDuration={4000}
        onClose={() => setSnack(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert
          onClose={() => setSnack(null)}
          severity={snack?.severity ?? "info"}
          variant="filled"
        >
          {snack?.msg}
        </Alert>
      </Snackbar>
    </>
  );
}
