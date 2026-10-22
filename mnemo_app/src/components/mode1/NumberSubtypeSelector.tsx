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

  onSelect:
    (
      subtype: ListSubtype
    ) => void;
};


export default function
NumberSubtypeSelector({
  selectedSubtype,
  onSelect,
}: Props) {
  return (
    <View style={styles.modeRow}>
      <Pressable
        style={[
          styles.modeButton,

          selectedSubtype ===
            "zeroToHundred" &&
            styles.modeButtonSelected,
        ]}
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
        ]}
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
          1.000 – 20.000
        </Text>

        <Text
          style={[
            styles.modeSubtitle,

            selectedSubtype ===
              "thousands" &&
              styles.selectedText,
          ]}
        >
          +1.000
        </Text>
      </Pressable>
    </View>
  );
}


const styles =
  StyleSheet.create({
    modeRow: {
      flexDirection: "row",
      gap: 12,
      marginBottom: 18,
    },

    modeButton: {
      flex: 1,
      padding: 16,
      borderWidth: 2,
      borderColor: "#cccccc",
      backgroundColor: "white",
      borderRadius: 12,
      alignItems: "center",
    },

    modeButtonSelected: {
      backgroundColor: "#222222",
      borderColor: "#222222",
    },

    modeTitle: {
      fontSize: 17,
      fontWeight: "700",
    },

    modeSubtitle: {
      marginTop: 4,
      opacity: 0.7,
    },

    selectedText: {
      color: "white",
    },
  });