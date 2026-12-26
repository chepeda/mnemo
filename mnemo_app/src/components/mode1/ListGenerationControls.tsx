import { isPhoneLayout } from "../../utils/phoneLayout";
import { useThemedStyles } from "../../theme/useThemeStyles";
import { typography } from "../../styles/typography";
import { useI18n } from "../../i18n";
import { useHelp } from "../../context/HelpContext";
import HelpSpot from "../help/HelpSpot";
import {
  ActivityIndicator,
  Pressable,
  useWindowDimensions,
  StyleSheet,
  Text,
  View,
} from "react-native";

type Props = {
  aiAvailable: boolean;
  loading: boolean;

  fillLoadingMode:
    | "all"
    | "remaining"
    | null;

  hasAssignedMnemonics:
    boolean;

  hasEmptyItems:
    boolean;
  preserveAssigned?: boolean;

  onFillAllPress:
    () => void;

  onFillRemainingPress:
    () => void;

  onCancelGeneration:
    () => void;

  onClearList:
    () => void;
};

export default function
ListGenerationControls({
  aiAvailable,
  loading,
  fillLoadingMode,
  hasAssignedMnemonics,
  hasEmptyItems,
  preserveAssigned,
  onFillAllPress,
  onFillRemainingPress,
  onCancelGeneration,
  onClearList,
}: Props) {
  const remainingDisabled =
    loading ||
    !hasAssignedMnemonics ||
    !hasEmptyItems;

  const { t } = useI18n();
  const { isHelpMode } = useHelp();
  const styles = useThemedStyles(baseStyles);
  const viewport = useWindowDimensions();
  const compactPhone = isPhoneLayout(viewport);
  const stackButtons = compactPhone && viewport.width / Math.max(1, viewport.fontScale) < 310;
  const aiBlocked = !aiAvailable && !loading;
  const fillAllDisabled = aiBlocked || (loading && fillLoadingMode !== "all") || Boolean(preserveAssigned && hasAssignedMnemonics);
  return (
    <View
      style={[styles.generateButtonRow, compactPhone && styles.nativeGenerateButtonRow]}
    >
      <View style={[styles.generateSlot, compactPhone && styles.nativeGenerateSlot, stackButtons && styles.stackedSlot]}>
      <Pressable
        style={[
          styles.generateButton,
          compactPhone && styles.nativeButton,

          fillAllDisabled && styles.disabled,
        ]}
        disabled={isHelpMode || fillAllDisabled}
        onPress={
          loading &&
          fillLoadingMode ===
            "all"
            ? onCancelGeneration
            : onFillAllPress
        }
      >
        {loading &&
        fillLoadingMode ===
          "all" ? (
          <View
            style={
              styles.loadingRow
            }
          >
            <ActivityIndicator
              color="white"
            />

            <Text
              style={
                styles.generateText
              }
            >
              {t("common.cancel")}
            </Text>
          </View>
        ) : (
          <Text
            style={
              styles.generateText
            }
          >
            {hasAssignedMnemonics && !preserveAssigned
              ? t("mode1.regenerateList")
              : t("mode1.generateList")}
          </Text>
        )}
      </Pressable>
      <HelpSpot id="mode1.generate" />
      </View>

      <View style={[styles.generateSlot, compactPhone && styles.nativeGenerateSlot, stackButtons && styles.stackedSlot]}>
      <Pressable
        style={[
          styles.generateButton,
          compactPhone && styles.nativeButton,

          (aiBlocked ||
            (
              loading &&
              fillLoadingMode !==
                "remaining"
            ) ||
            (
              !loading &&
              (
                !hasAssignedMnemonics ||
                !hasEmptyItems
              )
            )
          ) &&
            styles.disabled,
        ]}
        disabled={isHelpMode || aiBlocked || (
          (
            loading &&
            fillLoadingMode !==
              "remaining"
          ) ||
          (
            !loading &&
            (
              !hasAssignedMnemonics ||
              !hasEmptyItems
            )
          )
        )}
        onPress={
          loading &&
          fillLoadingMode ===
            "remaining"
            ? onCancelGeneration
            : onFillRemainingPress
        }
      >
        {loading &&
        fillLoadingMode ===
          "remaining" ? (
          <View
            style={
              styles.loadingRow
            }
          >
            <ActivityIndicator
              color="white"
            />

            <Text
              style={
                styles.generateText
              }
            >
              {t("common.cancel")}
            </Text>
          </View>
        ) : (
          <Text
            style={
              styles.generateText
            }
          >
            {t("mode1.fillRemaining")}
          </Text>
        )}
      </Pressable>
      <HelpSpot id="mode1.remaining" />
      </View>

      <View style={[styles.clearSlot, compactPhone && styles.nativeClearSlot]}>
      <Pressable
        style={[
          styles.generateButton,
          compactPhone && styles.nativeButton,
          styles.clearButton,
          compactPhone && styles.nativeClearButton,

          (loading || !hasAssignedMnemonics) &&
            styles.disabled,
        ]}
        disabled={isHelpMode || loading || !hasAssignedMnemonics}
        onPress={
          onClearList
        }
      >
        <Text
          style={
            styles.clearButtonText
          }
        >
          {t("mode1.clear")}
        </Text>
      </Pressable>
      <HelpSpot id="mode1.clear" />
      </View>

    </View>
  );
}

const baseStyles = StyleSheet.create({
    generateSlot: { flex: 1, minHeight: 54, position: "relative" },
    nativeGenerateSlot: { flexBasis: 0, flexGrow: 1, flexShrink: 1, minWidth: 0, minHeight: 48 },
    stackedSlot: { flexBasis: "100%" },
    nativeClearSlot: { flexBasis: "100%", flexGrow: 0, flexShrink: 0, minHeight: 44 },
    nativeGenerateButtonRow: { flexWrap: "wrap", alignItems: "stretch", gap: 8 },
    nativeButton: { minHeight: 48, flexBasis: "auto", flexGrow: 1, justifyContent: "center", paddingHorizontal: 6, paddingVertical: 8 },
    nativeClearButton: { minHeight: 44 },
    clearSlot: { flex: 0.25, minHeight: 54, position: "relative" },
    generateButtonRow: {
      flexDirection: "row",
      gap: 8,
    },

    generateButton: {
      flex: 1,
      backgroundColor: "#333333",
      borderRadius: 6,
      padding: 16,
      alignItems: "center",
    },

    generateText: {

      ...typography.button,
      color: "white",

      textAlign: "center",
    },

    loadingRow: {
      maxWidth: "100%", flexWrap: "wrap", justifyContent: "center",
      flexDirection: "row",
      gap: 10,
      alignItems: "center",
    },

    disabled: {
      opacity: 0.5,
    },

    clearButton: {
      flex: 1,
      backgroundColor: "transparent",
      borderWidth: 1,
      borderColor: "#333333",
      borderRadius: 6,
    },

    clearButtonText: {

      ...typography.button,

      color: "#333333",
      textAlign: "center",
    },
  });
