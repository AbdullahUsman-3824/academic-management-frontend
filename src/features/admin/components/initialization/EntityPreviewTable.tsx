import type {
  RowValidation,
  SchemaField,
} from "../../types/initialization.types";

const valueOf = (value: string | null | undefined) =>
  value === null || value === undefined || value === "" ? "—" : value;

export function EntityPreviewTable({
  fields,
  rows,
}: {
  fields: SchemaField[];
  rows: RowValidation[];
}) {
  const visible = rows.slice(0, 100);

  return (
    <div className="init-preview">
      <div className="init-preview__meta">
        {rows.length === 0
          ? "No rows in this dataset yet."
          : `Showing ${visible.length} of ${rows.length} row(s).`}
      </div>
      {rows.length > 0 && (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Row</th>
                {fields.map((field) => (
                  <th key={field.key}>{field.label}</th>
                ))}
                <th>Issues</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((row) => (
                <tr key={row.id} className={row.valid ? undefined : "init-row-invalid"}>
                  <td className="code">{row.label}</td>
                  {fields.map((field) => (
                    <td key={field.key} className="init-cell">
                      {valueOf(row.values[field.key])}
                    </td>
                  ))}
                  <td>
                    {row.errors.length === 0 && row.warnings.length === 0 ? (
                      <span className="init-ok">OK</span>
                    ) : (
                      <div className="init-issues">
                        {row.errors.map((error) => (
                          <div className="init-row-error" key={error}>
                            {error}
                          </div>
                        ))}
                        {row.warnings.map((warning) => (
                          <div className="init-row-warning" key={warning}>
                            {warning}
                          </div>
                        ))}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
