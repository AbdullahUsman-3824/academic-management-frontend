import { useSearchParams } from "react-router-dom";
import FeePlansPage from "./FeePlansPage";
import ScholarshipsPage from "./ScholarshipsPage";
import FeeVouchersPage from "./FeeVouchersPage";
import ReportsPage from "./ReportsPage";
import PendingPayments from "../components/PendingPayments";

type FinanceTab = "structure" | "challans" | "scholarships" | "payments" | "reports";

const TABS: ReadonlyArray<readonly [FinanceTab, string]> = [
  ["structure", "Fee Structure"],
  ["challans", "Fee Challans"],
  ["scholarships", "Scholarships"],
  ["payments", "Payment Approvals"],
  ["reports", "Reports"],
];

const DEFAULT_TAB: FinanceTab = "structure";

const isFinanceTab = (value: string | null): value is FinanceTab =>
  value !== null && TABS.some(([key]) => key === value);

export default function FinanceManagementPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get("tab");
  const mainTab: FinanceTab = isFinanceTab(rawTab) ? rawTab : DEFAULT_TAB;

  const setMainTab = (tab: FinanceTab) => {
    const next = new URLSearchParams(searchParams);
    if (tab === DEFAULT_TAB) next.delete("tab");
    else next.set("tab", tab);
    setSearchParams(next);
  };

  return (
    <>
      <div className="topbar">
        <div>
          <h1>Finance Management</h1>
          <div className="today">
            Configure batch fee structures, issue challans, grant scholarships,
            approve payments,
            and review collections and outstanding fees.
          </div>
        </div>
      </div>

      <div className="card">
        <nav
          className="acad-nav-tabs"
          role="tablist"
          aria-label="Finance management sections"
        >
          {TABS.map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={mainTab === key}
              className={`acad-nav-tab${mainTab === key ? " acad-nav-tab--active" : ""}`}
              onClick={() => setMainTab(key)}
            >
              {label}
            </button>
          ))}
        </nav>

        {mainTab === "structure" && <FeePlansPage embedded />}
        {mainTab === "scholarships" && <ScholarshipsPage embedded />}
        {mainTab === "payments" && <PendingPayments />}
        {mainTab === "reports" && <ReportsPage embedded />}
      </div>

      {mainTab === "challans" && <FeeVouchersPage embedded />}
    </>
  );
}