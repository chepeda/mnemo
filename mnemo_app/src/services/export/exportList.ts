import type { ExportFormat, ExportSnapshot, TextExportFormat } from "../../types/export";
import type { PdfFont } from "./document/documentFonts";
import { serializeCsv } from "./serializers/serializeCsv";
import { serializeJson } from "./serializers/serializeJson";
import { serializeTxt } from "./serializers/serializeTxt";

const formats = {
  txt: { mimeType: "text/plain;charset=utf-8", serialize: serializeTxt },
  csv: { mimeType: "text/csv;charset=utf-8", serialize: serializeCsv },
  json: { mimeType: "application/json;charset=utf-8", serialize: serializeJson },
};

export function exportFilename(title: string, format: ExportFormat): string {
  const safe = title.replace(/[<>:"/\\|?*\p{Cc}\p{Cf}]/gu, "-")
    .replace(/\s+/gu, "-").replace(/\.(txt|csv|json|pdf|docx)$/i, "")
    .replace(/^[. -]+|[. -]+$/g, "");
  const stem = Array.from(safe).slice(0, 60).join("").replace(/[. -]+$/g, "") || "mnemo-list";
  const reserved = /^(?:con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³])(?:\.|$)/i;
  return (reserved.test(stem) ? "_" + stem : stem) + "." + format;
}

export function exportList(snapshot: ExportSnapshot, format: TextExportFormat) {
  const { mimeType, serialize } = formats[format];
  return { filename: exportFilename(snapshot.displayName, format), mimeType, content: serialize(snapshot) };
}

export type ExportFile = { filename: string; mimeType: string; content: string | ArrayBuffer };

let documentExportInProgress = false;

export async function exportDocument(
  snapshot: ExportSnapshot,
  format: "docx" | "pdf" = "docx",
  loadFonts?: () => Promise<PdfFont[]>,
): Promise<ExportFile> {
  if (documentExportInProgress) throw new Error("Document export already in progress");
  documentExportInProgress = true;
  try {
    if (format === "pdf") {
      if (!loadFonts) throw new Error("Missing required local PDF fonts");
      const [{ serializePdf }, fonts] = await Promise.all([
        import("./document/serializePdf"), loadFonts(),
      ]);
      return {
        filename: exportFilename(snapshot.displayName, "pdf"),
        mimeType: "application/pdf",
        content: await serializePdf(snapshot, fonts),
      };
    }
    const [{ createDocumentModel }, { serializeDocx }] = await Promise.all([
      import("./document/createDocumentModel"),
      import("./document/serializeDocx"),
    ]);
    return {
      filename: exportFilename(snapshot.displayName, "docx"),
      mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      content: await serializeDocx(createDocumentModel(snapshot)),
    };
  } finally {
    documentExportInProgress = false;
  }
}
