import type { InheritanceMode } from "../types/settings";

import type {
    AssociationItem,
    ListSubtype,
    ListType,
    SavedList,
} from "../types/lists";

import {
    itemHasMnemonic,
    synchronizeSharedOperators,
} from "../utils/mode1ListHelpers";

import {
    validateMnemonics,
} from "../utils/mnemonicValidation";


export function prepareItemsForSave(
  items: AssociationItem[]
): AssociationItem[] {
  return items.map(
    (item) => ({
      ...item,

      mnemonics:
        item.mnemonics
          .map(
            (mnemonic) =>
              mnemonic.trim()
          )
          .filter(Boolean),
    })
  );
}

type BuildSavedListsAfterSaveParams = {
  savedLists: SavedList[];
  editingListId: string | null;
  listName: string;
  listType: ListType;
  subtype: ListSubtype;
  items: AssociationItem[];
  inheritanceMode: InheritanceMode;
};


export function buildSavedListsAfterSave({
  savedLists,
  editingListId,
  listName,
  listType,
  subtype,
  items,
  inheritanceMode,
}: BuildSavedListsAfterSaveParams): {
  updatedLists: SavedList[];
  savedListId: string;
} {
  if (editingListId) {
    const updatedListsBeforeSync =
      savedLists.map(
        (savedList) =>
          savedList.id ===
          editingListId
            ? {
                ...savedList,

                name:
                  listName,

                listType,

                subtype,

                items,
              }
            : savedList
      );

    return {
      updatedLists:
        synchronizeSharedOperators(
          updatedListsBeforeSync,
          items,
          inheritanceMode,
          subtype
        ),

      savedListId:
        editingListId,
    };
  }

  const newList: SavedList = {
    id:
      Date.now().toString(),

    name:
      listName,

    listType,

    subtype,

    createdAt:
      new Date().toISOString(),

    items,
  };

  const updatedListsBeforeSync = [
    ...savedLists,
    newList,
  ];

  return {
    updatedLists:
      synchronizeSharedOperators(
        updatedListsBeforeSync,
        items,
        inheritanceMode,
        subtype
      ),

    savedListId:
      newList.id,
  };
}

type GetUnsavedChangesDecisionParams = {
  items: AssociationItem[];
  listName: string;
  savedLists: SavedList[];
  editingListId: string | null;
  listType?: ListType;
  hasUnsavedChanges: boolean;
};


export function getUnsavedChangesDecision({
  items,
  listName,
  savedLists,
  editingListId,
  hasUnsavedChanges,
  listType,
}: GetUnsavedChangesDecisionParams): {
  shouldContinueImmediately: boolean;
  canSaveCurrentList: boolean;
} {
  const isCompletelyEmpty =
    !items.some(
      itemHasMnemonic
    ) &&
    listName.trim().length === 0;

  if (
    !hasUnsavedChanges ||
    isCompletelyEmpty
  ) {
    return {
      shouldContinueImmediately:
        true,

      canSaveCurrentList:
        false,
    };
  }

  const mnemonicError =
    validateMnemonics(
      items,
      savedLists,
      editingListId,
      listType,
    );

  const canSaveCurrentList =
    listName.trim().length > 0 &&
    items.length > 0 &&
    !mnemonicError;

  return {
    shouldContinueImmediately:
      false,

    canSaveCurrentList,
  };
}
