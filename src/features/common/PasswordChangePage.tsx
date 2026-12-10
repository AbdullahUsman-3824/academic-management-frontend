import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Paper,
  TextField,
  Typography,
} from "@mui/material";
import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { ButtonLoader } from "../../components/loading";

function errorMessage(error: unknown) {
  const response = error as { response?: { data?: { message?: string | string[] } } };
  const message = response?.response?.data?.message;
  return Array.isArray(message) ? message.join(", ") : message || "Password update failed.";
}

export default function PasswordChangePage() {
  const { user, updatePasswordAsync, isUpdatingPassword } = useAuth();
  const navigate = useNavigate();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [error, setError] = useState("");

  const required = user?.mustChangePassword;
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    if (!currentPassword || !newPassword || !confirmPassword) {
      return setError("Complete all password fields.");
    }
    if (newPassword.length < 8) {
      return setError("Use at least 8 characters for your new password.");
    }
    if (newPassword !== confirmPassword) {
      return setError("The new passwords do not match.");
    }
    try {
      await updatePasswordAsync({ newPassword, currentPassword });
      navigate(required ? "/" : "/profile", { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <Box
      component="main"
      sx={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        bgcolor: "#f4f7f5",
        p: { xs: 2, sm: 3 },
      }}
    >
      <Paper
        component="form"
        onSubmit={submit}
        noValidate
        elevation={2}
        sx={{
          width: "100%",
          maxWidth: 520,
          p: { xs: 3, sm: 5 },
          display: "grid",
          gap: 2.25,
          border: "1px solid #dde3de",
          borderRadius: 2,
        }}
      >
        <Typography variant="h4" fontWeight={700} sx={{ fontSize: { xs: 26, sm: 32 }, color: "#222b25" }}>
          {required ? "Change your password" : "Password & security"}
        </Typography>
        <Typography color="text.secondary" sx={{ lineHeight: 1.6 }}>
          {required
            ? "For account security, set a new password before continuing."
            : "Enter your current password and choose a new one."}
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
          helperText="Use at least 8 characters."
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
          sx={{ justifySelf: "start", color: "#017348", textTransform: "none" }}
        >
          {showPasswords ? "Hide passwords" : "Show passwords"}
        </Button>
        <Box sx={{ display: "flex", gap: 1.25, justifyContent: "flex-end", flexWrap: "wrap" }}>
          {!required && (
            <Button
              type="button"
              variant="outlined"
              onClick={() => navigate("/profile")}
              disabled={isUpdatingPassword}
              sx={{ color: "#017348", borderColor: "#bfd5c9" }}
            >
              Cancel
            </Button>
          )}
          <Button
            type="submit"
            variant="contained"
            disabled={isUpdatingPassword}
            sx={{ bgcolor: "#017348", "&:hover": { bgcolor: "#005e3b" } }}
          >
            {isUpdatingPassword ? (
              <ButtonLoader label="Updating password">Updating…</ButtonLoader>
            ) : (
              "Update password"
            )}
          </Button>
        </Box>
      </Paper>
    </Box>
  );
}
