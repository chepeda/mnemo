import {
    Pressable,
    StyleSheet,
    Text,
    View,
} from "react-native";

import type {
    SymbolCategory,
} from "../../types/lists";


const CATEGORY_OPTIONS: {
  key: SymbolCategory;
  label: string;
}[] = [
  {
    key: "general",
    label: "Allgemein",
  },
  {
    key: "famousPeople",
    label: "Bekannte Personen",
  },
  {
    key: "fictionalCharacters",
    label: "Fiktive Figuren",
  },
  {
    key: "superheroes",
    label: "Superhelden",
  },
];


type Props = {
  enabledCategories:
    SymbolCategory[];

  onToggle:
    (
      category: SymbolCategory
    ) => void;
};


export default function
SymbolCategorySelector({
  enabledCategories,
  onToggle,
}: Props) {
  return (
    <View
      style={
        styles.categoryArea
      }
    >
      <Text
        style={
          styles.categoryHeading
        }
      >
        Symbol-Typen
      </Text>

      <Text
        style={
          styles.categoryDescription
        }
      >
        Allgemein verwendet konkrete,
        bildhafte Begriffe aus verschiedenen
        Alltagsbereichen. Zusätzliche
        Symbol-Typen können aktiviert werden.
      </Text>

      <View
        style={
          styles.categoryGrid
        }
      >
        {CATEGORY_OPTIONS.map(
          (category) => {
            const selected =
              enabledCategories.includes(
                category.key
              );

            return (
              <Pressable
                key={
                  category.key
                }
                style={[
                  styles.categoryButton,

                  selected &&
                    styles.categoryButtonSelected,
                ]}
                onPress={() =>
                  onToggle(
                    category.key
                  )
                }
              >
                <Text
                  style={[
                    styles.categoryButtonText,

                    selected &&
                      styles.categoryButtonTextSelected,
                  ]}
                >
                  {category.label}
                </Text>
              </Pressable>
            );
          }
        )}
      </View>
    </View>
  );
}


const styles =
  StyleSheet.create({
    categoryArea: {
      marginBottom: 18,
    },

    categoryHeading: {
      fontSize: 18,
      fontWeight: "700",
      marginBottom: 4,
    },

    categoryDescription: {
      fontSize: 14,
      opacity: 0.65,
      marginBottom: 10,
    },

    categoryGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
    },

    categoryButton: {
      backgroundColor: "white",
      borderWidth: 1,
      borderColor: "#cccccc",
      borderRadius: 20,
      paddingHorizontal: 12,
      paddingVertical: 8,
    },

    categoryButtonSelected: {
      backgroundColor: "#222222",
      borderColor: "#222222",
    },

    categoryButtonText: {
      fontSize: 14,
      fontWeight: "600",
    },

    categoryButtonTextSelected: {
      color: "white",
    },
  });