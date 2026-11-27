import { useThemedStyles } from "../../theme/useThemeStyles";
import { typography } from "../../styles/typography";
import { useI18n } from "../../i18n";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import type {
  ListType,
} from "../../types/lists";

type Props = {
  selectedListType: ListType;

  expanded: boolean;
  onToggleExpanded: () => void;

  disabledListTypes: {
    numbers: boolean;
    letters: boolean;
    science: boolean;
  };

  onSelect:
    (
      listType: ListType
    ) => void;
};

export default function
ListTypeSelector({
  selectedListType,
  onSelect,
  disabledListTypes,
  expanded,
  onToggleExpanded,
}: Props) {
  const { t } = useI18n();
  const styles = useThemedStyles(baseStyles);
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("mode1.listType")}
        accessibilityState={{ expanded }}
        onPress={onToggleExpanded}
        style={styles.headingButton}
      >
        <View
          style={[
            styles.headingChevron,
            expanded && styles.headingChevronExpanded,
          ]}
        />
        <Text style={styles.typeHeading}>
          {t("mode1.listType")}
        </Text>
      </Pressable>

      {expanded && (
        <View style={styles.typeRow}>
        <Pressable
          style={[
            styles.typeButton,

            selectedListType ===
              "numbers" &&
              styles.typeButtonSelected,

            disabledListTypes.numbers &&
              styles.disabled,
          ]}
          disabled={
            disabledListTypes.numbers
          }
          onPress={() =>
            onSelect(
              "numbers"
            )
          }
        >
          <Text
            style={[
              styles.typeTitle,

              selectedListType ===
                "numbers" &&
                styles.selectedText,
            ]}
          >
            {t("mode1.numbers")}
          </Text>
        </Pressable>

        <Pressable
          style={[
            styles.typeButton,

            selectedListType ===
              "letters" &&
              styles.typeButtonSelected,

            disabledListTypes.letters &&
              styles.disabled,
          ]}
          disabled={
            disabledListTypes.letters
          }
          onPress={() =>
            onSelect(
              "letters"
            )
          }
        >
          <Text
            style={[
              styles.typeTitle,

              selectedListType ===
                "letters" &&
                styles.selectedText,
            ]}
          >
            {t("mode1.letters")}
          </Text>
        </Pressable>

        <Pressable
          style={[
            styles.typeButton,

            selectedListType ===
              "science" &&
              styles.typeButtonSelected,
            disabledListTypes.science &&
              styles.disabled,
          ]}
          disabled={
            disabledListTypes.science
          }
          onPress={() =>
            onSelect(
              "science"
            )
          }
        >
          <Text
            style={[
              styles.typeTitle,

              selectedListType ===
                "science" &&
                styles.selectedText,
            ]}
          >
            {t("mode1.science")}
          </Text>
        </Pressable>
        </View>
      )}
    </>
  );
}

const baseStyles = StyleSheet.create({
    headingButton: {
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

    typeHeading: {

      ...typography.sectionTitle,

    },

    typeRow: {
      flexDirection: "row",
      gap: 8,
      marginBottom: 12,
    },

    typeButton: {
      flex: 1,
      minHeight: 54,
      paddingHorizontal: 8,
      paddingVertical: 12,
      borderWidth: 1,
      borderColor: "#cccccc",
      backgroundColor: "white",
      borderRadius: 25,
      alignItems: "center",
      justifyContent: "center",
    },

    typeButtonSelected: {
      backgroundColor: "#222222",
      borderColor: "#222222",
    },

    typeTitle: {

      ...typography.bodyStrong,

      textAlign: "center",
    },

    selectedText: {
      color: "white",
    },

    disabled: {
      opacity: 0.4,
    },
  });