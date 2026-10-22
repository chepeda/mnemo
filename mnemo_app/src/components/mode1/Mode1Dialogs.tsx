import {
    Modal,
    Pressable,
    StyleSheet,
    Text,
    View,
} from "react-native";

import type {
    SavedList,
    SavedListOrder,
} from "../../types/lists";


type Props = {
  unsavedDialogVisible: boolean;

  unsavedDialogCanSave: boolean;

  onUnsavedCancel:
    () => void;

  onUnsavedNo:
    () => void;

  onUnsavedYes:
    () => void;


  reassignDialogVisible:
    boolean;

  onReassignCancel:
    () => void;

  onReassignRemaining:
    () => void;

  onReassignAll:
    () => void;


  deleteDialogVisible:
    boolean;

  listPendingDelete:
    SavedList | null;

  onDeleteNo:
    () => void;

  onDeleteYes:
    () => void;


  orderDeleteDialogVisible:
    boolean;

  orderPendingDelete:
    SavedListOrder | null;

  onOrderDeleteCancel:
    () => void;

  onOrderDeleteConfirm:
    () => void;
};


export default function
Mode1Dialogs({
  unsavedDialogVisible,
  unsavedDialogCanSave,
  onUnsavedCancel,
  onUnsavedNo,
  onUnsavedYes,

  reassignDialogVisible,
  onReassignCancel,
  onReassignRemaining,
  onReassignAll,

  deleteDialogVisible,
  listPendingDelete,
  onDeleteNo,
  onDeleteYes,

  orderDeleteDialogVisible,
  orderPendingDelete,
  onOrderDeleteCancel,
  onOrderDeleteConfirm,
}: Props) {
  return (
    <>
      <Modal
        visible={
          unsavedDialogVisible
        }
        transparent
        animationType="fade"
        onRequestClose={
          onUnsavedCancel
        }
      >
        <View
          style={
            styles.dialogOverlay
          }
        >
          <View
            style={
              styles.dialogBox
            }
          >
            <Text
              style={
                styles.dialogTitle
              }
            >
              Ungespeicherte Änderungen
            </Text>

            <Text
              style={
                styles.dialogText
              }
            >
              {unsavedDialogCanSave
                ? "Möchtest du die Änderungen speichern?"
                : "Die Liste kann in diesem Zustand nicht gespeichert werden. Möchtest du die Änderungen verwerfen?"}
            </Text>

            <View
              style={
                styles.dialogButtons
              }
            >
              <Pressable
                style={
                  styles.dialogNoButton
                }
                onPress={
                  onUnsavedCancel
                }
              >
                <Text
                  style={
                    styles.dialogNoText
                  }
                >
                  Abbrechen
                </Text>
              </Pressable>


              <Pressable
                style={
                  styles.dialogNoButton
                }
                onPress={
                  onUnsavedNo
                }
              >
                <Text
                  style={
                    styles.dialogNoText
                  }
                >
                  Nein
                </Text>
              </Pressable>


              <Pressable
                style={
                  styles.dialogYesButton
                }
                onPress={
                  onUnsavedYes
                }
              >
                <Text
                  style={
                    styles.dialogYesText
                  }
                >
                  Ja
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>


      <Modal
        visible={
          reassignDialogVisible
        }
        transparent
        animationType="fade"
        onRequestClose={
          onReassignCancel
        }
      >
        <View
          style={
            styles.dialogOverlay
          }
        >
          <View
            style={
              styles.dialogBox
            }
          >
            <Text
              style={
                styles.dialogTitle
              }
            >
              Liste neu belegen
            </Text>

            <Text
              style={
                styles.dialogText
              }
            >
              Sämtliche bereits belegte
              Symbole gehen bei einer
              Neubelegung verloren.
              Möchten Sie fortfahren oder
              nur die restlichen Symbole
              neu belegen?
            </Text>

            <View
              style={
                styles.dialogButtons
              }
            >
              <Pressable
                style={
                  styles.dialogNoButton
                }
                onPress={
                  onReassignCancel
                }
              >
                <Text
                  style={
                    styles.dialogNoText
                  }
                >
                  Abbrechen
                </Text>
              </Pressable>


              <Pressable
                style={
                  styles.dialogNoButton
                }
                onPress={
                  onReassignRemaining
                }
              >
                <Text
                  style={
                    styles.dialogNoText
                  }
                >
                  Restliche Liste belegen
                </Text>
              </Pressable>


              <Pressable
                style={
                  styles.dialogYesButton
                }
                onPress={
                  onReassignAll
                }
              >
                <Text
                  style={
                    styles.dialogYesText
                  }
                >
                  Fortfahren und neu belegen
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>


      <Modal
        visible={
          deleteDialogVisible
        }
        transparent
        animationType="fade"
        onRequestClose={
          onDeleteNo
        }
      >
        <View
          style={
            styles.dialogOverlay
          }
        >
          <View
            style={
              styles.dialogBox
            }
          >
            <Text
              style={
                styles.dialogTitle
              }
            >
              Liste löschen
            </Text>

            <Text
              style={
                styles.dialogText
              }
            >
              {listPendingDelete
                ? `"${listPendingDelete.name}" wirklich löschen?`
                : "Diese Liste wirklich löschen?"}
            </Text>

            <View
              style={
                styles.dialogButtons
              }
            >
              <Pressable
                style={
                  styles.dialogNoButton
                }
                onPress={
                  onDeleteNo
                }
              >
                <Text
                  style={
                    styles.dialogNoText
                  }
                >
                  Nein
                </Text>
              </Pressable>


              <Pressable
                style={
                  styles.dialogYesButton
                }
                onPress={
                  onDeleteYes
                }
              >
                <Text
                  style={
                    styles.dialogYesText
                  }
                >
                  Ja
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>


      <Modal
        visible={
          orderDeleteDialogVisible
        }
        transparent
        animationType="fade"
        onRequestClose={
          onOrderDeleteCancel
        }
      >
        <View
          style={
            styles.dialogOverlay
          }
        >
          <View
            style={
              styles.dialogBox
            }
          >
            <Text
              style={
                styles.dialogTitle
              }
            >
              Reihenfolge löschen
            </Text>

            <Text
              style={
                styles.dialogText
              }
            >
              {orderPendingDelete
                ? `"${orderPendingDelete.name}" wirklich löschen?`
                : "Diese Reihenfolge wirklich löschen?"}
            </Text>

            <View
              style={
                styles.dialogButtons
              }
            >
              <Pressable
                style={
                  styles.dialogNoButton
                }
                onPress={
                  onOrderDeleteCancel
                }
              >
                <Text
                  style={
                    styles.dialogNoText
                  }
                >
                  Abbrechen
                </Text>
              </Pressable>


              <Pressable
                style={
                  styles.dialogYesButton
                }
                onPress={
                  onOrderDeleteConfirm
                }
              >
                <Text
                  style={
                    styles.dialogYesText
                  }
                >
                  Löschen
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}


const styles =
  StyleSheet.create({
    dialogOverlay: {
      flex: 1,
      backgroundColor:
        "rgba(0, 0, 0, 0.4)",
      alignItems: "center",
      justifyContent: "center",
      padding: 20,
    },

    dialogBox: {
      width: "100%",
      maxWidth: 420,
      backgroundColor: "white",
      borderRadius: 14,
      padding: 20,
    },

    dialogTitle: {
      fontSize: 20,
      fontWeight: "700",
      marginBottom: 10,
    },

    dialogText: {
      fontSize: 16,
      lineHeight: 22,
      marginBottom: 20,
    },

    dialogButtons: {
      flexDirection: "row",
      flexWrap: "wrap",
      justifyContent: "flex-end",
      gap: 10,
    },

    dialogNoButton: {
      paddingHorizontal: 18,
      paddingVertical: 11,
      borderRadius: 8,
      backgroundColor: "#eeeeee",
    },

    dialogNoText: {
      fontWeight: "700",
    },

    dialogYesButton: {
      paddingHorizontal: 18,
      paddingVertical: 11,
      borderRadius: 8,
      backgroundColor: "#333333",
    },

    dialogYesText: {
      color: "white",
      fontWeight: "700",
    },
  });