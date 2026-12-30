import { formatInstitutionCurrency } from "../../../shared/institution/InstitutionSettingsProvider";
import { useEffect, useState } from "react";
import { Alert, Snackbar, type AlertColor } from "@mui/material";
import { ButtonLoader, TableSkeleton } from "../../../components/loading";
import ConfirmationDialog from "../../../components/modals/ConfirmationDialog";
import {
  useBatchOptions,
  useDecideScholarship,
  useGrantScholarship,
  useKeepScholarship,
  useRevokeScholarship,
  useScholarships,
  useStudentCurrentFee,
  useStudentOptions,
} from "../hooks/useFinanceQueries";
import { useAuth } from "../../../hooks/useAuth";
import { useIsAdmin } from "../../../hooks/useIsAdmin";
import { errorText } from "../errorText";
import type {
  Scholarship,
  ScholarshipStatus,
  ScholarshipType,
  StudentSearchRow,
} from "../../../api/finance";

/** Maps scholarship status onto the shared `.status` badge colours. */
const STATUS_CLASS: Record<ScholarshipStatus, string> = {
  PENDING: "pending",
  ACTIVE: "active",
  REJECTED: "overdue",
  REVOKED: "closed",
};

// Same filter options as the Student Management list.
const STATUS_FILTERS: Array<{ label: string; value: string }> = [
  { label: "All", value: "all" },
  { label: "Active", value: "active" },
  { label: "Inactive", value: "inactive" },
  { label: "Graduated", value: "graduated" },
];

const paisa = (v: string | number) => Math.round(Number(v) * 100);

const money = (v: string | number | null | undefined) => formatInstitutionCurrency(v);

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

interface ScholarshipsPageProps {
  /** Rendered inside the Finance Management card (no page header / outer card). */
  embedded?: boolean;
}

