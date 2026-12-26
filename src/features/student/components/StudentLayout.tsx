import { useState, useEffect, type ReactNode } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { studentNavItems, studentRoutes } from "../data/navData";
import { useStudentMe } from "../hooks/useStudentQueries";
import { getInitials } from "../utils";
import { useAuth } from "../../../hooks/useAuth";
import ConfirmationDialog from "../../../components/modals/ConfirmationDialog";
import "../../../styles/student-portal.css";
import logo from "../../../assets/icons/law-college-logo.png";
import { useInstitutionSettings } from "../../../shared/institution/InstitutionSettingsProvider";

import {
  DashboardRounded as DashboardIcon,
  // MenuBookRounded as MenuBookIcon,
  AssignmentRounded as AssignmentIcon,
  BarChartRounded as BarChartIcon,
  ReceiptLongRounded as ReceiptLongIcon,
  DescriptionRounded as DescriptionIcon,
  CampaignRounded as CampaignIcon,
  PersonRounded as PersonIcon,
  LogoutRounded as LogoutIcon,
  MenuRounded as MenuIcon,
  CloseRounded as CloseIcon,
} from "@mui/icons-material";

const navIcons: Record<string, ReactNode> = {
  [studentRoutes.dashboard]: <DashboardIcon fontSize="small" />,
  // [studentRoutes.subjects]: <MenuBookIcon fontSize="small" />,
  [studentRoutes.marks]: <AssignmentIcon fontSize="small" />,
  [studentRoutes.results]: <BarChartIcon fontSize="small" />,
  [studentRoutes.fees]: <ReceiptLongIcon fontSize="small" />,
  [studentRoutes.feeVouchers]: <DescriptionIcon fontSize="small" />,
  [studentRoutes.announcements]: <CampaignIcon fontSize="small" />,
  [studentRoutes.profile]: <PersonIcon fontSize="small" />,
};

function StudentLayout() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { logoutAsync, isLoggingOut } = useAuth();
  const { data: student } = useStudentMe();
  const institution = useInstitutionSettings();

  const handleLogout = async () => {
    try {
      await logoutAsync();
    } finally {
      // useAuth clears the Redux user on both success and failure, so
      // navigating unconditionally here is safe — it never leaves the
      // portal stuck on a logged-out page without redirecting.
      navigate("/login", { replace: true });
    }
  };

  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerOpen]);

  useEffect(() => {
    document.body.style.overflow = drawerOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [drawerOpen]);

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
          <div className="brand-sub">Student Portal</div>
        </div>
      </div>

      <nav aria-label="Student portal navigation">
        {studentNavItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === "/"}
            className={({ isActive }) => `nav-item${isActive ? " active" : ""}`}
          >
            {navIcons[item.path]}
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="spacer" />

      {location.pathname !== studentRoutes.dashboard && (
        <NavLink
          to={studentRoutes.profile}
          className={({ isActive }) =>
            `sidebar-profile${isActive ? " active" : ""}`
          }
        >
          <div className="sidebar-profile__avatar">
            {student?.profileImageUrl ? (
              <img src={student.profileImageUrl} alt="" />
            ) : (
              getInitials(student?.fullName)
            )}
          </div>
          <div className="sidebar-profile__info">
            <div className="sidebar-profile__name">
              {student?.fullName ?? "—"}
            </div>
            <div className="sidebar-profile__reg">
              {student?.stdRegNumber ?? ""}
            </div>
          </div>
        </NavLink>
      )}

      <button
        type="button"
        className="nav-item logout-item"
        onClick={() => setConfirmLogout(true)}
        disabled={isLoggingOut}
      >
        <LogoutIcon sx={{ fontSize: 22 }} />
        {isLoggingOut ? "Logging out…" : "Log out"}
      </button>
    </>
  );

  return (
    <div className="student-portal">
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
          <span className="mobile-brand-text">MLC Student Portal</span>
        </div>
        <button
          className="hamburger"
          type="button"
          aria-label={
            drawerOpen ? "Close navigation menu" : "Open navigation menu"
          }
          aria-expanded={drawerOpen}
          aria-controls="mobile-drawer"
          onClick={() => setDrawerOpen((v) => !v)}
        >
          {drawerOpen ? (
            <CloseIcon sx={{ fontSize: 24 }} />
          ) : (
            <MenuIcon sx={{ fontSize: 24 }} />
          )}
        </button>
      </header>

      {/* Backdrop — closes drawer when tapped */}
      {drawerOpen && (
        <div
          className="drawer-backdrop"
          aria-hidden="true"
          onClick={() => setDrawerOpen(false)}
        />
      )}

      <div className="shell">
        {/* Desktop sidebar — always visible ≥769px */}
        <aside className="sidebar" aria-label="Student portal sidebar">
          {sidebarContent}
        </aside>

        {/* Mobile drawer — slides in from left */}
        <aside
          id="mobile-drawer"
          className={`sidebar sidebar--drawer${drawerOpen ? " is-open" : ""}`}
          aria-label="Student portal navigation drawer"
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
        loading={isLoggingOut}
        onCancel={() => setConfirmLogout(false)}
        onConfirm={handleLogout}
      />
    </div>
  );
}

export default StudentLayout;
