import type { CSSProperties, ReactNode } from "react";
import "./loading.css";

interface LoadingOverlayProps {
  show: boolean;
  label?: string;
  children?: ReactNode;
  className?: string;
}

function LoadingOverlay({ show, label = "Updating…", children, className }: LoadingOverlayProps) {
  return (
    <div className={`ld-overlay-host${className ? ` ${className}` : ""}`} aria-busy={show || undefined}>
      {children}
      {show ? (
        <div className="ld-overlay" role="status" aria-label={label}>
          <span className="ld-spinner" style={{ "--ld-size": "22px" } as CSSProperties} aria-hidden="true" />
          <span>{label}</span>
        </div>
      ) : null}
    </div>
  );
}

export default LoadingOverlay;
