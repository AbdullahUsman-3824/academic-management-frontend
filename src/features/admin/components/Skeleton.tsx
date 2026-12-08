import type { CSSProperties } from "react";

interface SkeletonProps {
  width?: number | string;
  height?: number | string;
  style?: CSSProperties;
  className?: string;
}

/** Single shimmering placeholder block. */
export function Skeleton({ width = "100%", height = 12, style, className }: SkeletonProps) {
  return (
    <span
      className={`skeleton${className ? ` ${className}` : ""}`}
      style={{ width, height, ...style }}
      aria-hidden="true"
    />
  );
}

/** Cell widths cycle so the rows look like real data instead of a grid of bars. */
const WIDTHS = ["72%", "55%", "40%", "64%", "48%", "58%"];

interface TableSkeletonProps {
  /** Real column headers, so the layout does not jump when data arrives. */
  headers: string[];
  rows?: number;
  /** Right-align these column indexes (amount columns). */
  rightAligned?: number[];
  label?: string;
}

/** Table-shaped loading state: real header row + shimmering body rows. */
export function TableSkeleton({
  headers,
  rows = 5,
  rightAligned = [],
  label = "Loading…",
}: TableSkeletonProps) {
  return (
    <div className="table-scroll" role="status" aria-busy="true" aria-label={label}>
      <table>
        <thead>
          <tr>
            {headers.map((h, i) => (
              <th key={`${h}-${i}`} style={rightAligned.includes(i) ? { textAlign: "right" } : undefined}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }, (_, r) => (
            <tr key={r}>
              {headers.map((_, c) => (
                <td key={c}>
                  <Skeleton
                    width={WIDTHS[(r + c) % WIDTHS.length]}
                    height={c === 0 ? 14 : 12}
                    style={rightAligned.includes(c) ? { marginLeft: "auto", display: "block" } : undefined}
                  />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

interface KpiSkeletonProps {
  count?: number;
  /** Use the 4-column grid variant. */
  four?: boolean;
}

/** Placeholder for a row of KPI cards. */
export function KpiSkeleton({ count = 4, four = false }: KpiSkeletonProps) {
  return (
    <div className={`kpi-grid${four ? " kpi-grid--4" : ""}`} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <div className="kpi-card" key={i}>
          <Skeleton width="52%" height={10} />
          <Skeleton width="68%" height={22} style={{ marginTop: 10 }} />
          <Skeleton width="44%" height={9} style={{ marginTop: 10 }} />
        </div>
      ))}
    </div>
  );
}