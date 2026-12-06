import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Snackbar,
  TextField,
  type AlertColor,
} from "@mui/material";
import {
  useIssueClassVouchers,
  useSections,
  useSetClassBlocked,
  useSetClassVisibility,
  useVoucherClasses,
  useVouchers,
} from "../hooks/useFinanceQueries";
import StudentPicker from "../components/StudentPicker";
import { openPrintDocument } from "../components/printDocument";
import {
  vouchersApi,
  type StudentSearchRow,
  type VoucherClassRow,
} from "../../../api/finance";

const money = (v: string | number) => Number(v).toLocaleString("en-PK");
const d10 = (v?: string | null) => (v ? v.slice(0, 10) : "—");

/**
 * Is a class's challans visible to its students right now? Combines the live /
 * blocked counts with the visibility window the finance desk set.
 */
function studentView(r: VoucherClassRow): {
  label: string;
  color: "success" | "warning" | "default" | "info";
} {
  const live = r.challansLive - r.challansBlocked;
  if (r.challansLive === 0) return { label: "Not issued", color: "default" };
  if (live <= 0) return { label: "Stopped", color: "warning" };
  const today = new Date().toISOString().slice(0, 10);
  if (r.visibleFrom && today < r.visibleFrom.slice(0, 10))
    return { label: `Starts ${d10(r.visibleFrom)}`, color: "info" };
  if (r.visibleUntil && today > r.visibleUntil.slice(0, 10))
    return { label: `Ended ${d10(r.visibleUntil)}`, color: "default" };
  return { label: "Visible now", color: "success" };
}

type Tab = "class" | "print";
type PrintMode = "class" | "student";

