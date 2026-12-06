export default function ResultErrorBlock({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="card-body" role="alert">
      <p style={{ color: "var(--red)", marginTop: 0 }}>{message}</p>
      {onRetry && (
        <button type="button" className="btn secondary" onClick={onRetry}>
          Retry
        </button>
      )}
    </div>
  );
}