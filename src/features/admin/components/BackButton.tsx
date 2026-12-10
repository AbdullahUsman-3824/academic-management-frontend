import ArrowBackRounded from "@mui/icons-material/ArrowBackRounded";

export function BackButton({
  label = "Back",
  onClick,
}: {
  label?: string;
  onClick: () => void;
}) {
  return (
    <button type="button" className="btn secondary" onClick={onClick}>
      <ArrowBackRounded sx={{ fontSize: 18 }} />
      {label}
    </button>
  );
}
