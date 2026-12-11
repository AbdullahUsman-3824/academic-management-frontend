import { Link } from "react-router-dom";
import { useAdminDashboard } from "../hooks/useAcademicQueries";
import { adminPaths } from "../data/navData";
import { CardSkeleton, Skeleton } from "../../../components/loading";

const number = new Intl.NumberFormat();
const shortDate = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });

function DashboardPage() {
  const query = useAdminDashboard();
  const data = query.data;

  if (query.isLoading) {
    return (
      <main className="admin-dashboard" aria-busy="true" role="status" aria-label="Loading institute data">
        <header className="admin-header">
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <Skeleton width={140} height={10} />
            <Skeleton width={260} height={26} />
            <Skeleton width={340} height={12} />
          </div>
        </header>
        <CardSkeleton count={4} label="Loading institutional indicators" />
        <div style={{ marginTop: 24 }}>
          <CardSkeleton count={3} label="Loading dashboard panels" />
        </div>
      </main>
    );
  }

  if (query.isError || !data) {
    return (
      <section className="admin-state admin-state--error" role="alert">
        <span className="admin-state__eyebrow">Institute overview</span>
        <h1>Dashboard data is unavailable</h1>
        <p>{query.error instanceof Error ? query.error.message : "The dashboard could not retrieve current institute data."}</p>
        <button type="button" className="btn" onClick={() => void query.refetch()}>
          Try again
        </button>
      </section>
    );
  }

  const maxSemesterCount = Math.max(
    0,
    ...data.academics.studentsBySemester.map((item) => item.activeStudentRecords),
  );
  const updatedAt = new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(data.generatedAt));

  return (
    <main className="admin-dashboard">
      <header className="admin-header">
        <div>
          <span className="admin-state__eyebrow">Institute overview</span>
          <h1>Admin dashboard</h1>
          <p>
            {data.academics.activeSession
              ? `Academic year ${data.academics.activeSession.academicYear}`
              : "No active academic session"}
            <span className="admin-header__dot" aria-hidden="true">·</span>
            {data.academics.activeSession?.name ?? "No session selected"}
          </p>
        </div>
        <div className="admin-header__updated">Updated {updatedAt}</div>
      </header>

      <section className="admin-kpis" aria-label="Institutional indicators">
        <article className="admin-kpi admin-kpi--students">
          <span className="admin-kpi__label">Active students</span>
          <strong>{number.format(data.students.active)}</strong>
          <span className="admin-kpi__detail">
            {number.format(data.students.total)} total · {number.format(data.students.inactive)} inactive · {number.format(data.students.graduated)} graduated
          </span>
        </article>
        <article className="admin-kpi">
          <span className="admin-kpi__label">Active faculty</span>
          <strong>{number.format(data.faculty.active)}</strong>
          <span className="admin-kpi__detail">of {number.format(data.faculty.total)} faculty records</span>
        </article>
        <article className="admin-kpi">
          <span className="admin-kpi__label">Active batches</span>
          <strong>{number.format(data.academics.activeBatches.length)}</strong>
          <span className="admin-kpi__detail">{number.format(data.academics.activeSections)} active sections</span>
        </article>
        <article className="admin-kpi">
          <span className="admin-kpi__label">Ongoing semesters</span>
          <strong>{number.format(data.academics.ongoingSemesters)}</strong>
          <span className="admin-kpi__detail">Across active batches</span>
        </article>
      </section>

      <section className="admin-grid">
        <article className="admin-panel admin-panel--wide">
          <div className="admin-panel__heading">
            <div>
              <span className="admin-panel__eyebrow">Student progression</span>
              <h2>Active student records by semester</h2>
            </div>
            <Link to={adminPaths.students}>Student overview <span aria-hidden="true">↗</span></Link>
          </div>
          {data.academics.studentsBySemester.length === 0 ? (
            <p className="admin-empty">There are no active student records in the active academic sessions.</p>
          ) : (
            <div className="admin-bars">
              {data.academics.studentsBySemester.map((item) => (
                <div className="admin-bar-row" key={item.semesterNumber}>
                  <span>Semester {item.semesterNumber}</span>
                  <div className="admin-bar-track" aria-hidden="true">
                    <span style={{ width: `${maxSemesterCount ? (item.activeStudentRecords / maxSemesterCount) * 100 : 0}%` }} />
                  </div>
                  <strong>{number.format(item.activeStudentRecords)}</strong>
                </div>
              ))}
              <p className="admin-chart-note">Counts reflect active academic records in active sessions; a record is counted once per session.</p>
            </div>
          )}
        </article>

        <article className="admin-panel">
          <div className="admin-panel__heading">
            <div>
              <span className="admin-panel__eyebrow">Academic performance</span>
              <h2>Finalized results</h2>
            </div>
            <Link to={`${adminPaths.courses}?tab=results`}>Results <span aria-hidden="true">↗</span></Link>
          </div>
          <p className="admin-panel__context">Completed academic sessions</p>
          <div className="admin-result-counts">
            <div><strong>{number.format(data.results.pass)}</strong><span>PASS</span></div>
            <div><strong>{number.format(data.results.fail)}</strong><span>FAIL</span></div>
          </div>
          <p className="admin-chart-note">Only finalized PASS/FAIL results are included.</p>
        </article>

        <article className="admin-panel">
          <div className="admin-panel__heading">
            <div>
              <span className="admin-panel__eyebrow">Academic context</span>
              <h2>Current academic session</h2>
            </div>
            <Link to={adminPaths.academicsSessions}>View sessions <span aria-hidden="true">↗</span></Link>
          </div>
          {data.academics.activeSession ? (
            <div className="admin-current-session">
              <strong>{data.academics.activeSession.name}</strong>
              <span>Academic year {data.academics.activeSession.academicYear}</span>
              <small>
                {shortDate.format(new Date(data.academics.activeSession.startDate))}
                {" – "}
                {shortDate.format(new Date(data.academics.activeSession.endDate))}
              </small>
            </div>
          ) : (
            <p className="admin-empty">No academic session is currently active.</p>
          )}
          <div className="admin-batches-heading">
            <strong>Active batches</strong>
            <Link to={adminPaths.academicsBatches}>View all</Link>
          </div>
          {data.academics.activeBatches.length === 0 ? (
            <p className="admin-empty">No batches are currently active.</p>
          ) : (
            <ul className="admin-batch-list">
              {data.academics.activeBatches.slice(0, 5).map((batch) => (
                <li key={batch.id}>
                  <span>
                    <strong>{batch.name}</strong>
                    <small>
                      {batch.currentSemester === null
                        ? "Semester not assigned"
                        : `Semester ${batch.currentSemester}`}
                    </small>
                  </span>
                  <span className="admin-batch-list__counts">
                    {number.format(batch.activeStudents)} students
                    <small>{number.format(batch.activeSections)} sections</small>
                  </span>
                </li>
              ))}
              {data.academics.activeBatches.length > 5 && (
                <li className="admin-batch-list__more">
                  {number.format(data.academics.activeBatches.length - 5)} more active batches
                </li>
              )}
            </ul>
          )}
        </article>

        <article className={`admin-panel admin-attention${data.results.pendingFinalization ? " admin-attention--pending" : ""}`}>
          <div className="admin-panel__heading">
            <div>
              <span className="admin-panel__eyebrow">Requires attention</span>
              <h2>Result finalization</h2>
            </div>
            <span className="admin-attention__count">{number.format(data.results.pendingFinalization)}</span>
          </div>
          {data.results.sessionsWithPendingResults.length === 0 ? (
            <p className="admin-empty">No pending results for completed sessions.</p>
          ) : (
            <>
              <ul className="admin-pending-list">
                {data.results.sessionsWithPendingResults.map((session) => (
                  <li key={session.id}>
                    <span>{session.name}</span>
                    <strong>{number.format(session.pendingCount)} pending</strong>
                  </li>
                ))}
              </ul>
              <Link className="admin-action-link" to={`${adminPaths.courses}?tab=results`}>
                Review pending results <span aria-hidden="true">→</span>
              </Link>
            </>
          )}
        </article>
      </section>
    </main>
  );
}

export default DashboardPage;
