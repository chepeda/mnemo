import { useEffect, useRef, useState } from "react";
import { usePathname } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useHelp } from "../../context/HelpContext";
import { useI18n } from "../../i18n";
import { typography } from "../../styles/typography";
import { useThemePalette } from "../../theme/useThemeStyles";
import { getHelpCardPlacement } from "./helpLayout";
import { HELP_TOPICS, type HelpTopicId } from "./helpTopics";

/**
 * H5: position each card using real measured height and viewport safe areas.
 * Long translated texts scroll inside the card rather than running off-screen.
 */
export default function HelpPopover() {
  const { isHelpMode, selectedHelpId, selectedPointRect, selectHelp } = useHelp();
  const { language } = useI18n();
  const palette = useThemePalette();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const [measuredHeight, setMeasuredHeight] = useState<number | undefined>();
  const previousViewport = useRef({ width, height });

  // A previous page's anchor becomes invalid after navigation.
  useEffect(() => {
    selectHelp(null);
  }, [pathname, selectHelp]);

  // Resizing / rotating changes all on-screen anchor coordinates.
  useEffect(() => {
    if (previousViewport.current.width !== width || previousViewport.current.height !== height) {
      previousViewport.current = { width, height };
      selectHelp(null);
    }
  }, [width, height, selectHelp]);

  // Do not reuse a measured height from another topic or language.
  useEffect(() => {
    setMeasuredHeight(undefined);
  }, [selectedHelpId, language]);

  if (!isHelpMode || !selectedHelpId || !selectedPointRect) return null;
  if (!(selectedHelpId in HELP_TOPICS)) return null;

  const topic = HELP_TOPICS[selectedHelpId as HelpTopicId][language];
  const placement = getHelpCardPlacement({
    anchor: selectedPointRect,
    viewportWidth: width,
    viewportHeight: height,
    safeTop: insets.top,
    safeBottom: insets.bottom,
    measuredHeight,
  });

  return (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
      <View
        accessibilityRole="summary"
        onLayout={(event) => {
          const actualHeight = event.nativeEvent.layout.height;
          if (Number.isFinite(actualHeight) && actualHeight > 0 &&
              (measuredHeight === undefined || Math.abs(measuredHeight - actualHeight) > 1)) {
            setMeasuredHeight(actualHeight);
          }
        }}
        style={[
          styles.card,
          {
            width: placement.width,
            maxHeight: placement.maxHeight,
            left: placement.left,
            top: placement.top,
            backgroundColor: palette.panel,
            borderColor: palette.borderStrong,
            shadowColor: "#000000",
          },
        ]}
      >
        <View style={styles.heading}>
          <Text style={[styles.title, { color: palette.text }]}>{topic.title}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={language === "de" ? "Erklärung schließen" : "Close explanation"}
            onPress={() => selectHelp(null)}
            hitSlop={8}
            style={styles.close}
          >
            <Text style={[styles.closeText, { color: palette.text }]}>×</Text>
          </Pressable>
        </View>
        <ScrollView
          nestedScrollEnabled
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator
          style={[styles.bodyScroll, { maxHeight: placement.bodyMaxHeight }]}
        >
          <Text style={[styles.body, { color: palette.textMuted }]}>{topic.body}</Text>
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    position: "absolute",
    zIndex: 35,
    elevation: 35,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 14,
  },
  heading: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 8,
  },
  title: {
    ...typography.sectionTitle,
    flex: 1,
  },
  bodyScroll: {
    flexGrow: 0,
    marginTop: 9,
  },
  body: {
    ...typography.label,
    lineHeight: 21,
  },
  close: {
    width: 28,
    height: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  closeText: {
    fontSize: 25,
    lineHeight: 28,
  },
});
