import {
  FinanceLayout,
  DashboardPage,
  FeePlansPage,
  FeeRecordsPage,
  ScholarshipsPage,
  InstallmentsPage,
  VouchersPage,
  PaymentsPage,
  ReportsPage,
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
      path: "fee-records",
      element: <FeeRecordsPage />,
    },
    {
      path: "scholarships",
      element: <ScholarshipsPage />,
    },
    {
      path: "installments",
      element: <InstallmentsPage />,
    },
    {
      path: "vouchers",
      element: <VouchersPage />,
    },
    {
      path: "payments",
      element: <PaymentsPage />,
    },
    { path: "reports", element: <ReportsPage /> },
  ],
};
