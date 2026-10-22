import { useEffect, useState } from "react";
import {
  Alert,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View
} from "react-native";

import type {
  AssociationItem,
  ListSubtype,
  ListType,
  SavedList,
  SavedListOrder,
  SavedListSortMode,
  SymbolCategory,
} from "../types/lists";

import type {
  ITSection,
  Mode1View,
} from "../types/mode1";

import {
  loadStoredListOrders,
  loadStoredLists,
  saveStoredListOrders,
  saveStoredLists,
} from "../services/listStorage";

import {
  requestGeneratedList,
  requestListTemplate,
  requestMnemonicPair,
  requestMnemonicPairPartner,
  requestRegeneratedMnemonic,
} from "../services/mnemonicApi";

import {
  validateMnemonics,
} from "../utils/mnemonicValidation";

import {
  createSymbolHistoryFromSavedList,
  getSavedMnemonics,
  getSharedOperatorMnemonics,
  inheritSharedOperatorMnemonics,
  itemHasMnemonic,
  prepareSavedListItemsForEditing,
  synchronizeSharedOperators,
} from "../utils/mode1ListHelpers";

import {
  getSortedSavedLists,
  moveListId,
  removeListIdFromOrders,
  upsertSavedListOrder,
} from "../utils/savedListSorting";

import Mode1Navigation from "../components/mode1/Mode1Navigation";

import SymbolCategorySelector from "../components/mode1/SymbolCategorySelector";

import ListTypeSelector from "../components/mode1/ListTypeSelector";

import NumberSubtypeSelector from "../components/mode1/NumberSubtypeSelector";

import LetterSubtypeSelector from "../components/mode1/LetterSubtypeSelector";

import ScienceSubtypeSelector from "../components/mode1/ScienceSubtypeSelector";

import ITSectionSelector from "../components/mode1/ITSectionSelector";

import ListGenerationControls from "../components/mode1/ListGenerationControls";

import ListSaveControls from "../components/mode1/ListSaveControls";

import MnemonicListEditor from "../components/mode1/MnemonicListEditor";

import SavedListsPanel from "../components/mode1/SavedListsPanel";

import Mode1Dialogs from "../components/mode1/Mode1Dialogs";



const DEFAULT_ENABLED_CATEGORIES:
  SymbolCategory[] = [
    "general",
  ];

