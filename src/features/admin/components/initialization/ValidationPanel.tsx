import type { InitializationStatus } from "../../types/initialization.types";
import { ButtonLoader } from "../../../../components/loading";

export function ValidationPanel({
  status,
  onValidate,
  validating,
  error,
}: {
  status: InitializationStatus;
  onValidate: () => void;
  validating: boolean;
  error: string | null;
}) {
  const validation = status.validation;
  const running = status.run?.status === "RUNNING";

  return (
    <div className="init-validation">
      <div className="init-validation__actions">
        <div>
          <h2>Review &amp; validation</h2>
          <p className="init-card__meta">
            Cross-checks references, duplicates, dates and account configuration. Nothing is
            written to the system during validation.
          </p>
        </div>
        <button type="button" className="btn" onClick={onValidate} disabled={validating || running}>
          {validating ? <ButtonLoader label="Validating">Validating</ButtonLoader> : "Run validation"}
        </button>
      </div>

      {error && <div className="notice error">{error}</div>}

      {!validation ? (
        <div className="notice info">
          Validation has not run yet. Upload the required datasets, then run validation.
        </div>
      ) : (
        <>
          <div className="init-totals">
            <div className="init-total">
              <span>Total rows</span>
              <b>{validation.totals.total}</b>
            </div>
            <div className="init-total">
              <span>Valid</span>
              <b>{validation.totals.valid}</b>
            </div>
            <div className="init-total">
              <span>Invalid</span>
              <b className={validation.totals.invalid > 0 ? "is-bad" : ""}>
                {validation.totals.invalid}
              </b>
            </div>
            <div className="init-total">
              <span>Warnings</span>
              <b className={validation.totals.warnings > 0 ? "is-warn" : ""}>
                {validation.totals.warnings}
              </b>
            </div>
          </div>

          <div className={`notice ${validation.canCommit ? "success" : "error"}`}>
            {validation.canCommit
              ? "All checks passed. The data is ready for final initialization."
              : "Validation found blocking issues. Fix the rows below and validate again."}
          </div>

          {validation.blockingReasons.length > 0 && (
            <div className="init-blockers">
              <h3>Blocking issues</h3>
              <ul>
                {validation.blockingReasons.map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
              </ul>
            </div>
          )}

          {validation.notices.length > 0 && (
            <div className="init-notices">
              {validation.notices.map((notice) => (
                <div className="notice warning" key={notice}>
                  {notice}
                </div>
              ))}
            </div>
          )}

          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Dataset</th>
                  <th>Rows</th>
                  <th>Valid</th>
                  <th>Invalid</th>
                  <th>Warnings</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {(() => {
                  const academic = validation.academic;
                  const issues = academic.entries
                    .map((entry) => ({
                      entry,
                      count:
                        entry.errors.length +
                        entry.warnings.length +
                        entry.sessions.reduce(
                          (total, session) =>
                            total + session.errors.length + session.warnings.length,
                          0,
                        ),
                    }))
                    .filter((item) => item.count > 0);
                  return (
                    <tr>
                      <td className="subj-title">{academic.label}</td>
                      <td>{academic.total}</td>
                      <td>{academic.valid}</td>
                      <td className={academic.invalid > 0 ? "init-bad" : ""}>
                        {academic.invalid}
                      </td>
                      <td className={academic.warningMessages > 0 ? "init-warn" : ""}>
                        {academic.warningMessages}
                      </td>
                      <td>
                        {academic.total === 0 ? (
                          <span className="init-row-error">Add at least one academic year.</span>
                        ) : issues.length > 0 ? (
                          <details className="init-details">
                            <summary>
                              {issues.length} year issue{issues.length === 1 ? "" : "s"}
                            </summary>
                            {issues.slice(0, 10).map(({ entry }) => (
                              <div className="init-issue-row" key={entry.id}>
                                <b>{entry.name}</b>
                                {entry.errors.map((message) => (
                                  <div className="init-row-error" key={message}>
                                    {message}
                                  </div>
                                ))}
                                {entry.warnings.map((message) => (
                                  <div className="init-row-warning" key={message}>
                                    {message}
                                  </div>
                                ))}
                                {entry.sessions
                                  .filter(
                                    (session) =>
                                      session.errors.length > 0 ||
                                      session.warnings.length > 0,
                                  )
                                  .map((session) => (
                                    <div key={session.id}>
                                      <span className="init-session-name">{session.name}</span>
                                      {session.errors.map((message) => (
                                        <div className="init-row-error" key={message}>
                                          {message}
                                        </div>
                                      ))}
                                      {session.warnings.map((message) => (
                                        <div className="init-row-warning" key={message}>
                                          {message}
                                        </div>
                                      ))}
                                    </div>
                                  ))}
                              </div>
                            ))}
                          </details>
                        ) : (
                          <span className="init-ok">No issues</span>
                        )}
                      </td>
                    </tr>
                  );
                })()}
                {Object.values(validation.entities).map((entity) => {
                  const problems = entity.rows.filter(
                    (row) => row.errors.length > 0 || row.warnings.length > 0,
                  );
                  return (
                    <tr key={entity.entity}>
                      <td className="subj-title">{entity.label}</td>
                      <td>{entity.total}</td>
                      <td>{entity.valid}</td>
                      <td className={entity.invalid > 0 ? "init-bad" : ""}>{entity.invalid}</td>
                      <td className={entity.warningMessages > 0 ? "init-warn" : ""}>
                        {entity.warningMessages}
                      </td>
                      <td>
                        {entity.datasetErrors.length > 0 && (
                          <div className="init-issues">
                            {entity.datasetErrors.map((message) => (
                              <div className="init-row-error" key={message}>
                                {message}
                              </div>
                            ))}
                          </div>
                        )}
                        {entity.datasetWarnings.map((message) => (
                          <div className="init-row-warning" key={message}>
                            {message}
                          </div>
                        ))}
                        {problems.length > 0 ? (
                          <details className="init-details">
                            <summary>
                              {problems.length} row issue{problems.length === 1 ? "" : "s"}
                            </summary>
                            {problems.slice(0, 10).map((row) => (
                              <div className="init-issue-row" key={row.id}>
                                <b>{row.label}</b>
                                {row.errors.map((message) => (
                                  <div className="init-row-error" key={message}>
                                    {message}
                                  </div>
                                ))}
                                {row.warnings.map((message) => (
                                  <div className="init-row-warning" key={message}>
                                    {message}
                                  </div>
                                ))}
                              </div>
                            ))}
                          </details>
                        ) : entity.datasetErrors.length === 0 ? (
                          <span className="init-ok">No issues</span>
                        ) : null}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
