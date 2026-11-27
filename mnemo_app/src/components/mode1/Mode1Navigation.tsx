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
  Mode1View,
} from "../../types/mode1";

type Props = {
  selection: Mode1View;

  disabled: boolean;

  onCreatePress: () => void;

  onSavedPress: () => void;
};

export default function Mode1Navigation({
  selection,
  onCreatePress,
  onSavedPress,
  disabled,
}: Props) {
  const { t } = useI18n();
  const styles = useThemedStyles(baseStyles);
  return (
    <View style={styles.mode1NavRow}>
      <Pressable
        style={[
          styles.mode1NavButton,

          selection === "create" &&
            styles.mode1NavButtonSelected,

          disabled &&
            styles.disabled,
        ]}
        disabled={
          disabled
        }
        onPress={
          onCreatePress
        }
      >
        <Text
          style={[
            styles.mode1NavText,

            selection === "create" &&
              styles.selectedText,
          ]}
        >
          {t("mode1.createList")}
        </Text>
      </Pressable>

      <Pressable
        style={[
          styles.mode1NavButton,

          selection === "saved" &&
            styles.mode1NavButtonSelected,

          disabled &&
            styles.disabled,
        ]}
        disabled={
          disabled
        }
        onPress={
          onSavedPress
        }
      >
        <Text
          style={[
            styles.mode1NavText,

            selection === "saved" &&
              styles.selectedText,
          ]}
        >
          {t("mode1.savedLists")}
        </Text>
      </Pressable>
    </View>
  );
}

const baseStyles = StyleSheet.create({
    mode1NavRow: {
      flexDirection: "row",
      gap: 10,
      marginBottom: 22,
    },

    mode1NavButton: {
      flex: 1,
      paddingVertical: 14,
      paddingHorizontal: 12,
      borderWidth: 2,
      borderColor: "#cccccc",
      backgroundColor: "white",
      borderRadius: 12,
      alignItems: "center",
    },

    mode1NavButtonSelected: {
      backgroundColor: "#222222",
      borderColor: "#222222",
    },

    disabled: {
      opacity: 0.4,
    },

    mode1NavText: {

      ...typography.bodyStrong,

      textAlign: "center",
    },

    selectedText: {
      color: "white",
    },
  });