import type { CSSProperties } from "react";
import "./loading.css";

interface SkeletonProps {
  width?: CSSProperties["width"];
  height?: CSSProperties["height"];
  shape?: "rect" | "circle" | "pill";
  inline?: boolean;
  className?: string;
  style?: CSSProperties;
}

function Skeleton({ width = "100%", height = 12, shape = "rect", inline = false, className, style }: SkeletonProps) {
  return (
    <span
      className={`ld-skel${shape === "circle" ? " ld-skel--circle" : ""}${shape === "pill" ? " ld-skel--pill" : ""}${className ? ` ${className}` : ""}`}
      style={{ width, height, display: inline ? "inline-block" : "block", ...style }}
      aria-hidden="true"
    />
  );
}

export default Skeleton;
