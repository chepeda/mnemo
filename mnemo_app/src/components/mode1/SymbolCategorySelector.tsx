import { useThemedStyles } from "../../theme/useThemeStyles";
import { typography } from "../../styles/typography";
import { useI18n } from "../../i18n";
import { useHelp } from "../../context/HelpContext";
import HelpSpot from "../help/HelpSpot";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import type { TranslationKey } from "../../i18n";

import type {
  SymbolCategory,
} from "../../types/lists";

const CATEGORY_OPTIONS: {
  key: SymbolCategory;
  labelKey: TranslationKey;
}[] = [
  {
    key: "general",
    labelKey: "mode1.category.general",
  },
  {
    key: "famousPeople",
    labelKey: "mode1.category.famousPeople",
  },
  {
    key: "fictionalCharacters",
    labelKey: "mode1.category.fictionalCharacters",
  },
  {
    key: "superheroes",
    labelKey: "mode1.category.superheroes",
  },
];

type Props = {
  expanded: boolean;
  onToggleExpanded: () => void;

  enabledCategories:
    SymbolCategory[];

  onToggle:
    (
      category: SymbolCategory
    ) => void;
};

export default function
SymbolCategorySelector({
  expanded,
  onToggleExpanded,
  enabledCategories,
  onToggle,
}: Props) {
  const { t } = useI18n();
  const { isHelpMode } = useHelp();
  const styles = useThemedStyles(baseStyles);
  return (
    <View
      style={
        styles.categoryArea
      }
    >
      <View style={styles.headingAnchor}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("mode1.symbolTypes")}
        accessibilityState={{ expanded }}
        onPress={isHelpMode ? undefined : onToggleExpanded}
        style={styles.categoryHeadingButton}
      >
        <View
          style={[
            styles.headingChevron,
            expanded && styles.headingChevronExpanded,
          ]}
        />
        <Text style={styles.categoryHeading}>
          {t("mode1.symbolTypes")}
        </Text>
      </Pressable>
      <HelpSpot id="mode1.categories" />
      </View>

{/*
      <Text
        style={
          styles.categoryDescription
        }
      >
        Allgemein verwendet konkrete,
        bildhafte Begriffe aus verschiedenen
        Alltagsbereichen. Zusätzliche
        Symbol-Typen können aktiviert werden.
      </Text>
*/}

      {expanded && (
      <View
        style={
          styles.categoryGrid
        }
      >
        {CATEGORY_OPTIONS.map(
          (category) => {
            const selected =
              enabledCategories.includes(
                category.key
              );

            return (
              <Pressable
                key={
                  category.key
                }
                style={[
                  styles.categoryButton,

                  selected &&
                    styles.categoryButtonSelected,
                ]}
                disabled={isHelpMode}
                onPress={() =>
                  onToggle(
                    category.key
                  )
                }
              >
                <Text
                  style={[
                    styles.categoryButtonText,

                    selected &&
                      styles.categoryButtonTextSelected,
                  ]}
                >
                  {t(category.labelKey)}
                </Text>
              </Pressable>
            );
          }
        )}
      </View>
      )}
    </View>
  );
}

const baseStyles = StyleSheet.create({
    headingAnchor: { alignSelf: "flex-start", position: "relative" },
    categoryArea: {
      marginBottom: 18,
    },

    categoryHeadingButton: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      minHeight: 40,
      marginBottom: 7,
      alignSelf: "flex-start",
      paddingRight: 14,
    },

    headingChevron: {
      width: 9,
      height: 9,
      borderTopWidth: 2,
      borderRightWidth: 2,
      borderColor: "#555555",
      transform: [{ rotate: "45deg" }],
      marginLeft: 3,
    },

    headingChevronExpanded: {
      transform: [{ rotate: "135deg" }],
    },

    categoryHeading: {
      ...typography.sectionTitle,
    },

    categoryDescription: {

      ...typography.label,
      opacity: 0.65,
      marginBottom: 10,
    },

    categoryGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
    },

    categoryButton: {
      backgroundColor: "white",
      borderWidth: 1,
      borderColor: "#cccccc",
      borderRadius: 20,
      paddingHorizontal: 12,
      paddingVertical: 8,
    },

    categoryButtonSelected: {
      backgroundColor: "#222222",
      borderColor: "#222222",
    },

    categoryButtonText: {

      ...typography.captionStrong,

    },

    categoryButtonTextSelected: {
      color: "white",
    },
  });