import { useState } from "react";
import {
  Box,
  Button,
  TextField,
  Typography,
  InputAdornment,
  IconButton,
} from "@mui/material";
import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import logo from "../../assets/icons/law-college-logo.png";
import background from "../../assets/images/lawcollegeimage1.webp";
import { useInstitutionSettings } from "../../shared/institution/InstitutionSettingsProvider";
import { ButtonLoader } from "../../components/loading";
import TurnstileWidget from "./TurnstileWidget";
import { TURNSTILE_SITE_KEY } from "./turnstile";

// The server words 4xx answers for the person signing in: wrong details, or too
// many attempts. Anything else is not something they can fix.
const loginErrorText = (error) => {
  if (!error.response) return "Cannot reach the server. Check your connection and try again.";
  const { status, data } = error.response;
  // Refused before any lookup, for example a password that is too short.
  if (status === 400) return "Invalid username or password";
  return status < 500 && typeof data?.message === "string"
    ? data.message
    : "Something went wrong. Please try again later.";
};

const LoginPage = () => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState(null);
  const [attempt, setAttempt] = useState(0);

  const { login, isLoggingIn, loginError } = useAuth();
  const navigate = useNavigate();
  const institution = useInstitutionSettings();

  const handleSubmit = (e) => {
    e.preventDefault();

    login(
      { username, password, turnstileToken: turnstileToken ?? undefined },
      {
        onSuccess: () => {
          navigate("/");
        },
        onError: () => {
          // The token is spent, so ask for a new one.
          setTurnstileToken(null);
          setAttempt((count) => count + 1);
        },
      },
    );
  };

  return (
    <Box
      sx={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        minHeight: "100vh",
        py: 2,
        backgroundImage: `url(${background})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        position: "relative",
      }}
    >
      {/* Blur Overlay */}
      <Box
        sx={{
          position: "absolute",
          inset: 0,
          backdropFilter: "blur(8px)",
          backgroundColor: "rgba(1, 115, 72, 0.3)",
        }}
      />

      {/* Login Card */}
      <Box
        component="form"
        onSubmit={handleSubmit}
        sx={{
          // Grows with the error message instead of squeezing the button out.
          minHeight: 420,
          py: 4,
          width: 370,
          backgroundColor: "background.paper",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          boxShadow: "0px 0px 10px #017348",
          borderRadius: "10px",
          position: "relative",
          zIndex: 1,
        }}
      >
        <Box
          sx={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 2.5,
            // The Turnstile widget needs at least 300px.
            width: 300,
          }}
        >
          {/* Logo */}
          <Box
            component="img"
            src={institution.logo || logo}
            alt={`${institution.name} logo`}
            sx={{
              width: 90,
              height: 90,
              objectFit: "contain",
              mb: 1,
            }}
          />
          <Typography variant="h6" color="primary.main" sx={{ fontWeight: 700, textAlign: "center" }}>{institution.name}</Typography>

          {/* Username */}
          <TextField
            label="Username"
            variant="standard"
            fullWidth
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            sx={{
              "& .MuiInputLabel-root.Mui-focused": {
                color: "#017348",
              },
              "& .MuiInput-underline:after": {
                borderBottomColor: "#017348",
              },
            }}
          />

          {/* Password */}
          <TextField
            label="Password"
            type={showPassword ? "text" : "password"}
            variant="standard"
            fullWidth
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            sx={{
              "& .MuiInputLabel-root.Mui-focused": {
                color: "#017348",
              },
              "& .MuiInput-underline:after": {
                borderBottomColor: "#017348",
              },
            }}
            slotProps={{
              input: {
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      aria-label="toggle password visibility"
                      onClick={() => setShowPassword((show) => !show)}
                      onMouseDown={(e) => e.preventDefault()}
                      edge="end"
                      size="small"
                      sx={{ color: "#017348" }}
                    >
                      {showPassword ? <VisibilityOff /> : <Visibility />}
                    </IconButton>
                  </InputAdornment>
                ),
              },
            }}
          />

          {/* Bot Check */}
          {TURNSTILE_SITE_KEY && (
            <TurnstileWidget key={attempt} onToken={setTurnstileToken} />
          )}

          {/* Error Message */}
          {loginError && (
            <Typography
              role="alert"
              color="error"
              variant="body2"
              sx={{ mt: -1, width: "100%" }}
            >
              {loginErrorText(loginError)}
            </Typography>
          )}

          {/* Login Button */}
          <Button
            type="submit"
            variant="contained"
            fullWidth
            disabled={isLoggingIn || Boolean(TURNSTILE_SITE_KEY && !turnstileToken)}
            sx={{
              mt: 1,
              backgroundColor: "#017348",
              "&:hover": {
                backgroundColor: "#004a2e",
              },
              height: 42,
            }}
          >
            {isLoggingIn ? (
              <ButtonLoader label="Signing in">Logging in…</ButtonLoader>
            ) : (
              "Login"
            )}
          </Button>
        </Box>
      </Box>
    </Box>
  );
};

export default LoginPage;
