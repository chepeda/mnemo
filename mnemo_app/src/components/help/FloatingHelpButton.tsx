import { useEffect, useState } from "react";
import { isPhoneLayout } from "../../utils/phoneLayout";
import { Keyboard, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useHelp } from "../../context/HelpContext";
import { useI18n } from "../../i18n";
import { typography } from "../../styles/typography";
import { useThemePalette } from "../../theme/useThemeStyles";

/**
 * H1: fixed in the viewport, not inside a scrolling list or drawer.
 * The points and popovers follow in H2. Visible notice makes H1 testable.
 */
export default function FloatingHelpButton() {
  const { isHelpMode, selectedHelpId, toggleHelp } = useHelp();
  const palette = useThemePalette();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const viewport = useWindowDimensions();
  const compactPhone = isPhoneLayout(viewport);
  const [keyboard, setKeyboard] = useState<number | null>(null);
  useEffect(() => {
    if (!compactPhone) return;
    if (Platform.OS !== "web") {
      const shown = Keyboard.addListener("keyboardDidShow", () => setKeyboard(0));
      const hidden = Keyboard.addListener("keyboardDidHide", () => setKeyboard(null));
      return () => { shown.remove(); hidden.remove(); };
    }
    const visual = window.visualViewport;
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const input = document.activeElement;
        if (!(input instanceof HTMLInputElement || input instanceof HTMLTextAreaElement)) {
          setKeyboard(null);
          return;
        }
        // Some mobile browsers pan the visual viewport without resizing the page.
        const inset = visual && visual.scale === 1 ? Math.max(0, window.innerHeight - visual.height) : 0;
        setKeyboard(inset || null);
        const box = input.getBoundingClientRect();
        const top = visual?.offsetTop ?? 0;
        if (box.bottom > top + (visual?.height ?? window.innerHeight) - 8 || box.top < top + 60) {
          input.scrollIntoView({ block: "center", inline: "nearest" });
        }
      });
    };
    update();
    document.addEventListener("focusin", update);
    document.addEventListener("focusout", update);
    visual?.addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("focusin", update);
      document.removeEventListener("focusout", update);
      visual?.removeEventListener("resize", update);
    };
  }, [compactPhone]);

  if (compactPhone && keyboard !== null && !isHelpMode) {
    return <View pointerEvents="none" style={{ height: keyboard }} />;
  }


  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.floatingRoot,
        compactPhone ? {
          position: "relative", backgroundColor: palette.background,
          paddingRight: insets.right + 12, paddingTop: 4, paddingBottom: insets.bottom + 6,
        } : { right: insets.right + 18, bottom: insets.bottom + 18 },
      ]}
    >
      {isHelpMode && !selectedHelpId && (
        <View
          accessibilityRole="text"
          style={[
            styles.notice,
            compactPhone && { position: "absolute", bottom: insets.bottom + 46, right: insets.right + 12 },
            { backgroundColor: palette.panel, borderColor: palette.borderStrong },
          ]}
        >
          <Text style={[styles.noticeText, { color: palette.text }]}>
            {t("help.activeNotice")}
          </Text>
        </View>
      )}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t(isHelpMode ? "help.close" : "help.open")}
        accessibilityState={{ expanded: isHelpMode }}
        onPress={toggleHelp}
        style={({ pressed }) => [
          styles.button,
          compactPhone && styles.nativeButton,
          {
            backgroundColor: palette.action,
            borderColor: isHelpMode ? palette.accent : palette.borderStrong,
            opacity: pressed ? 0.85 : 1,
          },
        ]}
      >
        <Text style={[styles.symbol, { color: palette.actionText }]}>
          {isHelpMode ? "×" : "?"}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  floatingRoot: {
    position: "absolute",
    zIndex: 30,
    elevation: 30,
    alignItems: "flex-end",
  },
  button: {
    width: 50,
    height: 50,
    borderRadius: 25,
    borderWidth: 2,
    justifyContent: "center",
    alignItems: "center",
  },
  nativeButton: { width: 44, height: 44, borderRadius: 22 },
  symbol: {
    fontSize: 27,
    lineHeight: 32,
    fontFamily: typography.labelStrong.fontFamily,
    textAlign: "center",
  },
  notice: {
    maxWidth: 250,
    marginBottom: 10,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 10,
  },
  noticeText: {
    ...typography.caption,
    fontSize: 13,
    lineHeight: 19,
  },
});
