import { useState } from "react";
import { useSessions } from "../../hooks/useAcademicQueries";
import {
  useCourseOfferings,
  useEnrollmentBatchSections,
  useEnrollmentBatches,
  useSectionAllocationMap,
} from "../../hooks/useCourseEnrollmentQueries";
import { TableSkeleton } from "../../../../components/loading";
import AddStudentPanel from "./enrollments/AddStudentPanel";
import AllocationStudentsView from "./enrollments/AllocationStudentsView";
import CourseOfferingsList from "./enrollments/CourseOfferingsList";
import SyncEnrollmentsDialog from "./enrollments/SyncEnrollmentsDialog";
import {
  getApiError,
  isActiveStatus,
  selectStyle,
} from "./enrollments/enrollmentUi";

type View =
  | { name: "list" }
  | { name: "students"; allocationId: string }
  | { name: "add"; allocationId: string; returnTo: "list" | "students" };

export default function CourseEnrollmentsTab() {
  // ── 1. Academic context ────────────────────────────────────────────────────
  const sessionsQuery = useSessions();
  const batchesQuery = useEnrollmentBatches();

  const sessions = sessionsQuery.data ?? [];
  const activeSession = sessions.find((s) => isActiveStatus(s.status));

  const [pickedSessionId, setPickedSessionId] = useState("");
  const [batchId, setBatchId] = useState("");
  const [sectionId, setSectionId] = useState("");

  // Session defaults to the current (ACTIVE) session until the user picks one.
  const sessionId = pickedSessionId || activeSession?.id || "";
  const selectedSession = sessions.find((s) => s.id === sessionId);
  const sessionIsActive = isActiveStatus(selectedSession?.status);

  const sectionsQuery = useEnrollmentBatchSections(batchId || null);
  const offerings = useCourseOfferings(sessionId || null, sectionId || null);
  const allocationMap = useSectionAllocationMap(
  sectionId || null,
  sessionId || null,
  sessionIsActive,
);

  const [view, setView] = useState<View>({ name: "list" });
  const [showSync, setShowSync] = useState(false);

  const resetView = () => setView({ name: "list" });

  // Built from the user's own selections, not from the response, so it
  // cannot crash if the API's `info` object is shaped differently.
  const batchName = batchesQuery.data?.find((b) => b.id === batchId)?.name;
  const sectionName = sectionsQuery.data?.find((x) => x.id === sectionId)?.name;
  const contextLabel = [batchName, sectionName, selectedSession?.name]
    .filter(Boolean)
    .join(" · ");

  // ── Sub-views ──────────────────────────────────────────────────────────────
  if (view.name === "students") {
    return (
      <AllocationStudentsView
        allocationId={view.allocationId}
        canModify={sessionIsActive}
        onBack={resetView}
        onAddStudent={() =>
          setView({ name: "add", allocationId: view.allocationId, returnTo: "students" })
        }
      />
    );
  }

  if (view.name === "add") {
    return (
      <AddStudentPanel
        allocationId={view.allocationId}
        onBack={() =>
          view.returnTo === "students"
            ? setView({ name: "students", allocationId: view.allocationId })
            : resetView()
        }
        onEnrolled={() => setView({ name: "students", allocationId: view.allocationId })}
      />
    );
  }

  // ── Main view: filters + course list ───────────────────────────────────────
  return (
    <>
      <div className="card-head" style={{ borderBottom: "1px solid var(--line)" }}>
        <div className="toolbar-grid" style={{ flex: 1 }}>
          <label className="field-label">
            Session
            <select
              value={sessionId}
              onChange={(e) => setPickedSessionId(e.target.value)}
              style={selectStyle}
              disabled={sessionsQuery.isLoading}
            >
              <option value="">Select session</option>
              {sessions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                  {isActiveStatus(s.status) ? " (current)" : ""}
                </option>
              ))}
            </select>
          </label>

          <label className="field-label">
            Batch
            <select
              value={batchId}
              onChange={(e) => {
                setBatchId(e.target.value);
                setSectionId("");
              }}
              style={selectStyle}
              disabled={batchesQuery.isLoading}
            >
              <option value="">Select batch</option>
              {(batchesQuery.data ?? []).map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </label>

          <label className="field-label">
            Section
            <select
              value={sectionId}
              onChange={(e) => setSectionId(e.target.value)}
              style={selectStyle}
              disabled={!batchId || sectionsQuery.isLoading}
            >
              <option value="">Select section</option>
              {(sectionsQuery.data ?? []).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {selectedSession && !sessionIsActive && (
        <div className="card-body" style={{ paddingBottom: 0 }}>
          <div className="notice">
            This session is {String(selectedSession.status).toLowerCase()}.
            Enrollments are read-only — adding, dropping and syncing are disabled.
          </div>
        </div>
      )}

      {(!sessionId || !sectionId) && (
        <div className="card-body">
          <p className="empty-note">
            Select a session, batch and section to see its courses.
          </p>
        </div>
      )}

      {sessionId && sectionId && offerings.isLoading && (
        <TableSkeleton label="Loading courses" columns={5} rows={4} />
      )}

      {offerings.isError && (
        <div className="card-body">
          <div className="notice error">
            {getApiError(offerings.error, "Unable to load course enrollments.")}
          </div>
          <button type="button" className="btn secondary" onClick={() => offerings.refetch()}>
            Retry
          </button>
        </div>
      )}

      {allocationMap.isError && (
  <div className="card-body" style={{ paddingBottom: 0 }}>
    <div className="notice error">
      {getApiError(
        allocationMap.error,
        "Unable to resolve course allocations for this session.",
      )}
    </div>
  </div>
)}

      {offerings.data && (
<CourseOfferingsList
  allocationByCourseId={allocationMap.data?.byCourseId}
  allocationsLoading={allocationMap.isLoading}
          sessionName={offerings.data.info?.session?.name ?? selectedSession?.name ?? ""}
          sessionStatus={String(
            offerings.data.info?.session?.status ?? selectedSession?.status ?? "",
          )}
          courses={offerings.data.courses ?? []}
          canModify={sessionIsActive}
          onView={(allocationId) => setView({ name: "students", allocationId })}
          onAdd={(allocationId) =>
            setView({ name: "add", allocationId, returnTo: "list" })
          }
          onSync={() => setShowSync(true)}
        />
      )}

      {showSync && sessionId && sectionId && (
<SyncEnrollmentsDialog
  academicSessionId={sessionId}
  sectionId={sectionId}
  defaultSemester={allocationMap.data?.semester}
          contextLabel={contextLabel}
          onClose={() => setShowSync(false)}
        />
      )}
    </>
  );
}