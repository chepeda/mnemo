import { Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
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
  const { width } = useWindowDimensions();
  const compactNative = Platform.OS !== "web" && width < 600;

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.floatingRoot,
        { right: insets.right + (compactNative ? 12 : 18), bottom: insets.bottom + (compactNative ? 12 : 18) },
      ]}
    >
      {isHelpMode && !selectedHelpId && (
        <View
          accessibilityRole="text"
          style={[
            styles.notice,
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
          compactNative && styles.nativeButton,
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
