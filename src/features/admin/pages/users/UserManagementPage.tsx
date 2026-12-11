import { useMemo, useState } from "react";
import { Snackbar } from "@mui/material";
import AddRounded from "@mui/icons-material/AddRounded";
import ConfirmationDialog from "../../../../components/modals/ConfirmationDialog";
import { Skeleton, TableSkeleton, ButtonLoader } from "../../../../components/loading";

import {
  useRoles,
  useUsers,
  useCreateUser,
  useDeleteUser,
} from "../../hooks/useUserQueries";
import { MIN_PASSWORD_LENGTH } from "../../types/user.types";
import type { AdminUser } from "../../types/user.types";
import AdminPasswordResetDialog from "../../components/users/AdminPasswordResetDialog";
import { formatInstitutionDate } from "../../../../shared/institution/InstitutionSettingsProvider";

const FINANCE_ROLE_NAME = "finance";

function formatDate(value?: string | null): string {
  return formatInstitutionDate(value);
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

  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [confirmUser, setConfirmUser] = useState<AdminUser | null>(null);
  const [deleteError, setDeleteError] = useState("");
  const [deletedName, setDeletedName] = useState("");
  const [resetUser, setResetUser] = useState<AdminUser | null>(null);
  const [resetName, setResetName] = useState("");

  const financeRole = useMemo(
    () =>
      (roles ?? []).find((r) => r.name?.toLowerCase() === FINANCE_ROLE_NAME) ??
      null,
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
          setCreateDialogOpen(false);
          resetForm();
        },
        onError: (e) =>
          setFormError(
            extractErrorMessage(e, "Failed to create finance user."),
          ),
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

  const closeCreateDialog = () => {
    setCreateDialogOpen(false);
    resetForm();
  };

  return (
    <>
      <div className="topbar">
        <div>
          <h1>Finance Users</h1>
          <div className="today">
            Create finance logins, reset passwords, and remove accounts. The
            finance role is assigned automatically.
          </div>
        </div>
        <button
          type="button"
          className="btn"
          onClick={() => {
            setFormError("");
            setCreateDialogOpen(true);
          }}
          disabled={rolesLoading || !financeRole}
        >
          <AddRounded sx={{ fontSize: 18 }} />
          Add Finance User
        </button>
      </div>

      {/* ── Success banner with credentials ─────────────────── */}
      {createdCreds && (
        <div
          className="notice success"
          role="status"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <span>
            Finance user created. Share these credentials securely —{" "}
            <strong>username:</strong> {createdCreds.username},{" "}
            <strong>password:</strong> {createdCreds.password}
          </span>
          <span className="inline-actions">
            <button type="button" className="btn secondary sm" onClick={handleCopy}>
              Copy
            </button>
            <button
              type="button"
              className="btn secondary sm"
              onClick={() => setCreatedCreds(null)}
            >
              Dismiss
            </button>
          </span>
        </div>
      )}

      {!rolesLoading && !financeRole && (
        <div className="notice warning" role="alert">
          The <strong>finance</strong> role was not found. Run the database seed
          to create it before adding a finance user.
        </div>
      )}

      {deleteError && (
        <div
          className="notice error"
          role="alert"
          style={{ display: "flex", justifyContent: "space-between", gap: 12 }}
        >
          <span>{deleteError}</span>
          <button
            type="button"
            className="btn secondary sm"
            onClick={() => setDeleteError("")}
          >
            Dismiss
          </button>
        </div>
      )}

      {/* ── Existing users ──────────────────────────────────── */}
      <div className="card">
        <div className="card-head">
          <span className="meta">
            {usersLoading
              ? "Loading…"
              : `${sortedUsers.length} finance account${sortedUsers.length === 1 ? "" : "s"}`}
          </span>
        </div>

        {usersLoading ? (
          <TableSkeleton
            label="Loading users"
            headers={["Username", "Role", "Status", "Last login", "Created", ""]}
            rows={4}
          />
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Username</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th className="col-hide-sm">Last login</th>
                  <th className="col-hide-sm">Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {sortedUsers.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      style={{
                        textAlign: "center",
                        color: "var(--ink-faint)",
                        fontStyle: "italic",
                      }}
                    >
                      No finance users found.
                    </td>
                  </tr>
                )}
                {sortedUsers.map((u) => {
                  const active = u.status === "active";
                  return (
                    <tr key={u.id}>
                      <td className="subj-title">{u.username}</td>
                      <td>
                        <span className="credit-pill">{u.role?.name ?? "—"}</span>
                      </td>
                      <td>
                        <span className={`status ${active ? "active" : "inactive"}`}>
                          {active ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="subj-sub col-hide-sm">{formatDate(u.lastLoginAt)}</td>
                      <td className="subj-sub col-hide-sm">{formatDate(u.createdAt)}</td>
                      <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                        <button
                          type="button"
                          className="btn secondary"
                          style={{ padding: "4px 10px", fontSize: 12, marginRight: 6 }}
                          onClick={() => setResetUser(u)}
                        >
                          Reset Password
                        </button>
                        <button
                          type="button"
                          className="btn danger"
                          style={{ padding: "4px 10px", fontSize: 12 }}
                          onClick={() => {
                            setDeleteError("");
                            setConfirmUser(u);
                          }}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {resetUser && (
        <AdminPasswordResetDialog
          open={!!resetUser}
          userId={resetUser.id}
          username={resetUser.username}
          onClose={() => setResetUser(null)}
          onSuccess={() => setResetName(resetUser.username)}
        />
      )}

      {/* ── Create finance user (modal) ────────────────────── */}
      {createDialogOpen && (
        <div
          className="modal-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !createUser.isPending) closeCreateDialog();
          }}
        >
          <div
            className="card"
            role="dialog"
            aria-modal="true"
            aria-label="Add Finance User"
            style={{ width: 520, maxWidth: "100%" }}
          >
            <div className="card-head">
              <h2>Add Finance User</h2>
              <button
                type="button"
                className="btn secondary sm"
                onClick={closeCreateDialog}
                disabled={createUser.isPending}
              >
                Close
              </button>
            </div>

            <div className="card-body">
              {rolesLoading ? (
                <div role="status" aria-busy="true" aria-label="Loading roles">
                  <Skeleton width="40%" height={10} />
                  <Skeleton height={34} style={{ marginTop: 8 }} />
                </div>
              ) : !financeRole ? (
                <div className="notice warning" style={{ marginBottom: 0 }}>
                  Finance role is missing. Run database seed before creating users.
                </div>
              ) : (
                <div className="form-grid">
                  <label className="field-label">
                    Username
                    <input
                      className="field-control"
                      placeholder="e.g. finance1"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      disabled={createUser.isPending}
                      autoComplete="off"
                    />
                  </label>

                  <div className="form-grid two-col">
                    <label className="field-label">
                      Password
                      <input
                        className="field-control"
                        type={showPassword ? "text" : "password"}
                        placeholder={`min ${MIN_PASSWORD_LENGTH} characters`}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        disabled={createUser.isPending}
                        autoComplete="new-password"
                      />
                    </label>
                    <label className="field-label">
                      Confirm Password
                      <input
                        className="field-control"
                        type={showPassword ? "text" : "password"}
                        value={confirm}
                        onChange={(e) => setConfirm(e.target.value)}
                        disabled={createUser.isPending}
                        autoComplete="new-password"
                      />
                    </label>
                  </div>

                  <label
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      fontSize: 12.5,
                      color: "var(--ink-soft)",
                      cursor: "pointer",
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={showPassword}
                      onChange={(e) => setShowPassword(e.target.checked)}
                    />
                    Show passwords
                  </label>
                </div>
              )}

              {formError && (
                <div className="notice error" role="alert" style={{ marginTop: 14, marginBottom: 0 }}>
                  {formError}
                </div>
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
                onClick={closeCreateDialog}
                disabled={createUser.isPending}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn"
                onClick={handleCreate}
                disabled={rolesLoading || !financeRole || createUser.isPending}
              >
                {createUser.isPending ? (
                  <ButtonLoader label="Creating user">Creating…</ButtonLoader>
                ) : (
                  "Create User"
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Delete confirmation ─────────────────────────────── */}
      <ConfirmationDialog
        open={!!confirmUser}
        title="Delete finance account"
        message={`Delete "${confirmUser?.username ?? ""}"? The login stops working immediately and the username becomes free to reuse. Every challan, payment, due date and approval this account handled stays in the database, still showing who did it.`}
        confirmLabel={deleteUser.isPending ? "Deleting…" : "Delete account"}
        loading={deleteUser.isPending}
        onCancel={() => setConfirmUser(null)}
        onConfirm={handleDelete}
      />

      <Snackbar
        open={copyHint}
        autoHideDuration={1800}
        message="Credentials copied to clipboard"
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      />

      <Snackbar
        open={!!resetName}
        autoHideDuration={3500}
        onClose={() => setResetName("")}
        message={`Password reset for "${resetName}". The user must change it at next sign-in.`}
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
