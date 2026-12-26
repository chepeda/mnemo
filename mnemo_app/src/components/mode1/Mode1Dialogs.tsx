import { useThemedStyles } from "../../theme/useThemeStyles";
import { typography } from "../../styles/typography";
import { getLocalizedListName } from "../../utils/listName";
import { useI18n } from "../../i18n";
import {
  Modal, ScrollView,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import type {
  SavedList,
} from "../../types/lists";

type Props = {
  clearDialogVisible: boolean;
  onClearNo: () => void;
  onClearYes: () => void;

  reassignDialogVisible:
    boolean;

  reassignHasEmptyItems:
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
};

export default function
Mode1Dialogs({
  clearDialogVisible,
  onClearNo,
  onClearYes,

  reassignDialogVisible,
  reassignHasEmptyItems,
  onReassignCancel,
  onReassignRemaining,
  onReassignAll,

  deleteDialogVisible,
  listPendingDelete,
  onDeleteNo,
  onDeleteYes,
}: Props) {
  const { t, language } = useI18n();
  const styles = useThemedStyles(baseStyles);
  return (
    <>
      <Modal
        visible={clearDialogVisible}
        transparent
        animationType="fade"
        onRequestClose={onClearNo}
      >
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.dialogOverlay}>
          <View style={styles.dialogBox}>
            <Text style={styles.dialogTitle}>
              {t("mode1.clearConfirmTitle")}
            </Text>
            <Text style={styles.dialogText}>
              {t("mode1.clearConfirmBody")}
            </Text>
            <View style={styles.dialogButtons}>
              <Pressable
                style={styles.dialogNoButton}
                onPress={onClearNo}
              >
                <Text style={styles.dialogNoText}>
                  {t("common.cancel")}
                </Text>
              </Pressable>
              <Pressable
                style={styles.dialogYesButton}
                onPress={onClearYes}
              >
                <Text style={styles.dialogYesText}>
                  {t("mode1.clear")}
                </Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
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
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.dialogOverlay}>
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
              {t("mode1.reassignTitle")}
            </Text>

            <Text
              style={
                styles.dialogText
              }
            >
              {reassignHasEmptyItems
                ? t("mode1.reassignWithEmpty")
                : t("mode1.reassignWithoutEmpty")}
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
                  {t("common.cancel")}
                </Text>
              </Pressable>

              {reassignHasEmptyItems && (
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
                    {t("mode1.fillRemaining")}
                  </Text>
                </Pressable>
              )}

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
                  {t("mode1.reassignConfirm")}
                </Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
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
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.dialogOverlay}>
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
              {t("mode1.deleteListTitle")}
            </Text>

            <Text
              style={
                styles.dialogText
              }
            >
              {listPendingDelete
                ? t("mode1.deleteNamedList", { name: getLocalizedListName(listPendingDelete.name, listPendingDelete.subtype, language) })
                : t("mode1.deleteCurrentList")}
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
                  {t("common.no")}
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
                  {t("common.yes")}
                </Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </Modal>
    </>
  );
}

const baseStyles = StyleSheet.create({
    dialogOverlay: {
      flexGrow: 1,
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

      ...typography.sectionTitle,

      marginBottom: 10,
    },

    dialogText: {

      ...typography.body,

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

      ...typography.button,
    },

    dialogYesButton: {
      paddingHorizontal: 18,
      paddingVertical: 11,
      borderRadius: 8,
      backgroundColor: "#333333",
    },

    dialogYesText: {

      ...typography.button,
      color: "white",

    },
  });