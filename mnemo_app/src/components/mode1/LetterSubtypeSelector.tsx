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
  ListSubtype,
} from "../../types/lists";

type Props = {
  selectedSubtype: ListSubtype;

  disabledSubtypes:
    Set<ListSubtype>;

  onSelect:
    (
      subtype: ListSubtype
    ) => void;
};

export default function LetterSubtypeSelector({
  selectedSubtype,
  disabledSubtypes,
  onSelect,
}: Props) {
  const { t } = useI18n();
  const styles = useThemedStyles(baseStyles);
  return (
    <View style={styles.letterGrid}>
      <Pressable
        style={[
          styles.letterButton,

          selectedSubtype ===
            "latinUppercase" &&
            styles.modeButtonSelected,

          disabledSubtypes.has(
            "latinUppercase"
          ) &&
            styles.disabled,
        ]}
        disabled={
          disabledSubtypes.has(
            "latinUppercase"
          )
        }
        onPress={() =>
          onSelect(
            "latinUppercase"
          )
        }
      >
        <Text
          style={[
            styles.modeTitle,

            selectedSubtype ===
              "latinUppercase" &&
              styles.selectedText,
          ]}
        >
          {t("mode1.latinUppercase")}
        </Text>

        <Text
          style={[
            styles.modeSubtitle,

            selectedSubtype ===
              "latinUppercase" &&
              styles.selectedText,
          ]}
        >
          A – Z
        </Text>
      </Pressable>

      <Pressable
        style={[
          styles.letterButton,

          selectedSubtype ===
            "latinLowercase" &&
            styles.modeButtonSelected,
          disabledSubtypes.has(
            "latinLowercase"
          ) &&
            styles.disabled,
        ]}
        disabled={
          disabledSubtypes.has(
            "latinLowercase"
          )
        }
        onPress={() =>
          onSelect(
            "latinLowercase"
          )
        }
      >
        <Text
          style={[
            styles.modeTitle,

            selectedSubtype ===
              "latinLowercase" &&
              styles.selectedText,
          ]}
        >
          {t("mode1.latinLowercase")}
        </Text>

        <Text
          style={[
            styles.modeSubtitle,

            selectedSubtype ===
              "latinLowercase" &&
              styles.selectedText,
          ]}
        >
          a – z
        </Text>
      </Pressable>

      <Pressable
        style={[
          styles.letterButton,

          selectedSubtype ===
            "greekUppercase" &&
            styles.modeButtonSelected,
          disabledSubtypes.has(
            "greekUppercase"
          ) &&
            styles.disabled,
        ]}
        disabled={
          disabledSubtypes.has(
            "greekUppercase"
          )
        }
        onPress={() =>
          onSelect(
            "greekUppercase"
          )
        }
      >
        <Text
          style={[
            styles.modeTitle,

            selectedSubtype ===
              "greekUppercase" &&
              styles.selectedText,
          ]}
        >
          {t("mode1.greekUppercase")}
        </Text>

        <Text
          style={[
            styles.modeSubtitle,

            selectedSubtype ===
              "greekUppercase" &&
              styles.selectedText,
          ]}
        >
          Α – Ω
        </Text>
      </Pressable>

      <Pressable
        style={[
          styles.letterButton,

          selectedSubtype ===
            "greekLowercase" &&
            styles.modeButtonSelected,
          disabledSubtypes.has(
            "greekLowercase"
          ) &&
            styles.disabled,
        ]}
        disabled={
          disabledSubtypes.has(
            "greekLowercase"
          )
        }
        onPress={() =>
          onSelect(
            "greekLowercase"
          )
        }
      >
        <Text
          style={[
            styles.modeTitle,

            selectedSubtype ===
              "greekLowercase" &&
              styles.selectedText,
          ]}
        >
          {t("mode1.greekLowercase")}
        </Text>

        <Text
          style={[
            styles.modeSubtitle,

            selectedSubtype ===
              "greekLowercase" &&
              styles.selectedText,
          ]}
        >
          α – ω
        </Text>
      </Pressable>

      <Pressable
        style={[
          styles.letterButton,

          selectedSubtype ===
            "hebrew" &&
            styles.modeButtonSelected,
        ]}
        onPress={() =>
          onSelect(
            "hebrew"
          )
        }
      >
        <Text
          style={[
            styles.modeTitle,

            selectedSubtype ===
              "hebrew" &&
              styles.selectedText,
          ]}
        >
          {t("mode1.hebrew")}
        </Text>

        <Text
          style={[
            styles.modeSubtitle,

            selectedSubtype ===
              "hebrew" &&
              styles.selectedText,
          ]}
        >
          {t("mode1.hebrewSubtitle")}
        </Text>
      </Pressable>
    </View>
  );
}

const baseStyles = StyleSheet.create({
    letterGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 12,
      marginBottom: 18,
    },

    letterButton: {
      flexGrow: 1,
      flexBasis: "45%",
      padding: 16,
      borderWidth: 1,
      borderColor: "#cccccc",
      backgroundColor: "white",
      borderRadius: 25,
      alignItems: "center",
      justifyContent: "center",
      minHeight: 90,
    },

    modeButtonSelected: {
      backgroundColor: "#222222",
      borderColor: "#222222",
    },

    modeTitle: {

      ...typography.bodyStrong,

    },

    modeSubtitle: {

      ...typography.caption,
      marginTop: 4,
      opacity: 0.7,
    },

    selectedText: {
      color: "white",
    },

    disabled: {
      opacity: 0.4,
    },
  });