import { CardSkeleton } from "../../../../components/loading";
import {
  useAcademicOverview,
  // useProgressionCheck,
} from "../../hooks/useAcademicQueries";

export default function OverviewPage() {
  const overview = useAcademicOverview();
  // const progression = useProgressionCheck()

  if (overview.isLoading) {
    return (
      <div className="card-body" aria-busy="true">
        <CardSkeleton count={4} label="Loading academic overview" />
      </div>
    );
  }

  if (overview.isError) {
    return (
      <div className="card-body">
        <p style={{ color: "crimson" }}>
          Failed to load overview. Please try again.
        </p>
        <button
          type="button"
          className="btn secondary"
          onClick={() => overview.refetch()}
        >
          Retry
        </button>
      </div>
    );
  }

  const data = overview.data;
  // const prog = progression.data;

  return (
    <div className="card-body">
      {/* Stats */}
      <div className="kpi-grid kpi-grid--4" style={{ marginBottom: 0 }}>
        <div className="kpi-card">
          <div className="kpi-label">Current Year</div>
          <div className="kpi-value">{data?.currentYear?.name ?? "—"}</div>
          {data?.currentYear && (
            <div className="kpi-sub">{data.currentYear.status}</div>
          )}
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Active Session</div>
          <div className="kpi-value">{data?.currentSession?.name ?? "—"}</div>
          {data?.currentSession && (
            <div className="kpi-sub">{data.currentSession.status}</div>
          )}
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Academic Years</div>
          <div className="kpi-value">
            {data?.statistics?.academicYears ?? 0}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Active Batches</div>
          <div className="kpi-value">
            {data?.statistics?.activeBatches ?? 0}
          </div>
        </div>
      </div>

      {/* Progression status */}
      {/* 
      <div
        style={{
          padding: 16,
          borderRadius: 8,
          border: "1px solid var(--line)",
          background: "var(--surface-2, #f8f9fa)",
        }}
      >
        <h3 style={{ margin: "0 0 8px", fontSize: 15 }}>Progression Status</h3>

        {!prog?.canStart && (
          <p style={{ margin: 0, color: "var(--ink-faint)" }}>
            {prog?.reason ?? "No active session available for progression."}
          </p>
        )}

        {prog?.canStart && !prog.existingProgression && (
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <p style={{ margin: 0 }}>
              Active session <strong>{prog.activeSession?.name}</strong> is
              ready for progression.
            </p>
            <button
              type="button"
              className="btn"
              onClick={() => navigate(`${adminPaths.academics}/progression`)}
            >
              Start Progression
            </button>
          </div>
        )}

        {prog?.existingProgression && (
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <p style={{ margin: 0 }}>
              Progression in progress — status:{" "}
              <strong>{prog.existingProgression.status}</strong>
              {prog.existingProgression.currentStep && (
                <> (step: {prog.existingProgression.currentStep})</>
              )}
            </p>
            <button
              type="button"
              className="btn"
              onClick={() => navigate(`${adminPaths.academics}/progression`)}
            >
              Continue Progression
            </button>
          </div>
        )}
      </div> */}
    </div>
  );
}
