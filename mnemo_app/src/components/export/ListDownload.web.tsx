import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import ExportFormatIcon from "./ExportFormatIcon";
import ExportIcon from "./ExportIcon";
import { getExportMenuPosition } from "./exportMenuPosition";
import { useHelp } from "../../context/HelpContext";
import { useI18n, type TranslationKey } from "../../i18n";
import { downloadExportFile } from "../../services/export/exportFile.web";
import { PdfContentError } from "../../services/export/document/documentFonts";
import { hasBundledPdfFonts } from "../../services/export/document/pdfAssets";
import { exportDocument, exportList } from "../../services/export/exportList";
import { typography } from "../../styles/typography";
import { useThemePalette } from "../../theme/useThemeStyles";
import type { ExportFormat, ListDownloadProps } from "../../types/export";

const pdfChoice = ["pdf", "export.pdf"] as const;
const choices = [
  ["docx", "export.docx"],
  ["txt", "export.txt"],
  ["csv", "export.csv"],
  ["json", "export.json"],
] as const satisfies readonly (readonly [ExportFormat, TranslationKey])[];
const availableChoices = hasBundledPdfFonts ? [pdfChoice, ...choices] : choices;

type MenuFormat = (typeof availableChoices)[number][0];

const buttonText = { ...typography.button, lineHeight: typography.button.lineHeight + "px" };
const captionText = { ...typography.caption, lineHeight: typography.caption.lineHeight + "px" };

const responsiveStyles = `
  .mnemo-export-trigger { padding: 8px 12px; }
  .mnemo-export-icon { display: none; }
  .mnemo-export-option { background-color: transparent; border: 0; box-shadow: none; }
  @media (hover: hover) {
    .mnemo-export-option:hover { background-color: var(--mnemo-export-hover); }
  }
  .mnemo-export-option:active { background-color: var(--mnemo-export-pressed); }
  .mnemo-export-trigger:focus:not(:focus-visible),
  .mnemo-export-option:focus:not(:focus-visible) { outline: none; }
  .mnemo-export-trigger:focus-visible,
  .mnemo-export-option:focus-visible { outline: 2px solid currentColor; outline-offset: -3px; }
  @media (width < 600px), (width < 960px) and (height <= 480px) {
    .mnemo-export-trigger { padding-inline: 10px; }
    .mnemo-export-label { display: none; }
    .mnemo-export-icon { display: flex; }
  }
`;

function measureMenu(button: HTMLButtonElement) {
  const page = button.ownerDocument;
  const visual = page.defaultView?.visualViewport;
  return getExportMenuPosition(button.getBoundingClientRect(), {
    left: visual?.offsetLeft ?? 0,
    top: visual?.offsetTop ?? 0,
    width: visual?.width ?? page.documentElement.clientWidth,
    height: visual?.height ?? page.documentElement.clientHeight,
  });
}

