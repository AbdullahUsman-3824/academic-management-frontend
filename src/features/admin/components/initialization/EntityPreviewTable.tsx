import type {
  RowValidation,
  SchemaField,
} from "../../types/initialization.types";

const valueOf = (value: string | null | undefined) =>
  value === null || value === undefined || value === "" ? "—" : value;

export function EntityPreviewTable({
  fields,
  rows,
  startNumber = 1,
}: {
  fields: SchemaField[];
  rows: RowValidation[];
  /** First row's sequence number; rows are numbered consecutively from here. */
  startNumber?: number;
}) {
  return (
    <div className="table-scroll init-preview__scroll">
      <table>
        <thead>
          <tr>
            <th>#</th>
            {fields.map((field) => (
              <th key={field.key}>{field.label}</th>
            ))}
            <th>Issues</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={row.id} className={row.valid ? undefined : "init-row-invalid"}>
              <td className="code">{startNumber + index}</td>
              {fields.map((field) => {
                const raw = row.values[field.key];
                return (
                  <td
                    key={field.key}
                    className="init-cell"
                    title={raw ? raw : undefined}
                  >
                    {valueOf(raw)}
                  </td>
                );
              })}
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
  );
}
