import { isPhoneLayout } from "../utils/phoneLayout";
import { useThemePalette, useThemedStyles } from "../theme/useThemeStyles";
import { typography } from "../styles/typography";
import { useEffect, useRef, useState } from "react";
import { useAiAvailability } from "../hooks/useAiAvailability";
import { useMode1DrawerNavigation } from "../context/Mode1DrawerNavigationContext";
import { useHelp } from "../context/HelpContext";
import HelpSpot from "../components/help/HelpSpot";
import ListDownload from "../components/export/ListDownload";
import { createSymbolExportSnapshot } from "../services/export/createExportSnapshot";
import { useI18n } from "../i18n";
import { getAutomaticListName } from "../utils/listName";

import {
  ActivityIndicator,
  ScrollView,
  type ScrollViewInstance,
  Platform,
  useWindowDimensions,
  Pressable,
  StyleSheet,
  Text,
  View
} from "react-native";

import SymbolCategorySelector from "../components/mode1/SymbolCategorySelector";

import ListGenerationControls from "../components/mode1/ListGenerationControls";

import MnemonicListEditor from "../components/mode1/MnemonicListEditor";

import SharedMnemonicDialog from "../components/mode1/SharedMnemonicDialog";

import Mode1Dialogs from "../components/mode1/Mode1Dialogs";

import {
  useMode1Controller,
} from "../hooks/useMode1Controller";

