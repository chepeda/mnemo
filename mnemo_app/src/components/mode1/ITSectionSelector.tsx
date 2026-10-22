import {
    Pressable,
    StyleSheet,
    Text,
    View,
} from "react-native";

import type {
    ListSubtype,
} from "../../types/lists";

import type {
    ITSection,
} from "../../types/mode1";


type Props = {
  selectedITSection: ITSection;

  selectedSubtype: ListSubtype;

  onSelectSection:
    (
      section: ITSection,
      subtype: ListSubtype
    ) => void;

  onSelectSubtype:
    (
      subtype: ListSubtype
    ) => void;
};


export default function
ITSectionSelector({
  selectedITSection,
  selectedSubtype,
  onSelectSection,
  onSelectSubtype,
}: Props) {
  return (
    <View
      style={
        styles.itSectionArea
      }
    >
      <Text
        style={
          styles.itSectionHeading
        }
      >
        IT-Bereich
      </Text>

      <View
        style={
          styles.itSectionRow
        }
      >
        <Pressable
          style={[
            styles.itSectionButton,

            selectedITSection ===
              "operators" &&
              styles.itSectionButtonSelected,
          ]}
          onPress={() =>
            onSelectSection(
              "operators",
              "itSymbols"
            )
          }
        >
          <Text
            style={[
              styles.itSectionButtonText,

              selectedITSection ===
                "operators" &&
                styles.selectedText,
            ]}
          >
            Operatoren
          </Text>
        </Pressable>


        <Pressable
          style={[
            styles.itSectionButton,

            selectedITSection ===
              "syntax" &&
              styles.itSectionButtonSelected,
          ]}
          onPress={() =>
            onSelectSection(
              "syntax",
              "codingSyntax"
            )
          }
        >
          <Text
            style={[
              styles.itSectionButtonText,

              selectedITSection ===
                "syntax" &&
                styles.selectedText,
            ]}
          >
            Coding-Syntax
          </Text>
        </Pressable>


        <Pressable
          style={[
            styles.itSectionButton,

            selectedITSection ===
              "shells" &&
              styles.itSectionButtonSelected,
          ]}
          onPress={() =>
            onSelectSection(
              "shells",
              "bashCommands"
            )
          }
        >
          <Text
            style={[
              styles.itSectionButtonText,

              selectedITSection ===
                "shells" &&
                styles.selectedText,
            ]}
          >
            Shells
          </Text>
        </Pressable>


        <Pressable
          style={[
            styles.itSectionButton,

            selectedITSection ===
              "languages" &&
              styles.itSectionButtonSelected,
          ]}
          onPress={() =>
            onSelectSection(
              "languages",
              "pythonFunctions"
            )
          }
        >
          <Text
            style={[
              styles.itSectionButtonText,

              selectedITSection ===
                "languages" &&
                styles.selectedText,
            ]}
          >
            Programmiersprachen
          </Text>
        </Pressable>
      </View>


      {selectedITSection ===
        "shells" && (
        <View
          style={
            styles.itLeafArea
          }
        >
          <Pressable
            style={[
              styles.letterButton,

              selectedSubtype ===
                "bashCommands" &&
                styles.modeButtonSelected,
            ]}
            onPress={() =>
              onSelectSubtype(
                "bashCommands"
              )
            }
          >
            <Text
              style={[
                styles.modeTitle,

                selectedSubtype ===
                  "bashCommands" &&
                  styles.selectedText,
              ]}
            >
              Bash
            </Text>

            <Text
              style={[
                styles.modeSubtitle,

                selectedSubtype ===
                  "bashCommands" &&
                  styles.selectedText,
              ]}
            >
              168 Commands und Syntaxelemente
            </Text>
          </Pressable>
        </View>
      )}


      {selectedITSection ===
        "languages" && (
        <View
          style={
            styles.itLeafArea
          }
        >
          <Pressable
            style={[
              styles.letterButton,

              selectedSubtype ===
                "pythonFunctions" &&
                styles.modeButtonSelected,
            ]}
            onPress={() =>
              onSelectSubtype(
                "pythonFunctions"
              )
            }
          >
            <Text
              style={[
                styles.modeTitle,

                selectedSubtype ===
                  "pythonFunctions" &&
                  styles.selectedText,
              ]}
            >
              Python
            </Text>

            <Text
              style={[
                styles.modeSubtitle,

                selectedSubtype ===
                  "pythonFunctions" &&
                  styles.selectedText,
              ]}
            >
              47 Built-in Funktionen
            </Text>
          </Pressable>

          <Text
            style={
              styles.syntaxNotationNote
            }
          >
            Hinweis: [ … ] ist Metasyntax und
            kennzeichnet optionale Argumente.
            Die eckigen Klammern werden nicht
            mitgeschrieben.
          </Text>
        </View>
      )}
    </View>
  );
}


const styles =
  StyleSheet.create({
    itSectionArea: {
      marginBottom: 18,
    },

    itSectionHeading: {
      fontSize: 18,
      fontWeight: "700",
      marginBottom: 10,
    },

    itSectionRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
      marginBottom: 12,
    },

    itSectionButton: {
      flexGrow: 1,
      paddingHorizontal: 14,
      paddingVertical: 12,
      borderWidth: 2,
      borderColor: "#cccccc",
      backgroundColor: "white",
      borderRadius: 10,
      alignItems: "center",
    },

    itSectionButtonSelected: {
      backgroundColor: "#222222",
      borderColor: "#222222",
    },

    itSectionButtonText: {
      fontWeight: "700",
      textAlign: "center",
    },

    itLeafArea: {
      marginTop: 4,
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

    syntaxNotationNote: {
      marginTop: 8,
      fontSize: 12,
      lineHeight: 17,
      opacity: 0.65,
    },
  });