import { useState, useEffect, type ReactNode } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { financeNavItems, financePaths } from "../data/navData";
import "../../../styles/admin-portal.css";
import logo from "../../../assets/icons/law-college-logo.png";
import { useAuth } from "../../../hooks/useAuth";
import ConfirmationDialog from "../../../components/modals/ConfirmationDialog";
import { useInstitutionSettings } from "../../../shared/institution/InstitutionSettingsProvider";

import {
  DashboardRounded as DashboardIcon,
  RequestQuoteRounded as FeePlanIcon,
  SchoolRounded as ScholarshipIcon,
  LocalParkingRounded as VoucherIcon,
  PaymentsRounded as PaymentIcon,
  AssessmentRounded as ReportsIcon,
  HistoryRounded as AuditLogIcon,
  PersonSearchRounded as StudentFeesIcon,
  ReportProblemRounded as DefaulterIcon,
  LogoutRounded as LogoutIcon,
  MenuRounded as MenuIcon,
  CloseRounded as CloseIcon,
} from "@mui/icons-material";

const navIcons: Record<string, ReactNode> = {
  [financePaths.dashboard]: <DashboardIcon fontSize="small" />,
  [financePaths.feePlans]: <FeePlanIcon fontSize="small" />,
  [financePaths.scholarships]: <ScholarshipIcon fontSize="small" />,
  [financePaths.feeVouchers]: <VoucherIcon fontSize="small" />,
  [financePaths.studentFees]: <StudentFeesIcon fontSize="small" />,
  [financePaths.feeDefaulters]: <DefaulterIcon fontSize="small" />,
  [financePaths.payments]: <PaymentIcon fontSize="small" />,
  [financePaths.reports]: <ReportsIcon fontSize="small" />,
  [financePaths.auditLog]: <AuditLogIcon fontSize="small" />,
};

function FinanceLayout() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { logout, user } = useAuth();
  const institution = useInstitutionSettings();

  // Close drawer on navigation
  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  // Close drawer on Escape
  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerOpen]);

  // Lock body scroll while drawer is open
  useEffect(() => {
    document.body.style.overflow = drawerOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [drawerOpen]);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const sidebarContent = (
    <>
      <div className="brand">
        <div className="mark">
          <img
            src={institution.logo || logo}
            alt={`${institution.name} logo`}
            width={48}
            height={48}
            decoding="async"
            style={{ objectFit: "contain", display: "block" }}
          />
        </div>
        <div>
          <div className="brand-text">
          {institution.name}
          </div>
          <div className="brand-sub">Finance Portal</div>
        </div>
      </div>

      <nav aria-label="Finance portal navigation">
        {financeNavItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === financePaths.dashboard}
            className={({ isActive }) => `nav-item${isActive ? " active" : ""}`}
          >
            {navIcons[item.path]}
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="spacer" />

      {/* Finance user identity chip */}
      {user && (
        <div
          style={{
            padding: "10px",
            borderRadius: "6px",
            background: "rgba(255,255,255,.08)",
            border: "1px solid rgba(255,255,255,.15)",
            marginBottom: "8px",
          }}
        >
          <div style={{ fontSize: 13, fontWeight: 700, color: "#fff" }}>
            {user.username}
          </div>
          <div
            style={{
              fontSize: 11,
              color: "rgba(255,255,255,.6)",
              marginTop: 2,
            }}
          >
            Finance Department
          </div>
        </div>
      )}

      <button
        type="button"
        className="nav-item logout-item"
        onClick={() => setConfirmLogout(true)}
        style={{
          border: "none",
          width: "100%",
          textAlign: "left",
          cursor: "pointer",
        }}
      >
        <LogoutIcon sx={{ fontSize: 22 }} />
        Log out
      </button>
    </>
  );

  return (
    <div className="admin-portal">
      {/* Mobile top bar */}
      <header className="mobile-topbar" aria-label="Mobile navigation bar">
        <div className="mobile-brand">
          <div className="mark mark--sm">
            <img
              src={institution.logo || logo}
              alt={`${institution.name} logo`}
              width={32}
              height={32}
              decoding="async"
              style={{ objectFit: "contain", display: "block" }}
            />
          </div>
          <span className="mobile-brand-text">MLC Finance Portal</span>
        </div>
        <button
          className="hamburger"
          type="button"
          aria-label={
            drawerOpen ? "Close navigation menu" : "Open navigation menu"
          }
          aria-expanded={drawerOpen}
          aria-controls="finance-mobile-drawer"
          onClick={() => setDrawerOpen((v) => !v)}
        >
          {drawerOpen ? (
            <CloseIcon sx={{ fontSize: 24 }} />
          ) : (
            <MenuIcon sx={{ fontSize: 24 }} />
          )}
        </button>
      </header>

      {drawerOpen && (
        <div
          className="drawer-backdrop"
          aria-hidden="true"
          onClick={() => setDrawerOpen(false)}
        />
      )}

      <div className="shell">
        {/* Desktop sidebar */}
        <aside className="sidebar" aria-label="Finance portal sidebar">
          {sidebarContent}
        </aside>

        {/* Mobile drawer */}
        <aside
          id="finance-mobile-drawer"
          className={`sidebar sidebar--drawer${drawerOpen ? " is-open" : ""}`}
          aria-label="Finance portal navigation drawer"
          aria-hidden={!drawerOpen}
        >
          {sidebarContent}
        </aside>

        <main>
          <Outlet />
        </main>
      </div>

      <ConfirmationDialog
        open={confirmLogout}
        title="Log out"
        message="Are you sure you want to log out?"
        confirmLabel="Log out"
        onCancel={() => setConfirmLogout(false)}
        onConfirm={handleLogout}
      />
    </div>
  );
}

export default FinanceLayout;
