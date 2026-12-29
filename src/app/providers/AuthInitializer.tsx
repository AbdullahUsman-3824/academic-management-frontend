import { useEffect, useState } from "react";
import { useAuth } from "../../hooks/useAuth";
import { Alert, Box, Button } from "@mui/material";
import logo from "../../assets/icons/law-college-logo.png";
import background from "../../assets/images/lawcollegeimage1.webp";
import { useInstitutionSettings } from "../../shared/institution/InstitutionSettingsProvider";
import { PageLoader } from "../../components/loading";

interface AuthInitializerProps {
  children: React.ReactNode;
}

const AuthInitializer = ({ children }: AuthInitializerProps) => {
  const { refetchUser } = useAuth();
  const [status, setStatus] = useState<"checking" | "ready" | "failed">("checking");
  const institution = useInstitutionSettings();

  // Nothing renders until the server has said who this is. A 401 means nobody
  // is signed in; any other failure says nothing about the session, so offer a
  // retry instead of sending the user to the login page.
  const checkSession = async () => {
    const { error } = await refetchUser();
    const httpStatus = (error as { response?: { status?: number } } | null)?.response?.status;
    setStatus(!error || httpStatus === 401 ? "ready" : "failed");
  };

  const retry = () => {
    setStatus("checking");
    void checkSession();
  };

  useEffect(() => {
    // Left behind by earlier versions, which cached the user here.
    window.localStorage.removeItem("auth.user");
    void checkSession();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (status !== "ready") {
    return (
      <Box
        sx={{
          height: "100vh",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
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

        <Box sx={{ position: "relative", zIndex: 1 }}>
          {status === "failed" ? (
            <Alert
              severity="error"
              action={
                <Button color="inherit" size="small" onClick={retry}>
                  Retry
                </Button>
              }
            >
              Could not reach the server. Check your connection and try again.
            </Alert>
          ) : (
            <PageLoader
              label={`Loading ${institution.name}…`}
              logo={institution.logo || logo}
              logoAlt={`${institution.name} logo`}
              logoClassName="auth-boot__logo"
            />
          )}
        </Box>

        <style>
          {`
            @keyframes auth-boot-pulse {
              0%   { transform: scale(1); opacity: 0.7; }
              50%  { transform: scale(1.35); opacity: 1; }
              100% { transform: scale(1); opacity: 0.7; }
            }
            .auth-boot__logo {
              animation: auth-boot-pulse 1.4s ease-in-out infinite;
              background-color: #fff;
            }
          `}
        </style>
      </Box>
    );
  }

  return <>{children}</>;
};

export default AuthInitializer;
