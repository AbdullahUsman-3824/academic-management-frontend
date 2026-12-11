import { FormEvent, useState } from "react";
import VisibilityRounded from "@mui/icons-material/VisibilityRounded";
import VisibilityOffRounded from "@mui/icons-material/VisibilityOffRounded";
import { useAuth } from "../../../../hooks/useAuth";
import { ButtonLoader } from "../../../../components/loading";

type Props = {
  /** Saved minimum password length from System Settings. */
  minimumPasswordLength: number;
};

type PasswordField = "newPassword" | "confirmPassword" | "currentPassword";

const errorMessage = (err: unknown) => {
  const message = (err as { response?: { data?: { message?: string | string[] } } })
    .response?.data?.message;
  if (Array.isArray(message)) return message.join(". ");
  return message ?? "Could not update your account.";
};

export default function AdminAccountSection({ minimumPasswordLength }: Props) {
  const { user, updateAccountAsync, isUpdatingAccount } = useAuth();
  const [newUsername, setNewUsername] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [visible, setVisible] = useState<Record<PasswordField, boolean>>({
    newPassword: false,
    confirmPassword: false,
    currentPassword: false,
  });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const username = newUsername.trim();
  const usernameChanged = username.length > 0 && username !== user?.username;
  const passwordChanged = newPassword.length > 0;

  const validate = (): string => {
    if (!usernameChanged && !passwordChanged) return "Enter a new username or a new password.";
    if (usernameChanged && username.length < 3) return "Username must be at least 3 characters.";
    if (usernameChanged && /\s/.test(username)) return "Username cannot contain spaces.";
    if (passwordChanged && newPassword.length < minimumPasswordLength) {
      return `New password must be at least ${minimumPasswordLength} characters.`;
    }
    if (passwordChanged && newPassword !== confirmPassword) return "New passwords do not match.";
    if (!currentPassword) return "Enter your current password to confirm the change.";
    return "";
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setMessage("");
    const problem = validate();
    setError(problem);
    if (problem) return;
    try {
      const result = await updateAccountAsync({
        currentPassword,
        ...(usernameChanged ? { newUsername: username } : {}),
        ...(passwordChanged ? { newPassword } : {}),
      });
      setNewUsername("");
      setNewPassword("");
      setConfirmPassword("");
      setCurrentPassword("");
      setMessage(
        usernameChanged
          ? `${result.message}. Sign in as "${result.user.username}" from now on.`
          : `${result.message}.`,
      );
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const passwordInput = (
    field: PasswordField,
    label: string,
    value: string,
    onChange: (value: string) => void,
    autoComplete: string,
    hint?: string,
  ) => (
    <label className="field-label">
      {label}
      <span className="settings-password">
        <input
          className="field-control"
          type={visible[field] ? "text" : "password"}
          value={value}
          autoComplete={autoComplete}
          onChange={(event) => onChange(event.target.value)}
        />
        <button
          type="button"
          className="icon-btn"
          aria-label={visible[field] ? "Hide password" : "Show password"}
          onClick={() => setVisible((current) => ({ ...current, [field]: !current[field] }))}
        >
          {visible[field] ? (
            <VisibilityOffRounded sx={{ fontSize: 18 }} />
          ) : (
            <VisibilityRounded sx={{ fontSize: 18 }} />
          )}
        </button>
      </span>
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  );

  return (
    <section className="settings-section">
      <div>
        <h2 className="settings-section__title">Your admin account</h2>
        <p className="settings-section__hint">
          Change the username and password you sign in with. Saved separately from the settings
          below.
        </p>
      </div>

      {message && (
        <div className="notice success" role="status">
          {message}
        </div>
      )}
      {error && (
        <div className="notice error" role="alert">
          {error}
        </div>
      )}

      <form className="settings-grid" onSubmit={(event) => void submit(event)} noValidate>
        <label className="field-label">
          Current username
          <input className="field-control" value={user?.username ?? ""} disabled />
        </label>
        <label className="field-label">
          New username
          <input
            className="field-control"
            value={newUsername}
            autoComplete="username"
            placeholder="Leave blank to keep it"
            onChange={(event) => setNewUsername(event.target.value.toLowerCase())}
          />
          <span className="field-hint">Usernames are saved in lowercase.</span>
        </label>
        {passwordInput(
          "newPassword",
          "New password",
          newPassword,
          setNewPassword,
          "new-password",
          `Leave blank to keep it. At least ${minimumPasswordLength} characters.`,
        )}
        {passwordInput(
          "confirmPassword",
          "Confirm new password",
          confirmPassword,
          setConfirmPassword,
          "new-password",
        )}
        {passwordInput(
          "currentPassword",
          "Current password",
          currentPassword,
          setCurrentPassword,
          "current-password",
          "Required to confirm any change.",
        )}
        <div className="span-2">
          <button type="submit" className="btn" disabled={isUpdatingAccount}>
            {isUpdatingAccount ? (
              <ButtonLoader label="Updating account">Updating…</ButtonLoader>
            ) : (
              "Update account"
            )}
          </button>
        </div>
      </form>
    </section>
  );
}
