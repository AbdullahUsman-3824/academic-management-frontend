import Skeleton from "./Skeleton";
import "./loading.css";

interface TableSkeletonProps {
  headers?: string[];
  columns?: number;
  rows?: number;
  rightAligned?: number[];
  label?: string;
}

const CELL_WIDTHS = ["72%", "55%", "40%", "64%", "48%", "58%", "66%", "44%", "60%", "52%"];

function TableSkeleton({ headers, columns, rows = 5, rightAligned = [], label = "Loading" }: TableSkeletonProps) {
  const columnCount = (headers && headers.length) || columns || 5;
  const headerCells = Array.from({ length: columnCount });
  const right = new Set(rightAligned);

  return (
    <div className="ld-table" role="status" aria-busy="true" aria-label={label}>
      <span className="ld-sr">{label}</span>
      <table>
        <thead>
          <tr>
            {headerCells.map((_, colIdx) =>
              headers ? (
                <th key={`h-${colIdx}`}>{headers[colIdx]}</th>
              ) : (
                <th key={`h-${colIdx}`}>
                  <Skeleton width="60%" height={10} />
                </th>
              ),
            )}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }).map((_, rowIdx) => (
            <tr key={`r-${rowIdx}`}>
              {headerCells.map((_, colIdx) => (
                <td key={`c-${rowIdx}-${colIdx}`} style={right.has(colIdx) ? { textAlign: "right" } : undefined}>
                  <Skeleton
                    height={11}
                    width={CELL_WIDTHS[(rowIdx * columnCount + colIdx) % CELL_WIDTHS.length]}
                    style={right.has(colIdx) ? { marginLeft: "auto" } : undefined}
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

export default TableSkeleton;
