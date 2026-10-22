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
LetterSubtypeSelector({
  selectedSubtype,
  onSelect,
}: Props) {
  return (
    <View style={styles.letterGrid}>
      <Pressable
        style={[
          styles.letterButton,

          selectedSubtype ===
            "latinUppercase" &&
            styles.modeButtonSelected,
        ]}
        onPress={() =>
          onSelect(
            "latinUppercase"
          )
        }
      >
        <Text
          style={[
            styles.modeTitle,

            selectedSubtype ===
              "latinUppercase" &&
              styles.selectedText,
          ]}
        >
          Latein Uppercase
        </Text>

        <Text
          style={[
            styles.modeSubtitle,

            selectedSubtype ===
              "latinUppercase" &&
              styles.selectedText,
          ]}
        >
          A – Z
        </Text>
      </Pressable>


      <Pressable
        style={[
          styles.letterButton,

          selectedSubtype ===
            "latinLowercase" &&
            styles.modeButtonSelected,
        ]}
        onPress={() =>
          onSelect(
            "latinLowercase"
          )
        }
      >
        <Text
          style={[
            styles.modeTitle,

            selectedSubtype ===
              "latinLowercase" &&
              styles.selectedText,
          ]}
        >
          Latein Lowercase
        </Text>

        <Text
          style={[
            styles.modeSubtitle,

            selectedSubtype ===
              "latinLowercase" &&
              styles.selectedText,
          ]}
        >
          a – z
        </Text>
      </Pressable>


      <Pressable
        style={[
          styles.letterButton,

          selectedSubtype ===
            "greekUppercase" &&
            styles.modeButtonSelected,
        ]}
        onPress={() =>
          onSelect(
            "greekUppercase"
          )
        }
      >
        <Text
          style={[
            styles.modeTitle,

            selectedSubtype ===
              "greekUppercase" &&
              styles.selectedText,
          ]}
        >
          Griechisch Uppercase
        </Text>

        <Text
          style={[
            styles.modeSubtitle,

            selectedSubtype ===
              "greekUppercase" &&
              styles.selectedText,
          ]}
        >
          Α – Ω
        </Text>
      </Pressable>


      <Pressable
        style={[
          styles.letterButton,

          selectedSubtype ===
            "greekLowercase" &&
            styles.modeButtonSelected,
        ]}
        onPress={() =>
          onSelect(
            "greekLowercase"
          )
        }
      >
        <Text
          style={[
            styles.modeTitle,

            selectedSubtype ===
              "greekLowercase" &&
              styles.selectedText,
          ]}
        >
          Griechisch Lowercase
        </Text>

        <Text
          style={[
            styles.modeSubtitle,

            selectedSubtype ===
              "greekLowercase" &&
              styles.selectedText,
          ]}
        >
          α – ω
        </Text>
      </Pressable>


      <Pressable
        style={[
          styles.letterButton,

          selectedSubtype ===
            "hebrew" &&
            styles.modeButtonSelected,
        ]}
        onPress={() =>
          onSelect(
            "hebrew"
          )
        }
      >
        <Text
          style={[
            styles.modeTitle,

            selectedSubtype ===
              "hebrew" &&
              styles.selectedText,
          ]}
        >
          Hebräisch
        </Text>

        <Text
          style={[
            styles.modeSubtitle,

            selectedSubtype ===
              "hebrew" &&
              styles.selectedText,
          ]}
        >
          22 Buchstaben + 5 Finalformen
        </Text>
      </Pressable>
    </View>
  );
}


const styles =
  StyleSheet.create({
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
      borderWidth: 2,
      borderColor: "#cccccc",
      backgroundColor: "white",
      borderRadius: 12,
      alignItems: "center",
      justifyContent: "center",
      minHeight: 90,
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