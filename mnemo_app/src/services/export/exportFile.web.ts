import type { ExportFile } from "./exportList";

export function downloadExportFile({ filename, mimeType, content }: ExportFile): void {
  const anchor = document.createElement("a");
  const url = URL.createObjectURL(new Blob([content], { type: mimeType }));
  try {
    anchor.href = url;
    anchor.download = filename;
    anchor.hidden = true;
    document.body.appendChild(anchor);
    anchor.click();
  } finally {
    anchor.remove();
    // Give the browser time to consume the URL after click dispatch.
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
  }
}
