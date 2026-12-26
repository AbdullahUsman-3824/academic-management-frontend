import { useRef, useState, type ChangeEvent } from "react";
import { extractErrorMessage } from "../features/admin/helpers/student.helpers";
import { jsonToXlsxFile, xlsxToJson } from "./excelJson";

/**
 * JSON alternative to an Excel template/upload pair, for development only.
 * Always render behind `import.meta.env.DEV &&` so production builds drop it.
 */
export function DevJsonTools({
  fetchTemplate,
  templateName,
  onFile,
  disabled = false,
  uploadDisabled = false,
}: {
  fetchTemplate: () => Promise<Blob>;
  /** Download name without extension. */
  templateName: string;
  /** Receives the JSON converted to the .xlsx file the API expects. */
  onFile: (file: File) => void;
  disabled?: boolean;
  uploadDisabled?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (task: () => Promise<void>, fallback: string) => {
    setBusy(true);
    setError(null);
    try {
      await task();
    } catch (err) {
      const isApiError = typeof err === "object" && err !== null && "response" in err;
      setError(
        err instanceof Error && !isApiError
          ? err.message
          : String(extractErrorMessage(err, fallback)),
      );
    } finally {
      setBusy(false);
    }
  };

  const handleDownload = () =>
    run(async () => {
      const template = await fetchTemplate();
      const json = await xlsxToJson(await template.arrayBuffer());
      const url = URL.createObjectURL(
        new Blob([json], { type: "application/json" }),
      );
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${templateName}.json`;
      anchor.click();
      URL.revokeObjectURL(url);
    }, "Failed to download the JSON template.");

  const handleFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    void run(
      async () => onFile(await jsonToXlsxFile(await file.text(), file.name)),
      "Failed to read the JSON file.",
    );
  };

  return (
    <>
      <button
        type="button"
        className="btn secondary small"
        onClick={() => void handleDownload()}
        disabled={disabled || busy}
      >
        JSON template (dev)
      </button>
      <button
        type="button"
        className="btn secondary small"
        onClick={() => input.current?.click()}
        disabled={disabled || uploadDisabled || busy}
      >
        Upload JSON (dev)
      </button>
      <input
        ref={input}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={handleFile}
      />
      {error && (
        <span className="meta" role="alert" style={{ color: "var(--red)" }}>
          {error}
        </span>
      )}
    </>
  );
}
