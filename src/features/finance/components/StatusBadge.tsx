export type BadgeTone = "ok" | "warn" | "bad" | "neutral" | "info";

/** Maps a tone onto the shared `.status` badge colours in admin-portal.css. */
const TONE_CLASS: Record<BadgeTone, string> = {
  ok: "paid",
  warn: "pending",
  bad: "overdue",
  neutral: "closed",
  info: "current",
};

export default function StatusBadge({
  label,
  tone = "neutral",
}: {
  label: string;
  tone?: BadgeTone;
}) {
  return <span className={`status ${TONE_CLASS[tone]}`}>{label}</span>;
}