export default function ListDownload({ createSnapshot, disabled }: ListDownloadProps) {
  const { t } = useI18n();
  const { isHelpMode } = useHelp();
  const palette = useThemePalette();
  const interactionColors = {
    "--mnemo-export-hover": palette.mutedSurface,
    "--mnemo-export-pressed": palette.border,
  };
  const optionsId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const options = useRef<HTMLDivElement>(null);
  const [menu, setMenu] = useState<{ host: HTMLElement; position: NonNullable<ReturnType<typeof measureMenu>> } | null>(null);
  const [error, setError] = useState<"export.noList" | "export.failed" | "export.pdfUnsupported" | null>(null);
  const ongoingExport = useRef(false);
  const [exporting, setExporting] = useState(false);
  const unavailable = disabled || isHelpMode;
  const open = menu !== null && !unavailable;

  useEffect(() => {
    if (unavailable) setMenu(null);
  }, [unavailable]);

  useEffect(() => {
    const button = trigger.current;
    const panel = options.current;
    const page = button?.ownerDocument;
    const view = page?.defaultView;
    if (!open || !button || !panel || !page || !view) return;

    panel.querySelector("button")?.focus({ preventScroll: true });

    const onOutside = (event: Event) => {
      const target = event.target as Node | null;
      if (!button.contains(target) && !panel.contains(target)) setMenu(null);
    };

    const reposition = (event: Event) => {
      if (event.target === panel) return;
      const position = measureMenu(button);
      setMenu(position ? { host: page.body, position } : null);
    };

    const visual = view.visualViewport;
    page.addEventListener("pointerdown", onOutside, true);
    page.addEventListener("focusin", onOutside);
    view.addEventListener("resize", reposition);
    view.addEventListener("scroll", reposition, true);
    visual?.addEventListener("resize", reposition);
    visual?.addEventListener("scroll", reposition);
    return () => {
      page.removeEventListener("pointerdown", onOutside, true);
      page.removeEventListener("focusin", onOutside);
      view.removeEventListener("resize", reposition);
      view.removeEventListener("scroll", reposition, true);
      visual?.removeEventListener("resize", reposition);
      visual?.removeEventListener("scroll", reposition);
    };
  }, [open]);

  function closeAndFocusTrigger() {
    setMenu(null);
    trigger.current?.focus({ preventScroll: true });
  }

  async function selectFormat(format: MenuFormat) {
    if (ongoingExport.current) return;
    closeAndFocusTrigger();
    setError(null);
    try {
      const snapshot = createSnapshot();
      if (!snapshot) {
        setError("export.noList");
        return;
      }
      if (format === "docx" || format === "pdf") {
        ongoingExport.current = true;
        setExporting(true);
        const loadFonts = format === "pdf"
          ? () => import("../../services/export/document/loadPdfFonts.web").then(module => module.loadPdfFonts(snapshot))
          : undefined;
        downloadExportFile(await exportDocument(snapshot, format, loadFonts));
      } else {
        downloadExportFile(exportList(snapshot, format));
      }
    } catch (error) {
      setError(error instanceof PdfContentError ? "export.pdfUnsupported" : "export.failed");
    } finally {
      ongoingExport.current = false;
      setExporting(false);
    }
  }

  function toggleMenu() {
    if (ongoingExport.current) return;
    setError(null);
    if (open || !trigger.current) {
      setMenu(null);
      return;
    }
    const position = measureMenu(trigger.current);
    if (position) setMenu({ host: trigger.current.ownerDocument.body, position });
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (!open) return;
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      closeAndFocusTrigger();
    } else if (event.key === "Tab" && options.current?.contains(event.target as Node)) {
      const buttons = options.current.querySelectorAll("button");
      const boundary = event.shiftKey ? buttons[0] : buttons[buttons.length - 1];
      if (event.target === boundary) {
        event.preventDefault();
        closeAndFocusTrigger();
      }
    }
  }

  return (
    <div style={{ position: "relative", flexShrink: 0, marginLeft: "auto" }} onKeyDown={handleKeyDown}>
      <style>{responsiveStyles}</style>
      <button ref={trigger} type="button" disabled={unavailable} className="mnemo-export-trigger"
        aria-label={t("export.export")} aria-disabled={exporting || undefined} aria-expanded={open} aria-controls={open ? optionsId : undefined}
        onClick={toggleMenu}
        style={{
          ...buttonText, minHeight: 44, minWidth: 44, borderRadius: 8,
          display: "flex", alignItems: "center", justifyContent: "center",
          border: "1px solid " + palette.borderStrong, color: palette.text, background: palette.card,
          opacity: unavailable || exporting ? 0.5 : 1,
        }}>
        <span className="mnemo-export-label">{t("export.export")}</span>
        <span className="mnemo-export-icon" aria-hidden="true"><ExportIcon color={palette.text} /></span>
      </button>
      {open && menu && createPortal(
        <div ref={options} id={optionsId} role="group" aria-label={t("export.exportAs")}
          style={{
            ...menu.position, ...interactionColors, position: "fixed", zIndex: 100, overflowY: "auto",
            padding: 6, borderRadius: 8, boxSizing: "border-box",
            backgroundColor: palette.panel, border: "1px solid " + palette.borderStrong,
          }}>
          <div style={{ ...captionText, color: palette.textMuted, padding: "4px 8px" }}>
            {t("export.exportAs")}
          </div>
          {availableChoices.map(([format, label]) => (
            <button key={format} type="button" className="mnemo-export-option"
              onClick={() => { void selectFormat(format); }}
              style={{
                ...buttonText, display: "flex", alignItems: "center", gap: 12, width: "100%", minHeight: 44,
                textAlign: "left", padding: "6px 8px", borderRadius: 6, color: palette.text,
              }}>
              <span aria-hidden="true" style={{ display: "flex", flexShrink: 0 }}>
                <ExportFormatIcon format={format} palette={palette} />
              </span>
              <span>{t(label)} (.{format})</span>
            </button>
          ))}
        </div>,
        menu.host,
      )}
      {(exporting || error) && <div role={error ? "alert" : "status"} style={{
        ...captionText, color: error ? palette.danger : palette.text, background: palette.panel, borderRadius: 8, padding: 8,
        position: "absolute", right: 0, top: "calc(100% + 4px)", width: "min(15rem, calc(100vw - 40px))",
        boxSizing: "border-box", zIndex: 2,
      }}>{t(error ?? "export.inProgress")}</div>}
    </div>
  );
}
