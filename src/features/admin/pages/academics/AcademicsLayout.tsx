import { Outlet, useNavigate } from "react-router-dom";
import { AcademicNavTabs } from "../../components/academics/AcademicNavTabs";
import { adminPaths } from "../../data/navData";

const academicTabs = [
  { label: "Overview", to: adminPaths.academics, end: true },
  { label: "Years", to: `${adminPaths.academics}/years` },
  { label: "Sessions", to: `${adminPaths.academics}/sessions` },
  { label: "Batches", to: `${adminPaths.academics}/batches` },
];

export default function AcademicsLayout() {
  const navigate = useNavigate();

  return (
    <>
      <div className="topbar">
        <div>
          <h1>Academic Management</h1>
          <div className="today">
            Years, sessions, and batch administration. Sections live under each
            batch; progression runs from an active session.
          </div>
        </div>
        <button
          type="button"
          className="btn"
          onClick={() => navigate(`${adminPaths.academics}/setup`)}
        >
          + Setup New Academic Year
        </button>
      </div>

      <div className="card">
        <AcademicNavTabs tabs={academicTabs} />
        <Outlet />
      </div>
    </>
  );
}