export default function ScholarshipsPage({ embedded = false }: ScholarshipsPageProps) {
  const list = useScholarships({ limit: 100 });
  const batches = useBatchOptions();
  const grant = useGrantScholarship();
  const revoke = useRevokeScholarship();
  const keep = useKeepScholarship();
  const { user } = useAuth();
  const isAdmin = useIsAdmin();
  const decide = useDecideScholarship();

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
  const [decision, setDecision] = useState<{ scholarship: Scholarship; approve: boolean } | null>(null);
  const [revokeTarget, setRevokeTarget] = useState<Scholarship | null>(null);
  const [revokeReason, setRevokeReason] = useState("");

  // ── Grant fields ─────────────────────────────────────────────────────────
  const [amount, setAmount] = useState("");
  const [scholarshipType, setScholarshipType] = useState<ScholarshipType>("FIXED");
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
    setScholarshipType("FIXED");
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

  let concessionPaisa = 0; // estimated rupees coming off the current payable
  let storedValue: number | null = null; // what the scholarship stores
  let resultingPaisa: number | null = null; // payable after the grant

  if (entered !== null && entered >= 0) {
    storedValue = Number(amount);
    concessionPaisa = scholarshipType === "PERCENTAGE" && fee
      ? Math.round((paisa(fee.totalAmount) * Number(amount)) / 100)
      : entered;
    resultingPaisa = fee
      ? Math.max(paidPaisa, payablePaisa - concessionPaisa)
      : null;
  }

  const abovePayable =
    !!fee && concessionPaisa > payablePaisa - paidPaisa;
  const invalidPercentage =
    scholarshipType === "PERCENTAGE" && (Number(amount) <= 0 || Number(amount) > 100);
  const nothingToGive = entered === null || (storedValue !== null && storedValue <= 0);

  const canGrant =
    !!picked &&
    storedValue !== null &&
    storedValue > 0 &&
    !nothingToGive &&
    !invalidPercentage &&
    !abovePayable &&
    !grant.isPending &&
    !feeQuery.isFetching;

  const submit = async () => {
    if (!picked || storedValue === null) return;
    try {
      await grant.mutateAsync({
        studentId: picked.id,
        type: scholarshipType,
        value: storedValue,
        reason: reason.trim() || undefined,
      });
      setSnack({
        msg: isAdmin
          ? "Scholarship granted. It applies now."
          : "Scholarship sent for approval. Another person must approve it.",
        severity: "success",
      });
      setOpen(false);
    } catch (e) {
      setSnack({
        msg: errorText(e, "Could not grant scholarship"),
        severity: "error",
      });
    }
  };

  const doRevoke = async (s: Scholarship, reasonText: string) => {
    try {
      const res = await revoke.mutateAsync({ id: s.id, reason: reasonText || undefined });
      setSnack({
        msg: res.awaitingConfirmation
          ? "Revocation requested. Another person must confirm it."
          : "Scholarship revoked",
        severity: "info",
      });
    } catch (e) {
      setSnack({ msg: errorText(e, "Could not revoke scholarship"), severity: "error" });
    }
  };

  const doKeep = async (s: Scholarship) => {
    try {
      await keep.mutateAsync(s.id);
      setSnack({ msg: "Revocation turned down. The scholarship stays.", severity: "success" });
    } catch (e) {
      setSnack({ msg: errorText(e, "Could not update the scholarship"), severity: "error" });
    }
  };

  const doDecide = async (scholarship: Scholarship, approve: boolean) => {
    try {
      const res = await decide.mutateAsync({ scholarship, approve });
      const applied = (res as { appliedTo?: { netAmount: string } | null }).appliedTo;
      setSnack({
        msg: !approve
          ? "Scholarship rejected"
          : applied
            ? `Scholarship approved. The fee is now ${money(applied.netAmount)}.`
            : "Scholarship approved. It applies to the next fee assignment.",
        severity: approve ? "success" : "info",
      });
    } catch (e) {
      setSnack({ msg: errorText(e, "Could not update the scholarship"), severity: "error" });
    }
  };

   const listRows = list.data?.data ?? [];

  const body = (
    <>
      <div className="card-head">
        <span className="meta">
          {list.isLoading
            ? "Loading…"
            : `${listRows.length} scholarship${listRows.length === 1 ? "" : "s"}`}
        </span>
        <button type="button" className="btn" onClick={openGrant}>
          + Grant Scholarship
        </button>
      </div>

      {list.isLoading && (
        <TableSkeleton
          label="Loading scholarships"
          headers={["Student", "Reg #", "Type", "Concession", "Reason", "Status", ""]}
          rows={5}
        />
      )}

      {list.isError && (
        <div className="card-body">
          <div className="notice error" role="alert" style={{ marginBottom: 12 }}>
            Could not load scholarships.
          </div>
          <button type="button" className="btn secondary" onClick={() => void list.refetch()}>
            Retry
          </button>
        </div>
      )}

      {listRows.length > 0 && (
        <div className="table-scroll">
          <table>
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
              {listRows.map((s) => (
                <tr key={s.id}>
                  <td className="subj-title">
                    {(s.student?.firstName ?? "") + " " + (s.student?.lastName ?? "")}
                  </td>
                  <td className="code">{s.student?.stdRegNumber ?? "—"}</td>
                  <td>{s.type === "PERCENTAGE" ? "Percentage" : "Fixed amount"}</td>
                  <td>
                    <span className="credit-pill">
                      {s.type === "PERCENTAGE" ? `${Number(s.value)}%` : `${money(s.value)}`}
                    </span>
                  </td>
                  <td className="subj-sub">{s.reason || "—"}</td>
                  <td>
                    <span className={`status ${STATUS_CLASS[s.status] ?? "closed"}`}>
                      {s.status}
                    </span>
                    {s.revokeRequestedById && s.status === "ACTIVE" && (
                      <div className="subj-sub">Revocation requested: {s.revokeReason}</div>
                    )}
                  </td>
                  <td style={{ textAlign: "right" }}>
                    {s.status === "PENDING" && (
                      <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                        {([true, false] as const).map((approve) => (
                          <button
                            key={String(approve)}
                            type="button"
                            className={approve ? "btn" : "btn secondary"}
                            style={{ padding: "4px 10px", fontSize: 12 }}
                            disabled={decide.isPending}
                            onClick={() => setDecision({ scholarship: s, approve })}
                          >
                            {approve ? "Approve" : "Reject"}
                          </button>
                        ))}
                      </div>
                    )}
                    {s.status === "ACTIVE" && (
                      <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                        {s.revokeRequestedById && (
                          <button
                            type="button"
                            className="btn secondary"
                            style={{ padding: "4px 10px", fontSize: 12 }}
                            disabled={keep.isPending}
                            onClick={() => void doKeep(s)}
                          >
                            Keep
                          </button>
                        )}
                        {(isAdmin || s.revokeRequestedById !== user?.id) && (
                          <button
                            type="button"
                            className="btn secondary"
                            style={{ padding: "4px 10px", fontSize: 12 }}
                            onClick={() => {
                              setRevokeReason("");
                              setRevokeTarget(s);
                            }}
                          >
                            {s.revokeRequestedById ? "Confirm revocation" : "Revoke"}
                          </button>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {list.data && listRows.length === 0 && !list.isLoading && (
        <div
          className="card-body"
          style={{ textAlign: "center", color: "var(--ink-faint)", fontStyle: "italic" }}
        >
          No scholarships yet.
        </div>
      )}

      {open && (
        <div
          className="modal-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div
            className="card"
            style={{
            width: 1180,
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

            <div className="card-body scholarship-grant-dialog" style={{ overflowY: "auto" }}>
              <div className="scholarship-grant-grid">
              <div>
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
              </div>
              <div className="scholarship-grant-form">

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
                      directly below — once approved, it is applied automatically
                      when their next fee is assigned.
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
                          {money(fee.totalAmount)}
                        </div>
                        <div className="kpi-sub">
                          Discount so far {money(fee.discountAmount)}
                        </div>
                      </div>
                      <div className="kpi-card">
                        <div className="kpi-label">Current payable</div>
                        <div className="kpi-value">
                          {money(fee.currentPayable)}
                        </div>
                        <div className="kpi-sub">
                          Paid {money(fee.paidAmount)}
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
                      Discount type
                      <select
                        className="field-control"
                        value={scholarshipType}
                        onChange={(e) => {
                          setScholarshipType(e.target.value as ScholarshipType);
                          setAmount("");
                        }}
                      >
                        <option value="FIXED">Fixed amount </option>
                        <option value="PERCENTAGE">Percentage (%)</option>
                      </select>
                    </label>

                    <label className="field-label">
                      {scholarshipType === "PERCENTAGE" ? "Discount (%)" : "Concession / discount "}
                      <input
                        className="field-control"
                        type="number"
                        min={0}
                        max={scholarshipType === "PERCENTAGE" ? 100 : undefined}
                        step="0.01"
                        placeholder={scholarshipType === "PERCENTAGE" ? "e.g. 10" : fee ? String((payablePaisa - paidPaisa) / 100) : "0"}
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

                  {(abovePayable || invalidPercentage) && (
                    <div
                      className="notice error"
                      style={{ marginTop: 14, marginBottom: 0 }}
                    >
                      {invalidPercentage
                        ? "Enter a percentage greater than 0 and no more than 100."
                        : scholarshipType === "PERCENTAGE"
                        ? "This percentage would reduce the current fee below the unpaid balance."
                        : `The discount cannot exceed the unpaid balance (${money((payablePaisa - paidPaisa) / 100)}).`}
                    </div>
                  )}

                  {fee && concessionPaisa > 0 && !abovePayable && (
                    <div
                      className="notice success"
                      style={{ marginTop: 14, marginBottom: 0 }}
                    >
                      Current payable {money(payablePaisa / 100)} → New
                      payable {money((resultingPaisa ?? 0) / 100)} ·
                      concession {money(concessionPaisa / 100)}, applied to
                      this fee {isAdmin ? "at once" : "once another person approves it"}.
                    </div>
                  )}

                  {!fee && storedValue !== null && storedValue > 0 && (
                    <div
                      className="notice success"
                      style={{ marginTop: 14, marginBottom: 0 }}
                    >
                      Concession {money(storedValue)} · applied when this
                      student&apos;s next fee is assigned, once approved.
                    </div>
                  )}
                </>
              )}
              </div>
              </div>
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
                {grant.isPending ? (
                  <ButtonLoader label={isAdmin ? "Granting" : "Sending for approval"}>
                    {isAdmin ? "Granting…" : "Sending…"}
                  </ButtonLoader>
                ) : (
                  isAdmin ? "Grant scholarship" : "Send for approval"
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmationDialog
        open={!!decision}
        title={decision?.approve ? "Approve scholarship" : "Reject scholarship"}
        message={
          decision?.approve
            ? `Approve "${decision.scholarship.title}" (${
                decision.scholarship.type === "PERCENTAGE"
                  ? `${Number(decision.scholarship.value)}%`
                  : money(decision.scholarship.value)
              }) for ${decision.scholarship.student?.stdRegNumber ?? "this student"}? It reduces the student's open fee immediately.`
            : "The concession will not be applied to the student's fees."
        }
        confirmLabel={decision?.approve ? "Approve scholarship" : "Reject scholarship"}
        tone={decision?.approve ? "primary" : "danger"}
        onCancel={() => setDecision(null)}
        onConfirm={() => {
          const target = decision;
          setDecision(null);
          if (target) void doDecide(target.scholarship, target.approve);
        }}
      />

      <ConfirmationDialog
        open={!!revokeTarget}
        title="Revoke scholarship"
        message={
          revokeTarget
            ? revokeTarget.revokeRequestedById
              ? `Revoke "${revokeTarget.title}" for ${revokeTarget.student?.stdRegNumber ?? "this student"}? The open fee goes back up by the discount. Reason given: ${revokeTarget.revokeReason ?? "none"}`
              : isAdmin
                ? `Revoke "${revokeTarget.title}" for ${revokeTarget.student?.stdRegNumber ?? "this student"}? The open fee goes back up by the discount.`
                : `Ask to revoke "${revokeTarget.title}" for ${revokeTarget.student?.stdRegNumber ?? "this student"}? Another person has to confirm it.`
            : ""
        }
        confirmLabel={isAdmin || revokeTarget?.revokeRequestedById ? "Revoke scholarship" : "Request revocation"}
        confirmDisabled={!revokeTarget?.revokeRequestedById && revokeReason.trim().length < 5}
        onCancel={() => setRevokeTarget(null)}
        onConfirm={() => {
          const target = revokeTarget;
          setRevokeTarget(null);
          if (target) void doRevoke(target, revokeReason.trim());
        }}
      >
        {!revokeTarget?.revokeRequestedById && (
          <label className="field-label" style={{ marginTop: 14 }}>
            Reason
            <input
              className="field-control"
              maxLength={500}
              value={revokeReason}
              onChange={(e) => setRevokeReason(e.target.value)}
            />
          </label>
        )}
      </ConfirmationDialog>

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

  if (embedded) return body;

  return (
    <>
      <div className="topbar">
        <div>
          <h1>Scholarships</h1>
          <div className="today">
            Grant, approve or revoke fee concessions for individual students.
          </div>
        </div>
      </div>
      <div className="card">{body}</div>
    </>
  );
}
