import type { ReactNode } from "react";
import { BackButton } from "./BackButton";

export function PageHeader({
  onBack,
  backLabel,
  title,
  subtitle,
  badge,
  actions,
}: {
  onBack: () => void;
  backLabel?: string;
  title: ReactNode;
  subtitle?: ReactNode;
  badge?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="page-header">
      <div className="page-header__row">
        <BackButton label={backLabel} onClick={onBack} />
        {actions && <div className="inline-actions">{actions}</div>}
      </div>
      <div>
        <div className="page-header__title">
          <h1>{title}</h1>
          {badge}
        </div>
        {subtitle && <div className="page-header__subtitle">{subtitle}</div>}
      </div>
    </div>
  );
}
