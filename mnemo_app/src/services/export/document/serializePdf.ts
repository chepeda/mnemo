import { jsPDF } from "./pdfEngine";
import type { ExportSnapshot } from "../../../types/export";
import { createDocumentModel, hasRtlText, isRtlText, sourceLines, type DocumentRun } from "./createDocumentModel";
import { documentStyles as style, MM_TO_PT } from "./documentStyles";
import { needsJapaneseFont, pdfCodePoints, pdfFontCovers, PdfContentError, type PdfFont } from "./documentFonts";

type Kind = keyof typeof style.points;
type Glyph = { char: string; kind: Kind; font: PdfFont; width: number };
type Line = { glyphs: Glyph[]; rtl: boolean };
type Row = { cells: [Line[], Line[]]; offset: number; count: number };
type Bidi = { doBidiReorder(text: string, visualToLogical: number[]): string };
const BidiEngine = (jsPDF as unknown as { __bidiEngine__: new (options: Record<string, boolean>) => Bidi }).__bidiEngine__;
const fontName = (font: PdfFont) => "Mnemo-" + font.family + "-" + font.weight;
const boldKind = (kind: Kind) => ["title", "section", "sign", "header"].includes(kind);

export async function serializePdf(snapshot: ExportSnapshot, fonts: readonly PdfFont[]): Promise<ArrayBuffer> {
  if (!fonts.length) throw new Error("Missing required local PDF fonts");
  const initial = createDocumentModel(snapshot).layout;
  const doc = new jsPDF({ orientation: initial.orientation, unit: "mm", format: "a4", putOnlyUsedFonts: true });
  const pdfStream = doc.internal as typeof doc.internal & { write(command: string): void };
  const bidi = [false, true].map(isInputRtl => new BidiEngine({
    isInputVisual: false, isInputRtl, isOutputVisual: true, isOutputRtl: false, isSymmetricSwapping: true,
  }));
  const lookups = fonts.map(font => {
    doc.addFileToVFS(font.filename, font.base64);
    doc.addFont(font.filename, fontName(font), "normal");
    doc.setFont(fontName(font), "normal");
    const { metadata } = doc.getFont() as { metadata?: { characterToGlyph?: (code: number) => number } };
    return { font, lookup: metadata?.characterToGlyph?.bind(metadata) };
  });
  const glyphCache = new Map<string, Glyph>();

  function glyph(char: string, kind: Kind): Glyph {
    const key = kind + char;
    const cached = glyphCache.get(key);
    if (cached) return cached;
    const family = needsJapaneseFont(char) ? "jp" : kind === "code" ? "mono" : hasRtlText(char) ? "hebrew" : "sans";
    const weight = boldKind(kind) ? "bold" : "normal";
    const ordered = [...lookups].sort((a, b) => score(b.font) - score(a.font));
    function score(font: PdfFont) {
      if (font.family === "jp" && family !== "jp") return -10;
      return (font.family === family ? 4 : font.family === "mono" ? -4 : 0) + (font.weight === weight ? 2 : 0);
    }
    const points = pdfCodePoints(char);
    const match = ordered.find(({ lookup }) => pdfFontCovers(points, lookup));
    if (!match) throw new PdfContentError("Missing PDF glyph coverage");
    doc.setFont(fontName(match.font), "normal").setFontSize(style.points[kind]);
    const measured = { char, kind, font: match.font, width: doc.getTextWidth(char) };
    glyphCache.set(key, measured);
    return measured;
  }

  function wrap(paragraphs: { text: string; style: Kind }[][], maxWidth: number): Line[] {
    const lines: Line[] = [];
    for (const paragraph of paragraphs) {
      const rtl = isRtlText(paragraph.map(run => run.text).join(""));
      let source: Glyph[] = [];
      const finish = () => {
        let line: Glyph[] = [];
        let width = 0;
        let boundary = 0;
        for (const item of source) {
          if (item.width > maxWidth) throw new PdfContentError("PDF glyph wider than its cell");
          if (width + item.width > maxWidth && line.length) {
            const cut = boundary > 0 ? boundary : line.length;
            lines.push({ glyphs: line.slice(0, cut), rtl });
            line = line.slice(cut);
            width = line.reduce((sum, part) => sum + part.width, 0);
            boundary = 0;
            if (width + item.width > maxWidth && line.length) {
              lines.push({ glyphs: line, rtl });
              line = [];
              width = 0;
            }
          }
          line.push(item);
          width += item.width;
          if (item.char === " ") boundary = line.length;
        }
        lines.push({ glyphs: line, rtl });
        source = [];
      };
      for (const run of paragraph) {
        pdfCodePoints(run.text);
        sourceLines(run.text).forEach((line, index) => {
          if (index > 0) finish();
          for (const char of line.replaceAll("\t", "    ")) source.push(glyph(char, run.style));
        });
      }
      finish();
    }
    return lines;
  }

  const model = createDocumentModel(snapshot, (value, kind) => {
    pdfCodePoints(value);
    return [...value.replaceAll("\t", "    ")].reduce((sum, char) => sum + glyph(char, kind).width * MM_TO_PT, 0);
  });
  const { layout } = model;
  const { margin, width, height } = layout;
  const pageWidth = width - 2 * margin;
  const limit = height - margin;
  const padding = style.padding;
  const step = style.points.sign * style.lineHeight / MM_TO_PT;
  let y: number = margin;

  function drawLine(line: Line, x: number, top: number, available: number, color: string) {
    if (!line.glyphs.length) return;
    const logical = line.glyphs.map(item => item.char).join("");
    const indices: number[] = [];
    const visual = hasRtlText(logical)
      ? [...bidi[Number(line.rtl)].doBidiReorder(logical, indices)].map((char, index) => glyph(char, line.glyphs[indices[index]].kind))
      : line.glyphs;
    const total = visual.reduce((sum, part) => sum + part.width, 0);
    if (total > available + 0.05) throw new PdfContentError("PDF reordered text exceeds its cell");
    let left = x + (line.rtl ? Math.max(0, available - total) : 0);
    let at = 0;
    const actualText = line.glyphs.map(item => item.char.charCodeAt(0).toString(16).padStart(4, "0")).join("");
    pdfStream.write("/Span << /ActualText <FEFF" + actualText + "> >> BDC");
    while (at < visual.length) {
      const first = visual[at++];
      let text = first.char;
      let advance = first.width;
      while (at < visual.length && visual[at].font === first.font && visual[at].kind === first.kind) {
        const next = visual[at++];
        text += next.char;
        advance += next.width;
      }
      const size = style.points[first.kind];
      const synthesizeBold = boldKind(first.kind) && first.font.weight === "normal";
      doc.setFont(fontName(first.font), "normal").setFontSize(size).setTextColor(color);
      if (synthesizeBold) doc.setDrawColor(color).setLineWidth(0.10);
      doc.text(text, left, top + size / MM_TO_PT, {
        isInputVisual: true, renderingMode: synthesizeBold ? "fillThenStroke" : "fill",
      });
      left += advance;
    }
    pdfStream.write("EMC");
  }

  function newPage() {
    doc.addPage();
    y = margin;
  }

  function title(value: string, kind: Kind, color: string) {
    const lineHeight = style.points[kind] * style.lineHeight / MM_TO_PT;
    for (const line of wrap([[{ text: value, style: kind }]], pageWidth)) {
      if (y + lineHeight > limit) newPage();
      drawLine(line, margin, y, pageWidth, color);
      y += lineHeight;
    }
  }

  title("MNEMO", "small", style.colors.accent);
  title(model.title, "title", style.colors.text);
  title(model.category, "section", style.colors.accent);
  for (const detail of model.details) title(detail, "small", style.colors.secondary);
  y += 3;

  const compact = layout.template === "compact";
  const tableWidth = compact ? (pageWidth - style.compactGap) / 2 : pageWidth;
  const columns = layout.proportions.map(part => tableWidth * part);
  const head = model.headings.map((label, column) =>
    wrap([[{ text: label, style: "header" }]], columns[column] - padding * 2));
  const headHeight = Math.max(...head.map(lines => lines.length)) * step + padding * 2;
  const rows = model.rows.map(row => {
    const compose = (runs: DocumentRun[][], col: number) => wrap(runs, columns[col] - 2 * padding);
    const cells: Row["cells"] = [compose(row.learning, 0), compose(row.associations, 1)];
    return { cells, offset: 0, count: Math.max(1, ...cells.map(lines => lines.length)) };
  });

  function drawCells(cells: Line[][], x: number, top: number, rowHeight: number, fill: string, color: string) {
    let left = x;
    cells.forEach((lines, col) => {
      doc.setFillColor(fill).setDrawColor(style.colors.border).setLineWidth(0.15);
      doc.rect(left, top, columns[col], rowHeight, "FD");
      lines.forEach((line, index) =>
        drawLine(line, left + padding, top + padding + index * step, columns[col] - 2 * padding, color));
      left += columns[col];
    });
  }

  function drawHeading(x: number, top: number) {
    drawCells(head, x, top, headHeight, style.colors.accent, style.colors.white);
  }

  function drawRow(row: Row, count: number, index: number, x: number, top: number) {
    const height = count * step + 2 * padding;
    drawCells(row.cells.map(lines => lines.slice(row.offset, row.offset + count)), x, top, height,
      index % 2 ? style.colors.stripe : style.colors.white, style.colors.text);
    row.offset += count;
    return top + height;
  }

  const rowHeight = (row: Row) => row.count * step + 2 * padding;
  if (compact) {
    let start = 0;
    while (start < rows.length) {
      const left = margin;
      const right = margin + tableWidth + style.compactGap;
      if (y + headHeight + rowHeight(rows[start]) > limit) newPage();
      const capacity = limit - y - headHeight;
      let middle = start;
      let usedLeft = 0;
      while (middle < rows.length && usedLeft + rowHeight(rows[middle]) <= capacity) usedLeft += rowHeight(rows[middle++]);
      if (middle === start) throw new PdfContentError("Compact PDF row exceeds a page");
      let end = middle;
      let usedRight = 0;
      while (end < rows.length && usedRight + rowHeight(rows[end]) <= capacity) usedRight += rowHeight(rows[end++]);
      while (end === rows.length && middle > start + 1 && usedLeft - usedRight > rowHeight(rows[middle - 1])) {
        const moved = rowHeight(rows[--middle]);
        usedLeft -= moved;
        usedRight += moved;
      }
      drawHeading(left, y);
      let top = y + headHeight;
      for (let i = start; i < middle; i++) top = drawRow(rows[i], rows[i].count, i, left, top);
      if (middle < end) {
        drawHeading(right, y);
        top = y + headHeight;
        for (let i = middle; i < end; i++) top = drawRow(rows[i], rows[i].count, i, right, top);
      }
      start = end;
      if (start < rows.length) newPage();
    }
  } else {
    let headingOnPage = false;
    const fullPageRows = Math.floor((limit - margin - headHeight - 2 * padding) / step);
    rows.forEach((row, index) => {
      while (row.offset < row.count) {
        const remaining = row.count - row.offset;
        const available = Math.floor((limit - y - (headingOnPage ? 0 : headHeight) - 2 * padding) / step);
        if (available < 1 || (row.offset === 0 && remaining <= fullPageRows && available < remaining)) {
          newPage();
          headingOnPage = false;
          continue;
        }
        if (!headingOnPage) {
          drawHeading(margin, y);
          y += headHeight;
          headingOnPage = true;
        }
        const take = Math.min(available, remaining);
        y = drawRow(row, take, index, margin, y);
      }
    });
  }

  for (let page = 1; page <= doc.getNumberOfPages(); page++) {
    doc.setPage(page);
    const footer = wrap([[{ text: model.footer + "  |  " + page, style: "small" }]], pageWidth)[0];
    const footerWidth = footer.glyphs.reduce((sum, item) => sum + item.width, 0);
    drawLine(footer, width - margin - footerWidth, height - 12, footerWidth, style.colors.secondary);
  }
  return doc.output("arraybuffer");
}
