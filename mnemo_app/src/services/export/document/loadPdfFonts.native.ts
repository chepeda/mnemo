import { File } from "expo-file-system";
import { createPdfFontLoader } from "./pdfAssets";

export const loadPdfFonts = createPdfFontLoader(async asset => {
  const uri = asset.localUri ?? asset.uri;
  // Only embedded/local assets are accepted. Never fall back to a remote URL.
  if (!uri.startsWith("file://")) throw new Error("PDF font asset is not embedded on this device");
  return new File(uri).base64();
});
