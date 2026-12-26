import { useEffect, useState } from "react";
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
  Typography,
} from "@mui/material";
import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";
import { useAuth } from "../../hooks/useAuth";
import { ButtonLoader } from "../../components/loading";

interface PasswordChangeDialogProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

function errorMessage(error: unknown) {
  const response = error as {
    response?: { data?: { message?: string | string[] } };
  };
  const message = response.response?.data?.message;
  return Array.isArray(message)
    ? message.join(", ")
    : message || "Password update failed. Please try again.";
}

export default function PasswordChangeDialog({
  open,
  onClose,
  onSuccess,
}: PasswordChangeDialogProps) {
  const { updatePasswordAsync, isUpdatingPassword } = useAuth();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) return;
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setShowPasswords(false);
    setError("");
  }, [open]);

  const close = () => {
    if (!isUpdatingPassword) onClose();
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    if (!currentPassword || !newPassword || !confirmPassword) {
      setError("Complete all password fields.");
      return;
    }
    if (newPassword.length < 8) {
      setError("Your new password must contain at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("The new passwords do not match.");
      return;
    }

    try {
      await updatePasswordAsync({ currentPassword, newPassword });
      onSuccess();
      onClose();
    } catch (cause) {
      setError(errorMessage(cause));
    }
  };

  return (
    <Dialog
      open={open}
      onClose={close}
      fullWidth
      maxWidth="sm"
      aria-labelledby="self-password-dialog-title"
      slotProps={{ paper: { sx: { borderRadius: 2, p: { xs: 0.5, sm: 1 } } } }}
    >
      <form onSubmit={submit} noValidate>
        <DialogTitle id="self-password-dialog-title" sx={{ pb: 0.5, fontWeight: 700 }}>
          Change password
        </DialogTitle>
        <DialogContent sx={{ display: "grid", gap: 2, pt: "12px !important" }}>
          <Typography color="text.secondary" variant="body2">
            Enter your current password, then choose a new one. Use at least 8 characters.
          </Typography>
          {error && <Alert severity="error">{error}</Alert>}
          <TextField
            label="Current password"
            type={showPasswords ? "text" : "password"}
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
            autoComplete="current-password"
            required
            fullWidth
          />
          <TextField
            label="New password"
            type={showPasswords ? "text" : "password"}
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            autoComplete="new-password"
            required
            fullWidth
          />
          <TextField
            label="Confirm new password"
            type={showPasswords ? "text" : "password"}
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            autoComplete="new-password"
            required
            fullWidth
          />
          <Button
            type="button"
            variant="text"
            size="small"
            startIcon={showPasswords ? <VisibilityOff /> : <Visibility />}
            onClick={() => setShowPasswords((visible) => !visible)}
            sx={{ justifySelf: "start", color: "primary.main", textTransform: "none" }}
          >
            {showPasswords ? "Hide passwords" : "Show passwords"}
          </Button>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
          <Button onClick={close} disabled={isUpdatingPassword} color="inherit">
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={isUpdatingPassword}>
            {isUpdatingPassword ? (
              <ButtonLoader label="Updating password">Updating…</ButtonLoader>
            ) : (
              "Update password"
            )}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