export default function HomeScreen() {
  const { t, language } = useI18n();
  const { isHelpMode, selectedHelpId, selectHelp } = useHelp();
  const styles = useThemedStyles(baseStyles);
  const palette = useThemePalette();
  const ai = useAiAvailability();
  const viewport = useWindowDimensions();
  const compactPhone = isPhoneLayout(viewport);
  const { active, request, setActiveList, finishRequest } = useMode1DrawerNavigation();
  const [navigationInProgress, setNavigationInProgress] = useState(false);
  const [symbolTypesExpanded, setSymbolTypesExpanded] = useState(false);
  const scrollViewRef = useRef<ScrollViewInstance>(null);
  const editorContentY = useRef(0);
  const listTitleOffsetY = useRef(0);
  const {
    selectedListType,

    selectedSubtype,

    selectListDestination,
    navigationReady,
    listState,
    retryStorage,

    items,
    listName,

    inheritanceMode,
    settingsLoaded,

    savedLists,
    majorSymbols,

    editingListId,

    loading,

    fillLoadingMode,

    regeneratingItemIds,

    error,

    enabledCategories,

    deleteDialogVisible,

    reassignDialogVisible,

    listPendingDelete,

    handleDeleteDialogNo,
    handleDeleteDialogYes,

    hasAssignedMnemonics,
    hasEmptyItems,
    handleFillAllPress,

    changeMnemonic,
    addMnemonic,
    removeMnemonic,
    regenerateMnemonic,
    toggleSharedInheritance,

    clearCurrentList,
    clearDialogVisible,
    cancelClearCurrentList,
    confirmClearCurrentList,

    toggleCategory,

    handleFillRemainingPress,

    cancelActiveGeneration,

    handleReassignCancel,
    handleReassignRemaining,
    handleReassignAll,

    sharedMnemonicDialogVisible,
    sharedMnemonicDialogOperator,
    sharedMnemonicDialogMnemonic,
    sharedMnemonicDialogSourceListName,
    sharedMnemonicDialogSourceListType,

    handleSharedMnemonicKeep,
    handleSharedMnemonicCancel,
    handleSharedMnemonicCreateNew,

  } = useMode1Controller(request ?? active);

  // Aktuelle Listenauswahl beim Laden und beim Wechsel im Drawer markieren.
  useEffect(() => {
    setActiveList(selectedListType, selectedSubtype);
  }, [selectedListType, selectedSubtype, setActiveList]);

  // Ein Drawer-Klick nutzt den Controller (inklusive Autosave) und keine
  // zweite, unabhängige Lade- oder Speicherlogik.
  useEffect(() => {
    if (!navigationReady || !request || navigationInProgress) return;

    setNavigationInProgress(true);
    const { id, listType, subtype } = request;
    void (async () => {
      try {
        const opened = await selectListDestination(listType, subtype);
        if (opened) {
          // Keep the drawer's persistent selection in sync before the pending
          // request is cleared. Otherwise returning from an MJ route can
          // remount the normal editor with its previous list.
          setActiveList(listType, subtype);
        }
      } finally {
        finishRequest(id);
        setNavigationInProgress(false);
      }
    })();
  }, [navigationReady, navigationInProgress, request, selectListDestination, setActiveList, finishRequest]);

  if (listState === "loading" || listState === "error") {
    return <View style={[styles.safeArea, styles.listStatus]} accessibilityLiveRegion="polite">
      {listState === "loading" ? <>
        <ActivityIndicator size="small" color={palette.text} />
        <Text style={{ color: palette.text }}>{t("mode1.loadingLists")}</Text>
      </> : <>
        <Text accessibilityRole="alert" style={styles.error}>{t("training.loadError")}</Text>
        <Pressable accessibilityRole="button" onPress={retryStorage} style={{ padding: 12 }}>
          <Text style={{ color: palette.text }}>{t("training.retry")}</Text>
        </Pressable>
      </>}
    </View>;
  }

  return (
    <View style={styles.safeArea}>
      <ScrollView
        ref={scrollViewRef}
        automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled"
        onScroll={() => { if (selectedHelpId) selectHelp(null); }}
        scrollEventThrottle={32}
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={[styles.container, compactPhone && styles.nativeContainer]}>
        
        <View
          onLayout={(event) => {
            // Offset des Editor-Inhalts innerhalb des ScrollView-Containers.
            editorContentY.current = event.nativeEvent.layout.y;
          }}
          pointerEvents={loading ? "none" : "auto"}
          style={loading ? styles.loadingLocked : undefined}
        >
          {items.length > 0 && (
            <View
              style={styles.listHeader}
              onLayout={(event) => {
                // Position der Listenüberschrift innerhalb des Editor-Inhalts.
                listTitleOffsetY.current = event.nativeEvent.layout.y;
              }}
            >
              <View style={styles.listTitleArea}>
                <Text style={[styles.listName, compactPhone && styles.phoneTitle]}>
                  {getAutomaticListName(selectedSubtype, language)}
                </Text>
                <HelpSpot id="mode1.title" />
              </View>
              <ListDownload key={selectedSubtype} disabled={loading}
                createSnapshot={() => createSymbolExportSnapshot({
                  name: listName, category: selectedListType, subtype: selectedSubtype,
                  interfaceLanguage: language, inheritanceMode, items,
                  savedList: savedLists.find(list => list.id === editingListId),
                })}
              />
            </View>
          )}

        <SymbolCategorySelector
          expanded={symbolTypesExpanded}
          onToggleExpanded={() => setSymbolTypesExpanded(current => !current)}
          enabledCategories={
            enabledCategories
          }
          onToggle={
            toggleCategory
          }
        />
        </View>

        {items.length > 0 && (
          <>
            {ai.available === false && <View style={styles.listStatus}>
              <Text style={{ color: palette.text }}>{t("mode1.api.disabled")}</Text>
              <Pressable accessibilityRole="button" onPress={ai.retry} style={{ padding: 8 }}>
                <Text style={{ color: palette.text }}>{t("training.retry")}</Text>
              </Pressable>
            </View>}
            <ListGenerationControls
              aiAvailable={ai.available === true}
              loading={
                loading
              }
              fillLoadingMode={
                fillLoadingMode
              }
              hasAssignedMnemonics={
                hasAssignedMnemonics()
              }
              hasEmptyItems={
                hasEmptyItems()
              }
              preserveAssigned={selectedListType === "letters" && selectedSubtype !== "specialCharacters"}
              onFillAllPress={
                handleFillAllPress
              }
              onFillRemainingPress={
                handleFillRemainingPress
              }
              onCancelGeneration={
                cancelActiveGeneration
              }
              onClearList={
                clearCurrentList
              }

            />
          </>
        )}

        {error && (
            <Text style={styles.error}>
              {error}
            </Text>
          )}

          <View
            pointerEvents={
              loading
                ? "none"
                : "auto"
            }
            style={
              loading
                ? styles.loadingLocked
                : undefined
            }
          >
            {listState !== "pending" || items.length > 0 ? <MnemonicListEditor
              aiAvailable={ai.available === true}
              items={
                items
              }
              inheritanceMode={inheritanceMode}
              settingsLoaded={settingsLoaded}
              selectedListType={
                selectedListType
              }
              selectedSubtype={
                selectedSubtype
              }
              savedLists={
                savedLists
              }
              majorSymbols={majorSymbols}
              editingListId={
                editingListId
              }
              regeneratingItemIds={
                regeneratingItemIds
              }
              loading={
                loading
              }
              onChangeMnemonic={
                changeMnemonic
              }
              onRegenerateMnemonic={
                regenerateMnemonic
              }
              onRemoveMnemonic={
                removeMnemonic
              }
              onAddMnemonic={
                addMnemonic
              }
              onToggleSharedInheritance={
                toggleSharedInheritance
              }
            /> : null}
          </View>

          {items.length > 0 && (
            <View style={styles.backToTopContainer}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t("mode1.backToTop")}
                style={styles.backToTopButton}
                onPress={() => scrollViewRef.current?.scrollTo({
                  // Direkt zur Überschrift der aktiven Liste scrollen.
                  y: Math.max(0, editorContentY.current + listTitleOffsetY.current),
                  animated: true,
                })}
              >
                <Text style={styles.backToTopText}>
                  ↑ {t("mode1.backToTop")}
                </Text>
              </Pressable>
            </View>
          )}

      <SharedMnemonicDialog
        visible={
          sharedMnemonicDialogVisible
        }
        operatorValue={
          sharedMnemonicDialogOperator
        }
        mnemonic={
          sharedMnemonicDialogMnemonic
        }
        sourceListName={
          sharedMnemonicDialogSourceListName
        }
        sourceListType={
          sharedMnemonicDialogSourceListType
        }
        onKeep={
          handleSharedMnemonicKeep
        }
        onCreateNew={() => {
          void handleSharedMnemonicCreateNew();
        }}
        onCancel={
          handleSharedMnemonicCancel
        }
      />

        <Mode1Dialogs
          clearDialogVisible={clearDialogVisible}
          onClearNo={cancelClearCurrentList}
          onClearYes={confirmClearCurrentList}
          reassignDialogVisible={
            reassignDialogVisible
          }

          reassignHasEmptyItems={
            hasEmptyItems()
          }

          onReassignCancel={
            handleReassignCancel
          }
          onReassignRemaining={
            handleReassignRemaining
          }
          onReassignAll={
            handleReassignAll
          }

          deleteDialogVisible={
            deleteDialogVisible
          }
          listPendingDelete={
            listPendingDelete
          }
          onDeleteNo={
            handleDeleteDialogNo
          }
          onDeleteYes={() => {
            void handleDeleteDialogYes();
          }}
        />

        </View>
      </ScrollView>
    </View>
  );
}

