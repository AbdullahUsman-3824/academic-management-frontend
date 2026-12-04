import type { SxProps, Theme } from "@mui/material";
import type { CourseEnrollmentType } from "../../../../../api/courseEnrollments";

export const dialogPaperSx: SxProps<Theme> = {
  border: "1px solid var(--line)",
  borderRadius: 2,
  boxShadow: "0 18px 56px rgba(20, 42, 30, 0.2)",
  backgroundColor: "var(--card)",
  backgroundImage: "none",
  color: "var(--ink)",
  fontFamily: "inherit",
};

export const dialogBackdropSx: SxProps<Theme> = {
  backgroundColor: "rgba(18, 33, 26, 0.45)",
};

export const dialogTitleSx: SxProps<Theme> = {
  color: "var(--green-900)",
  fontSize: 18,
  fontWeight: 700,
  borderBottom: "1px solid var(--line)",
};

export function getApiError(error: unknown, fallback: string): string {
  const e = error as {
    response?: { data?: { message?: string | string[] } };
    message?: string;
  };
  const message = e?.response?.data?.message;
  if (Array.isArray(message)) return message.join(", ");
  return message ?? e?.message ?? fallback;
}

export const isActiveStatus = (status?: string | null) =>
  String(status ?? "").toUpperCase() === "ACTIVE";

export const formatDate = (iso?: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "—";

const TYPE_CLASS: Record<CourseEnrollmentType, string> = {
  regular: "active", // green
  extra: "enrolled", // blue
  reappear: "pending", // gold
};

const TYPE_LABEL: Record<CourseEnrollmentType, string> = {
  regular: "Regular",
  extra: "Extra",
  reappear: "Reappear",
};

export function TypeBadge({ type }: { type: CourseEnrollmentType }) {
  return <span className={`status ${TYPE_CLASS[type]}`}>{TYPE_LABEL[type]}</span>;
}

export const selectStyle: React.CSSProperties = {
  padding: "6px 10px",
  borderRadius: 5,
  border: "1px solid var(--line)",
  fontSize: 13,
  background: "var(--card)",
  color: "var(--ink)",
};