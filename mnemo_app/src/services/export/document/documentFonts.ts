export type PdfFont = {
  family: "sans" | "mono" | "hebrew" | "math" | "jp";
  weight: "normal" | "bold";
  filename: string;
  base64: string;
};

const requiredFaces = ["sans:normal", "sans:bold", "mono:normal", "hebrew:normal", "math:normal"];

export const needsJapaneseFont = (text: string) =>
  /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}\u3000-\u303f\u30a0-\u30ff\uff01-\uff9f]/u.test(text);

export class PdfContentError extends Error {}

export function assertPdfFonts(fonts: readonly PdfFont[]): void {
  if (requiredFaces.some(face => !fonts.some(font => font.family + ":" + font.weight === face && font.base64))) {
    throw new Error("Missing required local PDF fonts");
  }
}

export function pdfCodePoints(text: string): number[] {
  const values = [...text].filter(char => char !== "\n" && char !== "\r" && char !== "\t")
    .map(char => char.codePointAt(0)!);
  if (values.some(point => point > 0xffff)) throw new PdfContentError("Unsupported PDF code point");
  // The jsPDF rendering path here embeds glyphs without OpenType shaping.
  // Decline combining, joining, and non-Hebrew RTL scripts rather than corrupting text.
  if (/[\p{M}\p{Cf}\p{Script=Arabic}\p{Script=Syriac}\p{Script=Thaana}]/u.test(text) ||
      /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\ud800-\udfff]/u.test(text)) {
    throw new PdfContentError("PDF text requires unsupported shaping or controls");
  }
  return values;
}

export function pdfFontCovers(points: readonly number[], glyph?: (code: number) => number): boolean {
  return glyph !== undefined && points.every(point => glyph(point) > 0);
}
