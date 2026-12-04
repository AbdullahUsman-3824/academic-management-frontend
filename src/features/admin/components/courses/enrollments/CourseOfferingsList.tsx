import type { CourseOffering } from "../../../../../api/courseEnrollments";
import { getAllocationId } from "../../../../../api/courseEnrollments";

type Props = {
  sessionName: string;
  sessionStatus: string;
  courses: CourseOffering[];
  /** False when the selected session is not ACTIVE (no add / sync). */
  canModify: boolean;
  /** True while the courseId -> allocationId lookup is still loading. */
  allocationsLoading?: boolean;
  allocationByCourseId?: Record<string, string>;
  onView: (allocationId: string) => void;
  onAdd: (allocationId: string) => void;
  onSync: () => void;
};

export default function CourseOfferingsList({
  sessionName,
  sessionStatus,
  courses,
  canModify,
  allocationsLoading = false,
  allocationByCourseId,
  onView,
  onAdd,
  onSync,
}: Props) {
  const active = sessionStatus.toUpperCase() === "ACTIVE";

  return (
    <>
      {/* 2.1 Context tag + total courses */}
      <div className="card-head">
        <h2>Courses</h2>
        <div className="inline-actions">
          <span className={`status ${active ? "active" : "upcoming"}`}>
            {sessionName} · {sessionStatus.toUpperCase() || "UNKNOWN"}
          </span>
          <span className="meta">
            {courses.length} course{courses.length === 1 ? "" : "s"}
          </span>
        </div>
      </div>

      {/* 2.2 Course cards */}
      <div className="card-body" style={{ display: "grid", gap: 12 }}>
        {courses.length === 0 && (
          <p className="empty-note">
            No courses are allocated to this section.
          </p>
        )}
        {courses.map((course) => {
          const allocationId = getAllocationId(course, allocationByCourseId);
          const missingTitle = allocationsLoading
            ? "Loading allocation…"
            : !allocationId
              ? "No allocation found for this course in the selected session"
              : undefined;

          return (
            <div
              key={course.courseId}
              style={{
                border: "1px solid var(--line)",
                borderRadius: 8,
                padding: 14,
                display: "grid",
                gap: 10,
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  gap: 8,
                }}
              >
                <div>
                  <div className="subj-title">{course.name}</div>
                  <div className="subj-sub">
                    {course.code} · {course.facultyName}
                  </div>
                </div>
                <span className="status active">
                  {course.totalEnrolled ?? 0} Students
                </span>
              </div>

              <div
                className="subj-sub"
                style={{ display: "flex", gap: 16, flexWrap: "wrap" }}
              >
                <span>Total: {course.totalEnrolled ?? 0}</span>
                <span>Regular: {course.counts?.regular ?? 0}</span>
                <span>Extra: {course.counts?.extra ?? 0}</span>
                <span>Reappear: {course.counts?.reappear ?? 0}</span>
              </div>

              <div className="action-row" style={{ justifyContent: "flex-end" }}>
                <button
                  type="button"
                  className="btn"
                  style={{ padding: "6px 14px", fontSize: 13 }}
                  disabled={!allocationId}
                  title={missingTitle}
                  onClick={() => allocationId && onView(allocationId)}
                >
                  View Students →
                </button>
                {canModify && (
                  <button
                    type="button"
                    className="btn secondary"
                    style={{ padding: "6px 14px", fontSize: 13 }}
                    disabled={!allocationId}
                    title={missingTitle}
                    onClick={() => allocationId && onAdd(allocationId)}
                  >
                    + Add Student
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* 2.3 Sync — only for an ACTIVE session */}
      {canModify && (
        <div
          className="card-head"
          style={{ borderTop: "1px solid var(--line)", borderBottom: "none" }}
        >
          <span className="meta">
            Creates any missing regular enrollments for this section.
          </span>
          <button type="button" className="btn secondary" onClick={onSync}>
            Sync
          </button>
        </div>
      )}
    </>
  );
}
