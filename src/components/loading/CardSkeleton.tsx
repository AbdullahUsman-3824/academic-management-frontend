import type { CSSProperties } from "react";
import Skeleton from "./Skeleton";
import "./loading.css";

interface CardSkeletonProps {
  count?: number;
  columns?: number | "auto";
  label?: string;
  className?: string;
}

function CardSkeleton({ count = 4, columns = "auto", label = "Loading", className }: CardSkeletonProps) {
  return (
    <div
      className={`ld-cards${columns === "auto" ? " ld-cards--auto" : ""}${className ? ` ${className}` : ""}`}
      style={columns === "auto" ? undefined : ({ "--ld-cols": columns } as CSSProperties)}
      role="status"
      aria-busy="true"
      aria-label={label}
    >
      <span className="ld-sr">{label}</span>
      {Array.from({ length: count }).map((_, idx) => (
        <div className="ld-card" key={idx}>
          <Skeleton width="45%" height={10} />
          <Skeleton width="65%" height={22} />
          <Skeleton width="55%" height={9} />
        </div>
      ))}
    </div>
  );
}

export default CardSkeleton;
