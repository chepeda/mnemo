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

import {
  isSciencePathComplete,
} from "../../config/scienceListStructure";

type Props = {
  selectedSubtype: ListSubtype;

  disabledSubtypes:
    Set<ListSubtype>;

  onSelect:
    (
      subtype: ListSubtype
    ) => void;

  onSelectIT:
    () => void;
};

export default function ScienceSubtypeSelector({
  selectedSubtype,
  disabledSubtypes,
  onSelect,
  onSelectIT,
}: Props) {
  const itSelected =
    selectedSubtype ===
      "itSymbols" ||
    selectedSubtype ===
      "bashCommands" ||
    selectedSubtype ===
      "gitBashCommands" ||
    selectedSubtype ===
      "pythonFunctions" ||
    selectedSubtype ===
      "codingSyntax";

    const mathematicsComplete =
      isSciencePathComplete(
        ["mathematics"],
        disabledSubtypes
      );

    const physicsComplete =
      isSciencePathComplete(
        ["physics"],
        disabledSubtypes
      );

    const chemistryComplete =
      isSciencePathComplete(
        ["chemistry"],
        disabledSubtypes
      );

    const itComplete =
      isSciencePathComplete(
        ["it"],
        disabledSubtypes
      );

  const { t } = useI18n();
  const styles = useThemedStyles(baseStyles);
  return (
    <View style={styles.letterGrid}>
      <Pressable
        style={[
          styles.letterButton,

          selectedSubtype ===
            "mathematicalSymbols" &&
            styles.modeButtonSelected,
          mathematicsComplete &&
            styles.disabled,
        ]}
        disabled={
          mathematicsComplete
        }
        onPress={() =>
          onSelect(
            "mathematicalSymbols"
          )
        }
      >
        <Text
          style={[
            styles.modeTitle,

            selectedSubtype ===
              "mathematicalSymbols" &&
              styles.selectedText,
          ]}
        >
          {t("mode1.math")}
        </Text>

        <Text
          style={[
            styles.modeSubtitle,

            selectedSubtype ===
              "mathematicalSymbols" &&
              styles.selectedText,
          ]}
        >
          {t("mode1.mathSubtitle")}
        </Text>
      </Pressable>

      <Pressable
        style={[
          styles.letterButton,

          selectedSubtype ===
            "physicalSymbols" &&
            styles.modeButtonSelected,
          physicsComplete &&
            styles.disabled,
        ]}
        disabled={
          physicsComplete
        }
        onPress={() =>
          onSelect(
            "physicalSymbols"
          )
        }
      >
        <Text
          style={[
            styles.modeTitle,

            selectedSubtype ===
              "physicalSymbols" &&
              styles.selectedText,
          ]}
        >
          {t("mode1.physics")}
        </Text>

        <Text
          style={[
            styles.modeSubtitle,

            selectedSubtype ===
              "physicalSymbols" &&
              styles.selectedText,
          ]}
        >
          {t("mode1.physicsSubtitle")}
        </Text>
      </Pressable>

      <Pressable
        style={[
          styles.letterButton,

          selectedSubtype ===
            "chemicalSymbols" &&
            styles.modeButtonSelected,
          chemistryComplete &&
            styles.disabled,
        ]}
        disabled={
          chemistryComplete
        }
        onPress={() =>
          onSelect(
            "chemicalSymbols"
          )
        }
      >
        <Text
          style={[
            styles.modeTitle,

            selectedSubtype ===
              "chemicalSymbols" &&
              styles.selectedText,
          ]}
        >
          {t("mode1.chemistry")}
        </Text>

        <Text
          style={[
            styles.modeSubtitle,

            selectedSubtype ===
              "chemicalSymbols" &&
              styles.selectedText,
          ]}
        >
          {t("mode1.chemistrySubtitle")}
        </Text>
      </Pressable>

      <Pressable
        style={[
          styles.letterButton,

          itSelected &&
            styles.modeButtonSelected,
          itComplete &&
            styles.disabled,
        ]}
        disabled={
          itComplete
        }
        onPress={
          onSelectIT
        }
      >
        <Text
          style={[
            styles.modeTitle,

            itSelected &&
              styles.selectedText,
          ]}
        >
          IT
        </Text>

        <Text
          style={[
            styles.modeSubtitle,

            itSelected &&
              styles.selectedText,
          ]}
        >
          {t("mode1.itSubtitle")}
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