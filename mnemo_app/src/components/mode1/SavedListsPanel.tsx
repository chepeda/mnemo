import { useThemedStyles, useThemePalette } from "../../theme/useThemeStyles";
import { typography } from "../../styles/typography";
import { useI18n } from "../../i18n";
import { getLocalizedListName } from "../../utils/listName";
import {
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";

import type { TranslationKey } from "../../i18n";

import type {
    SavedList,
    SavedListOrder,
    SavedListSortMode,
} from "../../types/lists";

const SORT_OPTIONS: {
  key: SavedListSortMode;
  labelKey: TranslationKey;
}[] = [
  {
    key: "nameAsc",
    labelKey: "mode1.sortNameAsc",
  },
  {
    key: "nameDesc",
    labelKey: "mode1.sortNameDesc",
  },
  {
    key: "createdDesc",
    labelKey: "mode1.sortCreatedDesc",
  },
  {
    key: "createdAsc",
    labelKey: "mode1.sortCreatedAsc",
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
  savedList: SavedList, t: ReturnType<typeof useI18n>["t"]
) {
  switch (
    savedList.subtype
  ) {
    case "zeroToHundred":
      return t("mode1.savedLabel.zeroToHundred");

    case "thousands":
      return t("mode1.savedLabel.thousands");

    case "latinUppercase":
      return t("mode1.savedLabel.latinUppercase");

    case "latinLowercase":
      return t("mode1.savedLabel.latinLowercase");

    case "greekUppercase":
      return t("mode1.savedLabel.greekUppercase");

    case "greekLowercase":
      return t("mode1.savedLabel.greekLowercase");

    case "specialCharacters":
      return t("mode1.specialCharacters");

    case "hiragana":
      return t("training.hiragana");
    case "katakana":
      return t("training.katakana");
    case "hebrew":
      return t("mode1.savedLabel.hebrew");

    case "mathematicalSymbols":
      return t("mode1.savedLabel.mathematicalSymbols");

    case "physicalSymbols":
      return t("mode1.savedLabel.physicalSymbols");

    case "chemicalSymbols":
      return t("mode1.savedLabel.chemicalSymbols");

    case "itSymbols":
      return t("mode1.savedLabel.itSymbols");

    case "bashCommands":
      return t("mode1.savedLabel.bashCommands");

    case "gitBashCommands":
      return t("mode1.savedLabel.gitBashCommands");

    case "pythonFunctions":
      return t("mode1.savedLabel.pythonFunctions");

    case "codingSyntax":
      return t("mode1.savedLabel.codingSyntax");

    default:
      return t("mode1.savedLabel.default");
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
  const { t, language } = useI18n();
  const styles = useThemedStyles(baseStyles);
  const palette = useThemePalette();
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
        {t("mode1.savedLists")}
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
            {t("mode1.savedSort")}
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
                      {t(option.labelKey)}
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
                {t("mode1.manualOrdering")}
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
                placeholder={t("mode1.orderNamePlaceholder")}
                placeholderTextColor={palette.textMuted}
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
                  <Text style={{ color: palette.text }}>
                    {t("common.cancel")}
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
                    {t("mode1.saveOrder")}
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
            {t("mode1.noSavedLists")}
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
                    getLocalizedListName(savedList.name, savedList.subtype, language)
                  }
                </Text>

                <Text
                  style={
                    styles.savedListInfo
                  }
                >
                  {getListLabel(
                    savedList, t
                  )}
                  {" · "}
                  {
                    savedList
                      .items
                      .length
                  }{" "}
                  {t("mode1.entries")}

                  {listIsIncomplete(
                    savedList
                  ) &&
                    ` · ${t("mode1.incomplete")}`}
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
                      {t("mode1.openEdit")}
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
                      {t("common.delete")}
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

const baseStyles = StyleSheet.create({
    savedListsArea: {
      marginBottom: 18,
    },

    savedListsHeading: {

      ...typography.sectionTitle,

      marginBottom: 10,
    },

    savedSortArea: {
      marginBottom: 14,
    },

    savedSortHeading: {

      ...typography.labelStrong,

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

      ...typography.captionStrong,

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

      ...typography.subheading,

    },

    manualOrderButton: {
      alignSelf: "flex-start",
      backgroundColor: "#eeeeee",
      paddingHorizontal: 14,
      paddingVertical: 9,
      borderRadius: 8,
    },

    manualOrderButtonText: {

      ...typography.button,
    },

    manualOrderArea: {
      backgroundColor: "white",
      padding: 12,
      borderRadius: 10,
      gap: 10,
    },

    manualOrderInput: {

      ...typography.input,
      borderWidth: 1,
      borderColor: "#dddddd",
      borderRadius: 8,
      paddingHorizontal: 12,
      paddingVertical: 10,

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

      ...typography.button,
      color: "white",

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

      ...typography.sectionTitle,

    },

    savedListCard: {
      backgroundColor: "white",
      padding: 14,
      borderRadius: 10,
      marginBottom: 8,
    },

    savedListName: {

      ...typography.subheading,

    },

    savedListInfo: {

      ...typography.caption,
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

      ...typography.button,
      color: "white",

    },

    deleteButton: {
      backgroundColor: "#eeeeee",
      paddingHorizontal: 14,
      paddingVertical: 9,
      borderRadius: 8,
    },

    deleteButtonText: {

      ...typography.button,
    },

    savedEmptyCard: {
      backgroundColor: "white",
      padding: 20,
      borderRadius: 10,
    },

    savedEmptyText: {

      ...typography.body,
      textAlign: "center",
      opacity: 0.5,
    },

    disabled: {
      opacity: 0.5,
    },
  });