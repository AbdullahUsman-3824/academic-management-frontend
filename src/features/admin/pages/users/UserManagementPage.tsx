import { useMemo, useState } from "react";
import {
  Card,
  CardHeader,
  CardContent,
  TextField,
  Button,
  Grid,
  Stack,
  CircularProgress,
  Typography,
  Chip,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  TableContainer,
  Alert,
  Snackbar,
  InputAdornment,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
} from "@mui/material";
import { Visibility, VisibilityOff, ContentCopy } from "@mui/icons-material";

import {
  useRoles,
  useUsers,
  useCreateUser,
  useDeleteUser,
} from "../../hooks/useUserQueries";
import { MIN_PASSWORD_LENGTH } from "../../types/user.types";
import type { AdminUser } from "../../types/user.types";

const FINANCE_ROLE_NAME = "finance";

function formatDate(value?: string | null): string {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? "—"
    : d.toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
}

function extractErrorMessage(err: unknown, fallback: string): string {
  const e = err as {
    response?: { data?: { message?: string | string[] } };
    message?: string;
  };
  const msg = e?.response?.data?.message;
  if (Array.isArray(msg)) return msg.join(", ");
  if (typeof msg === "string" && msg) return msg;
  if (typeof e?.message === "string" && e.message) return e.message;
  return fallback;
}

