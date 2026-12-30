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
 *
 * The HTML is shown in a sandboxed frame without scripts: the new tab shares
 * this site's origin, so markup written into it directly could act as the user.
 * That also stops the document's own auto-print, so printing starts from here.
 */
export async function openPrintDocument(
  load: () => Promise<string>,
  onError: (message: string) => void,
): Promise<void> {
  return openDocument(load, onError, true);
}

/** Opens a document for on-screen review in a new tab without the print dialog. */
export async function openPreviewDocument(
  load: () => Promise<string>,
  onError: (message: string) => void,
): Promise<void> {
  return openDocument(load, onError, false);
}

async function openDocument(
  load: () => Promise<string>,
  onError: (message: string) => void,
  printOnLoad: boolean,
): Promise<void> {
  const win = window.open("", "_blank");
  if (!win) {
    onError(
      `Your browser blocked the ${printOnLoad ? "print" : "preview"} window — allow pop-ups for this site.`,
    );
    return;
  }

  try {
    const html = await load();
    win.opener = null;
    win.document.title = printOnLoad ? "Print" : "Preview";
    win.document.body.style.margin = "0";

    const frame = win.document.createElement("iframe");
    frame.title = "Printable document";
    frame.setAttribute("sandbox", "allow-same-origin allow-modals");
    frame.style.cssText = "display:block;width:100vw;height:100vh;border:0";
    frame.onload = () => {
      win.document.title =
        frame.contentDocument?.title || (printOnLoad ? "Print" : "Preview");
      frame.contentWindow?.focus();
      if (printOnLoad) frame.contentWindow?.print();
    };
    frame.srcdoc = html;
    win.document.body.append(frame);
    win.focus();
  } catch (err) {
    win.close();
    onError(printErrorMessage(err));
  }
}
