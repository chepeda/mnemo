import {
    ActivityIndicator,
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";

import type {
    AssociationItem,
    ListSubtype,
    ListType,
    SavedList,
} from "../../types/lists";

import {
    getMnemonicConflict,
} from "../../utils/mnemonicValidation";


type Props = {
  items: AssociationItem[];

  selectedListType: ListType;

  selectedSubtype: ListSubtype;

  savedLists: SavedList[];

  editingListId:
    | string
    | null;

  regeneratingItemId:
    | string
    | null;

  loading: boolean;

  onChangeMnemonic:
    (
      itemId: string,
      mnemonicIndex: number,
      newMnemonic: string
    ) => void;

  onRegenerateMnemonic:
    (
      item: AssociationItem,
      mnemonicIndex: number
    ) => Promise<void>;

  onRemoveMnemonic:
    (
      itemId: string,
      mnemonicIndex: number
    ) => void;

  onAddMnemonic:
    (
      itemId: string
    ) => void;
};


function formatValue(
  value: string
) {
  if (/^-?\d+$/.test(value)) {
    return Number(
      value
    ).toLocaleString(
      "de-DE"
    );
  }

  return value;
}


export default function
MnemonicListEditor({
  items,
  selectedListType,
  selectedSubtype,
  savedLists,
  editingListId,
  regeneratingItemId,
  loading,
  onChangeMnemonic,
  onRegenerateMnemonic,
  onRemoveMnemonic,
  onAddMnemonic,
}: Props) {
  return (
    <View
      style={
        styles.symbolList
      }
    >
      {items.length === 0 &&
      !loading ? (
        <Text
          style={
            styles.emptyText
          }
        >
          Noch keine Liste erstellt.
        </Text>
      ) : (
        items.map((item) => {
          const valueDescription =
            item.transcription ??
            item.meaning;

          const isCodeSubtype =
            selectedSubtype ===
              "bashCommands" ||
            selectedSubtype ===
              "pythonFunctions" ||
            selectedSubtype ===
              "codingSyntax";

          return (
            <View
              key={item.id}
              style={
                styles.row
              }
            >
              <View
                style={
                  isCodeSubtype
                    ? styles.bashValueArea
                    : valueDescription
                    ? styles.transcribedValueArea
                    : styles.plainValueArea
                }
              >
                {isCodeSubtype ? (
                  <>
                    {valueDescription && (
                      <Text
                        style={
                          styles.bashMeaning
                        }
                      >
                        {valueDescription}
                      </Text>
                    )}

                    <Text
                      style={
                        styles.bashCommand
                      }
                    >
                      {formatValue(
                        item.value
                      )}
                    </Text>
                  </>
                ) : (
                  <>
                    {valueDescription && (
                      <Text
                        style={
                          styles.transcription
                        }
                      >
                        {valueDescription}
                      </Text>
                    )}

                    <Text
                      style={[
                        styles.number,

                        valueDescription &&
                          styles.transcribedCharacter,
                      ]}
                    >
                      {formatValue(
                        item.value
                      )}
                    </Text>
                  </>
                )}
              </View>


              <View
                style={
                  styles.mnemonicColumn
                }
              >
                {item.mnemonics.map(
                  (
                    mnemonic,
                    mnemonicIndex
                  ) => {
                    const regeneratingKey =
                      `${item.id}:${mnemonicIndex}`;

                    const regenerating =
                      regeneratingItemId ===
                      regeneratingKey;

                    const mnemonicConflict =
                      getMnemonicConflict(
                        item,
                        mnemonicIndex,
                        mnemonic,
                        items,
                        savedLists,
                        editingListId
                      );

                    return (
                      <View
                        key={
                          regeneratingKey
                        }
                        style={
                          styles.mnemonicEntry
                        }
                      >
                        <View
                          style={
                            styles.mnemonicRow
                          }
                        >
                          <TextInput
                            style={[
                              styles.input,

                              mnemonicConflict &&
                                styles.inputError,
                            ]}
                            value={
                              mnemonic
                            }
                            placeholder="Symbol"
                            placeholderTextColor="#999999"
                            onChangeText={(
                              text
                            ) =>
                              onChangeMnemonic(
                                item.id,
                                mnemonicIndex,
                                text
                              )
                            }
                          />

                          <Pressable
                            style={[
                              styles.aiButton,

                              regenerating &&
                                styles.disabled,
                            ]}
                            disabled={
                              regenerating
                            }
                            onPress={() => {
                              void onRegenerateMnemonic(
                                item,
                                mnemonicIndex
                              );
                            }}
                          >
                            {regenerating ? (
                              <ActivityIndicator />
                            ) : (
                              <Text
                                style={
                                  styles.aiText
                                }
                              >
                                neu
                              </Text>
                            )}
                          </Pressable>


                          {selectedListType !==
                            "numbers" &&
                            mnemonicIndex >
                              0 && (
                              <Pressable
                                style={
                                  styles.removeMnemonicButton
                                }
                                onPress={() =>
                                  onRemoveMnemonic(
                                    item.id,
                                    mnemonicIndex
                                  )
                                }
                              >
                                <Text
                                  style={
                                    styles.removeMnemonicText
                                  }
                                >
                                  ×
                                </Text>
                              </Pressable>
                            )}
                        </View>

                        {mnemonicConflict && (
                          <Text
                            style={
                              styles.mnemonicErrorText
                            }
                          >
                            {mnemonicConflict}
                          </Text>
                        )}
                      </View>
                    );
                  }
                )}


                {selectedListType !==
                  "numbers" && (
                  <Pressable
                    style={
                      styles.addMnemonicButton
                    }
                    onPress={() =>
                      onAddMnemonic(
                        item.id
                      )
                    }
                  >
                    <Text
                      style={
                        styles.addMnemonicText
                      }
                    >
                      + weiteres Symbol
                    </Text>
                  </Pressable>
                )}
              </View>
            </View>
          );
        })
      )}
    </View>
  );
}


const styles =
  StyleSheet.create({
    symbolList: {
      marginTop: 16,
      paddingBottom: 60,
    },

    emptyText: {
      textAlign: "center",
      paddingTop: 40,
      opacity: 0.5,
    },

    row: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 10,
      backgroundColor: "white",
      padding: 10,
      marginBottom: 8,
      borderRadius: 10,
    },

    plainValueArea: {
      width: 90,
    },

    transcribedValueArea: {
      width: 150,
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },

    transcription: {
      flex: 1,
      fontSize: 13,
      opacity: 0.65,
    },

    transcribedCharacter: {
      width: 38,
      fontSize: 22,
      textAlign: "center",
    },

    bashValueArea: {
      width: 240,
      justifyContent: "center",
    },

    bashMeaning: {
      fontSize: 13,
      opacity: 0.65,
      marginBottom: 4,
    },

    bashCommand: {
      fontSize: 24,
      fontWeight: "700",
      lineHeight: 30,
    },

    number: {
      width: 90,
      fontSize: 16,
      fontWeight: "700",
    },

    mnemonicColumn: {
      flex: 1,
      gap: 8,
    },

    mnemonicRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },

    mnemonicEntry: {
      gap: 4,
    },

    input: {
      flex: 1,
      borderWidth: 1,
      borderColor: "#dddddd",
      paddingHorizontal: 12,
      paddingVertical: 10,
      borderRadius: 8,
      fontSize: 16,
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

    aiButton: {
      minWidth: 80,
      backgroundColor: "#eeeeee",
      paddingHorizontal: 12,
      paddingVertical: 11,
      borderRadius: 8,
      alignItems: "center",
    },

    aiText: {
      fontWeight: "700",
    },

    disabled: {
      opacity: 0.5,
    },

    addMnemonicButton: {
      alignSelf: "flex-start",
      backgroundColor: "#eeeeee",
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 8,
    },

    addMnemonicText: {
      fontWeight: "700",
    },

    removeMnemonicButton: {
      width: 38,
      height: 38,
      borderRadius: 8,
      backgroundColor: "#eeeeee",
      alignItems: "center",
      justifyContent: "center",
    },

    removeMnemonicText: {
      fontSize: 20,
      fontWeight: "700",
    },
  });