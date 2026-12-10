import { createPdfFontLoader } from "./pdfAssets";

export const loadPdfFonts = createPdfFontLoader(async asset => {
  const url = new URL(asset.uri, location.href);
  if (!["https:", "http:"].includes(url.protocol) || url.origin !== location.origin) {
    throw new Error("PDF font asset must be same-origin");
  }
  const response = await fetch(url, { credentials: "omit", redirect: "error" });
  if (!response.ok) throw new Error("PDF font asset unavailable");
  const blob = await response.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("PDF font asset unreadable"));
    reader.onload = () => {
      const result = reader.result;
      if (typeof result === "string" && result.includes(",")) resolve(result.slice(result.indexOf(",") + 1));
      else reject(new Error("PDF font asset unreadable"));
    };
    reader.readAsDataURL(blob);
  });
});
