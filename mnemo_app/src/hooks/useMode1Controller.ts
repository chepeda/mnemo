import { useI18n } from "../i18n";
import { useAppSettings } from "../context/AppSettingsContext";
import { loadMode1Template } from "../services/mode1Templates";
import {
  canChangeIndividualInheritance,
  isSharedInheritanceEnabled,
} from "../utils/inheritanceMode";

import {
  Alert,
  AppState,
} from "react-native";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import type {
  AssociationItem,
  ListSubtype,
  ListType,
  SavedList,
  SymbolCategory,
} from "../types/lists";

import type {
  ITSection,
} from "../types/mode1";

import {
  loadStoredLists,
  saveStoredLists,
} from "../services/listStorage";
import { loadAllMajorListSymbols } from "../services/majorListStorage";
import { MajorNumberCollisionError } from "../utils/majorNumberCollisions";

import {
  mnemonicApiErrorKey,
} from "../services/mnemonicApi";

import {
  createSymbolHistoryFromSavedList,
  getSharedOperatorMnemonics,
  inheritSharedOperatorMnemonics,
  itemHasMnemonic,
  prepareSavedListItemsForEditing,
} from "../utils/mode1ListHelpers";

import {
  applyGeneratedPairMnemonics,
  completePartiallyFilledPairs,
  generateMnemonicItems,
  generateRegeneratedMnemonicForItem,
  generateRegeneratedMnemonicPair,
  getGenerationTargetItems,
  mergeGeneratedItems,
} from "../services/mode1GenerationService";

import {
  buildSavedListsAfterSave,
} from "../services/mode1SaveService";

import {
  getAutomaticListName,
} from "../utils/listName";

const DEFAULT_ENABLED_CATEGORIES:
  SymbolCategory[] = [
    "general",
  ];

const LIST_SUBTYPES_BY_TYPE:
  Record<
    ListType,
    ListSubtype[]
  > = {
    numbers: [
      "zeroToHundred",
      "thousands",
    ],

    letters: [
      "latinUppercase",
      "latinLowercase",
      "greekUppercase",
      "greekLowercase",
      "hebrew",
      "hiragana",
      "katakana",
      "specialCharacters",
    ],

    science: [
      "mathematicalSymbols",
      "physicalSymbols",
      "chemicalSymbols",
      "itSymbols",
      "codingSyntax",
      "bashCommands",
      "gitBashCommands",
      "pythonFunctions",
    ],
  };

