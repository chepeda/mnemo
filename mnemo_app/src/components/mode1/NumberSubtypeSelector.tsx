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

export default function NumberSubtypeSelector({
  selectedSubtype,
  disabledSubtypes,
  onSelect,
}: Props) {
  const { t } = useI18n();
  const styles = useThemedStyles(baseStyles);
  return (
    <View style={styles.modeRow}>
      <Pressable
        style={[
          styles.modeButton,

          selectedSubtype ===
            "zeroToHundred" &&
            styles.modeButtonSelected,

          disabledSubtypes.has(
            "zeroToHundred"
          ) &&
            styles.disabled,
        ]}
        disabled={
          disabledSubtypes.has(
            "zeroToHundred"
          )
        }
        onPress={() =>
          onSelect(
            "zeroToHundred"
          )
        }
      >
        <Text
          style={[
            styles.modeTitle,

            selectedSubtype ===
              "zeroToHundred" &&
              styles.selectedText,
          ]}
        >
          0 – 100
        </Text>

        <Text
          style={[
            styles.modeSubtitle,

            selectedSubtype ===
              "zeroToHundred" &&
              styles.selectedText,
          ]}
        >
          +1
        </Text>
      </Pressable>

      <Pressable
        style={[
          styles.modeButton,

          selectedSubtype ===
            "thousands" &&
            styles.modeButtonSelected,

          disabledSubtypes.has(
            "thousands"
          ) &&
            styles.disabled,
        ]}
        disabled={
          disabledSubtypes.has(
            "thousands"
          )
        }
        onPress={() =>
          onSelect(
            "thousands"
          )
        }
      >
        <Text
          style={[
            styles.modeTitle,

            selectedSubtype ===
              "thousands" &&
              styles.selectedText,
          ]}
        >
          {t("mode1.numberRangeThousands")}
        </Text>

        <Text
          style={[
            styles.modeSubtitle,

            selectedSubtype ===
              "thousands" &&
              styles.selectedText,
          ]}
        >
          {t("mode1.numberStepThousands")}
        </Text>
      </Pressable>
    </View>
  );
}

const baseStyles = StyleSheet.create({
    modeRow: {
      flexDirection: "row",
      gap: 12,
      marginBottom: 18,
    },

    modeButton: {
      flex: 1,
      padding: 16,
      borderWidth: 1,
      borderColor: "#cccccc",
      backgroundColor: "white",
      borderRadius: 25,
      alignItems: "center",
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