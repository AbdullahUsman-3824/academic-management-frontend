import { useState } from "react";
import CloseRounded from "@mui/icons-material/CloseRounded";
import { updatePassword } from "../../../../api/auth";
import { ButtonLoader } from "../../../../components/loading";

interface AdminPasswordResetDialogProps {
  open: boolean;
  userId: string;
  username: string;
  onClose: () => void;
  onSuccess?: () => void;
}

function errorText(error: unknown) {
  const response = error as {
    response?: { data?: { message?: string | string[] } };
  };
  const message = response.response?.data?.message;
  return Array.isArray(message)
    ? message.join(", ")
    : message || "Could not reset this password. Please try again.";
}

export default function AdminPasswordResetDialog({
  open,
  userId,
  username,
  onClose,
  onSuccess,
}: AdminPasswordResetDialogProps) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  const close = () => {
    if (saving) return;
    setPassword("");
    setConfirmPassword("");
    setError("");
    onClose();
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    if (!password || !confirmPassword) {
      setError("Enter and confirm the temporary password.");
      return;
    }
    if (password.length < 8) {
      setError("Use at least 8 characters for the temporary password.");
      return;
    }
    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }

    setSaving(true);
    try {
      await updatePassword({ targetUserId: userId, newPassword: password });
      setPassword("");
      setConfirmPassword("");
      onSuccess?.();
      onClose();
    } catch (cause) {
      setError(errorText(cause));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="modal-overlay"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <form
        className="card password-reset-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="password-reset-title"
        noValidate
        onSubmit={submit}
      >
        <div className="card-head">
          <div>
            <h2 id="password-reset-title">Reset password</h2>
            <div className="meta">Account: {username}</div>
          </div>
          <button
            type="button"
            className="icon-btn"
            aria-label="Close password reset"
            onClick={close}
            disabled={saving}
          >
            <CloseRounded sx={{ fontSize: 18 }} />
          </button>
        </div>
        <div className="card-body">
          <p className="meta password-reset-description">
            Set a temporary password. The user will need to change it after
            their next sign-in.
          </p>
          <div className="form-grid">
            <label className="field-label">
              Temporary password
              <span className="password-wrap">
                <input
                  className="field-control password-reset-input"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  disabled={saving}
                />
              </span>
            </label>
            <label className="field-label">
              Confirm temporary password
              <span className="password-wrap">
                <input
                  className="field-control password-reset-input"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  disabled={saving}
                />
              </span>
            </label>
          </div>
          <label className="password-visibility-toggle">
            <input
              type="checkbox"
              checked={showPassword}
              onChange={(event) => setShowPassword(event.target.checked)}
              disabled={saving}
            />
            Show passwords
          </label>
          {error && (
            <div
              className="notice error password-reset-error"
              role="alert"
            >
              {error}
            </div>
          )}
        </div>
        <div className="card-foot">
          <button
            type="button"
            className="btn secondary"
            onClick={close}
            disabled={saving}
          >
            Cancel
          </button>
          <button type="submit" className="btn" disabled={saving}>
            {saving ? <ButtonLoader label="Resetting password">Resetting…</ButtonLoader> : "Reset password"}
          </button>
        </div>
      </form>
    </div>
  );
}
