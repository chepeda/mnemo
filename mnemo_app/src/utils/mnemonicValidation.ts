import { getLocalizedListName } from "./listName";
import { translate } from "../i18n/translations";
import type { AppLanguage } from "../types/settings";
import { majorLocations, normalizedMajorSymbol } from "./majorNumberCollisions";
import type {
    AssociationItem,
    SavedList,
} from "../types/lists";


function sharedNumber(listType: string | undefined, first: string, second: string, otherType = listType) {
  return listType === "numbers" && otherType === "numbers" && first !== second;
}

function areMatchingBrackets(first: string, second: string) {
  return ["()", "[]", "{}", "<>"].some(pair =>
    (first === pair[0] && second === pair[1]) || (first === pair[1] && second === pair[0])
  );
}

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
  if (/^0\d/.test(value)) return value;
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
    const locations = majorLocations(majorSymbols, trimmedMnemonic);
    return translate(language, "mode1.conflictMajor", { mnemonic: trimmedMnemonic }) +
      (locations.length ? "\n" + translate(language, "mode1.majorPositions", { positions: locations.join(", ") }) : "");
  }

  // Duplikat in aktueller Liste
  for (
    const currentItem of
      currentItems
  ) {
    if (sharedNumber(listType, item.value, currentItem.value) || areMatchingBrackets(item.value, currentItem.value)) continue;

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

      if (!alreadyUsed || sharedNumber(listType, item.value, savedItem.value, savedList.listType) || areMatchingBrackets(item.value, savedItem.value)) {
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
  editingListId: string | null,
  listType?: string,
): string | null {
  const currentMnemonics = new Map<string, string[]>();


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

      const values = currentMnemonics.get(normalized) ?? [];
      if (values.some(value => !sharedNumber(listType, item.value, value) && !areMatchingBrackets(item.value, value))) {
        return (
          `"${mnemonic}" wird ` +
          "innerhalb der Liste mehrfach verwendet."
        );
      }

      currentMnemonics.set(
        normalized,
        [...values, item.value]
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
            !mnemonicAlreadyUsed || sharedNumber(listType, item.value, savedItem.value, savedList.listType) || areMatchingBrackets(item.value, savedItem.value)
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