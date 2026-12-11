import { useRef, useState, type ChangeEvent } from "react";
import type { SchemaEntity } from "../../types/initialization.types";
import { extractErrorMessage } from "../../helpers/student.helpers";
import ConfirmationDialog from "../../../../components/modals/ConfirmationDialog";
import { ButtonLoader, TableSkeleton } from "../../../../components/loading";
import {
  useDeleteDataset,
  useDownloadInitializationTemplate,
  useEntityPreview,
  useUploadDataset,
} from "../../hooks/useInitializationQueries";
import { EntityPreviewTable } from "./EntityPreviewTable";

const errorText = (error: unknown, fallback: string) => {
  const message = extractErrorMessage(error, fallback);
  return Array.isArray(message) ? message.join(" ") : message;
};

export function DatasetCard({
  entity,
  rowCount,
  disabled,
  blockedReason,
}: {
  entity: SchemaEntity;
  rowCount: number;
  disabled: boolean;
  /** Set when the dataset cannot be filled yet (e.g. no batches staged). */
  blockedReason?: string | null;
}) {
  const [expanded, setExpanded] = useState(false);
  const [clearOpen, setClearOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement | null>(null);

  const previewQuery = useEntityPreview(entity.key, expanded);
  const preview = previewQuery.data;
  const upload = useUploadDataset();
  const removeDataset = useDeleteDataset();
  const template = useDownloadInitializationTemplate();

  const required = entity.fields.some((field) => field.required);
  const busy =
    upload.isPending ||
    removeDataset.isPending;
  const excelOnly = entity.key === "students";

  const pickFile = () => {
    setError(null);
    fileInput.current?.click();
  };

  const handleFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setError(null);
    upload.mutate(
      { entity: entity.key, file },
      {
        onSuccess: () => setExpanded(true),
        onError: (err) =>
          setError(errorText(err, `Failed to upload the ${entity.label} file.`)),
      },
    );
  };

  const handleClear = () => {
    removeDataset.mutate(entity.key, {
      onSuccess: () => {
        setClearOpen(false);
        setExpanded(false);
      },
      onError: (err) =>
        setError(errorText(err, `Failed to clear ${entity.label}.`)),
    });
  };

  const handleTemplate = () => {
    setError(null);
    template.mutate(entity.key, {
      onError: (err) =>
        setError(errorText(err, "Failed to download the template.")),
    });
  };

  return (
    <section className="init-card">
      <div className="init-card__head">
        <div>
          <div className="init-card__title">
            {entity.label}
            <span className={`init-required ${required ? "" : "is-optional"}`}>
              {required ? "Required" : "Optional"}
            </span>
          </div>
          <div className="init-card__meta">
            {rowCount} row{rowCount === 1 ? "" : "s"} staged
          </div>
        </div>
      </div>

      <p className="init-card__purpose">{entity.purpose}</p>

      {blockedReason && <div className="notice info">{blockedReason}</div>}
      {error && <div className="notice error">{error}</div>}

      <div className="init-card__actions">
        <button
          type="button"
          className="btn secondary small"
          onClick={handleTemplate}
          disabled={Boolean(blockedReason) || template.isPending}
        >
          {template.isPending ? (
            <ButtonLoader label="Downloading template">Downloading…</ButtonLoader>
          ) : (
            "Download template"
          )}
        </button>
        <button
          type="button"
          className="btn small"
          onClick={pickFile}
          disabled={disabled || busy || Boolean(blockedReason)}
        >
          {upload.isPending ? (
            <ButtonLoader label={`Uploading ${entity.label}`}>Uploading…</ButtonLoader>
          ) : rowCount > 0 ? (
            "Replace file"
          ) : (
            "Upload Excel"
          )}
        </button>
        <input
          ref={fileInput}
          type="file"
          accept={excelOnly ? ".xlsx" : ".xlsx,.csv"}
          hidden
          onChange={handleFile}
        />
        <button
          type="button"
          className="btn secondary small"
          onClick={() => setExpanded((value) => !value)}
        >
          {expanded ? "Hide preview" : "Preview"}
        </button>
        {rowCount > 0 && (
          <button
            type="button"
            className="btn secondary small"
            onClick={() => setClearOpen(true)}
            disabled={disabled || busy}
          >
            Clear
          </button>
        )}
      </div>

      {disabled && (
        <div className="init-card__locked">
          Dataset editing is locked while initialization is running or after it
          has completed.
        </div>
      )}

      {expanded && (
        <>
          {previewQuery.isLoading && (
            <TableSkeleton
              label={`Loading ${entity.label} preview`}
              headers={["Row", ...entity.fields.slice(0, 4).map((field) => field.label), "Issues"]}
              rows={4}
            />
          )}
          {previewQuery.isError && (
            <div className="notice error">
              {errorText(previewQuery.error, "Failed to load the preview.")}
            </div>
          )}
          {preview && (
            <>
              {preview.datasetErrors.length > 0 && (
                <div className="notice error">
                  {preview.datasetErrors.map((message) => (
                    <div key={message}>{message}</div>
                  ))}
                </div>
              )}
              {preview.datasetWarnings.map((message) => (
                <div className="notice warning" key={message}>
                  {message}
                </div>
              ))}
              <EntityPreviewTable fields={entity.fields} rows={preview.rows} />
            </>
          )}
        </>
      )}

      <ConfirmationDialog
        open={clearOpen}
        title={`Clear ${entity.label}`}
        message="This removes the uploaded file for this dataset. Records already imported are not affected."
        confirmLabel="Clear dataset"
        loading={removeDataset.isPending}
        onCancel={() => setClearOpen(false)}
        onConfirm={handleClear}
      />
    </section>
  );
}
