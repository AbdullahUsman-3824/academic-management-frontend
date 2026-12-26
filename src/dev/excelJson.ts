import type { CellValue, Workbook } from "exceljs";

/**
 * Development-only conversion between the Excel templates and JSON.
 * Shape: { "<sheet name>": [ { "<column header>": value } ] }
 * Record 1 of a sheet is Excel row 2, which is what API row errors refer to.
 */

const XLSX_MIME =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

type JsonCell = string | number | boolean | null;
type JsonRow = Record<string, JsonCell>;

async function createWorkbook(): Promise<Workbook> {
  const { default: ExcelJS } = await import("exceljs");
  return new ExcelJS.Workbook();
}

function toJsonCell(value: CellValue): JsonCell {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (typeof value !== "object") return value;
  if ("richText" in value) return value.richText.map((part) => part.text).join("");
  if ("text" in value) return value.text;
  if ("result" in value) return toJsonCell(value.result);
  return null;
}

export async function xlsxToJson(data: ArrayBuffer): Promise<string> {
  const workbook = await createWorkbook();
  await workbook.xlsx.load(data);

  const sheets: Record<string, JsonRow[]> = {};
  for (const sheet of workbook.worksheets) {
    const headers: Array<[column: number, header: string]> = [];
    sheet.getRow(1).eachCell((cell, column) => {
      const header = String(toJsonCell(cell.value) ?? "").trim();
      if (header) headers.push([column, header]);
    });

    // Templates repeat one blank row 200 times; keep a single copy to fill in.
    const seen = new Set<string>();
    const rows: JsonRow[] = [];
    for (let number = 2; number <= sheet.rowCount; number++) {
      const row = sheet.getRow(number);
      const record: JsonRow = Object.fromEntries(
        headers.map(([column, header]) => [
          header,
          toJsonCell(row.getCell(column).value),
        ]),
      );
      const key = JSON.stringify(record);
      if (seen.has(key)) continue;
      seen.add(key);
      rows.push(record);
    }
    sheets[sheet.name] = rows;
  }
  return JSON.stringify(sheets, null, 2);
}

function parseSheets(text: string): Array<[name: string, rows: JsonRow[]]> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text.replace(/^\uFEFF/, ""));
  } catch (error) {
    throw new Error(`Invalid JSON: ${(error as Error).message}`, {
      cause: error,
    });
  }

  const isObject = (value: unknown): value is Record<string, unknown> =>
    typeof value === "object" && value !== null && !Array.isArray(value);

  if (!isObject(parsed) || Object.keys(parsed).length === 0) {
    throw new Error('Expected { "Sheet name": [ { "Column": "value" } ] }.');
  }
  return Object.entries(parsed).map(([name, rows]) => {
    if (!Array.isArray(rows)) {
      throw new Error(`"${name}" must be an array of rows.`);
    }
    rows.forEach((row: unknown, index) => {
      if (!isObject(row)) {
        throw new Error(`"${name}" record ${index + 1} must be an object.`);
      }
      for (const [column, value] of Object.entries(row)) {
        if (typeof value === "object" && value !== null) {
          throw new Error(
            `"${name}" record ${index + 1}: "${column}" must be a plain value.`,
          );
        }
      }
    });
    return [name, rows as JsonRow[]];
  });
}

export async function jsonToXlsxFile(
  text: string,
  jsonName: string,
): Promise<File> {
  const sheets = parseSheets(text);
  const workbook = await createWorkbook();
  for (const [name, rows] of sheets) {
    const headers = [...new Set(rows.flatMap((row) => Object.keys(row)))];
    const sheet = workbook.addWorksheet(name);
    sheet.addRow(headers);
    for (const row of rows) {
      sheet.addRow(headers.map((header) => row[header] ?? null));
    }
  }
  const buffer = await workbook.xlsx.writeBuffer();
  return new File([buffer], jsonName.replace(/\.json$/i, "") + ".xlsx", {
    type: XLSX_MIME,
  });
}
