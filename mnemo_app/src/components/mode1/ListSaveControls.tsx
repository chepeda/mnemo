import {
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";


type Props = {
  listName: string;

  hasAssignedMnemonics: boolean;

  saveSuccess: boolean;

  nameValidationError:
    | string
    | null;

  saveValidationError:
    | string
    | null;

  onNameChange:
    (
      text: string
    ) => void;

  onSave:
    () => void;
};


export default function
ListSaveControls({
  listName,
  hasAssignedMnemonics,
  saveSuccess,
  nameValidationError,
  saveValidationError,
  onNameChange,
  onSave,
}: Props) {
  return (
    <View
      style={
        styles.saveArea
      }
    >
      <TextInput
        style={[
          styles.saveInput,

          !hasAssignedMnemonics &&
            styles.saveInputEmpty,

          saveSuccess &&
            styles.saveInputSuccess,

          nameValidationError &&
            styles.inputError,

          saveValidationError &&
            !hasAssignedMnemonics &&
            styles.inputError,
        ]}
        value={
          listName
        }
        placeholder="Name der Liste"
        placeholderTextColor="#999999"
        onChangeText={
          onNameChange
        }
      />

      {nameValidationError && (
        <Text
          style={
            styles.mnemonicErrorText
          }
        >
          {nameValidationError}
        </Text>
      )}

      {saveValidationError && (
        <Text
          style={
            styles.mnemonicErrorText
          }
        >
          {saveValidationError}
        </Text>
      )}

      {saveSuccess && (
        <Text
          style={
            styles.saveSuccessText
          }
        >
          Liste wurde gespeichert
        </Text>
      )}

      <Pressable
        style={
          styles.saveButton
        }
        onPress={
          onSave
        }
      >
        <Text
          style={
            styles.saveButtonText
          }
        >
          Liste speichern
        </Text>
      </Pressable>
    </View>
  );
}


const styles =
  StyleSheet.create({
    saveArea: {
      flexDirection: "row",
      gap: 10,
      marginBottom: 16,
    },

    saveInput: {
      flex: 1,
      backgroundColor: "white",
      borderWidth: 1,
      borderColor: "#dddddd",
      paddingHorizontal: 12,
      paddingVertical: 12,
      borderRadius: 10,
      fontSize: 16,
    },

    saveInputEmpty: {
      borderColor: "#222222",
      borderWidth: 1,
    },

    saveInputSuccess: {
      borderColor: "#2e7d32",
      borderWidth: 2,
    },

    inputError: {
      borderColor: "#b00020",
      borderWidth: 2,
    },

    mnemonicErrorText: {
      color: "#b00020",
      fontSize: 12,
      lineHeight: 16,
    },

    saveSuccessText: {
      color: "#2e7d32",
      fontSize: 12,
      lineHeight: 16,
    },

    saveButton: {
      backgroundColor: "#333333",
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderRadius: 10,
      justifyContent: "center",
      alignItems: "center",
    },

    saveButtonText: {
      color: "white",
      fontWeight: "700",
    },
  });