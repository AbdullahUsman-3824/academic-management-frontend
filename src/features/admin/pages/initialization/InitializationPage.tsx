import { useMemo, useState } from "react";
import type {
  InitializationEntityKey,
  InitializationStatus,
  WizardStepKey,
} from "../../types/initialization.types";
import { extractErrorMessage } from "../../helpers/student.helpers";
import {
  useCommitInitialization,
  useInitializationSchema,
  useInitializationStatus,
  useStartInitialization,
  useValidateInitialization,
} from "../../hooks/useInitializationQueries";
import { initializationApi } from "../../api/initialization.api";
import { downloadCredentials } from "../../components/users/NewCredentials";
import { DatasetCard } from "../../components/initialization/DatasetCard";
import { AcademicStructureCard } from "../../components/initialization/AcademicStructureCard";
import { ValidationPanel } from "../../components/initialization/ValidationPanel";
import ConfirmationDialog from "../../../../components/modals/ConfirmationDialog";
import {
  ButtonLoader,
  Skeleton,
  TableSkeleton,
} from "../../../../components/loading";

const WIZARD_STEPS: Array<{ key: WizardStepKey; label: string }> = [
  { key: "academic", label: "Academic Structure" },
  { key: "people", label: "Faculty & Students" },
  { key: "courses", label: "Courses (Optional)" },
  { key: "review", label: "Review & Validation" },
  { key: "final", label: "Initialize" },
];

const STEP_ENTITIES: Record<
  Exclude<WizardStepKey, "review" | "final">,
  InitializationEntityKey[]
> = {
  academic: [],
  people: ["faculty", "students"],
  courses: ["courses"],
};

const errorText = (error: unknown, fallback: string) => {
  const message = extractErrorMessage(error, fallback);
  return Array.isArray(message) ? message.join(" ") : message;
};

const progressWidth = (processed: number, total: number) =>
  total > 0 ? `${Math.min(100, Math.round((processed / total) * 100))}%` : "0%";

function InitializationHeader({ subtitle }: { subtitle: string }) {
  return (
    <div className="topbar">
      <div>
        <h1>Data Initialization</h1>
        <div className="today">{subtitle}</div>
      </div>
    </div>
  );
}

/** Mirrors the wizard layout (step bar + dataset card) while status loads. */
function InitializationSkeleton() {
  return (
    <div aria-busy="true">
      <div className="init-steps" aria-hidden="true">
        {[170, 160, 170, 165].map((width, index) => (
          <Skeleton key={index} shape="pill" width={width} height={34} />
        ))}
      </div>
      <div className="card">
        <div className="card-body" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <Skeleton width="32%" height={16} />
          <Skeleton width="68%" height={10} />
          <TableSkeleton label="Loading initialization status" columns={5} rows={3} />
        </div>
      </div>
    </div>
  );
}

