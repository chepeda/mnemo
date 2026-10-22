import {
    ActivityIndicator,
    Pressable,
    StyleSheet,
    Text,
    View,
} from "react-native";


type Props = {
  loading: boolean;

  fillLoadingMode:
    | "all"
    | "remaining"
    | null;

  hasAssignedMnemonics:
    boolean;

  hasEmptyItems:
    boolean;

  onFillAllPress:
    () => void;

  onFillRemainingPress:
    () => void;
};


export default function
ListGenerationControls({
  loading,
  fillLoadingMode,
  hasAssignedMnemonics,
  hasEmptyItems,
  onFillAllPress,
  onFillRemainingPress,
}: Props) {
  const remainingDisabled =
    loading ||
    !hasAssignedMnemonics ||
    !hasEmptyItems;

  return (
    <View
      style={
        styles.generateButtonRow
      }
    >
      <Pressable
        style={[
          styles.generateButton,

          loading &&
            styles.disabled,
        ]}
        disabled={loading}
        onPress={
          onFillAllPress
        }
      >
        {fillLoadingMode ===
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
              Liste wird erstellt...
            </Text>
          </View>
        ) : (
          <Text
            style={
              styles.generateText
            }
          >
            {hasAssignedMnemonics
              ? "Liste neu erstellen"
              : "Liste erstellen"}
          </Text>
        )}
      </Pressable>


      <Pressable
        style={[
          styles.generateButton,

          remainingDisabled &&
            styles.disabled,
        ]}
        disabled={
          remainingDisabled
        }
        onPress={
          onFillRemainingPress
        }
      >
        {fillLoadingMode ===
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
              Restliche Liste
              wird belegt...
            </Text>
          </View>
        ) : (
          <Text
            style={
              styles.generateText
            }
          >
            Restliche Liste
            belegen
          </Text>
        )}
      </Pressable>
    </View>
  );
}


const styles =
  StyleSheet.create({
    generateButtonRow: {
      flexDirection: "row",
      gap: 10,
      marginBottom: 16,
    },

    generateButton: {
      flex: 1,
      backgroundColor: "#333333",
      borderRadius: 12,
      padding: 16,
      alignItems: "center",
    },

    generateText: {
      color: "white",
      fontSize: 16,
      fontWeight: "700",
      textAlign: "center",
    },

    loadingRow: {
      flexDirection: "row",
      gap: 10,
      alignItems: "center",
    },

    disabled: {
      opacity: 0.5,
    },
  });