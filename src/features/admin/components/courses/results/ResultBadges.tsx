import type { ResultValue } from "../../../types/result.types";

/** PASS / FAIL / Pending (null) — a single result value. */
export function ResultBadge({ result }: { result: ResultValue | null }) {
  if (result === null) return <span className="status pending">Pending</span>;
  return (
    <span className={`status ${result === "PASS" ? "ok" : "inactive"}`}>
      {result}
    </span>
  );
}