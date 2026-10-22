import type {
    AssociationItem,
    SavedList,
} from "../types/lists";


export function getSavedMnemonics(
  lists: SavedList[]
) {
  return lists.flatMap(
    (list) =>
      list.items.flatMap(
        (item) =>
          item.mnemonics
      )
  );
}


export function getSharedOperatorMnemonics(
  sharedOperatorKey: string,
  lists: SavedList[]
): string[] | null {
  for (const list of lists) {
    for (const item of list.items) {
      if (
        item.sharedOperatorKey ===
        sharedOperatorKey
      ) {
        const usableMnemonics =
          item.mnemonics
            .map((mnemonic) =>
              mnemonic.trim()
            )
            .filter(Boolean);

        if (
          usableMnemonics.length >
          0
        ) {
          return [
            ...usableMnemonics,
          ];
        }
      }
    }
  }

  return null;
}


export function inheritSharedOperatorMnemonics(
  currentItems: AssociationItem[],
  lists: SavedList[]
): AssociationItem[] {
  return currentItems.map(
    (item) => {
      if (
        !item.sharedOperatorKey
      ) {
        return item;
      }

      const inheritedMnemonics =
        getSharedOperatorMnemonics(
          item.sharedOperatorKey,
          lists
        );

      if (
        !inheritedMnemonics
      ) {
        return item;
      }

      return {
        ...item,

        mnemonics: [
          ...inheritedMnemonics,
        ],
      };
    }
  );
}


export function itemHasMnemonic(
  item: AssociationItem
) {
  return item.mnemonics.some(
    (mnemonic) =>
      mnemonic.trim().length > 0
  );
}


export function synchronizeSharedOperators(
  lists: SavedList[],
  sourceItems: AssociationItem[]
): SavedList[] {
  const mnemonicsBySharedKey =
    new Map<
      string,
      string[]
    >();

  for (
    const item of sourceItems
  ) {
    if (
      !item.sharedOperatorKey
    ) {
      continue;
    }

    const usableMnemonics =
      item.mnemonics
        .map((mnemonic) =>
          mnemonic.trim()
        )
        .filter(Boolean);

    if (
      usableMnemonics.length ===
      0
    ) {
      continue;
    }

    mnemonicsBySharedKey.set(
      item.sharedOperatorKey,
      usableMnemonics
    );
  }

  if (
    mnemonicsBySharedKey.size ===
    0
  ) {
    return lists;
  }

  return lists.map(
    (list) => ({
      ...list,

      items:
        list.items.map(
          (item) => {
            if (
              !item.sharedOperatorKey
            ) {
              return item;
            }

            const syncedMnemonics =
              mnemonicsBySharedKey.get(
                item.sharedOperatorKey
              );

            if (
              !syncedMnemonics
            ) {
              return item;
            }

            return {
              ...item,

              mnemonics: [
                ...syncedMnemonics,
              ],
            };
          }
        ),
    })
  );
}

export function prepareSavedListItemsForEditing(
  savedList: SavedList
): AssociationItem[] {
  return savedList.items.map(
    (item) => ({
      ...item,

      mnemonics:
        item.mnemonics.length > 0
          ? [
              ...item.mnemonics,
            ]
          : [""],
    })
  );
}


export function createSymbolHistoryFromSavedList(
  savedList: SavedList
): Record<string, string[]> {
  return Object.fromEntries(
    savedList.items.map(
      (item) => [
        item.value,
        [
          ...item.mnemonics,
        ],
      ]
    )
  );
}