function ProgressList({ status }: { status: InitializationStatus }) {
  const schema = useInitializationSchema();
  const progress = status.run?.progress ?? {};
  const academic = progress.academic;
  return (
    <div className="init-progress-list">
      {academic && academic.total > 0 && (
        <div className="init-progress-row">
          <div className="init-progress-row__head">
            <span>Academic Structure</span>
            <span>
              {academic.processed} / {academic.total}
            </span>
          </div>
          <div className="init-progress">
            <span style={{ width: progressWidth(academic.processed, academic.total) }} />
          </div>
        </div>
      )}
      {schema.data?.entities.map((entity) => {
        const entry = progress[entity.key];
        if (!entry || entry.total === 0) return null;
        return (
          <div className="init-progress-row" key={entity.key}>
            <div className="init-progress-row__head">
              <span>{entity.label}</span>
              <span>
                {entry.processed} / {entry.total}
              </span>
            </div>
            <div className="init-progress">
              <span style={{ width: progressWidth(entry.processed, entry.total) }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function ImportReportView({ status }: { status: InitializationStatus }) {
  const report = status.importResult;
  if (!report) return null;
  const rows = [report.academic, ...Object.values(report.entities)];
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>Dataset</th>
            <th>Rows</th>
            <th>Created</th>
            <th>Skipped (already existed)</th>
            <th>Failed</th>
          </tr>
        </thead>
        <tbody>
          {rows
            .filter((entity) => entity.total > 0)
            .map((entity) => (
              <tr key={entity.entity}>
                <td className="subj-title">{entity.label}</td>
                <td>{entity.total}</td>
                <td>{entity.created}</td>
                <td>{entity.skipped}</td>
                <td className={entity.failed > 0 ? "init-bad" : ""}>{entity.failed}</td>
              </tr>
            ))}
        </tbody>
      </table>
      {rows.some((entity) => entity.errors.length > 0) && (
        <div className="init-report-errors">
          {rows
            .filter((entity) => entity.errors.length > 0)
            .map((entity) => (
              <div key={entity.entity} className="init-issue-row">
                <b>{entity.label}</b>
                {entity.errors.map((error) => (
                  <div className="init-row-error" key={`${error.label}-${error.message}`}>
                    {error.label}: {error.message}
                  </div>
                ))}
              </div>
            ))}
        </div>
      )}
    </div>
  );
}

function DownloadPasswords() {
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const download = async () => {
    setLoading(true);
    setMessage("");
    try {
      const credentials = await initializationApi.credentials();
      if (credentials.length > 0) {
        downloadCredentials("imported-faculty-passwords.csv", credentials);
      } else {
        setMessage(
          "The passwords are no longer available. Reset an account's password from its profile.",
        );
      }
    } catch (error) {
      setMessage(errorText(error, "Could not load the passwords."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="init-actions">
      <button type="button" className="btn secondary" onClick={() => void download()} disabled={loading}>
        {loading ? (
          <ButtonLoader label="Loading passwords">Loading…</ButtonLoader>
        ) : (
          "Download faculty passwords"
        )}
      </button>
      <span className="meta" role="status">
        {message || "Available for one day after the import, until the server restarts."}
      </span>
    </div>
  );
}

export default function InitializationPage() {
  const statusQuery = useInitializationStatus();
  const schemaQuery = useInitializationSchema();
  const start = useStartInitialization();
  const validate = useValidateInitialization();
  const commit = useCommitInitialization();

  const [step, setStep] = useState<WizardStepKey>("academic");
  const [commitOpen, setCommitOpen] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const status = statusQuery.data;
  const schema = schemaQuery.data;
  const entityByKey = useMemo(
    () => new Map((schema?.entities ?? []).map((entity) => [entity.key, entity])),
    [schema],
  );

  if (statusQuery.isLoading || schemaQuery.isLoading) {
    return (
      <>
        <InitializationHeader subtitle="Checking the institution's setup status." />
        <InitializationSkeleton />
      </>
    );
  }
  if (!status || !schema) {
    const refetching = statusQuery.isFetching || schemaQuery.isFetching;
    return (
      <>
        <InitializationHeader subtitle="Institutional data setup." />
        <div className="notice error" role="alert">
          {errorText(statusQuery.error ?? schemaQuery.error, "Failed to load initialization data.")}
        </div>
        <button
          type="button"
          className="btn secondary"
          disabled={refetching}
          onClick={() => {
            void statusQuery.refetch();
            void schemaQuery.refetch();
          }}
        >
          {refetching ? <ButtonLoader label="Retrying">Retrying…</ButtonLoader> : "Retry"}
        </button>
      </>
    );
  }

  const run = status.run;
  const running = run?.status === "RUNNING";
  const locked = running || status.completed;

  const rowCountOf = (entity: InitializationEntityKey) =>
    status.steps
      .flatMap((item) => item.entities)
      .find((item) => item.entity === entity)?.rows ?? 0;

  const startFlow = () => {
    setFeedback(null);
    start.mutate(undefined, {
      onSuccess: () => setStep("academic"),
      onError: (error) =>
        setFeedback({
          type: "error",
          message: errorText(error, "Failed to start initialization."),
        }),
    });
  };

  const runValidation = () => {
    setFeedback(null);
    validate.mutate(undefined, {
      onError: (error) =>
        setFeedback({
          type: "error",
          message: errorText(error, "Validation failed to run."),
        }),
    });
  };

  const runCommit = () => {
    setFeedback(null);
    commit.mutate(undefined, {
      onSuccess: () => {
        setCommitOpen(false);
        setStep("final");
      },
      onError: (error) =>
        setFeedback({
          type: "error",
          message: errorText(error, "Initialization could not start."),
        }),
    });
  };

  if (status.completed) {
    return (
      <>
        <div className="topbar">
          <div>
            <h1>Data Initialization</h1>
            <div className="today">Institutional data setup has been completed.</div>
          </div>
          <span className="status ok">Completed</span>
        </div>

        <div className="card">
          <div className="card-head">
            <h2>Initialization report</h2>
            <span className="meta">
              Completed{" "}
              {run?.completedAt
                ? new Date(run.completedAt).toLocaleString()
                : ""}
            </span>
          </div>
          <div className="card-body">
            <div className="notice success">
              Initialization is complete and locked. Further academic changes now use the
              normal workflows (Academic, Students, Faculty and Courses).
            </div>
            <ImportReportView status={status} />
            <DownloadPasswords />
          </div>
        </div>
      </>
    );
  }

  if (!run) {
    const hasExisting = Object.values(status.existingData).some((count) => count > 0);
    return (
      <>
        <div className="topbar">
          <div>
            <h1>Data Initialization</h1>
            <div className="today">
              Import the institution's academic structure, faculty, students and courses in
              one guided process.
            </div>
          </div>
        </div>

        {feedback && <div className={`notice ${feedback.type}`}>{feedback.message}</div>}

        <div className="card">
          <div className="card-head">
            <h2>Before you begin</h2>
            <span className="status pending">One-time setup</span>
          </div>
          <div className="card-body">
            <p className="init-intro">
              The wizard walks through five steps: academic years with their sessions and
              batches; faculty and students; an optional course catalog; review and
              validation; and the final initialization. The academic structure is entered
              directly in the wizard. Faculty, students and courses are uploaded with Excel
              templates, reviewed with row-level errors, and can be re-uploaded at any time
              before initialization.
            </p>
            <ul className="init-intro-list">
              <li>Student registration numbers become their login usernames.</li>
              <li>
                The student template has one sheet per batch. Students are enrolled in the
                current session, and sections are created and filled automatically.
              </li>
              <li>
                Students start with the default student password from System Settings. Each
                faculty account gets its own temporary password; download that list within a day
                of the import. Both must be changed at the first sign-in.
              </li>
              <li>
                No assessments, marks, results, fees or other operational history are
                created.
              </li>
              <li>
                Nothing is written until the final initialization step, and it cannot be run
                again once completed.
              </li>
            </ul>
            {hasExisting && (
              <div className="notice warning">
                The system already contains academic data. Matching records are detected and
                skipped during import; existing records are never overwritten.
              </div>
            )}
            <div className="init-start">
              <button
                type="button"
                className="btn btn--lg"
                onClick={startFlow}
                disabled={start.isPending || !status.canStart}
              >
                {start.isPending ? (
                  <ButtonLoader label="Starting">Starting</ButtonLoader>
                ) : (
                  "Start initialization"
                )}
              </button>
            </div>
          </div>
        </div>
      </>
    );
  }

  const stepIndex = WIZARD_STEPS.findIndex((item) => item.key === step);
  const canContinueToFinal =
    Boolean(status.validation?.canCommit) || running || run.status === "FAILED";

  const stepState = (key: WizardStepKey) => {
    if (key === "review") {
      return status.validation?.canCommit ? "done" : "";
    }
    if (key === "final") return "";
    const stepMeta = status.steps.find((item) => item.key === key);
    return stepMeta?.complete ? "done" : "";
  };

  return (
    <>
      <div className="topbar">
        <div>
          <h1>Data Initialization</h1>
          <div className="today">
            Staged data is saved automatically. Upload, review and correct each dataset at
            your own pace.
          </div>
        </div>
        <span className={`status ${running ? "pending" : run.status === "FAILED" ? "overdue" : "enrolled"}`}>
          {running ? "Running" : run.status === "FAILED" ? "Needs attention" : run.status === "READY" ? "Ready" : "In progress"}
        </span>
      </div>

      {feedback && <div className={`notice ${feedback.type}`}>{feedback.message}</div>}

      <div className="init-steps" role="tablist" aria-label="Initialization steps">
        {WIZARD_STEPS.map((item, index) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={step === item.key}
            className={`init-step${step === item.key ? " is-active" : ""}${stepState(item.key) === "done" ? " is-done" : ""}`}
            onClick={() => setStep(item.key)}
          >
            <span className="init-step__index">{stepState(item.key) === "done" ? "✓" : index + 1}</span>
            {item.label}
          </button>
        ))}
      </div>

      {step === "academic" && (
        <div className="init-grid init-grid--single">
          <AcademicStructureCard
            years={status.academic}
            schema={schema}
            disabled={locked}
          />
        </div>
      )}

      {step === "people" && (
        <div className="init-grid init-grid--single">
          {STEP_ENTITIES.people.map((entityKey) => {
            const entity = entityByKey.get(entityKey);
            if (!entity) return null;
            return (
              <DatasetCard
                key={entityKey}
                entity={entity}
                rowCount={rowCountOf(entityKey)}
                disabled={locked}
                blockedReason={
                  entityKey === "students" && status.academic.length === 0
                    ? "Add academic years first: the student template has one sheet per batch."
                    : null
                }
              />
            );
          })}
        </div>
      )}

      {step === "courses" && entityByKey.get("courses") && (
        <div className="init-grid init-grid--single">
          <DatasetCard
            entity={entityByKey.get("courses")!}
            rowCount={rowCountOf("courses")}
            disabled={locked}
          />
        </div>
      )}

      {step === "review" && (
        <div className="card">
          <div className="card-body">
            <ValidationPanel
              status={status}
              onValidate={runValidation}
              validating={validate.isPending}
              error={feedback?.type === "error" ? feedback.message : null}
            />
          </div>
        </div>
      )}

      {step === "final" && (
        <>
          <div className="card">
            <div className="card-head">
              <h2>Initialize</h2>
              <span className="meta">This can only happen once</span>
            </div>
            <div className="card-body">
              {run.status === "RUNNING" && (
                <>
                  <div className="notice info">
                    Initialization is running. Records are created in dependency order; you
                    can leave this page and return later.
                  </div>
                  <ProgressList status={status} />
                </>
              )}

              {run.status === "FAILED" && (
                <>
                  <div className="notice error">
                    {run.lastError ??
                      "The previous initialization attempt did not complete."}
                  </div>
                  <ImportReportView status={status} />
                  <DownloadPasswords />
                  <div className="init-actions">
                    <button type="button" className="btn" onClick={() => setCommitOpen(true)}>
                      Retry initialization
                    </button>
                  </div>
                </>
              )}

              {run.status !== "RUNNING" &&
                run.status !== "FAILED" &&
                (status.validation?.canCommit ? (
                  <>
                    <div className="notice success">
                      All {status.validation.totals.valid} valid records are ready.
                      Initialization creates user accounts, academic records and the catalog
                      in dependency order.
                    </div>
                    <div className="init-totals">
                      <div className="init-total">
                        <span>Academic years</span>
                        <b>{status.academic.length}</b>
                      </div>
                      <div className="init-total">
                        <span>Sessions</span>
                        <b>
                          {status.academic.reduce(
                            (total, year) => total + year.sessions.length,
                            0,
                          )}
                        </b>
                      </div>
                      <div className="init-total">
                        <span>Faculty</span>
                        <b>{rowCountOf("faculty")}</b>
                      </div>
                      <div className="init-total">
                        <span>Students</span>
                        <b>{rowCountOf("students")}</b>
                      </div>
                      <div className="init-total">
                        <span>Courses</span>
                        <b>{rowCountOf("courses")}</b>
                      </div>
                    </div>
                    <div className="init-actions">
                      <button
                        type="button"
                        className="btn btn--lg"
                        onClick={() => setCommitOpen(true)}
                        disabled={commit.isPending}
                      >
                        {commit.isPending ? (
                          <ButtonLoader label="Starting">Starting</ButtonLoader>
                        ) : (
                          "Initialize data"
                        )}
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="notice warning">
                      Validation must pass before initialization can start. Complete the
                      required datasets and run validation.
                    </div>
                    <div className="init-actions">
                      <button type="button" className="btn" onClick={() => setStep("review")}>
                        Go to review &amp; validation
                      </button>
                    </div>
                  </>
                ))}
            </div>
          </div>
        </>
      )}

      <div className="init-footer-actions">
        <button
          type="button"
          className="btn secondary"
          disabled={stepIndex === 0}
          onClick={() => stepIndex > 0 && setStep(WIZARD_STEPS[stepIndex - 1].key)}
        >
          Back
        </button>
        {stepIndex < WIZARD_STEPS.length - 1 && (
          <button
            type="button"
            className="btn secondary"
            onClick={() => setStep(WIZARD_STEPS[stepIndex + 1].key)}
            disabled={step === "review" && !canContinueToFinal}
            title={
              step === "review" && !canContinueToFinal
                ? "Run validation and fix any blocking issues first."
                : undefined
            }
          >
            {step === "courses" && rowCountOf("courses") === 0
              ? "Skip"
              : step === "review"
                ? "Continue to initialization"
                : "Next"}
          </button>
        )}
      </div>

      <ConfirmationDialog
        open={commitOpen}
        tone="primary"
        title="Initialize institutional data?"
        message="This creates user accounts, academic records and related data. It cannot be run again once completed. Make sure validation has passed and the data is final."
        confirmLabel="Initialize data"
        loading={commit.isPending}
        onCancel={() => setCommitOpen(false)}
        onConfirm={runCommit}
      />
    </>
  );
}
