type AxiosLike = {
  response?: { status?: number; data?: unknown };
  message?: string;
};

/**
 * Turns an API failure into the message the backend wrote ("There is no live
 * challan to print.") instead of letting the browser show a raw JSON page.
 */
export function printErrorMessage(err: unknown): string {
  const e = err as AxiosLike;
  const body = e?.response?.data;
  if (typeof body === "string") {
    try {
      const parsed = JSON.parse(body) as { message?: string | string[] };
      const m = parsed.message;
      if (Array.isArray(m)) return m.join(", ");
      if (typeof m === "string" && m) return m;
      return body;
    } catch {
      return body || "Could not prepare the print document.";
    }
  }
  if (body && typeof body === "object") {
    const m = (body as { message?: string | string[] }).message;
    if (Array.isArray(m)) return m.join(", ");
    if (typeof m === "string" && m) return m;
  }
  return e?.message ?? "Could not prepare the print document.";
}

/**
 * Opens a printable document in a new tab. The tab is opened synchronously so
 * the browser treats it as a user gesture, then filled once the HTML arrives;
 * if the fetch fails the tab is closed and the reason is reported in-app.
 */
export async function openPrintDocument(
  load: () => Promise<string>,
  onError: (message: string) => void,
): Promise<void> {
  const win = window.open("", "_blank");
  if (!win) {
    onError("Your browser blocked the print window — allow pop-ups for this site.");
    return;
  }

  try {
    const html = await load();
    win.document.open();
    win.document.write(html);
    win.document.close();
    win.focus();
  } catch (err) {
    win.close();
    onError(printErrorMessage(err));
  }
}
