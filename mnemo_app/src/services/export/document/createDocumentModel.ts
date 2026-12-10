import type { ExportSnapshot } from "../../../types/export";
import { translate } from "../../../i18n/translations";
import { getAutomaticListName } from "../../../utils/listName";
import { documentStyles, MM_TO_PT } from "./documentStyles";
import { isDocumentSubtype, resolveDocumentLayout } from "./resolveDocumentLayout";

export type TextStyle = "body" | "sign" | "code";
export type DocumentRun = { text: string; style: TextStyle };
export type DocumentRow = {
  learning: DocumentRun[][];
  associations: DocumentRun[][];
};

export type TextMeasure = (text: string, style: TextStyle) => number;

const rtlLetter = /(?=\p{L})[\p{Script=Hebrew}\p{Script=Arabic}]/u;
const letter = /\p{L}/u;
export function isRtlText(text: string): boolean {
  const firstLetter = text.match(letter)?.[0];
  return firstLetter !== undefined && rtlLetter.test(firstLetter);
}

export const hasRtlText = (text: string): boolean => rtlLetter.test(text);

export function sourceLines(text: string): string[] {
  return text.split(/\r\n|\n|\r/);
}

export function textClusters(text: string): string[] {
  return text.match(/\P{M}\p{M}*|\p{M}+/gu) ?? [];
}

// Used offline or by readers with substituted fonts. Deliberately budget more
// space for wide glyphs and tabs than a typical 11 pt sans font requires.
export const estimateText: TextMeasure = (text, style) => textClusters(text).reduce((sum, c) =>
  sum + documentStyles.points[style] * (c === "\t" ? 4 : c === " " ? 0.42 :
    style === "code" ? 0.68 : /[ilI1.,:;]/.test(c) ? 0.43 :
      /^[a-z0-9]$/i.test(c) ? 0.76 : 1.12), 0);

function rowLines(paragraphs: DocumentRun[][], width: number, measure: TextMeasure) {
  let lines = 0;
  for (const paragraph of paragraphs) {
    let lineWidth = 0;
    for (const run of paragraph) {
      sourceLines(run.text).forEach((line, index) => {
        if (index > 0) { lines++; lineWidth = 0; }
        for (const token of line.match(/\s+|\S+/gu) ?? []) {
          const tokenWidth = measure(token, run.style);
          if (lineWidth && lineWidth + tokenWidth > width) { lines++; lineWidth = 0; }
          if (tokenWidth > width) {
            for (const cluster of textClusters(token)) {
              const next = measure(cluster, run.style);
              if (lineWidth && lineWidth + next > width) { lines++; lineWidth = 0; }
              lineWidth += next;
            }
          } else {
            lineWidth += tokenWidth;
          }
        }
      });
    }
    lines++;
  }
  return Math.max(lines, 1);
}

function displaySuffix(value: string, label?: string) {
  if (!label || label === value) return "";
  if (value && label.startsWith(value) && /^[\s:]/u.test(label.slice(value.length))) {
    return label.slice(value.length);
  }
  return " " + label;
}

export type DocumentModel = ReturnType<typeof createDocumentModel>;

export function createDocumentModel(snapshot: ExportSnapshot, measure: TextMeasure = estimateText) {
  const language = snapshot.interfaceLanguage;
  const t = (key: Parameters<typeof translate>[1], params?: Parameters<typeof translate>[2]) =>
    translate(language, key, params);
  const isMajor = snapshot.category === "major";
  const subtype = isMajor ? undefined : snapshot.subtype;
  let layout = resolveDocumentLayout(snapshot.category, subtype);
  const isSign = layout.template === "standard" && snapshot.category === "science";
  const rows: DocumentRow[] = snapshot.entries.map(entry => {
    const label = "displayDescription" in entry ? entry.displayDescription :
      "major" in entry ? entry.major?.scene : undefined;
    const suffix = displaySuffix(entry.value, label);
    const wide = layout.template === "wide";
    const learning: DocumentRun[][] = [[{ text: entry.value, style: wide ? "code" : isSign ? "sign" : "body" }]];
    if (suffix) {
      if (wide) learning.push([{ text: suffix.slice(1), style: "body" }]);
      else learning[0].push({ text: suffix, style: "body" });
    }
    return { learning, associations: entry.mnemonics.map(text => [{ text, style: "body" }]) };
  });
  const title = snapshot.displayName;
  const category = isMajor ? t("export.majorSystem") : t("export.symbolicEncoding");
  const subtypeLabel = subtype && isDocumentSubtype(subtype) ? getAutomaticListName(subtype, language) : "";
  const completed = snapshot.entries.filter(entry => entry.mnemonics.some(word => word.trim().length > 0)).length;
  const details = [
    ...(subtypeLabel && subtypeLabel !== title ? [subtypeLabel] : []),
    t("export.documentCount", { total: rows.length, completed }),
    isMajor ? t("export.majorLanguage", {
      primary: snapshot.majorLanguage,
      secondary: snapshot.secondaryLanguage ? " / " + snapshot.secondaryLanguage : "",
    }) : t("export.documentLanguage", { language }),
  ];

  const compactPages: { left: DocumentRow[]; right: DocumentRow[] }[] = [];
  if (layout.template === "compact") {
    const half = (layout.width - 2 * layout.margin - documentStyles.compactGap) / 2;
    const widths = layout.proportions.map(part => (half * part - 2 * documentStyles.padding) * MM_TO_PT);
    const lines = rows.map(row => Math.max(
      rowLines(row.learning, widths[0], measure), rowLines(row.associations, widths[1], measure),
    ));
    const usable = (layout.width - 2 * layout.margin) * MM_TO_PT;
    const titleLines = rowLines([[{ text: title, style: "sign" }]],
      usable * documentStyles.points.sign / documentStyles.points.title, measure);
    if (titleLines > 3 || lines.some(count => count > 4)) {
      layout = resolveDocumentLayout(snapshot.category, subtype, true);
    } else {
      // Leave space for table headings, document details, and Word font substitution.
      const bodyHeight = (layout.height - 2 * layout.margin) * MM_TO_PT;
      const heights = lines.map(n => n * 15 + 2 * documentStyles.padding * MM_TO_PT);
      let start = 0;
      while (start < rows.length) {
        const capacity = bodyHeight - (start === 0 ? 190 : 55);
        let middle = start;
        let height = 0;
        while (middle < rows.length && height + heights[middle] <= capacity) height += heights[middle++];
        let end = middle;
        let rightHeight = 0;
        while (end < rows.length && rightHeight + heights[end] <= capacity) rightHeight += heights[end++];
        // Balance the final page without changing left-to-right reading order.
        while (end === rows.length && middle > start + 1 &&
            height - rightHeight > heights[middle - 1]) {
          height -= heights[middle - 1];
          rightHeight += heights[--middle];
        }
        compactPages.push({ left: rows.slice(start, middle), right: rows.slice(middle, end) });
        start = end;
      }
    }
  }

  return {
    title, category, details, layout, rows, compactPages,
    headings: [t("export.documentValue"), t("export.documentAssociations")] as const,
    footer: t("export.documentFooter"),
  };
}
