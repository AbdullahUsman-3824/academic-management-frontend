import Skeleton from "./Skeleton";
import "./loading.css";

interface ProfileSkeletonProps {
  fields?: number;
  label?: string;
  /** Fill the left column with a cards look instead of a single card. */
  columns?: 1 | 2;
}

function ProfileSkeleton({ fields = 6, label = "Loading", columns = 2 }: ProfileSkeletonProps) {
  return (
    <div className="ld-profile" role="status" aria-busy="true" aria-label={label}>
      <span className="ld-sr">{label}</span>
      <div className="ld-profile-card" style={columns === 1 ? { gridColumn: "1 / -1" } : undefined}>
        <div className="ld-profile-head">
          <Skeleton shape="circle" width={48} height={48} />
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 8 }}>
            <Skeleton width="42%" height={14} />
            <Skeleton width="28%" height={10} />
          </div>
        </div>
        <div className="ld-profile-fields">
          {Array.from({ length: fields }).map((_, idx) => (
            <div key={idx} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <Skeleton width="38%" height={9} />
              <Skeleton width="70%" height={12} />
            </div>
          ))}
        </div>
      </div>
      {columns === 2 ? (
        <div className="ld-profile-card">
          <Skeleton width="36%" height={12} style={{ marginBottom: 16 }} />
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <Skeleton width="82%" height={11} />
            <Skeleton width="64%" height={11} />
            <Skeleton width="74%" height={11} />
            <Skeleton width="58%" height={11} />
            <Skeleton width="70%" height={11} />
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default ProfileSkeleton;
