import { useRef } from "react";
import { Pressable, StyleSheet, View, type ViewInstance } from "react-native";

import { useHelp } from "../../context/HelpContext";
import { useI18n } from "../../i18n";
import { useThemePalette } from "../../theme/useThemeStyles";
import { HELP_TOPICS, type HelpTopicId } from "./helpTopics";

type Props = { id: HelpTopicId };

/**
 * Mount inside a relatively positioned element. Its dot moves naturally with
 * the element when the page scrolls and does not occupy layout space.
 */
export default function HelpSpot({ id }: Props) {
  const { isHelpMode, selectedHelpId, selectHelp } = useHelp();
  const palette = useThemePalette();
  // Terrakotta-Leuchtpunkt benoetigt auf Sandbeige mehr Kontrast (>= 3:1).
  // Alle anderen Designs behalten ihren bisherigen Akzent.
  const helpAccent = palette.id === "warmBeige" ? palette.action : palette.accent;
  const { language } = useI18n();
  const pointRef = useRef<ViewInstance>(null);

  if (!isHelpMode) return null;

  const openHelp = () => {
    if (selectedHelpId === id) {
      selectHelp(null);
      return;
    }
    pointRef.current?.measureInWindow((x, y, width, height) => {
      if ([x, y, width, height].every(Number.isFinite)) {
        selectHelp(id, { x, y, width, height });
      }
    });
  };

  return (
    <View pointerEvents="box-none" style={styles.position}>
      <View ref={pointRef} collapsable={false}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={(HELP_TOPICS[id] as { de: { title: string }; en: { title: string } })[language].title}
          accessibilityState={{ selected: selectedHelpId === id }}
          onPress={openHelp}
          hitSlop={5}
          style={({ pressed }) => [
            styles.spot,
            {
              backgroundColor: palette.card,
              borderColor: helpAccent,
              shadowColor: helpAccent,
              opacity: pressed ? 0.82 : 1,
            },
          ]}
        >
          <View style={[styles.core, { backgroundColor: helpAccent }]} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  position: {
    position: "absolute",
    right: -6,
    top: -6,
    zIndex: 9,
    elevation: 9,
  },
  spot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 8,
    elevation: 6,
  },
  core: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
});