function UserManagementPage() {
  const { data: roles, isLoading: rolesLoading } = useRoles();
  const { data: users, isLoading: usersLoading } = useUsers();
  const createUser = useCreateUser();
  const deleteUser = useDeleteUser();

  const [confirmUser, setConfirmUser] = useState<AdminUser | null>(null);
  const [deleteError, setDeleteError] = useState("");
  const [deletedName, setDeletedName] = useState("");

  const financeRole = useMemo(
    () =>
      (roles ?? []).find(
        (r) => r.name?.toLowerCase() === FINANCE_ROLE_NAME,
      ) ?? null,
    [roles],
  );

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState("");
  const [createdCreds, setCreatedCreds] = useState<{
    username: string;
    password: string;
  } | null>(null);
  const [copyHint, setCopyHint] = useState(false);

  const resetForm = () => {
    setUsername("");
    setPassword("");
    setConfirm("");
    setShowPassword(false);
    setFormError("");
  };

  const validate = (): string | null => {
    if (!username.trim()) return "Username is required.";
    if (password.length < MIN_PASSWORD_LENGTH)
      return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
    if (password !== confirm) return "Passwords do not match.";
    if (!financeRole) return "Finance role not found. Please seed roles first.";
    return null;
  };

  const handleCreate = () => {
    const err = validate();
    if (err) {
      setFormError(err);
      return;
    }
    setFormError("");
    createUser.mutate(
      {
        username: username.trim(),
        password,
        roleId: financeRole!.id,
        status: "active",
      },
      {
        onSuccess: (created) => {
          setCreatedCreds({
            username: created.username || username.trim(),
            password,
          });
          resetForm();
        },
        onError: (e) =>
          setFormError(extractErrorMessage(e, "Failed to create finance user.")),
      },
    );
  };

  const handleCopy = async () => {
    if (!createdCreds) return;
    try {
      await navigator.clipboard.writeText(
        `Username: ${createdCreds.username}\nPassword: ${createdCreds.password}`,
      );
      setCopyHint(true);
      setTimeout(() => setCopyHint(false), 1800);
    } catch {
      /* clipboard blocked — user can read the values on screen */
    }
  };

  const handleDelete = () => {
    if (!confirmUser) return;
    const target = confirmUser;
    deleteUser.mutate(target.id, {
      onSuccess: () => {
        setConfirmUser(null);
        setDeleteError("");
        setDeletedName(target.username);
      },
      onError: (e) => {
        setConfirmUser(null);
        setDeletedName("");
        setDeleteError(
          extractErrorMessage(e, `Failed to delete "${target.username}".`),
        );
      },
    });
  };

  // Only finance accounts are managed here — students/faculty/admin are excluded.
  const sortedUsers = useMemo(
    () =>
      (users ?? [])
        .filter((u) => u.role?.name?.toLowerCase() === FINANCE_ROLE_NAME)
        .sort((a, b) => (a.username || "").localeCompare(b.username || "")),
    [users],
  );

  return (
    <>
      {/* ── Create finance user ─────────────────────────────── */}
      <Card variant="outlined" sx={{ mb: 3 }}>
        <CardHeader
          title="Create Finance User"
          subheader="The account is assigned the Finance role and can sign in to the Finance portal."
          sx={{ borderBottom: 1, borderColor: "divider", py: 1.5 }}
        />
        <CardContent sx={{ pt: 2 }}>
          {rolesLoading ? (
            <Stack direction="row" spacing={1} alignItems="center">
              <CircularProgress size={16} />
              <Typography variant="body2" color="text.secondary">
                Loading roles…
              </Typography>
            </Stack>
          ) : !financeRole ? (
            <Alert severity="warning">
              The <strong>finance</strong> role was not found. Run the database
              seed to create it before adding a finance user.
            </Alert>
          ) : (
            <>
              <Grid container spacing={1.5}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    size="small"
                    required
                    label="Username"
                    placeholder="e.g. finance1"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    disabled={createUser.isPending}
                    autoComplete="off"
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Role"
                    value="Finance"
                    InputProps={{ readOnly: true }}
                    helperText="Locked to the Finance portal."
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    size="small"
                    required
                    type={showPassword ? "text" : "password"}
                    label="Password"
                    placeholder={`min ${MIN_PASSWORD_LENGTH} characters`}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={createUser.isPending}
                    autoComplete="new-password"
                    slotProps={{
                      input: {
                        endAdornment: (
                          <InputAdornment position="end">
                            <IconButton
                              size="small"
                              onClick={() => setShowPassword((v) => !v)}
                              edge="end"
                            >
                              {showPassword ? (
                                <VisibilityOff fontSize="small" />
                              ) : (
                                <Visibility fontSize="small" />
                              )}
                            </IconButton>
                          </InputAdornment>
                        ),
                      },
                    }}
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    size="small"
                    required
                    type={showPassword ? "text" : "password"}
                    label="Confirm Password"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    disabled={createUser.isPending}
                    autoComplete="new-password"
                  />
                </Grid>
              </Grid>

              {formError && (
                <Alert severity="error" sx={{ mt: 2 }}>
                  {formError}
                </Alert>
              )}

              <Stack direction="row" spacing={1.5} sx={{ mt: 3 }}>
                <Button
                  variant="contained"
                  size="small"
                  className="btn"
                  onClick={handleCreate}
                  disabled={createUser.isPending}
                  startIcon={
                    createUser.isPending ? (
                      <CircularProgress size={14} color="inherit" />
                    ) : null
                  }
                >
                  {createUser.isPending ? "Creating…" : "Create Finance User"}
                </Button>
                <Button
                  variant="outlined"
                  size="small"
                  className="btn secondary"
                  onClick={resetForm}
                  disabled={createUser.isPending}
                >
                  Clear
                </Button>
              </Stack>
            </>
          )}
        </CardContent>
      </Card>

      {/* ── Success banner with credentials ─────────────────── */}
      {createdCreds && (
        <Alert
          severity="success"
          sx={{ mb: 3 }}
          action={
            <Button
              color="inherit"
              size="small"
              startIcon={<ContentCopy />}
              onClick={handleCopy}
            >
              Copy
            </Button>
          }
        >
          Finance user created. Share these credentials securely —
          <strong> username:</strong> {createdCreds.username},{" "}
          <strong>password:</strong> {createdCreds.password}
        </Alert>
      )}

      {/* ── Existing users ──────────────────────────────────── */}
      <Card variant="outlined">
        <CardHeader
          title="Finance Users"
          subheader={`${sortedUsers.length} finance account${sortedUsers.length === 1 ? "" : "s"}`}
          sx={{ borderBottom: 1, borderColor: "divider", py: 1.5 }}
        />
        <CardContent sx={{ p: 0 }}>
          {deleteError && (
            <Alert
              severity="error"
              sx={{ mx: 2, mt: 2 }}
              onClose={() => setDeleteError("")}
            >
              {deleteError}
            </Alert>
          )}
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Username</TableCell>
                  <TableCell>Role</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Last login</TableCell>
                  <TableCell>Created</TableCell>
                  <TableCell align="right">Action</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {usersLoading ? (
                  <TableRow>
                    <TableCell colSpan={6}>
                      <Stack
                        direction="row"
                        spacing={1}
                        alignItems="center"
                        sx={{ py: 2, pl: 1 }}
                      >
                        <CircularProgress size={16} />
                        <Typography variant="body2" color="text.secondary">
                          Loading users…
                        </Typography>
                      </Stack>
                    </TableCell>
                  </TableRow>
                ) : sortedUsers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6}>
                      <Typography
                        variant="body2"
                        color="text.secondary"
                        sx={{ py: 2, pl: 1 }}
                      >
                        No finance users found.
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  sortedUsers.map((u) => {
                    const isFinance = u.role?.name === FINANCE_ROLE_NAME;
                    const active = u.status === "active";
                    return (
                      <TableRow key={u.id} hover>
                        <TableCell component="th" scope="row">
                          {u.username}
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={u.role?.name ?? "—"}
                            size="small"
                            color={isFinance ? "primary" : "default"}
                            variant={isFinance ? "filled" : "outlined"}
                          />
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={active ? "Active" : "Inactive"}
                            size="small"
                            color={active ? "success" : "default"}
                            variant="outlined"
                          />
                        </TableCell>
                        <TableCell>{formatDate(u.lastLoginAt)}</TableCell>
                        <TableCell>{formatDate(u.createdAt)}</TableCell>
                        <TableCell align="right">
                          <Button
                            size="small"
                            color="error"
                            variant="outlined"
                            onClick={() => {
                              setDeleteError("");
                              setConfirmUser(u);
                            }}
                          >
                            Delete
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>

      {/* ── Delete confirmation ─────────────────────────────── */}
      <Dialog open={!!confirmUser} onClose={() => setConfirmUser(null)}>
        <DialogTitle>Delete finance account</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Delete <strong>{confirmUser?.username}</strong>? The login stops
            working immediately and the username becomes free to reuse. Every
            challan, payment, due date and approval this account handled stays
            in the database, still showing who did it.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmUser(null)}>Cancel</Button>
          <Button
            color="error"
            variant="contained"
            disabled={deleteUser.isPending}
            onClick={handleDelete}
          >
            {deleteUser.isPending ? "Deleting…" : "Delete"}
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={copyHint}
        autoHideDuration={1800}
        message="Credentials copied to clipboard"
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      />

      <Snackbar
        open={!!deletedName}
        autoHideDuration={3000}
        onClose={() => setDeletedName("")}
        message={`Account "${deletedName}" deleted`}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      />
    </>
  );
}

export default UserManagementPage;
