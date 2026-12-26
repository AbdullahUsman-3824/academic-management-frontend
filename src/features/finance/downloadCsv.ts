type Cell = string | number | null | undefined;

function escapeCell(value: Cell): string {
  let text = String(value ?? "");
  // A cell starting with one of these is run as a formula by Excel. Names and
  // references are typed by people, so neutralise them; plain numbers are safe.
  if (/^[=+\-@\t\r]/.test(text) && !/^-?\d+(\.\d+)?$/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** Download rows as a CSV file that Excel opens directly. */
export function downloadCsv(filename: string, headers: string[], rows: Cell[][]) {
  const csv = [headers, ...rows].map((row) => row.map(escapeCell).join(",")).join("\r\n");
  // The byte-order mark makes Excel read the file as UTF-8.
  const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}
