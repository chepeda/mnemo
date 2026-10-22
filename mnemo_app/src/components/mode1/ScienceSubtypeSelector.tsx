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

  onSelectIT:
    () => void;
};


export default function
ScienceSubtypeSelector({
  selectedSubtype,
  onSelect,
  onSelectIT,
}: Props) {
  const itSelected =
    selectedSubtype ===
      "itSymbols" ||
    selectedSubtype ===
      "bashCommands" ||
    selectedSubtype ===
      "pythonFunctions" ||
    selectedSubtype ===
      "codingSyntax";

  return (
    <View style={styles.letterGrid}>
      <Pressable
        style={[
          styles.letterButton,

          selectedSubtype ===
            "mathematicalSymbols" &&
            styles.modeButtonSelected,
        ]}
        onPress={() =>
          onSelect(
            "mathematicalSymbols"
          )
        }
      >
        <Text
          style={[
            styles.modeTitle,

            selectedSubtype ===
              "mathematicalSymbols" &&
              styles.selectedText,
          ]}
        >
          Mathematik
        </Text>

        <Text
          style={[
            styles.modeSubtitle,

            selectedSubtype ===
              "mathematicalSymbols" &&
              styles.selectedText,
          ]}
        >
          Operatoren und Zeichen
        </Text>
      </Pressable>


      <Pressable
        style={[
          styles.letterButton,

          selectedSubtype ===
            "physicalSymbols" &&
            styles.modeButtonSelected,
        ]}
        onPress={() =>
          onSelect(
            "physicalSymbols"
          )
        }
      >
        <Text
          style={[
            styles.modeTitle,

            selectedSubtype ===
              "physicalSymbols" &&
              styles.selectedText,
          ]}
        >
          Physik
        </Text>

        <Text
          style={[
            styles.modeSubtitle,

            selectedSubtype ===
              "physicalSymbols" &&
              styles.selectedText,
          ]}
        >
          Physikalische Größen
        </Text>
      </Pressable>


      <Pressable
        style={[
          styles.letterButton,

          selectedSubtype ===
            "chemicalSymbols" &&
            styles.modeButtonSelected,
        ]}
        onPress={() =>
          onSelect(
            "chemicalSymbols"
          )
        }
      >
        <Text
          style={[
            styles.modeTitle,

            selectedSubtype ===
              "chemicalSymbols" &&
              styles.selectedText,
          ]}
        >
          Chemie
        </Text>

        <Text
          style={[
            styles.modeSubtitle,

            selectedSubtype ===
              "chemicalSymbols" &&
              styles.selectedText,
          ]}
        >
          Elementsymbole
        </Text>
      </Pressable>


      <Pressable
        style={[
          styles.letterButton,

          itSelected &&
            styles.modeButtonSelected,
        ]}
        onPress={
          onSelectIT
        }
      >
        <Text
          style={[
            styles.modeTitle,

            itSelected &&
              styles.selectedText,
          ]}
        >
          IT
        </Text>

        <Text
          style={[
            styles.modeSubtitle,

            itSelected &&
              styles.selectedText,
          ]}
        >
          Operatoren, Shells und Sprachen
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