import { createBrowserRouter } from "react-router-dom";
import LoginPage from "../../features/common/LoginPage";
import { PortalProvider } from "../providers/PortalProvider";
import { PortalRoutes } from "./PortalRoutes";
import ProtectedRoute from "./ProtectedRoute";
import PasswordChangePage from "../../features/common/PasswordChangePage";

export const router = createBrowserRouter([
  {
    path: "/login",
    element: <LoginPage />,
  },
  {
    element: <ProtectedRoute />,
    children: [
      { path: "/change-password", element: <PasswordChangePage /> },
      {
        element: <PortalProvider />,
        children: [
          {
            path: "/*",
            element: <PortalRoutes />,
          },
        ],
      },
    ],
  },
]);
