import { useRef, useState } from "react";
import {
  useDownloadResultWorkbook,
  useImportResultWorkbook,
} from "../../../hooks/useResultQueries";
import { getResultErrorMessage } from "../../../helpers/result.helpers";
import { ButtonLoader } from "../../../../../components/loading";
import type { BulkImportSummary } from "../../../types/result.types";
import { resultsApi } from "../../../api/results.api";
import { DevJsonTools } from "../../../../../dev/DevJsonTools";

const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

const SUMMARY_FIELDS: ReadonlyArray<
  readonly [keyof Omit<BulkImportSummary, "errors">, string]
> = [
  ["totalRows", "Total rows processed"],
  ["resultsSubmitted", "Results submitted"],
  ["created", "Created (new drafts)"],
  ["updated", "Updated (existing drafts)"],
  ["skippedBlank", "Skipped (blank)"],
  ["skippedFinalized", "Skipped (finalized)"],
  ["rejected", "Rejected (invalid)"],
];

export default function BulkResultEntryPanel({
  academicSessionId,
  academicSessionName,
  onGoToPreview,
}: {
  academicSessionId: string;
  academicSessionName: string | null;
  onGoToPreview: () => void;
}) {
  const download = useDownloadResultWorkbook(academicSessionId || undefined);
  const upload = useImportResultWorkbook(academicSessionId || undefined);
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [summary, setSummary] = useState<BulkImportSummary | null>(null);
  const [requestError, setRequestError] = useState<string | null>(null);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0] ?? null;
    setFileError(null);
    setFile(null);
    if (!picked) return;
    if (!picked.name.toLowerCase().endsWith(".xlsx")) {
      setFileError("Only .xlsx files are accepted.");
      e.target.value = "";
      return;
    }
    if (picked.size > MAX_FILE_BYTES) {
      setFileError("File is too large. Maximum size is 5 MB.");
      e.target.value = "";
      return;
    }
    setFile(picked);
  };

  const handleDownload = () => {
    if (!academicSessionId) return;
    setRequestError(null);
    download.mutate(undefined, {
      onError: (err) =>
        setRequestError(getResultErrorMessage(err, "Failed to download the workbook.")),
    });
  };

  const handleUpload = (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || upload.isPending || !academicSessionId) return; // guards against double-submit
    setRequestError(null);
    setSummary(null);
    upload.mutate(file, {
      onSuccess: (data) => {
        setSummary(data);
        setFile(null);
        if (inputRef.current) inputRef.current.value = "";
      },
      onError: (err) =>
        setRequestError(getResultErrorMessage(err, "Failed to import the workbook.")),
    });
  };

  const hasImported = !!summary && summary.created + summary.updated > 0;

  return (
    <>
      <div className="card-head">
        <div>
          <h2>Bulk Result Entry</h2>
          <span className="meta">
            {academicSessionName
              ? `Session: ${academicSessionName}. `
              : "Select an academic session above. "}
            Download the workbook, fill in PASS / FAIL in the result column, then
            upload it back. One worksheet per batch; finalized cells are locked.
          </span>
        </div>
        <button
          type="button"
          className="btn secondary"
          onClick={handleDownload}
          disabled={download.isPending || !academicSessionId}
          aria-busy={download.isPending}
        >
          {download.isPending ? (
            <ButtonLoader label="Downloading template">Downloading…</ButtonLoader>
          ) : (
            "Download Excel"
          )}
        </button>
      </div>

      <div className="card-body">
        <form onSubmit={handleUpload}>
          <div className="toolbar-grid">
            <label className="field-label span-2">
              Upload completed workbook (.xlsx, max 5 MB)
              <input
                ref={inputRef}
                className="field-control"
                type="file"
                accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                onChange={handleFile}
                disabled={upload.isPending}
              />
            </label>
          </div>
          <div className="action-row" style={{ marginTop: 14 }}>
            <button
              type="submit"
              className="btn"
              disabled={!file || upload.isPending || !academicSessionId}
              aria-busy={upload.isPending}
            >
              {upload.isPending ? (
                <ButtonLoader label="Uploading results">Uploading…</ButtonLoader>
              ) : (
                "Upload Results"
              )}
            </button>
            {file && !upload.isPending && (
              <span className="meta">{file.name}</span>
            )}
            {import.meta.env.DEV && (
              <DevJsonTools
                fetchTemplate={() => resultsApi.downloadWorkbook(academicSessionId)}
                templateName="MLC_Bulk_Results"
                onFile={(converted) => {
                  if (inputRef.current) inputRef.current.value = "";
                  setFileError(null);
                  setFile(converted);
                }}
                disabled={!academicSessionId}
                uploadDisabled={upload.isPending}
              />
            )}
          </div>
        </form>

        {fileError && (
          <div className="notice error" role="alert" style={{ marginTop: 14 }}>
            {fileError}
          </div>
        )}
        {requestError && (
          <div className="notice error" role="alert" style={{ marginTop: 14 }}>
            {requestError}
          </div>
        )}

        {summary && (
          <div className="bulk-result" aria-live="polite">
            <h3 style={{ marginTop: 0 }}>Import Summary</h3>
            <div className="result-import-grid">
              {SUMMARY_FIELDS.map(([key, label]) => (
                <div
                  key={key}
                  className={`kpi-card${key === "rejected" && summary.rejected > 0 ? " kpi-card--warn" : ""}`}
                >
                  <div className="kpi-label">{label}</div>
                  <div className="kpi-value">{summary[key]}</div>
                </div>
              ))}
            </div>

            {summary.errors.length > 0 && (
              <>
                <h3 style={{ margin: "16px 0 8px" }}>
                  Rejected rows ({summary.errors.length})
                </h3>
                <div className="table-scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>Worksheet</th>
                        <th>Excel Row</th>
                        <th>Course Enrollment ID</th>
                        <th>Validation Errors</th>
                      </tr>
                    </thead>
                    <tbody>
                      {summary.errors.map((err, i) => (
                        <tr key={`${err.sheet}-${err.row}-${i}`}>
                          <td>{err.sheet}</td>
                          <td>{err.row}</td>
                          <td style={{ fontFamily: "monospace", fontSize: 12 }}>
                            {err.courseEnrollmentId}
                          </td>
                          <td style={{ color: "var(--red)" }}>
                            {err.errors.join(", ")}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {hasImported && (
              <div className="action-row" style={{ marginTop: 14 }}>
                <button type="button" className="btn" onClick={onGoToPreview}>
                  Review in Result Preview →
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}