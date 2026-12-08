import { Navigate } from "react-router-dom";
import {
  FinanceLayout,
  DashboardPage,
  FeePlansPage,
  FeeVouchersPage,
  FeeDefaultersPage,
  StudentFeesPage,
  StudentFeePage,
  PaymentsPage,
} from "./index";
import { financePaths } from "./data/navData";

export const financeRoutes = {
  root: financePaths.root,
  layout: FinanceLayout,
  children: [
    { index: true, element: <DashboardPage /> },
    {
      path: "fee-plans",
      element: <FeePlansPage />,
    },
    {
      path: "fee-vouchers",
      element: <FeeVouchersPage />,
    },
    {
      path: "fee-assignment",
      element: <Navigate to={financePaths.feeVouchers} replace />,
    },
    {
      path: "fee-records",
      element: <Navigate to={financePaths.feeVouchers} replace />,
    },
    {
      path: "student-fees",
      element: <StudentFeesPage />,
    },
    {
      path: "fee-defaulters",
      element: <FeeDefaultersPage />,
    },
    {
      path: "students/:studentId",
      element: <StudentFeePage />,
    },
    {
      path: "vouchers",
      element: <Navigate to={financePaths.feeVouchers} replace />,
    },
    {
      path: "payments",
      element: <PaymentsPage />,
    },
    { path: "reports", element: <Navigate to={financePaths.dashboard} replace /> },
  ],
};