const baseStyles = StyleSheet.create({
    listStatus: { alignItems: "center", padding: 20, gap: 8 },
    safeArea: {
      flex: 1,
      backgroundColor:
        "#f4f4f4",
    },

    scrollView: {
      flex: 1,
    },

    scrollContent: {
      flexGrow: 1,
    },

    nativeContainer: { padding: 12 },
    container: {
      width: "100%",
      maxWidth: 900,
      alignSelf: "center",
      padding: 20,
    },

    loadingLocked: {
      opacity: 0.4,
    },

    listHeader: {
      marginTop: Platform.OS === "web" ? 16 : 10,
      marginBottom: Platform.OS === "web" ? 16 : 12,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 12,
    },

    listTitleArea: { flex: 1, minWidth: 0, position: "relative" },

    phoneTitle: { marginBottom: 0, flexShrink: 1 },
    listName: {

      ...typography.listTitle,
      ...(Platform.OS === "web" ? {} : { fontSize: 23, lineHeight: 31 }),
      marginBottom: Platform.OS === "web" ? 0 : 11,
    },

    backToTopContainer: {
      alignItems: "center",
      paddingTop: 20,
      paddingBottom: 36,
    },

    backToTopButton: {
      paddingHorizontal: 18,
      paddingVertical: 9,
      backgroundColor: "#ffffff",
      borderWidth: 1,
      borderColor: "#d6d6d6",
      borderRadius: 24,
    },

    backToTopText: {

      ...typography.button,

      color: "#444444",
    },

    error: {

      ...typography.label,
      padding: 12,
      marginBottom: 12,
      backgroundColor:
        "#eeeeee",
      borderRadius: 8,
    },

  });