export default function HomeScreen() {
  const [
    selectedListType,
    setSelectedListType,
  ] =
    useState<ListType>("numbers");

  const [
    selectedSubtype,
    setSelectedSubtype,
  ] =
    useState<ListSubtype>(
      "zeroToHundred"
    );

  const [
    selectedITSection,
    setSelectedITSection,
  ] = useState<ITSection>(
    "operators"
  );

  const [items, setItems] =
    useState<AssociationItem[]>([]);

  const [symbolHistory, setSymbolHistory] =
    useState<Record<string, string[]>>({});

  const [listName, setListName] =
    useState("");

  const [savedLists, setSavedLists] =
    useState<SavedList[]>([]);

  const [
    savedListSortMode,
    setSavedListSortMode,
  ] = useState<SavedListSortMode>(
    "createdAsc"
  );

  const [
    savedListOrders,
    setSavedListOrders,
  ] = useState<SavedListOrder[]>(
    []
  );

  const [
    manualOrdering,
    setManualOrdering,
  ] = useState(false);

  const [
    manualListIds,
    setManualListIds,
  ] = useState<string[]>(
    []
  );

  const [
    manualOrderName,
    setManualOrderName,
  ] = useState("");

  const [editingListId, setEditingListId] =
    useState<string | null>(null);    

  const [loading, setLoading] =
    useState(false);

  const [
    fillLoadingMode,
    setFillLoadingMode,
  ] = useState<
    "all" | "remaining" | null
  >(null);

  const [regeneratingItemId, setRegeneratingItemId] =
    useState<string | null>(null);

  const [mode1View, setMode1View] =
  useState<Mode1View>("create");

  const [
    mode1NavSelection,
    setMode1NavSelection,
  ] =
    useState<Mode1View>("create");

  const [error, setError] =
    useState<string | null>(null);

  const [
    saveSuccess,
    setSaveSuccess,
  ] = useState(false);

  const [
    saveValidationError,
    setSaveValidationError,
  ] = useState<string | null>(null);

  const [
    nameValidationError,
    setNameValidationError,
  ] = useState<string | null>(
    null
  );

  const [
    hasUnsavedChanges,
    setHasUnsavedChanges,
  ] = useState(false);

  const [
    unsavedDialogVisible,
    setUnsavedDialogVisible,
  ] = useState(false);

  const [
    unsavedDialogCanSave,
    setUnsavedDialogCanSave,
  ] = useState(false);

  const [
    pendingUnsavedAction,
    setPendingUnsavedAction,
  ] = useState<
    (() => void) | null
  >(null);

  const [
    enabledCategories,
    setEnabledCategories,
  ] = useState<SymbolCategory[]>([
    ...DEFAULT_ENABLED_CATEGORIES,
  ]);

  const [
    deleteDialogVisible,
    setDeleteDialogVisible,
  ] = useState(false);

  const [
    orderDeleteDialogVisible,
    setOrderDeleteDialogVisible,
  ] = useState(false);

  const [
    orderPendingDelete,
    setOrderPendingDelete,
  ] = useState<SavedListOrder | null>(
    null
  );

  const [
    reassignDialogVisible,
    setReassignDialogVisible,
  ] = useState(false);

  const [
    listPendingDelete,
    setListPendingDelete,
  ] = useState<SavedList | null>(
    null
  );

  useEffect(() => {
    loadSavedLists();
    loadSavedListOrders();
  }, []);

  useEffect(() => {
    if (
      mode1View !== "create" ||
      mode1NavSelection !== "create" ||
      editingListId !== null
    ) {
      return;
    }

    void loadEmptyListTemplate(
      selectedListType,
      selectedSubtype
    );
  }, [
    selectedListType,
    selectedSubtype,
    mode1View,
    mode1NavSelection,
    editingListId,
  ]);

  async function applyGeneratedPairMnemonics(
    currentItems: AssociationItem[]
  ): Promise<AssociationItem[]> {
    let result =
      currentItems.map(
        (item) => ({
          ...item,

          mnemonics: [
            ...item.mnemonics,
          ],
        })
      );

    const pairIds =
      Array.from(
        new Set(
          result
            .map(
              (item) =>
                item.pairId
            )
            .filter(
              (
                pairId
              ): pairId is string =>
                Boolean(pairId)
            )
        )
      );

    for (
      const pairId of pairIds
    ) {
      const openingIndex =
        result.findIndex(
          (item) =>
            item.pairId ===
              pairId &&
            item.pairRole ===
              "opening"
        );

      const closingIndex =
        result.findIndex(
          (item) =>
            item.pairId ===
              pairId &&
            item.pairRole ===
              "closing"
        );

      if (
        openingIndex === -1 ||
        closingIndex === -1
      ) {
        continue;
      }

      const opening =
        result[openingIndex];

      const closing =
        result[closingIndex];

      const savedOpening =
        opening.sharedOperatorKey
          ? getSharedOperatorMnemonics(
              opening.sharedOperatorKey,
              savedLists
            )
          : null;

      const savedClosing =
        closing.sharedOperatorKey
          ? getSharedOperatorMnemonics(
              closing.sharedOperatorKey,
              savedLists
            )
          : null;

      // Wenn 4B bereits eine gespeicherte
      // Belegung vererbt hat, überschreiben
      // wir sie nicht.
      if (
        savedOpening ||
        savedClosing
      ) {
        continue;
      }

      const existingSymbols =
        Array.from(
          new Set([
            ...getSavedMnemonics(
              savedLists
            ),

            ...Object.values(
              symbolHistory
            ).flat(),

            ...result
              .filter(
                (item) =>
                  item.pairId !==
                  pairId
              )
              .flatMap(
                (item) =>
                  item.mnemonics
              ),
          ])
        );

      const pair =
        await requestMnemonicPair(
          opening.value,
          closing.value,
          existingSymbols,
          enabledCategories
        );

      result[openingIndex] = {
        ...opening,

        mnemonics: [
          pair.openingSymbol,
        ],
      };

      result[closingIndex] = {
        ...closing,

        mnemonics: [
          pair.closingSymbol,
        ],
      };
    }

    return result;
  }

  async function completePartiallyFilledPairs(
    generatedItems: AssociationItem[]
  ): Promise<AssociationItem[]> {
    const result =
      generatedItems.map(
        (item) => ({
          ...item,

          mnemonics: [
            ...item.mnemonics,
          ],
        })
      );

    for (
      let index = 0;
      index < result.length;
      index++
    ) {
      const generatedItem =
        result[index];

      if (
        !generatedItem.pairId
      ) {
        continue;
      }

      const partner =
        items.find(
          (item) =>
            item.pairId ===
              generatedItem.pairId &&
            item.id !==
              generatedItem.id
        );

      if (
        !partner ||
        !itemHasMnemonic(partner)
      ) {
        continue;
      }

      const partnerSymbol =
        partner.mnemonics.find(
          (mnemonic) =>
            mnemonic.trim().length > 0
        );

      if (!partnerSymbol) {
        continue;
      }

      const existingSymbols =
        Array.from(
          new Set([
            ...getSavedMnemonics(
              savedLists
            ),

            ...Object.values(
              symbolHistory
            ).flat(),

            ...items.flatMap(
              (item) =>
                item.mnemonics
            ),
          ])
        );

      const matchingSymbol =
        await requestMnemonicPairPartner(
          partnerSymbol,
          generatedItem.value,
          existingSymbols,
          enabledCategories
        );

      result[index] = {
        ...generatedItem,

        mnemonics: [
          matchingSymbol,
        ],
      };
    }

    return result;
  }

  async function loadSavedLists() {
    try {
      const storedLists =
        await loadStoredLists();

      setSavedLists(
        storedLists
      );
    } catch (err) {
      console.error(
        "Gespeicherte Listen konnten nicht geladen werden:",
        err
      );
    }
  }

  async function loadSavedListOrders() {
    try {
      const storedOrders =
        await loadStoredListOrders();

      setSavedListOrders(
        storedOrders
      );
    } catch (err) {
      console.error(
        "Gespeicherte Reihenfolgen konnten nicht geladen werden:",
        err
      );

      setSavedListOrders(
        []
      );
    }
  }

  function openSavedList(
    savedList: SavedList
  ) {
    // Im aktuellen UI können wir zunächst
    // weiterhin nur Zahlenlisten bearbeiten.

    setSelectedListType(
      savedList.listType
    );

    setSelectedSubtype(
      savedList.subtype
    );

    setItems(
      prepareSavedListItemsForEditing(
        savedList
      )
    );

    setSymbolHistory(
      createSymbolHistoryFromSavedList(
        savedList
      )
    );

    setListName(
      savedList.name
    );

    setEditingListId(
      savedList.id
    );

    resetEditorFeedback();

    setHasUnsavedChanges(false);

    setMode1View(
      "create"
    );

    setMode1NavSelection(
      "saved"
    );
  }

  function confirmDeleteSavedList(
    savedList: SavedList
  ) {
    setListPendingDelete(
      savedList
    );

    setDeleteDialogVisible(
      true
    );
  }

  function handleDeleteDialogNo() {
    setDeleteDialogVisible(
      false
    );

    setListPendingDelete(
      null
    );
  }


  async function handleDeleteDialogYes() {
    const listToDelete =
      listPendingDelete;

    setDeleteDialogVisible(
      false
    );

    setListPendingDelete(
      null
    );

    if (!listToDelete) {
      return;
    }

    await deleteSavedList(
      listToDelete.id
    );
  }

  async function deleteSavedList(
    id: string
  ) {
    try {
      const updatedLists =
        savedLists.filter(
          (list) => list.id !== id
        );

      await saveStoredLists(
        updatedLists
      );

      setSavedLists(updatedLists);
      
      const updatedOrders =
        removeListIdFromOrders(
          savedListOrders,
          id
        );

        await saveStoredListOrders(
          updatedOrders
        );

        setSavedListOrders(
          updatedOrders
        );

      if (
        editingListId === id
      ) {
        setEditingListId(null);
        setItems([]);
        setListName("");
        setSymbolHistory({});
      }
    } catch (err) {
      console.error(
        "Liste konnte nicht gelöscht werden:",
        err
      );
    }
  }

  async function loadEmptyListTemplate(
    listType: ListType,
    subtype: ListSubtype
  ) {
    try {
      const templateData =
        await requestListTemplate(
          subtype
        );

      const templateItems:
        AssociationItem[] =
        templateData.map(
          (item: {
            value: string;

            transcription?: string;

            meaning?: string;

            sharedOperatorKey?: string;

            groupId?: string;

            groupRole?:
              | "primary"
              | "related";

            pairId?: string;

            pairRole?:
              | "opening"
              | "closing";
          }) => ({
            id:
              `${listType}:${subtype}:${item.value}`,

            value:
              String(item.value),

            transcription:
              item.transcription,

            mnemonics: [
              "",
            ],

            meaning:
              item.meaning,

            sharedOperatorKey:
              item.sharedOperatorKey,

            groupId:
              item.groupId,

            groupRole:
              item.groupRole,

            pairId:
              item.pairId,

            pairRole:
              item.pairRole,
          })
        );

      setItems(
        templateItems
      );

      setSymbolHistory({});

      resetEditorFeedback();

      setHasUnsavedChanges(
        false
      );
    } catch (err) {
      console.error(err);

      setItems([]);

      setError(
        "Die leere Liste konnte nicht geladen werden."
      );
    }
  }

  function hasAssignedMnemonics() {
    return items.some(
      itemHasMnemonic
    );
  }

  function hasEmptyItems() {
    return items.some(
      (item) =>
        !itemHasMnemonic(item)
    );
  }

  function resetEditorFeedback() {
    setError(null);

    setSaveSuccess(false);

    setSaveValidationError(
      null
    );

    setNameValidationError(
      null
    );
  }

  function handleFillAllPress() {
    if (
      hasAssignedMnemonics()
    ) {
      setReassignDialogVisible(
        true
      );

      return;
    }

    void generateList(
      "all"
    );
  }

  async function generateList(
    fillMode:
      | "all"
      | "remaining"
  ) {
    const targetItems =
      fillMode === "remaining"
        ? items.filter(
            (item) =>
              !itemHasMnemonic(
                item
              )
          )
        : items;

    if (
      targetItems.length === 0
    ) {
      return;
    }

    try {
      setLoading(true);
      setFillLoadingMode(
        fillMode
      );
      setError(null);

      const currentSymbols =
        items.flatMap(
          (item) =>
            item.mnemonics
              .map(
                (mnemonic) =>
                  mnemonic.trim()
              )
              .filter(Boolean)
        );

      const generatedData =
        await requestGeneratedList(
          selectedSubtype,

          targetItems.map(
            (item) =>
              item.value
          ),

          enabledCategories,

          Array.from(
            new Set([
              ...currentSymbols,

              ...Object.values(
                symbolHistory
              ).flat(),

              ...getSavedMnemonics(
                savedLists
              ),
            ])
          )
        );

      const generatedItems:
        AssociationItem[] =
        generatedData.map(
          (item: {
            value: string;
            symbol: string;

            transcription?: string;

            meaning?: string;

            sharedOperatorKey?: string;

            groupId?: string;

            groupRole?:
              | "primary"
              | "related";

            pairId?: string;

            pairRole?:
              | "opening"
              | "closing";
          }) => ({
            id:
              `${selectedListType}:${selectedSubtype}:${item.value}`,

            value:
              String(item.value),

            transcription:
              item.transcription,

            mnemonics: [
              String(
                item.symbol
              ).trim(),
            ],

            meaning:
              item.meaning,

            sharedOperatorKey:
              item.sharedOperatorKey,

            groupId:
              item.groupId,

            groupRole:
              item.groupRole,

            pairId:
              item.pairId,

            pairRole:
              item.pairRole,
          })
        );

      const inheritedItems =
        inheritSharedOperatorMnemonics(
          generatedItems,
          savedLists
        );

      const pairedItems =
        await applyGeneratedPairMnemonics(
          inheritedItems
        );

      const completedPairItems =
        fillMode === "remaining"
          ? await completePartiallyFilledPairs(
              pairedItems
            )
          : pairedItems;

      const generatedByValue =
        new Map(
          completedPairItems.map(
            (item) => [
              item.value,
              item,
            ]
          )
        );

      const finalItems =
        items.map(
          (currentItem) => {
            const generated =
              generatedByValue.get(
                currentItem.value
              );

            if (!generated) {
              return currentItem;
            }

            return {
              ...currentItem,
              ...generated,

              id:
                currentItem.id,
            };
          }
        );

      setItems(
        finalItems
      );

      setHasUnsavedChanges(
        true
      );

      setSymbolHistory(
        Object.fromEntries(
          finalItems.map(
            (item) => [
              item.value,
              [
                ...item.mnemonics,
              ],
            ]
          )
        )
      );
    } catch (err) {
      console.error(err);

      setError(
        "Die Symbol-Liste konnte nicht belegt werden."
      );
    } finally {
        setLoading(false);

        setFillLoadingMode(
          null
        );
      }
  }

  function changeMnemonic(
    itemId: string,
    mnemonicIndex: number,
    newMnemonic: string
  ) {
    setSaveSuccess(false);
    setSaveValidationError(null);
    setHasUnsavedChanges(true);

    setItems(
      (currentItems) =>
        currentItems.map(
          (item) => {
            if (
              item.id !== itemId
            ) {
              return item;
            }

            const newMnemonics = [
              ...item.mnemonics,
            ];

            newMnemonics[
              mnemonicIndex
            ] = newMnemonic;

            return {
              ...item,
              mnemonics:
                newMnemonics,
            };
          }
        )
    );
  }

  function addMnemonic(
    itemId: string
  ) {
    setSaveSuccess(false);
    setHasUnsavedChanges(true);

    setItems(
      (currentItems) => {
        const targetItem =
          currentItems.find(
            (item) =>
              item.id === itemId
          );

        if (!targetItem) {
          return currentItems;
        }

        return currentItems.map(
          (item) => {
            const isTarget =
              item.id === itemId;

            const isPairPartner =
              Boolean(
                targetItem.pairId
              ) &&
              item.pairId ===
                targetItem.pairId;

            if (
              !isTarget &&
              !isPairPartner
            ) {
              return item;
            }

            return {
              ...item,

              mnemonics: [
                ...item.mnemonics,
                "",
              ],
            };
          }
        );
      }
    );
  }

  function removeMnemonic(
    itemId: string,
    mnemonicIndex: number
  ) {
    setSaveSuccess(false);
    setHasUnsavedChanges(true);

    if (
      mnemonicIndex === 0
    ) {
      return;
    }

    setItems(
      (currentItems) => {
        const targetItem =
          currentItems.find(
            (item) =>
              item.id === itemId
          );

        if (!targetItem) {
          return currentItems;
        }

        return currentItems.map(
          (item) => {
            const isTarget =
              item.id === itemId;

            const isPairPartner =
              Boolean(
                targetItem.pairId
              ) &&
              item.pairId ===
                targetItem.pairId;

            if (
              !isTarget &&
              !isPairPartner
            ) {
              return item;
            }

            return {
              ...item,

              mnemonics:
                item.mnemonics.filter(
                  (_, index) =>
                    index !==
                    mnemonicIndex
                ),
            };
          }
        );
      }
    );
  }

  function handleListNameChange(
    text: string
  ) {
    setListName(text);

    setNameValidationError(
      null
    );

    setSaveSuccess(false);

    if (items.length > 0) {
      setHasUnsavedChanges(
        true
      );
    }
  }

  async function saveCurrentList():
    Promise<boolean> {
    try {
      const trimmedName =
        listName.trim();

      if (!trimmedName) {
        setNameValidationError(
          "Listenname fehlt"
        );

        setSaveSuccess(false);

        return false;
      }

      setNameValidationError(null);

      if (items.length === 0) {
        Alert.alert(
          "Keine Liste",
          "Erstelle zuerst eine Symbol-Liste."
        );

        return false;
      }

      const mnemonicError =
        validateMnemonics(
          items,
          savedLists,
          editingListId
        );

      if (mnemonicError) {
        setSaveValidationError(
          mnemonicError
        );

        setSaveSuccess(false);

        return false;
      }

      setSaveValidationError(null);

      const copiedItems =
        items.map((item) => ({
          ...item,

          mnemonics:
            item.mnemonics
              .map((mnemonic) =>
                mnemonic.trim()
              )
              .filter(Boolean),
        }));


      // --------------------------------
      // EXISTIERENDE LISTE BEARBEITEN
      // --------------------------------

      if (editingListId) {
        const updatedListsBeforeSync =
          savedLists.map(
            (savedList) =>
              savedList.id ===
              editingListId
                ? {
                    ...savedList,

                    name:
                      trimmedName,

                    listType:
                      selectedListType,

                    subtype:
                      selectedSubtype,

                    items:
                      copiedItems,
                  }
                : savedList
          );

        const updatedLists =
          synchronizeSharedOperators(
            updatedListsBeforeSync,
            copiedItems
          );

        await saveStoredLists(
          updatedLists
        );

        setSavedLists(
          updatedLists
        );

        setSaveSuccess(true);
        setHasUnsavedChanges(false);

        return true;
      }


      // --------------------------------
      // NEUE LISTE SPEICHERN
      // --------------------------------

      const newList:
        SavedList = {
        id:
          Date.now().toString(),

        name:
          trimmedName,

        listType:
          selectedListType,

        subtype:
          selectedSubtype,

        createdAt:
          new Date().toISOString(),

        items:
          copiedItems,
      };

      const updatedListsBeforeSync = [
        ...savedLists,
        newList,
      ];

      const updatedLists =
        synchronizeSharedOperators(
          updatedListsBeforeSync,
          copiedItems
        );

      await saveStoredLists(
        updatedLists
      );

      setSavedLists(
        updatedLists
      );

      // Ab jetzt ist diese neue Liste
      // eine gespeicherte Liste,
      // die weiter bearbeitet werden kann.
      setEditingListId(
        newList.id
      );

      setSaveSuccess(true);
      setHasUnsavedChanges(false);

      return true;
    } catch (err) {
      console.error(err);

      Alert.alert(
        "Fehler",
        "Die Liste konnte nicht gespeichert werden."
      );

      return false;
    }
  }

  async function regenerateMnemonicPair(
    item: AssociationItem,
    mnemonicIndex: number
  ) {
    const partner =
      items.find(
        (currentItem) =>
          currentItem.pairId ===
            item.pairId &&
          currentItem.id !==
            item.id
      );

    if (
      !partner ||
      !item.pairRole ||
      !partner.pairRole
    ) {
      return;
    }

    const opening =
      item.pairRole ===
      "opening"
        ? item
        : partner;

    const closing =
      item.pairRole ===
      "closing"
        ? item
        : partner;

    const regeneratingKey =
      `${item.id}:${mnemonicIndex}`;

    try {
      setRegeneratingItemId(
        regeneratingKey
      );

      setError(null);

      const existingSymbols =
        Array.from(
          new Set([
            ...items.flatMap(
              (currentItem) => {
                if (
                  currentItem.id ===
                    opening.id ||
                  currentItem.id ===
                    closing.id
                ) {
                  return currentItem
                    .mnemonics
                    .filter(
                      (_, index) =>
                        index !==
                        mnemonicIndex
                    );
                }

                return currentItem
                  .mnemonics;
              }
            ),

            ...Object.values(
              symbolHistory
            ).flat(),

            ...getSavedMnemonics(
              savedLists
            ),
          ])
        );

      const pair =
        await requestMnemonicPair(
          opening.value,
          closing.value,
          existingSymbols,
          enabledCategories
        );

      changeMnemonic(
        opening.id,
        mnemonicIndex,
        pair.openingSymbol
      );

      changeMnemonic(
        closing.id,
        mnemonicIndex,
        pair.closingSymbol
      );

      setSymbolHistory(
        (currentHistory) => ({
          ...currentHistory,

          [opening.value]:
            Array.from(
              new Set([
                ...(
                  currentHistory[
                    opening.value
                  ] ?? []
                ),

                pair.openingSymbol,
              ])
            ),

          [closing.value]:
            Array.from(
              new Set([
                ...(
                  currentHistory[
                    closing.value
                  ] ?? []
                ),

                pair.closingSymbol,
              ])
            ),
        })
      );
    } catch (err) {
      console.error(err);

      setError(
        `Für das Klammerpaar ${opening.value} ${closing.value} konnte kein neues Symbol-Paar erstellt werden.`
      );
    } finally {
      setRegeneratingItemId(
        null
      );
    }
  }

  async function regenerateMnemonic(
    item: AssociationItem,
    mnemonicIndex: number = 0
  ) {

    if (
      item.pairId &&
      item.pairRole
    ) {
      await regenerateMnemonicPair(
        item,
        mnemonicIndex
      );

      return;
    }

    try {
      const regeneratingKey =
        `${item.id}:${mnemonicIndex}`;

      setRegeneratingItemId(
        regeneratingKey
      );

      setError(null);

      const existingSymbols =
        Array.from(
          new Set([
            ...items.flatMap(
              (currentItem) =>
                currentItem.mnemonics
            ),

            ...Object.values(
              symbolHistory
            ).flat(),

            ...getSavedMnemonics(
              savedLists
            ),
          ])
        );

      const newSymbol =
        await requestRegeneratedMnemonic(
          item.value,
          existingSymbols,
          enabledCategories
        );

      setSymbolHistory(
        (currentHistory) => ({
          ...currentHistory,

          [item.value]:
            Array.from(
              new Set([
                ...(
                  currentHistory[
                    item.value
                  ] ?? []
                ),

                newSymbol,
              ])
            ),
        })
      );

      changeMnemonic(
        item.id,
        mnemonicIndex,
        newSymbol
      );
    } catch (err) {
      console.error(err);

      setError(
        `Für ${item.value} konnte kein neues Symbol erstellt werden.`
      );
    } finally {
      setRegeneratingItemId(
        null
      );
    }
  }

  function toggleCategory(
    category: SymbolCategory
  ) {
    const isEnabled =
      enabledCategories.includes(
        category
      );

    if (
      isEnabled &&
      enabledCategories.length === 1
    ) {
      Alert.alert(
        "Mindestens eine Kategorie",
        "Mindestens eine Symbol-Kategorie muss aktiviert bleiben."
      );

      return;
    }

    if (isEnabled) {
      setEnabledCategories(
        enabledCategories.filter(
          (currentCategory) =>
            currentCategory !==
            category
        )
      );

      return;
    }

    setEnabledCategories([
      ...enabledCategories,
      category,
    ]);
  }

  function confirmUnsavedChanges(
    onContinue: () => void
  ) {
    const isCompletelyEmpty =
      !hasAssignedMnemonics() &&
      listName.trim().length === 0;

    if (
      !hasUnsavedChanges ||
      isCompletelyEmpty
    ) {
      setHasUnsavedChanges(
        false
      );

      resetEditorFeedback();

      onContinue();

      return;
    }

    const currentMnemonicError =
      validateMnemonics(
        items,
        savedLists,
        editingListId
      );

    const canSaveCurrentList =
      listName.trim().length > 0 &&
      items.length > 0 &&
      !currentMnemonicError;

    setUnsavedDialogCanSave(
      canSaveCurrentList
    );

    setPendingUnsavedAction(
      () => onContinue
    );

    setUnsavedDialogVisible(true);
  }

  async function handleUnsavedDialogYes() {
    const action =
      pendingUnsavedAction;

    setUnsavedDialogVisible(false);

    if (!action) {
      return;
    }

    // Liste kann gespeichert werden:
    // "Ja" = speichern und weiter
    if (unsavedDialogCanSave) {
      const saved =
        await saveCurrentList();

      if (saved) {
        setPendingUnsavedAction(null);
        action();
      }

      return;
    }

    // Liste kann NICHT gespeichert werden:
    // "Ja" = Änderungen verwerfen
    setHasUnsavedChanges(false);
    setSaveSuccess(false);
    setPendingUnsavedAction(null);

    action();
  }

  function handleUnsavedDialogCancel() {
    setUnsavedDialogVisible(false);

    setPendingUnsavedAction(
      null
    );
  }

  function handleUnsavedDialogNo() {
    const action =
      pendingUnsavedAction;

    setUnsavedDialogVisible(false);

    if (!action) {
      return;
    }

    // Liste könnte gespeichert werden:
    // "Nein" = nicht speichern und weiter
    if (unsavedDialogCanSave) {
      setHasUnsavedChanges(false);
      setSaveSuccess(false);
      setPendingUnsavedAction(null);

      action();
      return;
    }

    // Liste kann nicht gespeichert werden:
    // "Nein" = zurück zur Bearbeitung
    setPendingUnsavedAction(null);
  }

  function selectListType(
    newType: ListType
  ) {
    if (
      newType === selectedListType
    ) {
      return;
    }

    confirmUnsavedChanges(() => {
      setSelectedListType(
        newType
      );

      if (newType === "numbers") {
        setSelectedSubtype(
          "zeroToHundred"
        );
      }

      if (newType === "letters") {
        setSelectedSubtype(
          "latinUppercase"
        );
      }

      if (newType === "science") {
        setSelectedSubtype(
          "mathematicalSymbols"
        );
      }

      setEditingListId(null);
      setListName("");

      setItems([]);
      setSymbolHistory({});
      resetEditorFeedback();
      setHasUnsavedChanges(false);
    });
  }

  function selectSubtype(
    newSubtype: ListSubtype
  ) {
    if (
      newSubtype === selectedSubtype
    ) {
      return;
    }

    confirmUnsavedChanges(() => {
      setSelectedSubtype(
        newSubtype
      );

      setEditingListId(null);
      setListName("");

      setItems([]);
      setSymbolHistory({});
      resetEditorFeedback();
      setHasUnsavedChanges(false);
    });
  }

  function startNewList() {
    const needsManualTemplateReload =
      mode1View === "create" &&
      mode1NavSelection === "create" &&
      editingListId === null;

    setMode1View(
      "create"
    );

    setMode1NavSelection(
      "create"
    );

    setEditingListId(
      null
    );

    setListName("");

    setItems([]);

    setSymbolHistory({});

    resetEditorFeedback();

    setHasUnsavedChanges(
      false
    );

    if (
      needsManualTemplateReload
    ) {
      void loadEmptyListTemplate(
        selectedListType,
        selectedSubtype
      );
    }
  }

  function startManualOrdering() {
    setManualListIds(
      getSortedSavedLists(
        savedLists,
        savedListSortMode,
        savedListOrders
      ).map(
        (list) => list.id
      )
    );

      setManualOrderName("");

      setManualOrdering(true);
    }

    function moveManualList(
    listId: string,
    direction: "up" | "down"
  ) {
    setManualListIds(
      (currentIds) =>
        moveListId(
          currentIds,
          listId,
          direction
        )
    );
  }

  async function saveManualListOrder() {
    const trimmedName =
      manualOrderName.trim();

    if (!trimmedName) {
      Alert.alert(
        "Name fehlt",
        "Bitte gib der Reihenfolge einen Namen."
      );

      return;
    }

    const {
      updatedOrders,
      orderId,
    } = upsertSavedListOrder(
      savedListOrders,
      trimmedName,
      manualListIds
    );

    await saveStoredListOrders(
      updatedOrders
    );

    setSavedListOrders(
      updatedOrders
    );

    setSavedListSortMode(
      `custom:${orderId}`
    );

    setManualOrdering(false);

    setManualOrderName("");
  }

  function deleteSavedListOrder(
    order: SavedListOrder
  ) {
    setOrderPendingDelete(
      order
    );

    setOrderDeleteDialogVisible(
      true
    );
  }

  function handleOrderDeleteCancel() {
    setOrderDeleteDialogVisible(
      false
    );

    setOrderPendingDelete(
      null
    );
  }

  async function handleOrderDeleteConfirm() {
    const orderToDelete =
      orderPendingDelete;

    setOrderDeleteDialogVisible(
      false
    );

    setOrderPendingDelete(
      null
    );

    if (!orderToDelete) {
      return;
    }

    const updatedOrders =
      savedListOrders.filter(
        (order) =>
          order.id !==
          orderToDelete.id
      );

    await saveStoredListOrders(
      updatedOrders
    );

    setSavedListOrders(
      updatedOrders
    );

    if (
      savedListSortMode ===
      `custom:${orderToDelete.id}`
    ) {
      setSavedListSortMode(
        "createdAsc"
      );
    }
  }

  const displayedSavedLists =
    manualOrdering
      ? manualListIds
          .map((id) =>
            savedLists.find(
              (list) =>
                list.id === id
            )
          )
          .filter(
            (
              list
            ): list is SavedList =>
              Boolean(list)
          )
      : getSortedSavedLists(
        savedLists,
        savedListSortMode,
        savedListOrders
      );

  const isEditingSavedList =
    mode1View === "create" &&
    mode1NavSelection === "saved" &&
    editingListId !== null;

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.container}>        
        
        <Text style={styles.title}>
          Mnemo
        </Text>

        {!isEditingSavedList && (
          <>
            <Text style={styles.heading}>
              Symbol-List Editor
            </Text>

            <Text style={styles.description}>
              Erstelle und verwalte bildhafte
              Merksymbole für Zahlen, Buchstaben
              und wissenschaftliche Zeichen.
            </Text>
          </>
        )}

        <Mode1Navigation
          selection={
            mode1NavSelection
          }
          onCreatePress={() => {
            confirmUnsavedChanges(
              startNewList
            );
          }}
          onSavedPress={() => {
            confirmUnsavedChanges(
              () => {
                setMode1View(
                  "saved"
                );

                setMode1NavSelection(
                  "saved"
                );

                resetEditorFeedback();
              }
            );
          }}
        />
        {mode1View === "create" &&
          !isEditingSavedList && (
            <ListTypeSelector
              selectedListType={
                selectedListType
              }
              onSelect={
                selectListType
              }
            />
        )}


        {mode1View === "create" &&
          !isEditingSavedList &&
          selectedListType ===
            "numbers" && (
            <NumberSubtypeSelector
              selectedSubtype={
                selectedSubtype
              }
              onSelect={
                selectSubtype
              }
            />
        )}


        {mode1View === "create" &&
          !isEditingSavedList &&
          selectedListType ===
            "letters" && (
            <LetterSubtypeSelector
              selectedSubtype={
                selectedSubtype
              }
              onSelect={
                selectSubtype
              }
            />
        )}

        {mode1View === "create" &&
          !isEditingSavedList &&
          selectedListType ===
            "science" && (
            <ScienceSubtypeSelector
              selectedSubtype={
                selectedSubtype
              }
              onSelect={
                selectSubtype
              }
              onSelectIT={() => {
                setSelectedITSection(
                  "operators"
                );

                selectSubtype(
                  "itSymbols"
                );
              }}
            />
        )}

        {mode1View === "create" &&
          !isEditingSavedList &&
          selectedListType === "science" &&
          (
            selectedSubtype ===
              "itSymbols" ||
            selectedSubtype ===
              "bashCommands" ||
            selectedSubtype ===
              "pythonFunctions" ||
            selectedSubtype ===
              "codingSyntax"
          ) && (
            <ITSectionSelector
              selectedITSection={
                selectedITSection
              }
              selectedSubtype={
                selectedSubtype
              }
              onSelectSection={(
                section,
                subtype
              ) => {
                setSelectedITSection(
                  section
                );

                selectSubtype(
                  subtype
                );
              }}
              onSelectSubtype={
                selectSubtype
              }
            />
        )}

        {mode1View === "create" && (
          <SymbolCategorySelector
            enabledCategories={
              enabledCategories
            }
            onToggle={
              toggleCategory
            }
          />
        )}
        {mode1View === "create" &&
          items.length > 0 && (
            <ListGenerationControls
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
              onFillAllPress={
                handleFillAllPress
              }
              onFillRemainingPress={() => {
                void generateList(
                  "remaining"
                );
              }}
            />
        )}

        {mode1View === "create" &&
          error && (
            <Text style={styles.error}>
              {error}
            </Text>
          )}

        {mode1View === "create" &&
          items.length > 0 && (
            <ListSaveControls
              listName={
                listName
              }
              hasAssignedMnemonics={
                hasAssignedMnemonics()
              }
              saveSuccess={
                saveSuccess
              }
              nameValidationError={
                nameValidationError
              }
              saveValidationError={
                saveValidationError
              }
              onNameChange={
                handleListNameChange
              }
              onSave={() => {
                void saveCurrentList();
              }}
            />
        )}

        {mode1View === "saved" && (
          <SavedListsPanel
            savedLists={
              savedLists
            }
            displayedSavedLists={
              displayedSavedLists
            }
            savedListSortMode={
              savedListSortMode
            }
            savedListOrders={
              savedListOrders
            }
            manualOrdering={
              manualOrdering
            }
            manualOrderName={
              manualOrderName
            }
            onSelectSortMode={(
              mode
            ) => {
              setManualOrdering(
                false
              );

              setSavedListSortMode(
                mode
              );
            }}
            onStartManualOrdering={
              startManualOrdering
            }
            onManualOrderNameChange={
              setManualOrderName
            }
            onCancelManualOrdering={() => {
              setManualOrdering(
                false
              );

              setManualOrderName(
                ""
              );
            }}
            onSaveManualListOrder={() => {
              void saveManualListOrder();
            }}
            onMoveManualList={
              moveManualList
            }
            onOpenSavedList={(
              savedList
            ) => {
              confirmUnsavedChanges(
                () =>
                  openSavedList(
                    savedList
                  )
              );
            }}
            onDeleteSavedList={
              confirmDeleteSavedList
            }
            onDeleteSavedListOrder={
              deleteSavedListOrder
            }
          />
        )}

        {mode1View === "create" && (
          <MnemonicListEditor
            items={
              items
            }
            selectedListType={
              selectedListType
            }
            selectedSubtype={
              selectedSubtype
            }
            savedLists={
              savedLists
            }
            editingListId={
              editingListId
            }
            regeneratingItemId={
              regeneratingItemId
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
          />
        )}

        <Mode1Dialogs
          unsavedDialogVisible={
            unsavedDialogVisible
          }
          unsavedDialogCanSave={
            unsavedDialogCanSave
          }
          onUnsavedCancel={
            handleUnsavedDialogCancel
          }
          onUnsavedNo={
            handleUnsavedDialogNo
          }
          onUnsavedYes={() => {
            void handleUnsavedDialogYes();
          }}

          reassignDialogVisible={
            reassignDialogVisible
          }
          onReassignCancel={() => {
            setReassignDialogVisible(
              false
            );
          }}
          onReassignRemaining={() => {
            setReassignDialogVisible(
              false
            );

            void generateList(
              "remaining"
            );
          }}
          onReassignAll={() => {
            setReassignDialogVisible(
              false
            );

            void generateList(
              "all"
            );
          }}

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

          orderDeleteDialogVisible={
            orderDeleteDialogVisible
          }
          orderPendingDelete={
            orderPendingDelete
          }
          onOrderDeleteCancel={
            handleOrderDeleteCancel
          }
          onOrderDeleteConfirm={() => {
            void handleOrderDeleteConfirm();
          }}
        />

        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles =
  StyleSheet.create({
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

    container: {
      width: "100%",
      maxWidth: 900,
      alignSelf: "center",
      padding: 20,
    },

    title: {
      fontSize: 34,
      fontWeight: "800",
      marginBottom: 12,
    },

    heading: {
      fontSize: 24,
      fontWeight: "700",
    },

    description: {
      marginTop: 6,
      marginBottom: 24,
      fontSize: 16,
      opacity: 0.7,
    },

    error: {
      padding: 12,
      marginBottom: 12,
      backgroundColor:
        "#eeeeee",
      borderRadius: 8,
    },

  });