import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import { RootState } from "../store";

interface ProtectedRouteProps {
  allowedPortals?: string[];
}

const ProtectedRoute = ({ allowedPortals }: ProtectedRouteProps) => {
  const user = useSelector((state: RootState) => state.auth.user);
  const location = useLocation();

  // Not logged in
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Wrong portal
  if (allowedPortals && !allowedPortals.includes(user.portal?.toUpperCase())) {
    return <Navigate to="/login" replace />;
  }

  if (user.mustChangePassword && location.pathname !== "/change-password") {
    return <Navigate to="/change-password" replace />;
  }
  if (
    !user.mustChangePassword &&
    location.pathname === "/change-password" &&
    !["student", "faculty"].includes(user.portal?.toLowerCase() ?? "")
  ) {
    return <Navigate to="/" replace />;
  }
  if (!user.mustChangePassword && location.pathname === "/change-password") {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
