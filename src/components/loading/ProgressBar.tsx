import "./loading.css";

interface ProgressBarProps {
  /** 0–100 when the total is known; omit for indeterminate work. */
  value?: number;
  label?: string;
  showValue?: boolean;
}

function ProgressBar({ value, label, showValue = false }: ProgressBarProps) {
  const indeterminate = typeof value !== "number";
  const clamped = indeterminate ? undefined : Math.min(100, Math.max(0, Math.round(value)));

  return (
    <div
      role="progressbar"
      aria-label={label ?? "Progress"}
      aria-busy={indeterminate || undefined}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={clamped}
      className={`ld-progress${indeterminate ? " ld-progress--indeterminate" : ""}`}
    >
      <div className="ld-progress__fill" style={clamped === undefined ? undefined : { width: `${clamped}%` }} />
      <span className="ld-sr">
        {label ?? "Progress"}
        {clamped !== undefined ? `: ${clamped}%` : ""}
      </span>
      {showValue && clamped !== undefined ? <span className="ld-page__label">{clamped}%</span> : null}
    </div>
  );
}

export default ProgressBar;
