import { useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  List,
  ListItemButton,
  ListItemText,
  MenuItem,
  Snackbar,
  TextField,
  type AlertColor,
} from "@mui/material";
import { PersonSearchRounded } from "@mui/icons-material";
import { useAuth } from "../../../hooks/useAuth";
import {
  useBatchOptions,
  useFeePlanOptions,
  useGrantScholarship,
  useRevokeScholarship,
  useScholarships,
  useSections,
  useStudentOptions,
} from "../hooks/useFinanceQueries";
import type {
  Scholarship,
  ScholarshipScope,
  ScholarshipStatus,
  ScholarshipType,
  StudentSearchRow,
} from "../../../api/finance";

const STATUS_COLOR: Record<ScholarshipStatus, "success" | "error" | "warning"> = {
  ACTIVE: "success",
  REJECTED: "error",
  REVOKED: "warning",
};

const money = (v: string | number) => Number(v).toLocaleString("en-PK");

interface FormState {
  studentId: string;
  title: string;
  type: ScholarshipType;
  value: string;
  scope: ScholarshipScope;
  componentLabel: string;
  recurring: boolean;
  reason: string;
}

const emptyForm: FormState = {
  studentId: "",
  title: "",
  type: "FIXED",
  value: "",
  scope: "ALL_COMPONENTS",
  componentLabel: "",
  recurring: true,
  reason: "",
};

