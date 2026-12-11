import { useEffect, useState } from "react";
import { useAuth } from "../../hooks/useAuth";
import { useDispatch, useSelector } from "react-redux";
import { RootState } from "../store";
import { clearUser } from "../store/authSlice";
import { Box } from "@mui/material";
import logo from "../../assets/icons/law-college-logo.png";
import background from "../../assets/images/lawcollegeimage1.webp";
import { useInstitutionSettings } from "../../shared/institution/InstitutionSettingsProvider";
import { PageLoader } from "../../components/loading";

interface AuthInitializerProps {
  children: React.ReactNode;
}

const AuthInitializer = ({ children }: AuthInitializerProps) => {
  const { refetchUser } = useAuth();
  const dispatch = useDispatch();
  const user = useSelector((state: RootState) => state.auth.user);
  const [hasChecked, setHasChecked] = useState(false);
  const institution = useInstitutionSettings();

  useEffect(() => {
    // A cached user lets the page render immediately after reload; verify the
    // cookie in the background so stale sessions are still rejected.
    if (user) setHasChecked(true);

    let isMounted = true;
    const MIN_LOADING_TIME = 1400; // 1.4 seconds = one full pulse

    const startTime = Date.now();

    Promise.resolve(refetchUser()).then((result) => {
      const status = (result.error as { response?: { status?: number } } | null)
        ?.response?.status;
      if (status === 401) dispatch(clearUser());
    }).finally(() => {
      if (!isMounted) return;

      const elapsed = Date.now() - startTime;
      const remaining = Math.max(0, MIN_LOADING_TIME - elapsed);

      setTimeout(() => {
        if (isMounted) setHasChecked(true);
      }, remaining);
    });

    return () => {
      isMounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!hasChecked) {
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
          <PageLoader
            label={`Loading ${institution.name}…`}
            logo={institution.logo || logo}
            logoAlt={`${institution.name} logo`}
            logoClassName="auth-boot__logo"
          />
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
