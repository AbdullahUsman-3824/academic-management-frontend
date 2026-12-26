import { useRef, useState, type ChangeEvent } from "react";
import type { SchemaEntity } from "../../types/initialization.types";
import { extractErrorMessage } from "../../helpers/student.helpers";
import ConfirmationDialog from "../../../../components/modals/ConfirmationDialog";
import { ButtonLoader } from "../../../../components/loading";
import {
  useDeleteDataset,
  useDownloadInitializationTemplate,
  useUploadDataset,
} from "../../hooks/useInitializationQueries";
import { initializationApi } from "../../api/initialization.api";
import { DevJsonTools } from "../../../../dev/DevJsonTools";
import { EntityPreviewDialog } from "./EntityPreviewDialog";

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
  const [previewOpen, setPreviewOpen] = useState(false);
  const [clearOpen, setClearOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement | null>(null);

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
    if (file) uploadFile(file);
  };

  const uploadFile = (file: File) => {
    setError(null);
    upload.mutate(
      { entity: entity.key, file },
      {
        onSuccess: () => setPreviewOpen(true),
        onError: (err) =>
          setError(errorText(err, `Failed to upload the ${entity.label} file.`)),
      },
    );
  };

  const handleClear = () => {
    removeDataset.mutate(entity.key, {
      onSuccess: () => {
        setClearOpen(false);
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
        {import.meta.env.DEV && (
          <DevJsonTools
            fetchTemplate={() => initializationApi.downloadTemplate(entity.key)}
            templateName={`initialization_${entity.key}_template`}
            onFile={uploadFile}
            disabled={Boolean(blockedReason)}
            uploadDisabled={disabled || busy}
          />
        )}
        <button
          type="button"
          className="btn secondary small"
          onClick={() => setPreviewOpen(true)}
        >
          Preview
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

      <EntityPreviewDialog
        open={previewOpen}
        entity={entity}
        onClose={() => setPreviewOpen(false)}
      />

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
