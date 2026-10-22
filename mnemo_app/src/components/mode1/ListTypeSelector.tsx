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

  onSelect:
    (
      listType: ListType
    ) => void;
};


export default function
ListTypeSelector({
  selectedListType,
  onSelect,
}: Props) {
  return (
    <>
      <Text
        style={
          styles.typeHeading
        }
      >
        List-type
      </Text>

      <View
        style={
          styles.typeRow
        }
      >
        <Pressable
          style={[
            styles.typeButton,

            selectedListType ===
              "numbers" &&
              styles.typeButtonSelected,
          ]}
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
            Zahlen
          </Text>
        </Pressable>


        <Pressable
          style={[
            styles.typeButton,

            selectedListType ===
              "letters" &&
              styles.typeButtonSelected,
          ]}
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
            Buchstaben
          </Text>
        </Pressable>


        <Pressable
          style={[
            styles.typeButton,

            selectedListType ===
              "science" &&
              styles.typeButtonSelected,
          ]}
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
            Wissenschaft
          </Text>
        </Pressable>
      </View>
    </>
  );
}


const styles =
  StyleSheet.create({
    typeHeading: {
      fontSize: 18,
      fontWeight: "700",
      marginBottom: 10,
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
      borderWidth: 2,
      borderColor: "#cccccc",
      backgroundColor: "white",
      borderRadius: 12,
      alignItems: "center",
      justifyContent: "center",
    },

    typeButtonSelected: {
      backgroundColor: "#222222",
      borderColor: "#222222",
    },

    typeTitle: {
      fontSize: 14,
      fontWeight: "700",
      textAlign: "center",
    },

    selectedText: {
      color: "white",
    },
  });