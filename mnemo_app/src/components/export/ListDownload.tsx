import { useEffect, useRef, useState } from "react";
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useHelp } from "../../context/HelpContext";
import { useI18n, type TranslationKey } from "../../i18n";
import { isNativeExportAvailable, shareExportFile } from "../../services/export/exportFile.native";
import { exportList, type ExportFile } from "../../services/export/exportList";
import { typography } from "../../styles/typography";
import { useThemePalette } from "../../theme/useThemeStyles";
import type { ListDownloadProps, TextExportFormat } from "../../types/export";
import ExportFormatIcon from "./ExportFormatIcon";
import ExportIcon from "./ExportIcon";

const formats = [
  ["txt", "export.txt"], ["csv", "export.csv"], ["json", "export.json"],
] as const satisfies readonly (readonly [TextExportFormat, TranslationKey])[];

let sharing = false;

export default function ListDownload({ createSnapshot, disabled }: ListDownloadProps) {
  const { t } = useI18n();
  const { isHelpMode } = useHelp();
  const palette = useThemePalette();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [focusedFormat, setFocusedFormat] = useState<TextExportFormat | null>(null);
  const [notice, setNotice] = useState<"export.noList" | "export.failed" | "export.sharingUnavailable" | null>(null);
  const unavailable = disabled || isHelpMode || busy;
  const pending = useRef<ExportFile | null>(null);

  useEffect(() => () => {
    if (pending.current) { pending.current = null; sharing = false; }
  }, []);

  async function deliverPending() {
    const file = pending.current;
    if (!file) return;
    pending.current = null;
    try {
      if (!await isNativeExportAvailable()) { setNotice("export.sharingUnavailable"); return; }
      await shareExportFile(file, t("export.exportAs"));
    } catch {
      setNotice("export.failed");
    } finally {
      sharing = false;
      setBusy(false);
    }
  }

  function select(format: TextExportFormat) {
    if (sharing) return;
    setOpen(false);
    setNotice(null);
    try {
      const snapshot = createSnapshot();
      if (!snapshot) { setNotice("export.noList"); return; }
      pending.current = exportList(snapshot, format);
      sharing = true;
      setBusy(true);
      // iOS must finish dismissing the modal before presenting the share sheet.
      if (Platform.OS !== "ios") requestAnimationFrame(() => { void deliverPending(); });
    } catch {
      setNotice("export.failed");
    }
  }

  return (
    <View style={styles.anchor}>
      <Pressable accessibilityRole="button" accessibilityLabel={t("export.export")}
        accessibilityState={{ disabled: unavailable, expanded: open, busy }} disabled={unavailable}
        onPress={() => { setNotice(null); setFocusedFormat(null); setOpen(true); }}
        style={[styles.trigger, { borderColor: palette.borderStrong, backgroundColor: palette.card },
          unavailable && styles.disabled]}>
        <ExportIcon color={palette.text} />
      </Pressable>
      {(busy || notice) && <Text accessibilityLiveRegion="polite" accessibilityRole={notice ? "alert" : undefined}
        style={[styles.notice, { color: notice ? palette.danger : palette.text, backgroundColor: palette.panel }]}>
        {t(notice ?? "export.inProgress")}
      </Text>}
      <Modal transparent animationType={Platform.OS === "ios" ? "fade" : "none"} visible={open && !unavailable}
        onDismiss={() => { if (Platform.OS === "ios") void deliverPending(); }} onRequestClose={() => setOpen(false)}>
        <View style={styles.overlay}>
          <Pressable accessibilityRole="button" accessibilityLabel={t("common.cancel")}
            style={StyleSheet.absoluteFill} onPress={() => setOpen(false)} />
          <View accessibilityViewIsModal style={[styles.panel, {
            backgroundColor: palette.panel, borderColor: palette.borderStrong,
          }]}>
            <ScrollView keyboardShouldPersistTaps="handled">
              <Text accessibilityRole="header" style={[styles.heading, { color: palette.textMuted }]}>{t("export.exportAs")}</Text>
              {formats.map(([format, key]) => (
                <Pressable key={format} accessibilityRole="button" onPress={() => select(format)}
                  onFocus={() => setFocusedFormat(format)} onBlur={() => setFocusedFormat(null)}
                  style={({ pressed }) => [styles.option,
                    pressed && { backgroundColor: palette.border },
                    focusedFormat === format && { outlineColor: palette.text, outlineStyle: "solid", outlineWidth: 2, outlineOffset: -2 },
                  ]}>
                  <ExportFormatIcon format={format} palette={palette} />
                  <Text style={[typography.button, { color: palette.text }]}>{t(key)} (.{format})</Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  anchor: { flexShrink: 0, position: "relative" },
  trigger: { minWidth: 44, minHeight: 44, borderWidth: 1, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  disabled: { opacity: 0.5 },
  overlay: { flex: 1, padding: 20, justifyContent: "center", alignItems: "center", backgroundColor: "rgba(0,0,0,0.35)" },
  panel: { width: "100%", maxWidth: 320, maxHeight: "80%", borderWidth: 1, borderRadius: 8, padding: 8 },
  heading: { ...typography.caption, padding: 8 },
  option: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 44, paddingHorizontal: 10, borderRadius: 6 },
  notice: { ...typography.caption, position: "absolute", right: 0, top: 46, width: 220, padding: 8, zIndex: 2 },
});
