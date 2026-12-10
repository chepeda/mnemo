import {
  AlignmentType, BorderStyle, Document, Footer, PageNumber, PageOrientation, Packer,
  Paragraph, ShadingType, Tab, Table, TableCell, TableLayoutType, TableRow, TextRun,
  VerticalAlign, WidthType,
} from "docx";
import { hasRtlText, isRtlText, sourceLines, textClusters, type DocumentModel, type DocumentRow, type DocumentRun } from "./createDocumentModel";
import { documentStyles as style, MM_TO_PT } from "./documentStyles";

const twips = (mm: number) => Math.round(mm * MM_TO_PT * 20);
const rgb = (color: string) => color.slice(1);
const padding = twips(style.padding);
const lineSpacing = style.lineHeight * 240;

function text(value: string, points: number, color: string, bold = false) {
  // Plain paragraphs also support user-supplied newlines in the document title.
  return new Paragraph({
    spacing: { after: 60, line: lineSpacing },
    bidirectional: isRtlText(value),
    alignment: isRtlText(value) ? AlignmentType.RIGHT : AlignmentType.LEFT,
    children: styledRuns(value, { points, color, bold, font: style.fonts.sans }),
  });
}

function styledRuns(value: string, options: { points: number; color: string; bold: boolean; font: string }) {
  return sourceLines(value).flatMap((line, index) => {
    const runs: TextRun[] = index === 0 ? [] : [new TextRun({ break: 1 })];
    let segment = "";
    let rtl = false;
    let font = options.font;
    const flush = () => {
      if (!segment) return;
      runs.push(new TextRun({
        children: segment.split(/(\t)/u).filter(Boolean).map(part => part === "\t" ? new Tab() : part),
        font, size: options.points * 2,
        sizeComplexScript: options.points * 2, color: rgb(options.color),
        bold: options.bold, boldComplexScript: options.bold, rightToLeft: rtl || undefined,
      }));
      segment = "";
    };
    for (const cluster of textClusters(line)) {
      const nextRtl = hasRtlText(cluster);
      const nextFont = /\p{Script=Hebrew}/u.test(cluster) ? style.fonts.hebrew :
        options.font !== style.fonts.mono && /\p{Sm}/u.test(cluster) ? style.fonts.math : options.font;
      if (segment && (rtl !== nextRtl || font !== nextFont)) flush();
      rtl = nextRtl;
      font = nextFont;
      segment += cluster;
    }
    flush();
    return runs;
  });
}

function bodyParagraph(runs: DocumentRun[]) {
  const rtl = isRtlText(runs.map(run => run.text).join(""));
  return new Paragraph({
    bidirectional: rtl,
    alignment: rtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
    spacing: { before: 0, after: 0, line: lineSpacing },
    children: runs.flatMap(run => styledRuns(run.text, {
      points: style.points[run.style], color: style.colors.text,
      bold: run.style === "sign",
      font: run.style === "code" ? style.fonts.mono : style.fonts.sans,
    })),
  });
}

const border = { style: BorderStyle.SINGLE, size: 4, color: rgb(style.colors.border) };
const tableBorders = { top: border, bottom: border, left: border, right: border,
  insideHorizontal: border, insideVertical: border };
const noBorder = { style: BorderStyle.NONE };
const noBorders = { top: noBorder, bottom: noBorder, left: noBorder, right: noBorder,
  insideHorizontal: noBorder, insideVertical: noBorder };

function associationTable(model: DocumentModel, rows: DocumentRow[], width: number, offset = 0) {
  const first = Math.round(width * model.layout.proportions[0]);
  const columns = [first, width - first];
  const cell = (children: Paragraph[], index: number, fill: string) => new TableCell({
    children,
    width: { size: columns[index], type: WidthType.DXA },
    verticalAlign: VerticalAlign.TOP,
    margins: { top: padding, bottom: padding, left: padding, right: padding },
    shading: { type: ShadingType.CLEAR, fill: rgb(fill) },
  });
  return new Table({
    width: { size: width, type: WidthType.DXA },
    layout: TableLayoutType.FIXED,
    columnWidths: columns,
    borders: tableBorders,
    rows: [
      new TableRow({
        tableHeader: true, cantSplit: true,
        children: model.headings.map((label, index) =>
          cell([text(label, style.points.header, style.colors.white, true)], index, style.colors.accent)),
      }),
      ...rows.map((row, index) => {
        const fill = (offset + index) % 2 ? style.colors.stripe : style.colors.white;
        return new TableRow({
          cantSplit: true,
          children: [row.learning, row.associations].map((paragraphs, column) =>
            cell(paragraphs.length ? paragraphs.map(bodyParagraph) : [new Paragraph("")], column, fill)),
        });
      }),
    ],
  });
}

export async function serializeDocx(model: DocumentModel): Promise<ArrayBuffer> {
  const { layout } = model;
  const width = twips(layout.width - 2 * layout.margin);
  const children: (Paragraph | Table)[] = [
    text("MNEMO", style.points.small, style.colors.accent, true),
    text(model.title, style.points.title, style.colors.text, true),
    text(model.category, style.points.section, style.colors.accent, true),
    ...model.details.map(detail => text(detail, style.points.small, style.colors.secondary)),
  ];

  if (layout.template !== "compact") {
    children.push(associationTable(model, model.rows, width));
  } else {
    const gap = twips(style.compactGap);
    const half = Math.floor((width - gap) / 2);
    function outerCell(content: (Paragraph | Table)[], size: number) {
      return new TableCell({
        children: content, width: { size, type: WidthType.DXA },
        margins: { top: 0, bottom: 0, left: 0, right: 0 },
        verticalAlign: VerticalAlign.TOP,
      });
    }
    let offset = 0;
    for (const [pageIndex, page] of model.compactPages.entries()) {
      if (pageIndex > 0) children.push(new Paragraph({ pageBreakBefore: true, spacing: { line: 20, after: 0 } }));
      // Separate nested tables keep the content order left, then right in OOXML.
      const left = associationTable(model, page.left, half, offset);
      const right = page.right.length ? associationTable(model, page.right, half, offset + page.left.length) : null;
      children.push(new Table({
        width: { size: width, type: WidthType.DXA }, layout: TableLayoutType.FIXED,
        columnWidths: [half, gap, width - half - gap], borders: noBorders,
        rows: [new TableRow({
          cantSplit: true, children: [
            outerCell([left], half),
            outerCell([new Paragraph("")], gap),
            outerCell(right ? [right] : [new Paragraph("")], width - half - gap),
          ],
        })],
      }));
      offset += page.left.length + page.right.length;
    }
  }

  return Packer.toArrayBuffer(new Document({
    styles: { default: { document: { run: { font: style.fonts.sans, size: style.points.body * 2 } } } },
    sections: [{
      properties: { page: {
        // docx swaps these base dimensions when LANDSCAPE is selected.
        size: {
          width: twips(style.page.width), height: twips(style.page.height),
          orientation: layout.orientation === "landscape" ? PageOrientation.LANDSCAPE : PageOrientation.PORTRAIT,
        },
        margin: {
          top: twips(layout.margin), bottom: twips(layout.margin),
          left: twips(layout.margin), right: twips(layout.margin), footer: twips(10),
        },
      } },
      children,
      footers: { default: new Footer({ children: [new Paragraph({
        alignment: AlignmentType.RIGHT,
        children: [new TextRun({
          children: [model.footer + "  |  ", PageNumber.CURRENT],
          font: style.fonts.sans, size: style.points.small * 2, color: rgb(style.colors.secondary),
        })],
      })] }) },
    }],
  }));
}
