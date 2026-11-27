import { getLocalizedListName } from "./listName";
import { translate } from "../i18n/translations";
import type { AppLanguage } from "../types/settings";
import { normalizedMajorSymbol } from "./majorNumberCollisions";
import type {
    AssociationItem,
    SavedList,
} from "../types/lists";


function normalizeMnemonic(
  mnemonic: string
) {
  return mnemonic
    .trim()
    .toLocaleLowerCase(
      "de-DE"
    )
    .replace(/\s+/g, " ");
}


function formatValidationValue(
  value: string, language: AppLanguage = "de"
) {
  if (/^-?\d+$/.test(value)) {
    return Number(
      value
    ).toLocaleString(language === "en" ? "en-US" : "de-DE");
  }

  return value;
}


function getItemDisplayLabel(
  item: AssociationItem, language: AppLanguage = "de"
) {
  const description =
    item.transcription ??
    item.meaning;

  if (description) {
    return (
      `${description} ` +
      `(${formatValidationValue(
        item.value, language
      )})`
    );
  }

  return formatValidationValue(
    item.value, language
  );
}


export function getMnemonicConflict(
  item: AssociationItem,
  mnemonicIndex: number,
  mnemonic: string,
  currentItems: AssociationItem[],
  savedLists: SavedList[],
  editingListId: string | null,
  language: AppLanguage = "de",
  majorSymbols: ReadonlySet<string> = new Set(),
  listType?: string,
): string | null {
  const trimmedMnemonic =
    mnemonic.trim();

  const normalized =
    normalizeMnemonic(
      trimmedMnemonic
    );

  if (!normalized) {
    return null;
  }

  if (listType === "numbers" && majorSymbols.has(normalizedMajorSymbol(trimmedMnemonic))) {
    return translate(language, "mode1.conflictMajor", { mnemonic: trimmedMnemonic });
  }

  // Duplikat in aktueller Liste
  for (
    const currentItem of
      currentItems
  ) {
    for (
      let index = 0;
      index <
        currentItem.mnemonics.length;
      index++
    ) {
      if (
        currentItem.id === item.id &&
        index === mnemonicIndex
      ) {
        continue;
      }

      const currentMnemonic =
        currentItem.mnemonics[
          index
        ];

      if (
        normalizeMnemonic(
          currentMnemonic
        ) !== normalized
      ) {
        continue;
      }

      return translate(language, "mode1.conflictCurrent", {
        mnemonic: trimmedMnemonic,
        value: getItemDisplayLabel(currentItem, language),
      });
    }
  }


  // Duplikat in gespeicherten Listen
  const otherSavedLists =
    savedLists.filter(
      (savedList) =>
        savedList.id !==
        editingListId
    );

  for (
    const savedList of
      otherSavedLists
  ) {
    for (
      const savedItem of
        savedList.items
    ) {
      const alreadyUsed =
        savedItem.mnemonics.some(
          (savedMnemonic) =>
            normalizeMnemonic(
              savedMnemonic
            ) === normalized
        );

      if (!alreadyUsed) {
        continue;
      }

      const sameSharedOperator =
        Boolean(
          item.sharedOperatorKey
        ) &&
        item.sharedOperatorKey ===
          savedItem.sharedOperatorKey;

      if (sameSharedOperator) {
        continue;
      }

      return translate(language, "mode1.conflictSaved", {
        mnemonic: trimmedMnemonic,
        name: getLocalizedListName(savedList.name, savedList.subtype, language),
        value: getItemDisplayLabel(savedItem, language),
      });
    }
  }

  return null;
}


export function validateMnemonics(
  items: AssociationItem[],
  savedLists: SavedList[],
  editingListId: string | null
): string | null {
  const currentMnemonics =
    new Map<
      string,
      string
    >();


  for (const item of items) {
    const usableMnemonics =
      item.mnemonics
        .map((mnemonic) =>
          mnemonic.trim()
        )
        .filter(Boolean);

    for (
      const mnemonic of
        usableMnemonics
    ) {
      const normalized =
        normalizeMnemonic(
          mnemonic
        );

      if (
        currentMnemonics.has(
          normalized
        )
      ) {
        return (
          `"${mnemonic}" wird ` +
          "innerhalb der Liste mehrfach verwendet."
        );
      }

      currentMnemonics.set(
        normalized,
        item.value
      );
    }
  }


  const otherSavedLists =
    savedLists.filter(
      (list) =>
        list.id !==
        editingListId
    );


  for (const item of items) {
    for (
      const mnemonic of
        item.mnemonics
    ) {
      const normalized =
        normalizeMnemonic(
          mnemonic
        );

      if (!normalized) {
        continue;
      }

      for (
        const savedList of
          otherSavedLists
      ) {
        for (
          const savedItem of
            savedList.items
        ) {
          const mnemonicAlreadyUsed =
            savedItem.mnemonics
              .map(
                normalizeMnemonic
              )
              .includes(
                normalized
              );

          if (
            !mnemonicAlreadyUsed
          ) {
            continue;
          }

          const sameSharedOperator =
            Boolean(
              item.sharedOperatorKey
            ) &&
            item.sharedOperatorKey ===
              savedItem.sharedOperatorKey;

          if (
            sameSharedOperator
          ) {
            continue;
          }

          return (
            `"${mnemonic.trim()}" wird ` +
            `bereits in "${savedList.name}" ` +
            `für ${getItemDisplayLabel(
              savedItem
            )} verwendet.`
          );
        }
      }
    }
  }

  return null;
}