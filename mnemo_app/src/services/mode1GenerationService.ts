import type { AppLanguage, InheritanceMode } from "../types/settings";
import { isSharedInheritanceEnabled } from "../utils/inheritanceMode";
import { loadAllMajorListSymbols } from "./majorListStorage";

import type {
  AssociationItem,
  ListSubtype,
  ListType,
  SavedList,
  SymbolCategory,
} from "../types/lists";

import {
  requestGeneratedList,
  requestMnemonicPair,
  requestMnemonicPairPartner,
  requestRegeneratedMnemonic,
} from "./mnemonicApi";

import {
  getSavedMnemonics,
  getSharedOperatorMnemonics,
  itemHasMnemonic,
} from "../utils/mode1ListHelpers";

type SymbolHistory =
  Record<string, string[]>;


type GeneratedMnemonicApiItem = {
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
};


type GenerateMnemonicItemsParams = {
  selectedListType: ListType;

  selectedSubtype: ListSubtype;

  targetItems:
    AssociationItem[];

  currentItems:
    AssociationItem[];

  enabledCategories:
    SymbolCategory[];

  language: AppLanguage;

  symbolHistory:
    SymbolHistory;

  savedLists:
    SavedList[];
};

type ApplyGeneratedPairMnemonicsParams = {
  inheritanceMode: InheritanceMode;
  currentItems:
    AssociationItem[];

  savedLists:
    SavedList[];

  symbolHistory:
    Record<
      string,
      string[]
    >;

  enabledCategories:
    SymbolCategory[];

  language: AppLanguage;
};

type CompletePartiallyFilledPairsParams = {
  generatedItems:
    AssociationItem[];

  currentItems:
    AssociationItem[];

  savedLists:
    SavedList[];

  symbolHistory:
    Record<
      string,
      string[]
    >;

  enabledCategories:
    SymbolCategory[];

  language: AppLanguage;
};

type GenerateRegeneratedMnemonicPairParams = {
  opening: AssociationItem;
  closing: AssociationItem;

  currentItems:
    AssociationItem[];

  mnemonicIndex: number;

  symbolHistory:
    Record<
      string,
      string[]
    >;

  savedLists:
    SavedList[];

  enabledCategories:
    SymbolCategory[];

  language: AppLanguage;
};


type GenerateRegeneratedMnemonicForItemParams = {
  selectedListType: ListType;
  selectedSubtype?: ListSubtype;
  item: AssociationItem;

  currentItems:
    AssociationItem[];

  symbolHistory:
    Record<
      string,
      string[]
    >;

  savedLists:
    SavedList[];

  enabledCategories:
    SymbolCategory[];

  language: AppLanguage;
};

export async function
generateMnemonicItems({
  selectedListType,
  selectedSubtype,
  targetItems,
  currentItems,
  enabledCategories,
  language,
  symbolHistory,
  savedLists,
}: GenerateMnemonicItemsParams):
Promise<AssociationItem[]> {

  const currentSymbols =
    currentItems.flatMap(
      (item) =>
        item.mnemonics
          .map(
            (mnemonic) =>
              mnemonic.trim()
          )
          .filter(Boolean)
    );


  const majorExclusions = selectedListType === "numbers"
    ? [...await loadAllMajorListSymbols()] : [];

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
          ...majorExclusions,
        ])
      ),
      language
    );


  const originalItemsByValue = new Map(
    currentItems.map((item) => [item.value, item])
  );

  return generatedData.map(
    (
      item:
        GeneratedMnemonicApiItem
    ) => ({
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
        item.sharedOperatorKey ?? originalItemsByValue.get(String(item.value))?.sharedOperatorKey,

      // Der individuelle Schalter muss auch VOR dem Zusammenführen
      // für die Vererbung berücksichtigt werden.
      sharedInheritanceEnabled:
        originalItemsByValue.get(String(item.value))?.sharedInheritanceEnabled,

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
}

export type GenerationFillMode =
  | "all"
  | "remaining";


export function getGenerationTargetItems(
  currentItems: AssociationItem[],
  fillMode: GenerationFillMode
): AssociationItem[] {
  if (fillMode === "all") {
    return currentItems;
  }

  return currentItems.filter(
    (item) =>
      !item.mnemonics.some(
        (mnemonic) =>
          mnemonic.trim().length > 0
      )
  );
}


export function mergeGeneratedItems(
  currentItems: AssociationItem[],
  generatedItems: AssociationItem[]
): AssociationItem[] {
  const generatedByValue =
    new Map(
      generatedItems.map(
        (item) => [
          item.value,
          item,
        ]
      )
    );

  return currentItems.map(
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
}

export async function
applyGeneratedPairMnemonics({
  currentItems,
  savedLists,
  inheritanceMode,
  symbolHistory,
  enabledCategories,
  language,
}: ApplyGeneratedPairMnemonicsParams):
Promise<AssociationItem[]> {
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
      isSharedInheritanceEnabled(opening, inheritanceMode)
        ? getSharedOperatorMnemonics(
            opening.sharedOperatorKey!,
            savedLists,
            inheritanceMode
          )
        : null;

    const savedClosing =
      isSharedInheritanceEnabled(closing, inheritanceMode)
        ? getSharedOperatorMnemonics(
            closing.sharedOperatorKey!,
            savedLists,
            inheritanceMode
          )
        : null;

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
        enabledCategories,
        language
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

export async function
completePartiallyFilledPairs({
  generatedItems,
  currentItems,
  savedLists,
  symbolHistory,
  enabledCategories,
  language,
}: CompletePartiallyFilledPairsParams):
Promise<AssociationItem[]> {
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
      currentItems.find(
        (item) =>
          item.pairId ===
            generatedItem.pairId &&
          item.id !==
            generatedItem.id
      );

    if (
      !partner ||
      !itemHasMnemonic(
        partner
      )
    ) {
      continue;
    }

    const partnerSymbol =
      partner.mnemonics.find(
        (mnemonic) =>
          mnemonic.trim()
            .length > 0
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

          ...currentItems.flatMap(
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
        enabledCategories,
        language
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

export async function
generateRegeneratedMnemonicPair({
  opening,
  closing,
  currentItems,
  mnemonicIndex,
  symbolHistory,
  savedLists,
  enabledCategories,
  language,
}: GenerateRegeneratedMnemonicPairParams) {
  const existingSymbols =
    Array.from(
      new Set([
        ...currentItems.flatMap(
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

  return requestMnemonicPair(
    opening.value,
    closing.value,
    existingSymbols,
    enabledCategories,
    language
  );
}

export async function
generateRegeneratedMnemonicForItem({
  selectedListType,
  selectedSubtype,
  item,
  currentItems,
  symbolHistory,
  savedLists,
  enabledCategories,
  language,
}: GenerateRegeneratedMnemonicForItemParams):
Promise<string> {
  const majorExclusions = selectedListType === "numbers"
    ? [...await loadAllMajorListSymbols()] : [];
  const existingSymbols =
    Array.from(
      new Set([
        ...currentItems.flatMap(
          (currentItem) =>
            currentItem.mnemonics
        ),

        ...Object.values(
          symbolHistory
        ).flat(),

        ...getSavedMnemonics(
          savedLists
        ),
        ...majorExclusions,
      ])
    );

  return requestRegeneratedMnemonic(
    item.value,
    existingSymbols,
    enabledCategories,
    language,
    selectedListType === "letters" && selectedSubtype !== "specialCharacters" ? selectedSubtype : undefined,
  );
}
