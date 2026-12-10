import { Asset } from "expo-asset";
import { assertPdfFonts, type PdfFont } from "./documentFonts";

type FontModule = Parameters<typeof Asset.fromModule>[0];
declare const require: {
  context(path: string, recursive: boolean, filter: RegExp): {
    keys(): string[];
    (key: string): FontModule;
  };
};

const faces = [
  ["NotoSans-Regular.ttf", "sans", "normal"],
  ["NotoSans-Bold.ttf", "sans", "bold"],
  ["NotoSansMono-Regular.ttf", "mono", "normal"],
  ["NotoSansHebrew-Regular.ttf", "hebrew", "normal"],
  ["NotoSansMath-Regular.ttf", "math", "normal"],
] as const;

// Resolve through Metro to preserve hashed assets in static web exports.
const assets = require.context("../../../../assets", true,
  /^\.\/document-fonts\/Noto(?:Sans-(?:Regular|Bold)|Sans(?:Mono|Hebrew|Math)-Regular)\.ttf$/);
const keys = new Set(assets.keys());
const assetKey = (name: string) => "./document-fonts/" + name;

export const hasBundledPdfFonts = faces.every(([name]) => keys.has(assetKey(name)));

export function createPdfFontLoader(read: (asset: Asset) => Promise<string>) {
  let cached: Promise<PdfFont[]> | undefined;
  return () => {
    if (!hasBundledPdfFonts) return Promise.reject(new Error("Missing required local PDF fonts"));
    cached ??= Promise.all(faces.map(async ([filename, family, weight]) => ({
      filename, family, weight,
      base64: await read(Asset.fromModule(assets(assetKey(filename)))),
    }))).then(fonts => {
      assertPdfFonts(fonts);
      return fonts;
    }).catch((error: unknown) => {
      cached = undefined;
      throw error;
    });
    return cached;
  };
}