// Die letzte in Modus 1 geöffnete Liste kommt aus dem oberhalb der
// Stack-Navigation liegenden Drawer-Kontext. Beim Rückweg von den
// Einstellungen startet der Editor damit nicht erneut bei Zahlen 0–100.
export function useMode1Controller(initialSelection?: {
  listType: ListType;
  subtype: ListSubtype;
}) {
  const { t } = useI18n();
  const { settings, isLoaded: settingsLoaded } = useAppSettings();
  const inheritanceMode = settings.inheritanceMode;
  const language = settings.language;
  const mnemonicLanguage = settings.mnemonicLanguage ?? language;
  const activeGenerationRef =
    useRef<{
      listType: ListType;
      subtype: ListSubtype;
      listName: string;
      savedListId:
        | string
        | null;
      enabledCategories:
        SymbolCategory[];
    } | null>(null);

  const templateRequestIdRef =
    useRef(0);

  const generationRequestIdRef =
    useRef(0);

  const autosaveTimerRef =
    useRef<
      ReturnType<
        typeof setTimeout
      > | null
    >(null);

  const autosaveRevisionRef =
    useRef(0);

  const initialListOpenedRef =
    useRef(false);

  const [
    selectedListType,
    setSelectedListType,
  ] =
    useState<ListType>(
      initialSelection?.listType ?? "numbers"
    );

  const [
    selectedSubtype,
    setSelectedSubtype,
  ] =
    useState<ListSubtype>(
      initialSelection?.subtype ?? "zeroToHundred"
    );

  const [
    selectedITSection,
    setSelectedITSection,
  ] =
    useState<ITSection>(
      getITSectionForSubtype(initialSelection?.subtype ?? "zeroToHundred") ?? "operators"
    );

  const [
    items,
    setItems,
  ] =
    useState<
      AssociationItem[]
    >([]);

  const [majorSymbols, setMajorSymbols] = useState<Set<string>>(new Set());
  useEffect(() => {
    let active = true;
    if (selectedListType !== "numbers") {
      setMajorSymbols(new Set());
      return;
    }
    void loadAllMajorListSymbols().then((symbols) => {
      if (active) setMajorSymbols(symbols);
    }).catch((cause) => {
      console.error("MJ collision check unavailable:", cause);
    });
    return () => { active = false; };
  }, [selectedListType, selectedSubtype]);

  const [
    symbolHistory,
    setSymbolHistory,
  ] =
    useState<
      Record<
        string,
        string[]
      >
    >({});

  const [
    listName,
    setListName,
  ] =
    useState(
      getAutomaticListName(
        initialSelection?.subtype ?? "zeroToHundred"
      )
    );

  const [
    savedLists,
    setSavedLists,
  ] =
    useState<
      SavedList[]
    >([]);

  const [
    editingListId,
    setEditingListId,
  ] =
    useState<string | null>(
      null
    );

  const [
    loading,
    setLoading,
  ] =
    useState(false);

  const [
    fillLoadingMode,
    setFillLoadingMode,
  ] =
    useState<
      | "all"
      | "remaining"
      | null
    >(null);

  // Track individual New calls independently. The ref reserves a key
  // synchronously, including when a user taps the same row twice quickly.
  const pendingRegenerationsRef = useRef<Set<string>>(new Set());
  const [regeneratingItemIds, setRegeneratingItemIds] =
    useState<ReadonlySet<string>>(() => new Set());

  function beginMnemonicRegeneration(key: string): boolean {
    if (pendingRegenerationsRef.current.has(key)) {
      return false;
    }
    pendingRegenerationsRef.current.add(key);
    setRegeneratingItemIds(new Set(pendingRegenerationsRef.current));
    return true;
  }

  function endMnemonicRegeneration(key: string) {
    pendingRegenerationsRef.current.delete(key);
    setRegeneratingItemIds(new Set(pendingRegenerationsRef.current));
  }

  const [
    error,
    setError,
  ] =
    useState<string | null>(
      null
    );

  const [
    hasUnsavedChanges,
    setHasUnsavedChanges,
  ] =
    useState(false);

  const [
    enabledCategories,
    setEnabledCategories,
  ] =
    useState<
      SymbolCategory[]
    >([
      ...DEFAULT_ENABLED_CATEGORIES,
    ]);

  const [
    deleteDialogVisible,
    setDeleteDialogVisible,
  ] =
    useState(false);

  const [
    reassignDialogVisible,
    setReassignDialogVisible,
  ] =
    useState(false);

  const [
    clearDialogVisible,
    setClearDialogVisible,
  ] = useState(false);

  const [
    sharedMnemonicDialogVisible,
    setSharedMnemonicDialogVisible,
  ] = useState(false);

  const [
    pendingSharedMnemonicRegeneration,
    setPendingSharedMnemonicRegeneration,
  ] = useState<{
    item: AssociationItem;
    mnemonicIndex: number;
    } | null>(null);

  const [
    listPendingDelete,
    setListPendingDelete,
  ] =
    useState<
      SavedList | null
    >(null);

  const [storageState, setStorageState] = useState<"loading" | "ready" | "error">("loading");
  const savedListsLoaded = storageState === "ready";
  const storageRead = useRef<Promise<SavedList[]> | null>(null);
  const [initializing, setInitializing] = useState(true);
  const [templatePending, setTemplatePending] = useState(false);

    function getITSectionForSubtype(
      subtype: ListSubtype
    ): ITSection | null {
      if (
        subtype === "itSymbols"
      ) {
        return "operators";
      }

      if (
        subtype === "codingSyntax"
      ) {
        return "syntax";
      }

      if (
        subtype ===
          "bashCommands" ||
        subtype ===
          "gitBashCommands"
      ) {
        return "shells";
      }

      if (
        subtype ===
          "pythonFunctions"
      ) {
        return "languages";
      }

      return null;
    }


  function openListSubtype(
    listType: ListType,
    subtype: ListSubtype
  ) {
    const automaticListName =
      getAutomaticListName(
        subtype
      );
    const savedList =
      savedLists.find(
        (currentList) =>
          currentList.listType ===
            listType &&
          currentList.subtype ===
            subtype
      );

    templateRequestIdRef.current += 1;

    setSelectedListType(
      listType
    );

    setSelectedSubtype(
      subtype
    );


    const nextITSection =
      getITSectionForSubtype(
        subtype
      );

    if (nextITSection) {
      setSelectedITSection(
        nextITSection
      );
    }

    if (savedList) {
      setInitializing(false);
      setTemplatePending(false);
      setItems(
        inheritSharedOperatorMnemonics(
          prepareSavedListItemsForEditing(savedList),
          savedLists.filter(list => list.id !== savedList.id &&
            (subtype === "specialCharacters" || list.subtype === "specialCharacters")),
          inheritanceMode,
          subtype,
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

      setHasUnsavedChanges(
        false
      );

      return;
    }


    setEditingListId(
      null
    );

    setListName(
      automaticListName
    );

    setItems([]);

    setSymbolHistory({});

    resetEditorFeedback();

    setHasUnsavedChanges(
      false
    );

    void loadEmptyListTemplate(
      listType,
      subtype
    );
  }

  function resetEditorFeedback() {
    setError(null);
  }

  async function loadEmptyListTemplate(
    listType: ListType,
    subtype: ListSubtype
  ) {
  setListName(
    getAutomaticListName(
      subtype
    )
  );

  setTemplatePending(true);
  const requestId =
    ++templateRequestIdRef.current;

  try {
      const templateData =
        await loadMode1Template(
          subtype
        );

        if (
          requestId !==
          templateRequestIdRef.current
        ) {
          return;
        }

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

        const inheritedTemplateItems =
        inheritSharedOperatorMnemonics(
            templateItems,
            savedLists,
            inheritanceMode,
            subtype
        );

      setItems(
        inheritedTemplateItems
        );

        setSymbolHistory(
        Object.fromEntries(
            inheritedTemplateItems.map(
            (item) => [
                item.value,
                item.mnemonics
                .map(
                    (mnemonic) =>
                    mnemonic.trim()
                )
                .filter(Boolean),
            ]
            )
        )
        );

      resetEditorFeedback();

      setHasUnsavedChanges(
        false
      );
    } catch (err) {
      if (
        requestId !==
        templateRequestIdRef.current
      ) {
        return;
      }

      setError(
        t(mnemonicApiErrorKey(err) ?? "mode1.error.emptyTemplate")
      );
    } finally {
      if (requestId === templateRequestIdRef.current) {
        setTemplatePending(false);
        setInitializing(false);
      }
    }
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
          (list) =>
            list.id !== id
        );

      await saveStoredLists(
        updatedLists
      );

      setSavedLists(
        updatedLists
      );

      if (
        editingListId === id
      ) {
        setEditingListId(
          null
        );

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

  function clearCurrentList() {
    if (
      loading ||
      items.length === 0 ||
      !hasAssignedMnemonics()
    ) {
      return;
    }

    // Alert.alert zeigt auf React Native Web keinen Dialog.
    // Stattdessen wird der vorhandene plattformübergreifende Modal genutzt.
    setClearDialogVisible(true);
  }

  function cancelClearCurrentList() {
    setClearDialogVisible(false);
  }

  function confirmClearCurrentList() {
    setClearDialogVisible(false);

    // Nur Merksymbole der aktuell geöffneten Liste leeren.
    // Lernwerte, Beschreibungen und Vererbungs-Einstellungen bleiben erhalten.
    setItems((currentItems) =>
      currentItems.map((item) => ({
        ...item,
        mnemonics: [""],
      }))
    );

    setSymbolHistory({});
    setHasUnsavedChanges(true);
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


  function handleFillAllPress() {
    if (selectedListType === "letters" && selectedSubtype !== "specialCharacters" && hasAssignedMnemonics()) {
      void generateList("remaining");
      return;
    }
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
      getGenerationTargetItems(
        items,
        selectedListType === "letters" && selectedSubtype !== "specialCharacters" ? "remaining" : fillMode
      );

    if (
      targetItems.length === 0
    ) {
      return;
    }

    const generationRequestId =
      ++generationRequestIdRef.current;

    const generationCategories = [
      ...enabledCategories,
    ];

    activeGenerationRef.current = {
      listType:
        selectedListType,

      subtype:
        selectedSubtype,

      listName,

      savedListId:
        editingListId,

      enabledCategories:
        generationCategories,
    };

    try {
      setLoading(true);

      setFillLoadingMode(
        fillMode
      );

      setError(null);

      const generatedItems =
        await generateMnemonicItems({
          selectedListType,
          selectedSubtype,
          targetItems,
          currentItems:
            items,
          enabledCategories:
            generationCategories,
          language: mnemonicLanguage,
          symbolHistory,
          savedLists,
        });

      const inheritedItems =
        inheritSharedOperatorMnemonics(
          generatedItems,
          savedLists,
          inheritanceMode,
          selectedSubtype
        );

      const pairedItems =
        await applyGeneratedPairMnemonics({
          currentItems:
            inheritedItems,

          savedLists,

          symbolHistory,

          enabledCategories:
            generationCategories,
          inheritanceMode,
          language: mnemonicLanguage,
        });

      const completedPairItems =
        fillMode === "remaining"
          ? await completePartiallyFilledPairs({
              generatedItems:
                pairedItems,

              currentItems:
                items,

              savedLists,

              symbolHistory,

              enabledCategories:
                generationCategories,
              language: mnemonicLanguage,
            })
          : pairedItems;

      if (
        generationRequestId !==
        generationRequestIdRef.current
      ) {
        return;
      }

      const finalItems =
        mergeGeneratedItems(
          items,
          completedPairItems
        );

      const completedGeneration =
        activeGenerationRef.current;

      if (completedGeneration) {
        // Eine eventuell noch laufende
        // Template-Anfrage des inzwischen
        // gewählten anderen Listentyps
        // ungültig machen.
        templateRequestIdRef.current += 1;
        setTemplatePending(false);

        setSelectedListType(
          completedGeneration.listType
        );

        setEnabledCategories(
          [
            ...completedGeneration
              .enabledCategories,
          ]
        );

        setSelectedSubtype(
          completedGeneration.subtype
        );

        setListName(
          completedGeneration.listName
        );

        setEditingListId(
          completedGeneration.savedListId
        );
      }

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

      activeGenerationRef.current =
        null;

    } catch (err) {
      if (
        generationRequestId !==
        generationRequestIdRef.current
      ) {
        return;
      }

      setError(
        t(mnemonicApiErrorKey(err) ?? "mode1.error.generation")
      );
    } finally {
      if (
        generationRequestId ===
        generationRequestIdRef.current
      ) {
        activeGenerationRef.current =
          null;

        setLoading(false);

        setFillLoadingMode(
          null
        );
      }
    }
  }

  function cancelActiveGeneration() {
    generationRequestIdRef.current += 1;

    activeGenerationRef.current =
      null;

    setLoading(
      false
    );

    setFillLoadingMode(
      null
    );

    setError(
      null
    );
  }

    function toggleSharedInheritance(
    itemId: string
    ) {
    if (!settingsLoaded || !canChangeIndividualInheritance(inheritanceMode)) {
      return;
    }

    const targetItem =
        items.find(
        (item) =>
            item.id === itemId
        );

    if (
        !targetItem ||
        !targetItem.sharedOperatorKey
    ) {
        return;
    }

    const currentlyEnabled =
        targetItem
        .sharedInheritanceEnabled !==
        false;

    const nextEnabled =
        !currentlyEnabled;

    let inheritedMnemonics:
        string[] | null = null;

    if (nextEnabled) {
        const otherSavedLists =
        editingListId
            ? savedLists.filter(
                (savedList) =>
                savedList.id !==
                editingListId
            )
            : savedLists;

        inheritedMnemonics =
        getSharedOperatorMnemonics(
            targetItem.sharedOperatorKey,
            otherSavedLists,
            inheritanceMode
        );
    }

    setItems(
        (currentItems) =>
        currentItems.map(
            (item) => {
            if (
                item.id !== itemId
            ) {
                return item;
            }

            return {
                ...item,

                sharedInheritanceEnabled:
                nextEnabled,

                ...(nextEnabled &&
                inheritedMnemonics
                ? {
                    mnemonics: [
                        ...inheritedMnemonics,
                    ],
                    }
                : {}),
            };
            }
        )
    );

    if (
        nextEnabled &&
        inheritedMnemonics
    ) {
        setSymbolHistory(
        (currentHistory) => ({
            ...currentHistory,

            [targetItem.value]:
            Array.from(
                new Set([
                ...(
                    currentHistory[
                    targetItem.value
                    ] ?? []
                ),

                ...inheritedMnemonics,
                ])
            ),
        })
        );
    }

    setHasUnsavedChanges(
        true
    );
    }

  function changeMnemonic(
    itemId: string,
    mnemonicIndex: number,
    newMnemonic: string
  ) {
    setError(null);
    setHasUnsavedChanges(
      true
    );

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
    setHasUnsavedChanges(
      true
    );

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
    setHasUnsavedChanges(
      true
    );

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

    if (!beginMnemonicRegeneration(regeneratingKey)) {
      return;
    }

    try {
      setError(null);

      const pair =
        await generateRegeneratedMnemonicPair({
          opening,
          closing,

          currentItems:
            items,

          mnemonicIndex,

          symbolHistory,

          savedLists,

          enabledCategories,
          language: mnemonicLanguage,
        });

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
      setError(
        t(mnemonicApiErrorKey(err) ?? "mode1.error.bracketPair", { opening: opening.value, closing: closing.value })
      );
    } finally {
      endMnemonicRegeneration(regeneratingKey);
    }
  }


  async function performRegenerateMnemonic(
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

    const regeneratingKey =
      `${item.id}:${mnemonicIndex}`;

    if (!beginMnemonicRegeneration(regeneratingKey)) {
      return;
    }

    try {
      setError(null);

      const newSymbol =
        await generateRegeneratedMnemonicForItem({
          selectedListType,
          selectedSubtype,
          item,

          currentItems:
            items,

          symbolHistory,

          savedLists,

          enabledCategories,
          language: mnemonicLanguage,
        });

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
      setError(
        t(mnemonicApiErrorKey(err) ?? "mode1.error.regeneration", { value: item.value })
      );
    } finally {
      endMnemonicRegeneration(regeneratingKey);
    }
  }

  async function saveCurrentListSilently(
    revision:
      number
  ): Promise<boolean> {
    if (
      !savedListsLoaded ||
      items.length === 0
    ) {
      return true;
    }

    try {
      const automaticListName =
        getAutomaticListName(
          selectedSubtype
        );

      const existingList =
        savedLists.find(
          (savedList) =>
            savedList.listType ===
              selectedListType &&
            savedList.subtype ===
              selectedSubtype
        ) ?? null;

      const effectiveEditingListId =
        editingListId ??
        existingList?.id ??
        null;

      /*
      * Für Autosave absichtlich
      * keine validateMnemonics()-Prüfung.
      *
      * Auch ein unfertiger
      * Zwischenstand soll erhalten
      * bleiben.
      */
      const copiedItems =
        items.map(
          (item) => ({
            ...item,

            mnemonics: [
              ...item.mnemonics,
            ],
          })
        );

      const {
        updatedLists,
        savedListId,
      } = buildSavedListsAfterSave({
        savedLists,

        editingListId:
          effectiveEditingListId,

        listName:
          existingList?.name ?? automaticListName,

        listType:
          selectedListType,

        subtype:
          selectedSubtype,

        items:
          copiedItems,

        inheritanceMode,
      });

      await saveStoredLists(
        updatedLists
      );

      setSavedLists(
        updatedLists
      );

      setEditingListId(
        savedListId
      );

      setListName(
        existingList?.name ?? automaticListName
      );

      /*
      * Nur dann "sauber" markieren,
      * wenn seit Beginn dieses Saves
      * keine neuere Änderung
      * entstanden ist.
      */
      if (
        revision ===
        autosaveRevisionRef.current
      ) {
        setHasUnsavedChanges(
          false
        );
      }

      return true;
    } catch (err) {
      console.error(
        "Automatisches Speichern fehlgeschlagen:",
        err
      );
      // Display the reason: a newly created number/MJ duplicate may be
      // rejected by the storage guard instead of being silently lost.
      setError(err instanceof MajorNumberCollisionError
        ? t("mode1.conflictMajor", { mnemonic: err.symbol }) + (err.positions.length ? "\n" + t("mode1.majorPositions", { positions: err.positions.join(", ") }) : "")
        : err instanceof Error ? err.message : "Autosave failed.");
      return false;
    }
  }

    async function regenerateMnemonic(
        item: AssociationItem,
        mnemonicIndex: number = 0
        ) {
        const currentMnemonic =
    item.mnemonics[
        mnemonicIndex
    ] ?? "";

    const sharedSourceLists =
    editingListId
        ? savedLists.filter(
            (savedList) =>
            savedList.id !==
            editingListId
        )
        : savedLists;

    const isInheritedSharedMnemonic =
    isSharedInheritanceEnabled(item, inheritanceMode) &&
    currentMnemonic.trim().length >
        0 &&
    sharedSourceLists.some(
        (savedList) =>
        savedList.items.some(
            (savedItem) =>
            savedItem.sharedOperatorKey ===
                item.sharedOperatorKey &&
            isSharedInheritanceEnabled(savedItem, inheritanceMode) &&
            savedItem.mnemonics.some(
                (savedMnemonic) =>
                savedMnemonic
                    .trim()
                    .toLowerCase() ===
                currentMnemonic
                    .trim()
                    .toLowerCase()
            )
        )
    );

    if (
        isInheritedSharedMnemonic
    ) {
        setPendingSharedMnemonicRegeneration({
        item,
        mnemonicIndex,
        });

        setSharedMnemonicDialogVisible(
        true
        );

        return;
    }

    await performRegenerateMnemonic(
        item,
        mnemonicIndex
    );
    }

    function handleSharedMnemonicKeep() {
    setSharedMnemonicDialogVisible(
        false
    );

    setPendingSharedMnemonicRegeneration(
        null
    );
    }


    function handleSharedMnemonicCancel() {
    setSharedMnemonicDialogVisible(
        false
    );

    setPendingSharedMnemonicRegeneration(
        null
    );
    }


    async function handleSharedMnemonicCreateNew() {
    const pending =
        pendingSharedMnemonicRegeneration;

    setSharedMnemonicDialogVisible(
        false
    );

    setPendingSharedMnemonicRegeneration(
        null
    );

    if (!pending) {
        return;
    }

    await performRegenerateMnemonic(
        pending.item,
        pending.mnemonicIndex
    );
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
        t("mode1.minCategoryTitle"),
        t("mode1.minCategoryBody")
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

  async function saveBeforeListChange():
    Promise<boolean> {
    if (
      autosaveTimerRef.current
    ) {
      clearTimeout(
        autosaveTimerRef.current
      );

      autosaveTimerRef.current =
        null;
    }

    if (
      !hasUnsavedChanges ||
      items.length === 0
    ) {
      return true;
    }

    autosaveRevisionRef.current += 1;

    const revision =
      autosaveRevisionRef.current;

    return await saveCurrentListSilently(
      revision
    );
  }

  // Direktwahl aus dem Drawer: Typ und Untertyp gemeinsam wechseln.
  // Nutzt denselben Autosave-Schutz wie die Auswahl im Haupteditor.
  async function selectListDestination(
    nextType: ListType,
    nextSubtype: ListSubtype
  ): Promise<boolean> {
    if (
      !savedListsLoaded ||
      !settingsLoaded ||
      loading ||
      !LIST_SUBTYPES_BY_TYPE[nextType].includes(nextSubtype)
    ) {
      return false;
    }

    if (
      selectedListType === nextType &&
      selectedSubtype === nextSubtype
    ) {
      return true;
    }

    const saved = await saveBeforeListChange();
    if (!saved) {
      Alert.alert(
        t("mode1.autosaveTitle"),
        t("mode1.autosaveList")
      );
      return false;
    }

    openListSubtype(nextType, nextSubtype);
    return true;
  }

  async function selectListType(
    newType: ListType
  ) {
    if (
      newType ===
      selectedListType
    ) {
      return;
    }

    const firstSubtype =
      LIST_SUBTYPES_BY_TYPE[
        newType
      ][0];

    if (!firstSubtype) {
      return;
    }

    const saved =
      await saveBeforeListChange();

    if (!saved) {
      Alert.alert(
        t("mode1.autosaveTitle"),
        t("mode1.autosaveType")
      );

      return;
    }

    openListSubtype(
      newType,
      firstSubtype
    );
  }

  async function selectSubtype(
    newSubtype: ListSubtype
  ) {
    const existingList =
      savedLists.find(
        (savedList) =>
          savedList.listType ===
            selectedListType &&
          savedList.subtype ===
            newSubtype
      );

    const alreadyOpen =
      existingList
        ? existingList.id ===
            editingListId &&
          newSubtype ===
            selectedSubtype
        : editingListId ===
            null &&
          newSubtype ===
            selectedSubtype;

    if (alreadyOpen) {
      return;
    }

    const targetListType =
      selectedListType;

    const saved =
      await saveBeforeListChange();

    if (!saved) {
      Alert.alert(
        t("mode1.autosaveTitle"),
        t("mode1.autosaveList")
      );

      return;
    }

    openListSubtype(
      targetListType,
      newSubtype
    );
  }

  function handleSelectIT() {
    void selectSubtype(
      "itSymbols"
    );
  }


  function handleSelectITSection(
    _section: ITSection,
    subtype: ListSubtype
  ) {
    void selectSubtype(
      subtype
    );
  }

  function handleFillRemainingPress() {
    void generateList(
      "remaining"
    );
  }


  function handleReassignCancel() {
    setReassignDialogVisible(
      false
    );
  }


  function handleReassignRemaining() {
    setReassignDialogVisible(
      false
    );

    void generateList(
      "remaining"
    );
  }


  function handleReassignAll() {
    setReassignDialogVisible(
      false
    );

    void generateList(
      "all"
    );
  }

  useEffect(() => {
    if (storageState !== "loading") return;
    let active = true;
    // Strict Mode can replay this effect while the same read is pending.
    storageRead.current ??= loadStoredLists();
    void storageRead.current.then(lists => {
      if (!active) return;
      storageRead.current = null;
      setSavedLists(lists);
      setStorageState("ready");
    }, () => {
      if (!active) return;
      storageRead.current = null;
      setStorageState("error");
    });
    return () => { active = false; };
  }, [storageState]);

  useEffect(() => {
    if (
      !savedListsLoaded ||
      !settingsLoaded ||
      initialListOpenedRef.current
    ) {
      return;
    }

    initialListOpenedRef.current =
      true;

    openListSubtype(
      selectedListType,
      selectedSubtype
    );
  }, [
    savedListsLoaded,
    settingsLoaded,
  ]);

  useEffect(() => {
    if (
      !savedListsLoaded ||
      !hasUnsavedChanges ||
      items.length === 0
    ) {
      return;
    }

    autosaveRevisionRef.current += 1;

    const revision =
      autosaveRevisionRef.current;


    if (
      autosaveTimerRef.current
    ) {
      clearTimeout(
        autosaveTimerRef.current
      );
    }


    autosaveTimerRef.current =
      setTimeout(
        () => {
          autosaveTimerRef.current =
            null;

          void saveCurrentListSilently(
            revision
          );
        },
        500
      );


    return () => {
      if (
        autosaveTimerRef.current
      ) {
        clearTimeout(
          autosaveTimerRef.current
        );

        autosaveTimerRef.current =
          null;
      }
    };
  }, [
    hasUnsavedChanges,
    items,
    savedListsLoaded,
  ]);

  useEffect(() => {
    const subscription =
      AppState.addEventListener(
        "change",
        (nextState) => {
          if (
            nextState !==
              "inactive" &&
            nextState !==
              "background"
          ) {
            return;
          }

          void saveBeforeListChange();
        }
      );

    return () => {
      subscription.remove();
    };
  }, [
    hasUnsavedChanges,
    items,
    savedListsLoaded,
    selectedListType,
    selectedSubtype,
    editingListId,
    savedLists,
  ]);

    const sharedMnemonicDialogOperator =
    pendingSharedMnemonicRegeneration
        ?.item.value ?? "";

    const sharedMnemonicDialogMnemonic =
    pendingSharedMnemonicRegeneration
        ?.item.mnemonics[
        pendingSharedMnemonicRegeneration
            .mnemonicIndex
        ] ?? "";

    const sharedMnemonicSourceList =
    pendingSharedMnemonicRegeneration
        ? savedLists.find(
            (savedList) =>
            savedList.id !==
                editingListId &&
            savedList.items.some(
                (savedItem) =>
                savedItem.sharedOperatorKey ===
                    pendingSharedMnemonicRegeneration
                    .item.sharedOperatorKey &&
                isSharedInheritanceEnabled(savedItem, inheritanceMode) &&
                savedItem.mnemonics.some(
                    (savedMnemonic) =>
                    savedMnemonic
                        .trim()
                        .toLowerCase() ===
                    sharedMnemonicDialogMnemonic
                        .trim()
                        .toLowerCase()
                )
            )
        ) ?? null
        : null;


    const sharedMnemonicDialogSourceListName =
    sharedMnemonicSourceList
        ?.name ?? "";


    const sharedMnemonicDialogSourceListType =
    sharedMnemonicSourceList
        ?.subtype ===
        "mathematicalSymbols"
        ? t("mode1.math")
        : sharedMnemonicSourceList
            ?.subtype ===
            "itSymbols"
        ? t("mode1.sharedSourceITOperators")
        : sharedMnemonicSourceList
            ?.subtype ===
            "physicalSymbols"
        ? t("mode1.physics")
        : sharedMnemonicSourceList
            ?.subtype ===
            "chemicalSymbols"
        ? t("mode1.chemistry")
        : sharedMnemonicSourceList
            ?.subtype ===
            "bashCommands"
        ? t("mode1.sharedSourceBash")
        : sharedMnemonicSourceList
            ?.subtype ===
            "pythonFunctions"
        ? t("mode1.sharedSourcePythonFunctions")
        : sharedMnemonicSourceList
            ?.subtype ===
            "codingSyntax"
        ? t("mode1.sharedSourceCodingSyntax")
        : "";

  return {
    selectedListType,
    setSelectedListType,

    selectedSubtype,
    setSelectedSubtype,

    selectedITSection,
    setSelectedITSection,

    items,
    setItems,

    inheritanceMode,
    settingsLoaded,

    symbolHistory,
    setSymbolHistory,

    listName,
    setListName,

    savedLists,
    setSavedLists,
    majorSymbols,

    editingListId,
    setEditingListId,

    loading,
    setLoading,

    fillLoadingMode,
    setFillLoadingMode,

    regeneratingItemIds,

    error,
    setError,

    hasUnsavedChanges,
    setHasUnsavedChanges,

    enabledCategories,
    setEnabledCategories,

    deleteDialogVisible,
    setDeleteDialogVisible,

    reassignDialogVisible,
    setReassignDialogVisible,
    clearDialogVisible,
    cancelClearCurrentList,
    confirmClearCurrentList,

    listPendingDelete,
    setListPendingDelete,

    loadEmptyListTemplate,
    resetEditorFeedback,

    confirmDeleteSavedList,
    handleDeleteDialogNo,
    handleDeleteDialogYes,

    hasAssignedMnemonics,
    hasEmptyItems,
    clearCurrentList,
    handleFillAllPress,
    generateList,

    changeMnemonic,
    addMnemonic,
    removeMnemonic,
    regenerateMnemonic,
    toggleSharedInheritance,

    toggleCategory,

    selectListType,
    selectSubtype,
    selectListDestination,
    listState: storageState === "error" ? "error" : initializing ? "loading"
      : templatePending || error ? "pending" : items.length ? "ready" : "empty",
    retryStorage: () => setStorageState("loading"),
    navigationReady: savedListsLoaded && settingsLoaded,

    handleSelectIT,
    handleSelectITSection,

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

  };
}