export default function ScholarshipsPage() {
  const { user } = useAuth();
  const isAdmin = user?.portal === "admin";

  const list = useScholarships({ limit: 100 });
  const batches = useBatchOptions(isAdmin);
  const semesters = useFeePlanOptions(isAdmin); // reuse for semester filter

  const grant = useGrantScholarship();
  const revoke = useRevokeScholarship();

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [snack, setSnack] = useState<{ msg: string; severity: AlertColor } | null>(
    null,
  );

  // ── Student finder state ──────────────────────────────────
  const [search, setSearch] = useState("");
  const [batchId, setBatchId] = useState("");
  const [sectionId, setSectionId] = useState("");
  const [semesterId, setSemesterId] = useState("");
  const [picked, setPicked] = useState<StudentSearchRow | null>(null);

  const sections = useSections(batchId || null);

  const finderParams = useMemo(
    () => ({
      limit: 10,
      ...(search.trim() ? { search: search.trim() } : {}),
      ...(batchId ? { batchId } : {}),
      ...(sectionId ? { sectionId } : {}),
      ...(semesterId ? { semesterId } : {}),
    }),
    [search, batchId, sectionId, semesterId],
  );

  const students = useStudentOptions(finderParams, open);

  const setField = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const openGrant = () => {
    setForm(emptyForm);
    setSearch("");
    setBatchId("");
    setSectionId("");
    setSemesterId("");
    setPicked(null);
    setOpen(true);
  };

  const pickStudent = (s: StudentSearchRow) => {
    setPicked(s);
    setField("studentId", s.id);
  };

  const submit = async () => {
    try {
      await grant.mutateAsync({
        studentId: form.studentId,
        title: form.title.trim(),
        type: form.type,
        value: Number(form.value),
        scope: form.scope,
        componentLabel:
          form.scope === "COMPONENT" ? form.componentLabel.trim() : undefined,
        recurring: form.recurring,
        reason: form.reason.trim() || undefined,
      });
      setSnack({ msg: "Scholarship granted", severity: "success" });
      setOpen(false);
    } catch (e) {
      setSnack({
        msg: (e as { message?: string })?.message ?? "Could not grant scholarship",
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

  const finderRows = students.data?.data ?? [];

  return (
    <>
      <div className="topbar">
        <div>
          <h1>Scholarships &amp; Discounts</h1>
          <div className="today">
            Recurring scholarships are auto-applied to every new fee assignment.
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
                    <th>Title</th>
                    <th>Value</th>
                    <th>Scope</th>
                    <th>Recurring</th>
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
                      <td>{s.title}</td>
                      <td>
                        {s.type === "PERCENTAGE"
                          ? `${money(s.value)}%`
                          : `PKR ${money(s.value)}`}
                      </td>
                      <td>
                        {s.scope === "COMPONENT"
                          ? `Component: ${s.componentLabel ?? "—"}`
                          : "All components"}
                      </td>
                      <td>{s.recurring ? "Yes" : "One-off"}</td>
                      <td>
                        <Chip
                          size="small"
                          label={s.status}
                          color={STATUS_COLOR[s.status] ?? "default"}
                        />
                      </td>
                      <td style={{ textAlign: "right" }}>
                        {isAdmin && s.status === "ACTIVE" && (
                          <Button
                            size="small"
                            color="error"
                            onClick={() => doRevoke(s)}
                          >
                            Revoke
                          </Button>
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

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>Grant Scholarship</DialogTitle>
        <DialogContent dividers>
          {/* ── STEP 1: find the student ─────────────────────── */}
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", sm: "2fr 1fr" },
              gap: 2,
              pt: 1,
            }}
          >
            <TextField
              label="Search student (name or reg #)"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              size="small"
            />
            <TextField
              select
              label="Batch"
              value={batchId}
              onChange={(e) => {
                setBatchId(e.target.value);
                setSectionId("");
              }}
              size="small"
            >
              <MenuItem value="">All batches</MenuItem>
              {(batches.data ?? []).map((b) => (
                <MenuItem key={b.id} value={b.id}>
                  {b.name}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              label="Section"
              value={sectionId}
              onChange={(e) => setSectionId(e.target.value)}
              size="small"
              disabled={!batchId || sections.isLoading}
            >
              <MenuItem value="">All sections</MenuItem>
              {(sections.data ?? []).map((sec) => (
                <MenuItem key={sec.id} value={sec.id}>
                  {sec.name}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              label="Semester"
              value={semesterId}
              onChange={(e) => setSemesterId(e.target.value)}
              size="small"
              disabled={semesters.isLoading}
            >
              <MenuItem value="">All semesters</MenuItem>
              {(semesters.data?.semesters ?? []).map((sm) => (
                <MenuItem key={sm.id} value={sm.id}>
                  Semester {sm.number}
                </MenuItem>
              ))}
            </TextField>
          </Box>

          {/* Results */}
          <Box sx={{ mt: 2, border: "1px solid", borderColor: "divider", borderRadius: 1 }}>
            {students.isFetching && (
              <Box sx={{ display: "flex", alignItems: "center", gap: 1, p: 2 }}>
                <CircularProgress size={16} />
                <Box sx={{ fontSize: 13, color: "text.secondary" }}>
                  Searching students…
                </Box>
              </Box>
            )}
            {!students.isFetching && finderRows.length === 0 && (
              <Box sx={{ p: 2, fontSize: 13, color: "text.secondary" }}>
                No students match. Type at least 2 characters to search by name
                or registration number, or relax the filters.
              </Box>
            )}
            {!students.isFetching && finderRows.length > 0 && (
              <List dense disablePadding>
                {finderRows.map((s) => (
                  <ListItemButton
                    key={s.id}
                    selected={picked?.id === s.id}
                    onClick={() => pickStudent(s)}
                  >
                    <ListItemText
                      primary={`${s.fullName} — ${s.stdRegNumber}`}
                      secondary={[
                        s.batchName ?? "—",
                        s.currentSection ? `Section ${s.currentSection}` : null,
                        s.currentSemester
                          ? `Semester ${s.currentSemester}`
                          : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    />
                    {picked?.id === s.id && (
                      <Chip size="small" color="primary" label="Selected" />
                    )}
                  </ListItemButton>
                ))}
              </List>
            )}
          </Box>

          <Divider sx={{ my: 2.5 }} />

          {/* ── STEP 2: scholarship details ──────────────────── */}
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
              gap: 2,
            }}
          >
            <TextField
              select
              label="Type"
              value={form.type}
              onChange={(e) => setField("type", e.target.value as ScholarshipType)}
              disabled={!picked}
            >
              <MenuItem value="FIXED">Fixed amount (PKR)</MenuItem>
              <MenuItem value="PERCENTAGE">Percentage (%)</MenuItem>
            </TextField>
            <TextField
              label={
                form.type === "PERCENTAGE"
                  ? "Percent (0–100)"
                  : "Amount (PKR)"
              }
              type="number"
              value={form.value}
              onChange={(e) => setField("value", e.target.value)}
              disabled={!picked}
            />
            <TextField
              label="Title"
              value={form.title}
              onChange={(e) => setField("title", e.target.value)}
              disabled={!picked}
              sx={{ gridColumn: { sm: "1 / span 2" } }}
            />
            <TextField
              select
              label="Scope"
              value={form.scope}
              onChange={(e) => setField("scope", e.target.value as ScholarshipScope)}
              disabled={!picked}
            >
              <MenuItem value="ALL_COMPONENTS">All components</MenuItem>
              <MenuItem value="COMPONENT">Single component</MenuItem>
            </TextField>
            {form.scope === "COMPONENT" && (
              <TextField
                label="Component name"
                value={form.componentLabel}
                onChange={(e) => setField("componentLabel", e.target.value)}
                placeholder="e.g. Tuition"
                disabled={!picked}
              />
            )}
            <FormControlLabel
              control={
                <Checkbox
                  checked={form.recurring}
                  onChange={(e) => setField("recurring", e.target.checked)}
                  disabled={!picked}
                />
              }
              label="Recurring (applies every semester)"
              sx={{ gridColumn: { sm: "1 / span 2" } }}
            />
            <TextField
              label="Reason (optional)"
              value={form.reason}
              onChange={(e) => setField("reason", e.target.value)}
              multiline
              minRows={2}
              disabled={!picked}
              sx={{ gridColumn: { sm: "1 / span 2" } }}
            />
          </Box>

          {picked && (
            <Alert severity="info" icon={<PersonSearchRounded />} sx={{ mt: 2 }}>
              Granting to <strong>{picked.fullName}</strong> ({picked.stdRegNumber}
              {picked.batchName ? `, ${picked.batchName}` : ""})
            </Alert>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            disabled={
              grant.isPending ||
              !form.studentId ||
              !form.title.trim() ||
              !form.value ||
              (form.type === "PERCENTAGE" && Number(form.value) > 100)
            }
            onClick={submit}
          >
            Grant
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
