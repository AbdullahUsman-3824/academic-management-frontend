import { useState } from "react";
import type { SchemaEntity } from "../../types/initialization.types";
import { extractErrorMessage } from "../../helpers/student.helpers";
import { TableSkeleton } from "../../../../components/loading";
import { useEntityPreview } from "../../hooks/useInitializationQueries";
import { EntityPreviewTable } from "./EntityPreviewTable";
import { InitializationDialog } from "./DialogShell";

const PAGE_SIZE = 25;

const errorText = (error: unknown, fallback: string) => {
  const message = extractErrorMessage(error, fallback);
  return Array.isArray(message) ? message.join(" ") : message;
};

export function EntityPreviewDialog({
  open,
  entity,
  onClose,
}: {
  open: boolean;
  entity: SchemaEntity;
  onClose: () => void;
}) {
  const [page, setPage] = useState(1);
  const previewQuery = useEntityPreview(entity.key, open);
  const preview = previewQuery.data;
  const rows = preview?.rows ?? [];
  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * PAGE_SIZE;
  const visible = rows.slice(start, start + PAGE_SIZE);

  const close = () => {
    setPage(1);
    onClose();
  };

  return (
    <InitializationDialog
      open={open}
      title={`${entity.label} preview`}
      onClose={close}
      maxWidth="xl"
      actions={
        <button type="button" className="btn secondary" onClick={close}>
          Close
        </button>
      }
    >
      {previewQuery.isLoading && (
        <TableSkeleton
          label={`Loading ${entity.label} preview`}
          headers={[
            "#",
            ...entity.fields.slice(0, 4).map((field) => field.label),
            "Issues",
          ]}
          rows={6}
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
          {rows.length === 0 ? (
            <div className="meta">No rows in this dataset yet.</div>
          ) : (
            <>
              <EntityPreviewTable
                key={currentPage}
                fields={entity.fields}
                rows={visible}
                startNumber={start + 1}
              />
              <div className="pager-row init-preview__pager">
                <span className="meta">
                  Showing {start + 1}–{Math.min(start + PAGE_SIZE, rows.length)} of{" "}
                  {rows.length} row(s)
                </span>
                <div className="inline-actions">
                  <button
                    type="button"
                    className="btn secondary small"
                    disabled={currentPage <= 1}
                    onClick={() => setPage(currentPage - 1)}
                  >
                    Previous
                  </button>
                  <span className="meta">
                    {currentPage} / {totalPages}
                  </span>
                  <button
                    type="button"
                    className="btn secondary small"
                    disabled={currentPage >= totalPages}
                    onClick={() => setPage(currentPage + 1)}
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          )}
        </>
      )}
    </InitializationDialog>
  );
}
