import { useState, useEffect, type ChangeEvent, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import AddRounded from "@mui/icons-material/AddRounded";
import CloseRounded from "@mui/icons-material/CloseRounded";
import {
  useBatches,
  useEnrollmentSections,
  useMoveStudentsSection,
  useSessions,
} from "../../hooks/useAcademicQueries";
import {
  useBulkEnrollStudents,
  useDownloadBulkTemplate,
  useStudents,
} from "../../hooks/useStudentQueries";
import type { StudentStatus } from "../../hooks/useStudentQueries";
import { BatchStatus, AcademicSessionStatus } from "../../types/academics.types";
import { StudentTable } from "../../components/student/StudentTable";
import { extractErrorMessage } from "../../helpers/student.helpers";
import { STATUS_FILTERS } from "../../types/student.types";
import { adminPaths } from "../../data/navData";
import { ButtonLoader } from "../../../../components/loading";
import { downloadBulkTemplate } from "../../api/student.api";
import { DevJsonTools } from "../../../../dev/DevJsonTools";

function StudentsPage() {
  const navigate = useNavigate();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | StudentStatus>(
    "all",
  );
  const [batchFilter, setBatchFilter] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [bulkOpen, setBulkOpen] = useState(false);

  // ── Bulk "move to section" state ────────────────────────────────────────────
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [lastClickedIndex, setLastClickedIndex] = useState<number | null>(null);
  const [moveModalOpen, setMoveModalOpen] = useState(false);
  const [moveTargetSectionId, setMoveTargetSectionId] = useState("");
  const [moveReason, setMoveReason] = useState("");

  const [bulkFile, setBulkFile] = useState<File | null>(null);

  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const listParams = {
    page,
    limit,
    ...(search.trim() ? { search: search.trim() } : {}),
    ...(statusFilter !== "all" ? { status: statusFilter } : {}),
    ...(batchFilter ? { batchId: batchFilter } : {}),
  };

  const {
    data: listData,
    isLoading: listLoading,
    isError: listError,
  } = useStudents(listParams);

  const { data: batchesData, isLoading: batchesLoading } = useBatches();
  const batches = batchesData ?? [];
  // Same pick as the backend: newest ACTIVE batch (list is createdAt desc).
  const currentBatch = batches.find((b) => b.status === BatchStatus.ACTIVE);
  const { data: sessionsData } = useSessions();
  // Same pick as the backend: newest ACTIVE session.
  const currentSession = (sessionsData ?? []).find(
    (s) => s.status === AcademicSessionStatus.ACTIVE,
  );

  // Sections for the CURRENT BATCH FILTER — used by the Move-to-Section modal.
  // moveStudents is batch-scoped on the backend, so bulk moves only make
  // sense once a specific batch is selected in the filter.
  const { data: moveSectionsData, isLoading: moveSectionsLoading } =
    useEnrollmentSections(selectMode && batchFilter ? batchFilter : null);
  const moveSections = moveSectionsData ?? [];

  const bulkMutation = useBulkEnrollStudents();
  const templateMutation = useDownloadBulkTemplate();
  const moveMutation = useMoveStudentsSection();

  const students = listData?.data ?? [];
  const meta = listData?.meta;
  const total = meta?.total ?? 0;
  const totalPages = meta?.totalPages ?? 1;
  const currentPage = meta?.page ?? page;
  const listMetaText = `Page ${currentPage} of ${totalPages} · ${total} result${total === 1 ? "" : "s"}`;

  // Selecting students only makes sense scoped to one batch (move-students
  // requires it) — clear selection if the batch filter or page changes.
  useEffect(() => {
    setSelectedIds(new Set());
    setLastClickedIndex(null);
  }, [batchFilter, page]);

  const handleBulkFile = (e: ChangeEvent<HTMLInputElement>) => {
    setBulkFile(e.target.files?.[0] ?? null);
    bulkMutation.reset();
  };

  const runBulk = (dryRun: boolean) => {
    if (!bulkFile) {
      setFeedback({
        type: "error",
        message: "Please choose a .xlsx file before processing.",
      });
      return;
    }
    if (!bulkFile.name.toLowerCase().endsWith(".xlsx")) {
      setFeedback({
        type: "error",
        message: "Only .xlsx files are supported.",
      });
      return;
    }
    setFeedback(null);
    bulkMutation.mutate(
      { file: bulkFile, dryRun },
      {
        onSuccess: (result) =>
          setFeedback({
            type: "success",
            message: dryRun
              ? `Dry-run complete. ${result.successCount} rows valid, ${result.failedCount} errors. No students were created.`
              : `Bulk enrollment complete. ${result.successCount} enrolled, ${result.failedCount} failed.`,
          }),
        onError: (err) =>
          setFeedback({
            type: "error",
            message: extractErrorMessage(err, "Bulk enrollment failed."),
          }),
      },
    );
  };

  const handleBulkProcess = (e: FormEvent) => {
    e.preventDefault();
    runBulk(false);
  };

  const handleDownloadTemplate = () => {
    templateMutation.mutate(undefined, {
      onError: (err) =>
        setFeedback({
          type: "error",
          message: extractErrorMessage(err, "Failed to download template."),
        }),
    });
  };

  // ── Bulk select handlers ─────────────────────────────────────────────────────
  const toggleOne = (id: string, index: number, shiftKey: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (shiftKey && lastClickedIndex !== null) {
        const [from, to] = [lastClickedIndex, index].sort((a, b) => a - b);
        const shouldSelect = !prev.has(id); // mirror the clicked checkbox's new state
        for (let i = from; i <= to; i++) {
          const rowId = students[i]?.id;
          if (!rowId) continue;
          if (shouldSelect) next.add(rowId);
          else next.delete(rowId);
        }
      } else {
        if (next.has(id)) next.delete(id);
        else next.add(id);
      }
      return next;
    });
    setLastClickedIndex(index);
  };

  const toggleAllOnPage = () => {
    setSelectedIds((prev) => {
      const allSelected = students.every((s) => prev.has(s.id));
      const next = new Set(prev);
      for (const s of students) {
        if (allSelected) next.delete(s.id);
        else next.add(s.id);
      }
      return next;
    });
  };

  // Clear the mutation's error/value so a rejected move never reappears as a
  // stale inline error when the dialog is reopened.
  const closeMoveModal = () => {
    moveMutation.reset();
    setMoveModalOpen(false);
    setMoveTargetSectionId("");
    setMoveReason("");
  };

  const handleMoveSubmit = () => {
    if (!batchFilter || !moveTargetSectionId || selectedIds.size === 0) return;
    moveMutation.mutate(
      {
        batchId: batchFilter,
        dto: {
          studentIds: Array.from(selectedIds),
          targetSectionId: moveTargetSectionId,
          ...(moveReason.trim() ? { reason: moveReason.trim() } : {}),
        },
      },
      {
        onSuccess: (res) => {
          const skipped = res.skippedCount
            ? ` ${res.skippedCount} already in the target section.`
            : "";
          setFeedback({
            type: "success",
            message: `${res.movedCount} student(s) moved to section ${res.targetSection.name}.${skipped}`,
          });
          setSelectedIds(new Set());
          closeMoveModal();
        },
      },
    );
  };

  return (
    <>
      <div className="topbar">
        <div>
          <h1>Student Management</h1>
          <div className="today">
            Manage student enrollment, profiles, status updates, and bulk
            imports.
          </div>
        </div>
        <div className="inline-actions">
          <button
            type="button"
            className="btn secondary"
            onClick={() => {
              setFeedback(null);
              setBulkOpen(true);
            }}
          >
            Bulk Enrollment
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => navigate(adminPaths.studentNew)}
          >
            <AddRounded sx={{ fontSize: 18 }} />
            Register Student
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`notice ${feedback.type === "error" ? "error" : "success"}`}
        >
          {feedback.message}
        </div>
      )}

      <div className="card">
        <div className="card-body">
          <div className="toolbar-grid filters-row">
            <label className="field-label">
              Search
              <input
                className="field-control"
                type="search"
                placeholder="Name, reg no, username, phone, email"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </label>

            <label className="field-label">
              Status
              <select
                className="field-control"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as "all" | StudentStatus);
                  setPage(1);
                }}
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
                onChange={(e) => {
                  setBatchFilter(e.target.value);
                  setPage(1);
                  setSelectMode(false);
                }}
                disabled={batchesLoading}
              >
                <option value="">All batches</option>
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </label>

            <div className="inline-actions">
              {selectMode && selectedIds.size > 0 && (
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    moveMutation.reset();
                    setMoveModalOpen(true);
                  }}
                >
                  Move {selectedIds.size} to Section…
                </button>
              )}
              <button
                type="button"
                className="btn secondary"
                disabled={!batchFilter}
                title={
                  !batchFilter
                    ? "Select a specific batch to enable bulk section moves"
                    : undefined
                }
                onClick={() => {
                  setSelectMode((v) => !v);
                  setSelectedIds(new Set());
                }}
              >
                {selectMode ? "Cancel Select" : "Update Sections"}
              </button>
            </div>
          </div>

          {selectMode && !batchFilter && (
            <p className="field-hint" style={{ marginTop: 8 }}>
              Select a specific batch above to enable bulk section moves.
            </p>
          )}
        </div>

        <div style={{ borderTop: "1px solid var(--line)" }} />

        <StudentTable
          students={students}
          loading={listLoading}
          error={listError}
          selectMode={selectMode}
          selectedIds={selectedIds}
          onToggleOne={toggleOne}
          onToggleAll={toggleAllOnPage}
          onView={(id) => navigate(adminPaths.studentView(id))}
          onAcademicHistory={(id) =>
            navigate(adminPaths.studentAcademicHistory(id))
          }
        />

        <div
          className="card-body"
          style={{ borderTop: "1px solid var(--line)" }}
        >
          <div className="pager-row">
            <button
              type="button"
              className="btn secondary"
              disabled={currentPage <= 1 || listLoading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </button>
            <span className="meta">{listLoading ? "…" : listMetaText}</span>
            <button
              type="button"
              className="btn secondary"
              disabled={currentPage >= totalPages || listLoading}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </button>
            <label className="page-size">
              Rows
              <select
                className="field-control"
                value={String(limit)}
                onChange={(e) => {
                  setLimit(Number(e.target.value));
                  setPage(1);
                }}
                aria-label="Rows per page"
              >
                <option value="10">10</option>
                <option value="20">20</option>
                <option value="50">50</option>
              </select>
            </label>
          </div>
        </div>
      </div>

      {bulkOpen && (
        <div
          className="modal-overlay"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setBulkOpen(false);
          }}
        >
          <div
            className="card dialog-card dialog-card--wide"
            role="dialog"
            aria-modal="true"
          >
            <div className="card-head">
              <div>
                <h2>Bulk enrollment</h2>
                <div className="meta">
                  Enrolls into {currentBatch?.name ?? "current batch"} ·
                  Semester 1 · Session {currentSession?.name ?? "current"}
                </div>
              </div>
              <button
                type="button"
                className="icon-btn"
                aria-label="Close bulk enrollment"
                onClick={() => setBulkOpen(false)}
              >
                <CloseRounded sx={{ fontSize: 18 }} />
              </button>
            </div>
            <div className="card-body">
              <form onSubmit={handleBulkProcess}>
                <label className="field-label">
                  Upload .xlsx file
                  <div
                    className="inline-actions"
                    style={{ alignItems: "center", flexWrap: "nowrap" }}
                  >
                    <input
                      className="field-control"
                      type="file"
                      accept=".xlsx"
                      onChange={handleBulkFile}
                      disabled={bulkMutation.isPending}
                      style={{ flex: 1, minWidth: 0 }}
                    />
                    <button
                      type="button"
                      className="btn secondary"
                      disabled={!bulkFile || bulkMutation.isPending}
                      onClick={() => runBulk(true)}
                    >
                      {bulkMutation.isPending &&
                      bulkMutation.variables?.dryRun !== false ? (
                        <ButtonLoader label="Validating file">
                          Validating…
                        </ButtonLoader>
                      ) : (
                        "Dry Run"
                      )}
                    </button>
                  </div>
                </label>
                <p className="field-hint" style={{ marginTop: 6 }}>
                  Dry Run validates the file without creating students.
                </p>

                <div className="action-row" style={{ marginTop: 16 }}>
                  <button
                    type="submit"
                    className="btn"
                    disabled={!bulkFile || bulkMutation.isPending}
                  >
                    {bulkMutation.isPending &&
                    bulkMutation.variables?.dryRun === false ? (
                      <ButtonLoader label="Processing file">
                        Processing…
                      </ButtonLoader>
                    ) : (
                      "Process Bulk Enrollment"
                    )}
                  </button>
                  <button
                    type="button"
                    className="btn secondary"
                    onClick={handleDownloadTemplate}
                    disabled={templateMutation.isPending}
                  >
                    {templateMutation.isPending ? (
                      <ButtonLoader label="Downloading template">
                        Downloading…
                      </ButtonLoader>
                    ) : (
                      "Download Template"
                    )}
                  </button>
                  {import.meta.env.DEV && (
                    <DevJsonTools
                      fetchTemplate={downloadBulkTemplate}
                      templateName="student_bulk_enrollment_template"
                      onFile={(converted) => {
                        setBulkFile(converted);
                        bulkMutation.reset();
                        setFeedback({
                          type: "success",
                          message: `${converted.name} is ready. Run Dry Run or Process.`,
                        });
                      }}
                      uploadDisabled={bulkMutation.isPending}
                    />
                  )}
                </div>
              </form>

              {feedback && (
                <div
                  className={`notice ${feedback.type === "error" ? "error" : "success"}`}
                  style={{ marginTop: 14, marginBottom: 0 }}
                >
                  {feedback.message}
                </div>
              )}

              {bulkMutation.data && (
                <div className="bulk-result">
                  <h3>Bulk Result</h3>
                  <p className="meta" style={{ margin: "0 0 8px" }}>
                    {bulkMutation.data.totalRows} row
                    {bulkMutation.data.totalRows === 1 ? "" : "s"} processed ·{" "}
                    {bulkMutation.data.successCount} succeeded ·{" "}
                    {bulkMutation.data.failedCount} failed
                  </p>
                  {bulkMutation.data.errors.length > 0 && (
                    <ul className="bulk-errors">
                      {bulkMutation.data.errors.map((err) => (
                        <li key={`${err.row}-${err.stdRegNumber ?? "none"}`}>
                          Row {err.row}
                          {err.stdRegNumber ? ` (${err.stdRegNumber})` : ""}:{" "}
                          {err.errors.join(", ")}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {moveModalOpen && (
        <div
          className="modal-overlay"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeMoveModal();
          }}
        >
          <div className="card dialog-card" role="dialog" aria-modal="true">
            <div className="card-head">
              <div>
                <h2>Move students</h2>
                <div className="meta">
                  {selectedIds.size} selected · destination section
                </div>
              </div>
              <button
                type="button"
                className="icon-btn"
                aria-label="Close move dialog"
                onClick={closeMoveModal}
              >
                <CloseRounded sx={{ fontSize: 18 }} />
              </button>
            </div>
            <div className="card-body">
              <label className="field-label">
                Target Section
                <select
                  className="field-control"
                  value={moveTargetSectionId}
                  onChange={(e) => setMoveTargetSectionId(e.target.value)}
                  disabled={moveSectionsLoading}
                >
                  <option value="">
                    {moveSectionsLoading
                      ? "Loading sections…"
                      : "Select a section"}
                  </option>
                  {moveSections
                    .filter((s) => s.isActive !== false)
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                </select>
              </label>
              <label className="field-label" style={{ marginTop: 12 }}>
                Reason (optional)
                <input
                  className="field-control"
                  value={moveReason}
                  onChange={(e) => setMoveReason(e.target.value)}
                  maxLength={500}
                  placeholder="e.g. balancing section strength"
                />
              </label>
              <p className="field-hint" style={{ marginTop: 8 }}>
                The transfer moves the students' current enrollments to the
                target section's allocations. It is blocked once marks exist,
                results are finalized, or registration is finalized.
              </p>
              {moveMutation.isError && (
                <p className="notice error" style={{ marginTop: 12 }}>
                  {extractErrorMessage(
                    moveMutation.error,
                    "Failed to move students.",
                  )}
                </p>
              )}
            </div>
            <div className="card-foot">
              <button
                type="button"
                className="btn secondary"
                onClick={closeMoveModal}
                disabled={moveMutation.isPending}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn"
                disabled={!moveTargetSectionId || moveMutation.isPending}
                onClick={handleMoveSubmit}
              >
                {moveMutation.isPending ? (
                  <ButtonLoader label="Moving students">Moving…</ButtonLoader>
                ) : (
                  "Move Students"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default StudentsPage;
