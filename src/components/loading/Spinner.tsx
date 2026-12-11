import type { CSSProperties } from "react";
import "./loading.css";

interface SpinnerProps {
  size?: number;
  thickness?: number;
  label?: string;
  /** Render a visible caption under the spinner. */
  caption?: string;
  /** Wrap in a padded, centred block (for card bodies). */
  padded?: boolean;
  muted?: boolean;
  className?: string;
  style?: CSSProperties;
}

function Spinner({ size = 20, thickness, label, caption, padded = false, muted = false, className, style }: SpinnerProps) {
  const accessibleLabel = label ?? "Loading";

  const spinner = (
    <span
      className={`ld-spinner${muted ? " ld-spinner--muted" : ""}${className ? ` ${className}` : ""}`}
      style={{
        "--ld-size": `${size}px`,
        ...(thickness ? { "--ld-thickness": `${thickness}px` } : null),
        ...style,
      } as CSSProperties}
      aria-hidden="true"
    />
  );

  const block = (
    <span
      role="status"
      aria-label={accessibleLabel}
      style={{ display: "inline-flex", flexDirection: "column", alignItems: "center", gap: 8 }}
    >
      {spinner}
      {caption ? <span className="ld-page__label">{caption}</span> : null}
      {!caption ? <span className="ld-sr">{accessibleLabel}</span> : null}
    </span>
  );

  if (padded) {
    return <div className="card-body ld-page">{block}</div>;
  }
  return block;
}

export default Spinner;
