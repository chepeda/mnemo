import { useThemedStyles, useThemePalette } from "../../theme/useThemeStyles";
import { typography } from "../../styles/typography";
import { localizeKnownAutomaticName } from "../../utils/listName";
import { useI18n } from "../../i18n";
import {
    Modal, ScrollView,
    Pressable,
    StyleSheet,
    Text,
    View,
} from "react-native";

type Props = {
  visible: boolean;

  operatorValue: string;

  mnemonic: string;

  sourceListName: string;

  sourceListType: string;

  onKeep: () => void;

  onCreateNew: () => void;

  onCancel: () => void;
};

export default function
SharedMnemonicDialog({
  visible,
  operatorValue,
  mnemonic,
  sourceListName,
  sourceListType,
  onKeep,
  onCreateNew,
  onCancel,
}: Props) {
  const { t, language } = useI18n();
  const styles = useThemedStyles(baseStyles);
  const palette = useThemePalette();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={
        onCancel
      }
    >
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.overlay}>
        <View
          style={
            styles.dialog
          }
        >
          <Text
            style={
              styles.title
            }
          >
            {t("mode1.sharedTitle")}
          </Text>

            <Text
            style={
                styles.text
            }
            >
            {t("mode1.sharedDescription", { operator: operatorValue, mnemonic })}
            {"\n\n"}
            {t("mode1.sharedOtherList", { name: localizeKnownAutomaticName(sourceListName, language) })}
            {"\n"}
            {t("mode1.sharedListType", { type: sourceListType })}
            </Text>

          <Pressable
            style={
              styles.primaryButton
            }
            onPress={
              onKeep
            }
          >
            <Text
              style={
                styles.primaryButtonText
              }
            >
              {t("mode1.sharedKeep")}
            </Text>
          </Pressable>

          <Pressable
            style={
              styles.secondaryButton
            }
            onPress={
              onCreateNew
            }
          >
            <Text
              style={
                styles.secondaryButtonText
              }
            >
              {t("mode1.sharedNew")}
            </Text>
          </Pressable>

          <Pressable
            style={
              styles.cancelButton
            }
            onPress={
              onCancel
            }
          >
            <Text style={{ color: palette.text }}>
              {t("common.cancel")}
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </Modal>
  );
}

const baseStyles = StyleSheet.create({
    overlay: {
      flexGrow: 1,
      backgroundColor:
        "rgba(0, 0, 0, 0.35)",
      alignItems: "center",
      justifyContent: "center",
      padding: 20,
    },

    dialog: {
      width: "100%",
      maxWidth: 460,
      backgroundColor: "white",
      borderRadius: 12,
      padding: 20,
      gap: 12,
    },

    title: {

      ...typography.sectionTitle,

    },

    text: {

      ...typography.body,

    },

    primaryButton: {
      backgroundColor: "#eeeeee",
      padding: 12,
      borderRadius: 8,
      alignItems: "center",
    },

    primaryButtonText: {

      ...typography.button,
    },

    secondaryButton: {
      backgroundColor: "#eeeeee",
      padding: 12,
      borderRadius: 8,
      alignItems: "center",
    },

    secondaryButtonText: {

      ...typography.button,
    },

    cancelButton: {
      padding: 12,
      alignItems: "center",
    },
  });