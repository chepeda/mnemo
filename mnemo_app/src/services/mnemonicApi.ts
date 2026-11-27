import type { AppLanguage } from "../types/settings";

import type {
    ListSubtype,
    SymbolCategory,
} from "../types/lists";


const API_URL =
  process.env.EXPO_PUBLIC_API_URL ??
  "http://localhost:3001";


type ApiListItem = {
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
};


type ApiGeneratedItem =
  ApiListItem & {
    symbol: string;
  };


export async function requestListTemplate(
  subtype: ListSubtype
): Promise<ApiListItem[]> {
  const response =
    await fetch(
      `${API_URL}/api/lists/${subtype}/template`
    );

  const data =
    await response.json();

  if (!response.ok) {
    throw new Error(
      data.error ??
        "Leere Liste konnte nicht geladen werden."
    );
  }

  if (!Array.isArray(data.items)) {
    throw new Error(
      "Ungültige Listenvorlage."
    );
  }

  return data.items;
}


export async function requestGeneratedList(
  subtype: ListSubtype,
  values: string[],
  enabledCategories:
    SymbolCategory[],
  excludedSymbols: string[],
  language: AppLanguage
): Promise<ApiGeneratedItem[]> {
  const response =
    await fetch(
      `${API_URL}/api/symbols/generate`,
      {
        method: "POST",

        headers: {
          "Content-Type":
            "application/json",
        },

        body: JSON.stringify({
          mode: subtype,
          values,
          enabledCategories,
          excludedSymbols,
          language,
        }),
      }
    );

  const data =
    await response.json();

  if (!response.ok) {
    throw new Error(
      data.error ??
        "Liste konnte nicht belegt werden."
    );
  }

  if (!Array.isArray(data.items)) {
    throw new Error(
      "Ungültige generierte Liste."
    );
  }

  return data.items;
}


export async function requestMnemonicPair(
  openingValue: string,
  closingValue: string,
  existingSymbols: string[],
  enabledCategories:
    SymbolCategory[],
  language: AppLanguage
) {
  const response =
    await fetch(
      `${API_URL}/api/symbols/generate-pair`,
      {
        method: "POST",

        headers: {
          "Content-Type":
            "application/json",
        },

        body: JSON.stringify({
          openingValue,
          closingValue,
          existingSymbols,
          enabledCategories,
          language,
        }),
      }
    );

  const data =
    await response.json();

  if (!response.ok) {
    throw new Error(
      data.error ??
        "Merksymbol-Paar konnte nicht erstellt werden."
    );
  }

  return {
    openingSymbol:
      String(
        data.openingSymbol
      ).trim(),

    closingSymbol:
      String(
        data.closingSymbol
      ).trim(),
  };
}


export async function
requestMnemonicPairPartner(
  fixedSymbol: string,
  missingValue: string,
  existingSymbols: string[],
  enabledCategories:
    SymbolCategory[],
  language: AppLanguage
): Promise<string> {
  const response =
    await fetch(
      `${API_URL}/api/symbols/generate-pair-partner`,
      {
        method: "POST",

        headers: {
          "Content-Type":
            "application/json",
        },

        body: JSON.stringify({
          fixedSymbol,
          missingValue,
          existingSymbols,
          enabledCategories,
          language,
        }),
      }
    );

  const data =
    await response.json();

  if (!response.ok) {
    throw new Error(
      data.error ??
        "Passendes Gegenstück konnte nicht erstellt werden."
    );
  }

  return String(
    data.symbol
  ).trim();
}


export async function
requestRegeneratedMnemonic(
  value: string,
  existingSymbols: string[],
  enabledCategories:
    SymbolCategory[],
  language: AppLanguage
): Promise<string> {
  const response =
    await fetch(
      `${API_URL}/api/symbols/regenerate`,
      {
        method: "POST",

        headers: {
          "Content-Type":
            "application/json",
        },

        body: JSON.stringify({
          value,
          existingSymbols,
          enabledCategories,
          language,
        }),
      }
    );

  const data =
    await response.json();

  if (!response.ok) {
    throw new Error(
      data.error ??
        "Neues Symbol konnte nicht erstellt werden."
    );
  }

  return String(
    data.symbol
  ).trim();
}