export default function VouchersPage() {
  const [tab, setTab] = useState<Tab>("class");

  const classes = useVoucherClasses();

  const issueClass = useIssueClassVouchers();
  const blockClass = useSetClassBlocked();
  const visibility = useSetClassVisibility();

  const [visRow, setVisRow] = useState<VoucherClassRow | null>(null);
  const [visFrom, setVisFrom] = useState("");
  const [visUntil, setVisUntil] = useState("");
  const [snack, setSnack] = useState<{
    msg: string;
    severity: AlertColor;
  } | null>(null);

  // Print section state
  const [printMode, setPrintMode] = useState<PrintMode>("class");
  const [printBatchId, setPrintBatchId] = useState("");
  const [printSectionId, setPrintSectionId] = useState("");
  const [printStudent, setPrintStudent] = useState<StudentSearchRow | null>(null);
  const printSections = useSections(printMode === "class" ? printBatchId : null);

  // What is actually printable right now — shown in-line so nobody has to
  // click Print to find out there is nothing to print.
  const studentChallans = useVouchers(
    printMode === "student" && printStudent
      ? { studentId: printStudent.id, limit: 100 }
      : { limit: 1 },
    printMode === "student" && !!printStudent,
  );
  const studentLive = (studentChallans.data?.data ?? []).filter(
    (v) => v.status === "ISSUED" && !v.blocked,
  ).length;

  const classRowsInScope = (classes.data ?? []).filter(
    (r) =>
      r.batchId === printBatchId &&
      (!printSectionId || r.sectionId === printSectionId),
  );
  const classLive = classRowsInScope.reduce(
    (sum, r) => sum + (r.challansLive - r.challansBlocked),
    0,
  );
  const classStopped = classRowsInScope.reduce(
    (sum, r) => sum + r.challansBlocked,
    0,
  );

  const notify = (msg: string, severity: AlertColor = "success") =>
    setSnack({ msg, severity });

  const printClass = (batchId: string, sectionId?: string) =>
    openPrintDocument(
      () => vouchersApi.printClassHtml(batchId, sectionId),
      (msg) => notify(msg, "error"),
    );

  const printStudentDoc = (studentId: string) =>
    openPrintDocument(
      () => vouchersApi.printStudentHtml(studentId),
      (msg) => notify(msg, "error"),
    );

  const doIssueClass = async (row: VoucherClassRow) => {
    try {
      const res = await issueClass.mutateAsync({
        batchId: row.batchId,
        sectionId: row.sectionId,
      });
      notify(res.message);
    } catch (e) {
      notify(
        (e as { message?: string })?.message ?? "Could not issue challans",
        "error",
      );
    }
  };

  const doBlock = async (row: VoucherClassRow, blocked: boolean) => {
    try {
      const res = await blockClass.mutateAsync({
        batchId: row.batchId,
        sectionId: row.sectionId,
        blocked,
      });
      notify(res.message, blocked ? "info" : "success");
    } catch (e) {
      notify(
        (e as { message?: string })?.message ?? "Could not update challans",
        "error",
      );
    }
  };

  const openVisibility = (row: VoucherClassRow) => {
    setVisRow(row);
    setVisFrom(row.visibleFrom ? row.visibleFrom.slice(0, 10) : "");
    setVisUntil(row.visibleUntil ? row.visibleUntil.slice(0, 10) : "");
  };

  const saveVisibility = async () => {
    if (!visRow) return;
    try {
      const res = await visibility.mutateAsync({
        batchId: visRow.batchId,
        sectionId: visRow.sectionId,
        validFrom: visFrom,
        validUntil: visUntil,
      });
      notify(res.message);
      setVisRow(null);
    } catch (e) {
      notify(
        (e as { message?: string })?.message ?? "Could not set the dates",
        "error",
      );
    }
  };

  const rows = classes.data ?? [];

  return (
    <>
      <div className="topbar">
        <div>
          <h1>Fee Challans</h1>
          <div className="today">
            The admin assigns the fee; finance makes the challans available to
            the student portal, stops or reopens them, and prints them.
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="tabs-row" role="tablist" aria-label="Challan sections">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "class"}
            className={`tab-btn${tab === "class" ? " active" : ""}`}
            onClick={() => setTab("class")}
          >
            Challans by class
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "print"}
            className={`tab-btn${tab === "print" ? " active" : ""}`}
            onClick={() => setTab("print")}
          >
            Print Challan
          </button>
        </div>
      </div>

      {tab === "class" && (
        <>
          <div className="card">
            <div className="card-body">
              {classes.isLoading && (
                <div className="empty-note">Loading classes…</div>
              )}
              {!classes.isLoading && rows.length === 0 && (
                <div className="empty-note">
                  No batch sections found — create them in Academic Management
                  first.
                </div>
              )}
              {rows.length > 0 && (
                <div className="table-scroll">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Batch</th>
                        <th>Section</th>
                        <th>Semester</th>
                        <th>Due date</th>
                        <th>Students</th>
                        <th>With dues</th>
                        <th>Outstanding (PKR)</th>
                        <th>Challans</th>
                        <th>Visible till</th>
                        <th>Student view</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((r) => {
                        const stopped =
                          r.challansLive > 0 && r.challansBlocked === r.challansLive;
                        const sameRow =
                          issueClass.variables?.sectionId === r.sectionId &&
                          issueClass.variables?.batchId === r.batchId;
                        const blockSameRow =
                          blockClass.variables?.sectionId === r.sectionId &&
                          blockClass.variables?.batchId === r.batchId;
                        const issuing = issueClass.isPending && sameRow;
                        const blocking = blockClass.isPending && blockSameRow;
                        const view = studentView(r);
                        return (
                          <tr key={r.sectionId}>
                            <td>{r.batchName}</td>
                            <td>{r.sectionName}</td>
                            <td>
                              {r.semesterNumber != null
                                ? `Sem ${r.semesterNumber}`
                                : "—"}
                            </td>
                            <td>{d10(r.dueDate)}</td>
                            <td>{r.students}</td>
                            <td>{r.studentsWithDue}</td>
                            <td>{money(r.outstanding)}</td>
                            <td>
                              {r.challansLive}
                              {r.challansBlocked > 0 && (
                                <Chip
                                  size="small"
                                  label={`${r.challansBlocked} stopped`}
                                  color="warning"
                                  sx={{ ml: 1 }}
                                />
                              )}
                            </td>
                            <td>{d10(r.visibleUntil)}</td>
                            <td>
                              <Chip size="small" label={view.label} color={view.color} />
                            </td>
                            <td>
                              <Box
                                sx={{
                                  display: "flex",
                                  gap: 1,
                                  flexWrap: "wrap",
                                  justifyContent: "flex-end",
                                }}
                              >
                                <Button
                                  size="small"
                                  variant="contained"
                                  disabled={issuing}
                                  onClick={() => doIssueClass(r)}
                                >
                                  {issuing ? (
                                    <CircularProgress size={16} color="inherit" />
                                  ) : (
                                    "Issue Challan"
                                  )}
                                </Button>
                                <Button
                                  size="small"
                                  variant="outlined"
                                  onClick={() => openVisibility(r)}
                                >
                                  Show Till Date
                                </Button>
                                {stopped ? (
                                  <Button
                                    size="small"
                                    disabled={blocking}
                                    onClick={() => doBlock(r, false)}
                                  >
                                    {blocking ? (
                                      <CircularProgress size={16} />
                                    ) : (
                                      "Reopen Challan"
                                    )}
                                  </Button>
                                ) : (
                                  <Button
                                    size="small"
                                    color="warning"
                                    disabled={blocking}
                                    onClick={() => doBlock(r, true)}
                                  >
                                    {blocking ? (
                                      <CircularProgress size={16} />
                                    ) : (
                                      "Stop Challan"
                                    )}
                                  </Button>
                                )}
                                <Button
                                  size="small"
                                  disabled={r.challansLive - r.challansBlocked <= 0}
                                  onClick={() =>
                                    printClass(r.batchId, r.sectionId)
                                  }
                                >
                                  Print
                                </Button>
                              </Box>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {tab === "print" && (
        <div className="card">
          <div className="card-body">
            <div className="action-row" style={{ marginBottom: 16 }}>
              <button
                type="button"
                className={printMode === "class" ? "btn" : "btn secondary"}
                onClick={() => setPrintMode("class")}
              >
                Whole class / batch
              </button>
              <button
                type="button"
                className={printMode === "student" ? "btn" : "btn secondary"}
                onClick={() => setPrintMode("student")}
              >
                Specific student
              </button>
            </div>

            {printMode === "class" && (
              <>
                <div className="toolbar-grid four-col">
                  <label className="field-label">
                    Batch
                    <select
                      className="field-control"
                      value={printBatchId}
                      onChange={(e) => {
                        setPrintBatchId(e.target.value);
                        setPrintSectionId("");
                      }}
                      disabled={classes.isLoading}
                    >
                      <option value="">Select a batch</option>
                      {Array.from(
                        new Map(
                          (classes.data ?? []).map((r) => [
                            r.batchId,
                            r.batchName,
                          ]),
                        ).entries(),
                      ).map(([id, name]) => (
                        <option key={id} value={id}>
                          {name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="field-label">
                    Section
                    <select
                      className="field-control"
                      value={printSectionId}
                      onChange={(e) => setPrintSectionId(e.target.value)}
                      disabled={!printBatchId}
                    >
                      <option value="">Whole batch</option>
                      {(printSections.data ?? []).map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="action-row" style={{ marginTop: 16 }}>
                  <button
                    type="button"
                    className="btn"
                    disabled={!printBatchId}
                    onClick={() =>
                      printClass(
                        printBatchId,
                        printSectionId || undefined,
                      )
                    }
                  >
                    Print challans
                  </button>
                  <span className="meta">
                    {printBatchId
                      ? classLive > 0
                        ? `${classLive} live challan(s) ready to print${
                            classStopped ? ` · ${classStopped} stopped, skipped` : ""
                          } — one page each, four copies per page.`
                        : "Nothing to print yet — no live challan in this class. Issue them from “Challans by class” first."
                      : "Choose a batch, then Print. One page per challan, four copies on each page."}
                  </span>
                </div>
              </>
            )}

            {printMode === "student" && (
              <>
                <StudentPicker
                  active
                  picked={printStudent}
                  onPick={(s) => setPrintStudent(s)}
                />
                <div className="action-row" style={{ marginTop: 16 }}>
                  <button
                    type="button"
                    className="btn"
                    disabled={!printStudent}
                    onClick={() =>
                      printStudent && printStudentDoc(printStudent.id)
                    }
                  >
                    Print {printStudent?.stdRegNumber ?? ""}&apos;s challans
                  </button>
                  <span className="meta">
                    {!printStudent
                      ? "Pick a student above to see what can be printed."
                      : studentChallans.isFetching
                        ? "Checking this student's challans…"
                        : studentLive > 0
                          ? `${studentLive} live challan(s) ready to print — one page each, four copies per page.`
                          : "Nothing to print yet — this student has no live challan. Issue one from “Challans by class” or record a challan for their fee."}
                  </span>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* ── Show till date ── */}
      <Dialog open={!!visRow} onClose={() => setVisRow(null)}>
        <DialogTitle>
          Show challans to students — {visRow?.batchName} {visRow?.sectionName}
        </DialogTitle>
        <DialogContent dividers>
          <Box sx={{ display: "grid", gap: 2, pt: 1, gridTemplateColumns: "1fr 1fr" }}>
            <TextField
              label="Visible from"
              type="date"
              InputLabelProps={{ shrink: true }}
              value={visFrom}
              onChange={(e) => setVisFrom(e.target.value)}
            />
            <TextField
              label="Visible till"
              type="date"
              InputLabelProps={{ shrink: true }}
              value={visUntil}
              onChange={(e) => setVisUntil(e.target.value)}
            />
          </Box>
          <Alert severity="info" sx={{ mt: 2 }}>
            Students see these challans only inside this window. Set the end
            date in the past to take them away without stopping or cancelling
            anything.
          </Alert>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setVisRow(null)}>Cancel</Button>
          <Button
            variant="contained"
            disabled={!visFrom || !visUntil || visibility.isPending}
            onClick={saveVisibility}
          >
            Save
          </Button>
        </DialogActions>
      </Dialog>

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
