import { useEffect } from "react";
import CloseRounded from "@mui/icons-material/CloseRounded";

export type NoticeState = { type: "success" | "error"; message: string };

/** Inline success/error banner that auto-dismisses after a few seconds. */
export default function ResultNotice({
  notice,
  onDismiss,
}: {
  notice: NoticeState | null;
  onDismiss: () => void;
}) {
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(onDismiss, notice.type === "success" ? 4000 : 8000);
    return () => clearTimeout(timer);
  }, [notice, onDismiss]);

  if (!notice) return null;
  return (
    <div
      className={`result-notice result-notice--${notice.type}`}
      role={notice.type === "error" ? "alert" : "status"}
    >
      <span>{notice.message}</span>
      <button
        type="button"
        className="result-notice__close"
        aria-label="Dismiss"
        onClick={onDismiss}
      >
        <CloseRounded sx={{ fontSize: 16 }} />
      </button>
    </div>
  );
}