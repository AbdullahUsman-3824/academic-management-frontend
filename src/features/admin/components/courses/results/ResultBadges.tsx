import type {
  ResultStatus,
  SemesterResultStatus,
} from "../../../types/result.types";

/** Active / Closed — session state of a semester. */
export function SemesterStateBadge({ status }: { status: SemesterResultStatus }) {
  return (
    <span className={`status ${status === "active" ? "active" : "closed"}`}>
      {status === "active" ? "Active" : "Closed"}
    </span>
  );
}

/** Completed / Pending — result submission state (course or semester). */
export function SubmissionBadge({
  done,
  doneLabel = "Completed",
  pendingLabel = "Pending",
}: {
  done: boolean;
  doneLabel?: string;
  pendingLabel?: string;
}) {
  return (
    <span className={`status ${done ? "ok" : "pending"}`}>
      <span aria-hidden="true">{done ? "✓ " : "○ "}</span>
      {done ? doneLabel : pendingLabel}
    </span>
  );
}

/** Pass / Fail / Not submitted — a single result value. */
export function ResultBadge({ result }: { result: ResultStatus | null }) {
  if (result === null) return <span className="status pending">Not submitted</span>;
  return (
    <span className={`status ${result === "pass" ? "ok" : "inactive"}`}>
      {result === "pass" ? "Pass" : "Fail"}
    </span>
  );
}