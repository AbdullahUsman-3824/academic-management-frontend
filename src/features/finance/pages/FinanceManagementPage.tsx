import { useSearchParams } from "react-router-dom";
import FeePlansPage from "./FeePlansPage";
import DueDatesPage from "./DueDatesPage";
import FeeRecordsPage from "./FeeRecordsPage";
import ScholarshipsPage from "./ScholarshipsPage";
import UserManagementPage from "../../admin/pages/users/UserManagementPage";

const TABS = [
  { key: "plans", label: "Fee Plans" },
  { key: "due-dates", label: "Due Dates" },
  { key: "records", label: "Fee Records" },
  { key: "scholarships", label: "Scholarships" },
  { key: "users", label: "User Management" },
] as const;

type TabKey = (typeof TABS)[number]["key"];

export default function FinanceManagementPage() {
  const [params, setParams] = useSearchParams();
  const raw = params.get("tab");
  const active: TabKey = TABS.some((t) => t.key === raw)
    ? (raw as TabKey)
    : "plans";

  const switchTab = (key: TabKey) =>
    setParams({ tab: key }, { replace: true });

  return (
    <>
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="tabs-row" role="tablist" aria-label="Finance sections">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={active === t.key}
              className={`tab-btn${active === t.key ? " active" : ""}`}
              onClick={() => switchTab(t.key)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {active === "plans" && <FeePlansPage />}
      {active === "due-dates" && <DueDatesPage />}
      {active === "records" && <FeeRecordsPage />}
      {active === "scholarships" && <ScholarshipsPage />}
      {active === "users" && <UserManagementPage />}
    </>
  );
}
