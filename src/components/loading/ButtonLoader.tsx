import "./loading.css";

interface ButtonLoaderProps {
  /** Accessible name announced while the action runs. */
  label?: string;
  /** Optional visible text next to the spinner. */
  children?: string;
}

function ButtonLoader({ label = "Loading", children }: ButtonLoaderProps) {
  return (
    <span
      role="status"
      aria-label={label}
      style={{ display: "inline-flex", alignItems: "center", gap: 8, lineHeight: 1 }}
    >
      <span className="ld-btn-spinner" aria-hidden="true" />
      {children ? <span>{children}</span> : <span className="ld-sr">{label}</span>}
    </span>
  );
}

export default ButtonLoader;
