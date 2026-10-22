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

  onCreatePress: () => void;

  onSavedPress: () => void;
};


export default function Mode1Navigation({
  selection,
  onCreatePress,
  onSavedPress,
}: Props) {
  return (
    <View style={styles.mode1NavRow}>
      <Pressable
        style={[
          styles.mode1NavButton,

          selection === "create" &&
            styles.mode1NavButtonSelected,
        ]}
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
          Neue Liste erstellen
        </Text>
      </Pressable>


      <Pressable
        style={[
          styles.mode1NavButton,

          selection === "saved" &&
            styles.mode1NavButtonSelected,
        ]}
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
          Gespeicherte Listen
        </Text>
      </Pressable>
    </View>
  );
}


const styles =
  StyleSheet.create({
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

    mode1NavText: {
      fontSize: 16,
      fontWeight: "700",
      textAlign: "center",
    },

    selectedText: {
      color: "white",
    },
  });