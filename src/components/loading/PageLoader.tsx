import type { ReactNode } from "react";
import Spinner from "./Spinner";
import "./loading.css";

interface PageLoaderProps {
  label?: string;
  fullscreen?: boolean;
  logo?: string;
  logoAlt?: string;
  logoClassName?: string;
  children?: ReactNode;
}

function PageLoader({ label = "Loading…", fullscreen = false, logo, logoAlt = "", logoClassName, children }: PageLoaderProps) {
  return (
    <div className={`ld-page${fullscreen ? " ld-page--fullscreen" : ""}`} role="status" aria-live="polite" aria-busy="true">
      {logo ? <img className={`ld-page__logo${logoClassName ? ` ${logoClassName}` : ""}`} src={logo} alt={logoAlt} decoding="async" /> : null}
      {children ?? <Spinner size={fullscreen ? 40 : 32} muted />}
      <span className="ld-page__label">{label}</span>
    </div>
  );
}

export default PageLoader;
