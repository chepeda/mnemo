import {
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";

import type {
    SavedList,
    SavedListOrder,
    SavedListSortMode,
} from "../../types/lists";


const SORT_OPTIONS: {
  key: SavedListSortMode;
  label: string;
}[] = [
  {
    key: "nameAsc",
    label: "A–Z",
  },
  {
    key: "nameDesc",
    label: "Z–A",
  },
  {
    key: "createdDesc",
    label: "Zuletzt erstellt",
  },
  {
    key: "createdAsc",
    label: "Zuerst erstellt",
  },
];


type Props = {
  savedLists: SavedList[];

  displayedSavedLists:
    SavedList[];

  savedListSortMode:
    SavedListSortMode;

  savedListOrders:
    SavedListOrder[];

  manualOrdering: boolean;

  manualOrderName: string;

  onSelectSortMode:
    (
      mode: SavedListSortMode
    ) => void;

  onStartManualOrdering:
    () => void;

  onManualOrderNameChange:
    (
      name: string
    ) => void;

  onCancelManualOrdering:
    () => void;

  onSaveManualListOrder:
    () => void;

  onMoveManualList:
    (
      listId: string,
      direction: "up" | "down"
    ) => void;

  onOpenSavedList:
    (
      savedList: SavedList
    ) => void;

  onDeleteSavedList:
    (
      savedList: SavedList
    ) => void;

  onDeleteSavedListOrder:
    (
      order: SavedListOrder
    ) => void;
};


function getListLabel(
  savedList: SavedList
) {
  switch (
    savedList.subtype
  ) {
    case "zeroToHundred":
      return "Zahlen · 0 – 100";

    case "thousands":
      return "Zahlen · 1.000 – 20.000";

    case "latinUppercase":
      return "Buchstaben · Latein Uppercase";

    case "latinLowercase":
      return "Buchstaben · Latein Lowercase";

    case "greekUppercase":
      return "Buchstaben · Griechisch Uppercase";

    case "greekLowercase":
      return "Buchstaben · Griechisch Lowercase";

    case "hebrew":
      return "Buchstaben · Hebräisch";

    case "mathematicalSymbols":
      return "Wissenschaft · Mathematik";

    case "physicalSymbols":
      return "Wissenschaft · Physik";

    case "chemicalSymbols":
      return "Wissenschaft · Chemie";

    case "itSymbols":
      return "Wissenschaft · IT";

    case "bashCommands":
      return "Wissenschaft · IT · Bash";

    case "pythonFunctions":
      return "Wissenschaft · IT · Python · Funktionen";

    case "codingSyntax":
      return "Wissenschaft · IT · Coding-Syntax";

    default:
      return "Liste";
  }
}


function listIsIncomplete(
  savedList: SavedList
) {
  return savedList.items.some(
    (item) =>
      !item.mnemonics.some(
        (mnemonic) =>
          mnemonic.trim()
            .length > 0
      )
  );
}


export default function
SavedListsPanel({
  savedLists,
  displayedSavedLists,
  savedListSortMode,
  savedListOrders,
  manualOrdering,
  manualOrderName,
  onSelectSortMode,
  onStartManualOrdering,
  onManualOrderNameChange,
  onCancelManualOrdering,
  onSaveManualListOrder,
  onMoveManualList,
  onOpenSavedList,
  onDeleteSavedList,
  onDeleteSavedListOrder,
}: Props) {
  return (
    <View
      style={
        styles.savedListsArea
      }
    >
      <Text
        style={
          styles.savedListsHeading
        }
      >
        Gespeicherte Listen
      </Text>


      {savedLists.length >
        0 && (
        <View
          style={
            styles.savedSortArea
          }
        >
          <Text
            style={
              styles.savedSortHeading
            }
          >
            Reihenfolge
          </Text>


          <View
            style={
              styles.savedSortRow
            }
          >
            {SORT_OPTIONS.map(
              (option) => {
                const selected =
                  savedListSortMode ===
                  option.key;

                return (
                  <Pressable
                    key={
                      option.key
                    }
                    style={[
                      styles.savedSortButton,

                      selected &&
                        styles.savedSortButtonSelected,
                    ]}
                    onPress={() =>
                      onSelectSortMode(
                        option.key
                      )
                    }
                  >
                    <Text
                      style={[
                        styles.savedSortButtonText,

                        selected &&
                          styles.savedSortButtonTextSelected,
                      ]}
                    >
                      {
                        option.label
                      }
                    </Text>
                  </Pressable>
                );
              }
            )}


            {savedListOrders.map(
              (order) => {
                const mode:
                  SavedListSortMode =
                    `custom:${order.id}`;

                const selected =
                  savedListSortMode ===
                  mode;

                return (
                  <View
                    key={
                      order.id
                    }
                    style={
                      styles.savedCustomOrderRow
                    }
                  >
                    <Pressable
                      style={[
                        styles.savedSortButton,

                        selected &&
                          styles.savedSortButtonSelected,
                      ]}
                      onPress={() =>
                        onSelectSortMode(
                          mode
                        )
                      }
                    >
                      <Text
                        style={[
                          styles.savedSortButtonText,

                          selected &&
                            styles.savedSortButtonTextSelected,
                        ]}
                      >
                        {
                          order.name
                        }
                      </Text>
                    </Pressable>


                    <Pressable
                      style={
                        styles.savedOrderDeleteButton
                      }
                      onPress={() =>
                        onDeleteSavedListOrder(
                          order
                        )
                      }
                    >
                      <Text
                        style={
                          styles.savedOrderDeleteText
                        }
                      >
                        ×
                      </Text>
                    </Pressable>
                  </View>
                );
              }
            )}
          </View>


          {!manualOrdering && (
            <Pressable
              style={
                styles.manualOrderButton
              }
              onPress={
                onStartManualOrdering
              }
            >
              <Text
                style={
                  styles.manualOrderButtonText
                }
              >
                Manuell ordnen
              </Text>
            </Pressable>
          )}


          {manualOrdering && (
            <View
              style={
                styles.manualOrderArea
              }
            >
              <TextInput
                style={
                  styles.manualOrderInput
                }
                value={
                  manualOrderName
                }
                placeholder="Name der Reihenfolge"
                placeholderTextColor="#999999"
                onChangeText={
                  onManualOrderNameChange
                }
              />

              <View
                style={
                  styles.manualOrderActions
                }
              >
                <Pressable
                  style={
                    styles.manualOrderCancelButton
                  }
                  onPress={
                    onCancelManualOrdering
                  }
                >
                  <Text>
                    Abbrechen
                  </Text>
                </Pressable>


                <Pressable
                  style={
                    styles.manualOrderSaveButton
                  }
                  onPress={
                    onSaveManualListOrder
                  }
                >
                  <Text
                    style={
                      styles.manualOrderSaveText
                    }
                  >
                    Reihenfolge speichern
                  </Text>
                </Pressable>
              </View>
            </View>
          )}
        </View>
      )}


      {savedLists.length ===
      0 ? (
        <View
          style={
            styles.savedEmptyCard
          }
        >
          <Text
            style={
              styles.savedEmptyText
            }
          >
            Noch keine Listen gespeichert.
          </Text>
        </View>
      ) : (
        displayedSavedLists.map(
          (
            savedList,
            savedIndex
          ) => (
            <View
              key={
                savedList.id
              }
              style={
                styles.savedListCard
              }
            >
              <View
                style={
                  styles.savedListTextArea
                }
              >
                <Text
                  style={
                    styles.savedListName
                  }
                >
                  {
                    savedList.name
                  }
                </Text>

                <Text
                  style={
                    styles.savedListInfo
                  }
                >
                  {getListLabel(
                    savedList
                  )}
                  {" · "}
                  {
                    savedList
                      .items
                      .length
                  }{" "}
                  Einträge

                  {listIsIncomplete(
                    savedList
                  ) &&
                    " · Unvollständig"}
                </Text>
              </View>


              {manualOrdering ? (
                <View
                  style={
                    styles.manualMoveButtons
                  }
                >
                  <Pressable
                    style={[
                      styles.manualMoveButton,

                      savedIndex ===
                        0 &&
                        styles.disabled,
                    ]}
                    disabled={
                      savedIndex ===
                      0
                    }
                    onPress={() =>
                      onMoveManualList(
                        savedList.id,
                        "up"
                      )
                    }
                  >
                    <Text
                      style={
                        styles.manualMoveText
                      }
                    >
                      ↑
                    </Text>
                  </Pressable>


                  <Pressable
                    style={[
                      styles.manualMoveButton,

                      savedIndex ===
                        displayedSavedLists.length -
                          1 &&
                        styles.disabled,
                    ]}
                    disabled={
                      savedIndex ===
                      displayedSavedLists.length -
                        1
                    }
                    onPress={() =>
                      onMoveManualList(
                        savedList.id,
                        "down"
                      )
                    }
                  >
                    <Text
                      style={
                        styles.manualMoveText
                      }
                    >
                      ↓
                    </Text>
                  </Pressable>
                </View>
              ) : (
                <View
                  style={
                    styles.savedListButtons
                  }
                >
                  <Pressable
                    style={
                      styles.openButton
                    }
                    onPress={() =>
                      onOpenSavedList(
                        savedList
                      )
                    }
                  >
                    <Text
                      style={
                        styles.openButtonText
                      }
                    >
                      Öffnen / Bearbeiten
                    </Text>
                  </Pressable>


                  <Pressable
                    style={
                      styles.deleteButton
                    }
                    onPress={() =>
                      onDeleteSavedList(
                        savedList
                      )
                    }
                  >
                    <Text
                      style={
                        styles.deleteButtonText
                      }
                    >
                      Löschen
                    </Text>
                  </Pressable>
                </View>
              )}
            </View>
          )
        )
      )}
    </View>
  );
}


const styles =
  StyleSheet.create({
    savedListsArea: {
      marginBottom: 18,
    },

    savedListsHeading: {
      fontSize: 20,
      fontWeight: "700",
      marginBottom: 10,
    },

    savedSortArea: {
      marginBottom: 14,
    },

    savedSortHeading: {
      fontSize: 14,
      fontWeight: "700",
      marginBottom: 8,
    },

    savedSortRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
      marginBottom: 10,
    },

    savedSortButton: {
      backgroundColor: "white",
      borderWidth: 1,
      borderColor: "#cccccc",
      borderRadius: 18,
      paddingHorizontal: 12,
      paddingVertical: 7,
    },

    savedSortButtonSelected: {
      backgroundColor: "#222222",
      borderColor: "#222222",
    },

    savedSortButtonText: {
      fontSize: 13,
      fontWeight: "600",
    },

    savedSortButtonTextSelected: {
      color: "white",
    },

    savedCustomOrderRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
    },

    savedOrderDeleteButton: {
      width: 28,
      height: 28,
      borderRadius: 14,
      backgroundColor: "#eeeeee",
      alignItems: "center",
      justifyContent: "center",
    },

    savedOrderDeleteText: {
      fontSize: 17,
      fontWeight: "700",
    },

    manualOrderButton: {
      alignSelf: "flex-start",
      backgroundColor: "#eeeeee",
      paddingHorizontal: 14,
      paddingVertical: 9,
      borderRadius: 8,
    },

    manualOrderButtonText: {
      fontWeight: "700",
    },

    manualOrderArea: {
      backgroundColor: "white",
      padding: 12,
      borderRadius: 10,
      gap: 10,
    },

    manualOrderInput: {
      borderWidth: 1,
      borderColor: "#dddddd",
      borderRadius: 8,
      paddingHorizontal: 12,
      paddingVertical: 10,
      fontSize: 15,
    },

    manualOrderActions: {
      flexDirection: "row",
      gap: 8,
    },

    manualOrderCancelButton: {
      backgroundColor: "#eeeeee",
      paddingHorizontal: 12,
      paddingVertical: 9,
      borderRadius: 8,
    },

    manualOrderSaveButton: {
      backgroundColor: "#333333",
      paddingHorizontal: 12,
      paddingVertical: 9,
      borderRadius: 8,
    },

    manualOrderSaveText: {
      color: "white",
      fontWeight: "700",
    },

    manualMoveButtons: {
      flexDirection: "row",
      gap: 8,
    },

    manualMoveButton: {
      minWidth: 44,
      backgroundColor: "#eeeeee",
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 8,
      alignItems: "center",
    },

    manualMoveText: {
      fontSize: 20,
      fontWeight: "700",
    },

    savedListCard: {
      backgroundColor: "white",
      padding: 14,
      borderRadius: 10,
      marginBottom: 8,
    },

    savedListName: {
      fontSize: 17,
      fontWeight: "700",
    },

    savedListInfo: {
      marginTop: 4,
      opacity: 0.6,
    },

    savedListTextArea: {
      marginBottom: 10,
    },

    savedListButtons: {
      flexDirection: "row",
      gap: 8,
    },

    openButton: {
      backgroundColor: "#333333",
      paddingHorizontal: 14,
      paddingVertical: 9,
      borderRadius: 8,
    },

    openButtonText: {
      color: "white",
      fontWeight: "700",
    },

    deleteButton: {
      backgroundColor: "#eeeeee",
      paddingHorizontal: 14,
      paddingVertical: 9,
      borderRadius: 8,
    },

    deleteButtonText: {
      fontWeight: "700",
    },

    savedEmptyCard: {
      backgroundColor: "white",
      padding: 20,
      borderRadius: 10,
    },

    savedEmptyText: {
      textAlign: "center",
      opacity: 0.5,
    },

    disabled: {
      opacity: 0.5,
    },
  });