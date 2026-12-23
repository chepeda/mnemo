import { canonicalItems } from "../utils/canonicalOrder";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { loadAllMajorListSymbols } from "./majorListStorage";
import { supplementalZeros } from "../utils/numericPositions";
import { majorLocations, findNewNumberMajorCollision, MajorNumberCollisionError } from "../utils/majorNumberCollisions";
import { specialCharacterOperatorKey } from "../utils/mode1ListHelpers";

import type {
  AssociationItem,
  SavedList,
  SavedListOrder,
} from "../types/lists";


export const SAVED_LISTS_KEY =
  "@methusalem_saved_lists";

export const SAVED_LIST_ORDERS_KEY =
  "@methusalem_saved_list_orders";


function migrateSavedList(
  rawList: any
): SavedList {
  if (
    rawList?.listType &&
    rawList?.subtype &&
    Array.isArray(rawList.items) &&
    rawList.items.every(
      (item: any) =>
        typeof item?.value ===
          "string" &&
        Array.isArray(
          item?.mnemonics
        )
    )
  ) {
    return {
      ...rawList,

      items: rawList.items.map(
        (item: any) => ({
          ...item,

          id: String(
            item.id
          ),

          value: String(
            item.value
          ),

          mnemonics:
            item.mnemonics
              .map(
                (
                  mnemonic: any
                ) =>
                  String(
                    mnemonic
                  ).trim()
              )
              .filter(Boolean),

          ...(rawList.subtype === "itSymbols" &&
          String(item.value) === "="
            ? {
                sharedOperatorKey: undefined,
                sharedInheritanceEnabled: undefined,
              }
            : {}),
          ...(rawList.subtype === "specialCharacters"
            ? { sharedOperatorKey: specialCharacterOperatorKey(item.value) }
            : {}),

        })
      ),
    } as SavedList;
  }


  const oldMode =
    rawList?.mode ===
    "thousands"
      ? "thousands"
      : "zeroToHundred";


  const migratedItems:
    AssociationItem[] =
      (
        rawList?.items ?? []
      ).map(
        (item: any) => ({
          id:
            `numbers:${oldMode}:${item.number}`,

          value:
            String(
              item.number
            ),

          mnemonics: [
            String(
              item.symbol ?? ""
            ).trim(),
          ].filter(Boolean),
        })
      );


  return {
    id: String(
      rawList?.id ??
        Date.now()
    ),

    name:
      rawList?.name ??
      "Unbenannte Liste",

    listType: "numbers",

    subtype:
      oldMode,

    createdAt:
      rawList?.createdAt ??
      new Date().toISOString(),

    items:
      migratedItems,
  };
}


export async function
loadStoredLists({ persistMigration = true, requireSavedIdentity = false } = {}):
  Promise<SavedList[]> {

  const storedData =
    await AsyncStorage.getItem(
      SAVED_LISTS_KEY
    );

  if (storedData == null) {
    return [];
  }

  const parsedData =
    JSON.parse(
      storedData
    );

  if (
    !Array.isArray(
      parsedData
    )
  ) {
    throw new Error("Invalid saved list storage");
  }

  const records = requireSavedIdentity ? parsedData.filter((record: { id?: unknown } | null) =>
    (typeof record?.id === "string" && record.id.trim().length > 0) || Number.isSafeInteger(record?.id)
  ) : parsedData;

  const migratedLists =
    records.map(
      (rawList: any) =>
        migrateSavedList(
          rawList
        )
    );

  for (const list of migratedLists) {
    if (list.subtype === "specialCharacters") {
      list.items = canonicalItems(list.subtype, list.items);
    }
    if (list.listType !== "numbers" || list.subtype !== "zeroToHundred") continue;
    for (const value of supplementalZeros) {
      if (!list.items.some(item => item.value === value)) {
        list.items.push({ id: "numbers:zeroToHundred:" + value, value, mnemonics: [] });
      }
    }
    list.items = canonicalItems(list.subtype, list.items);
  }

  if (persistMigration && !requireSavedIdentity) {
    await AsyncStorage.setItem(SAVED_LISTS_KEY, JSON.stringify(migratedLists));
  }

  return migratedLists;
}

export async function saveStoredLists(
  lists: SavedList[]
): Promise<void> {
  // M7: Reject NEW number/MJ overlaps in both directions. Do not rewrite
  // old conflicting entries: pre-existing lists stay available and editable.
  if (lists.some((list) => list.listType === "numbers")) {
    const [rawBefore, mjSymbols] = await Promise.all([
      AsyncStorage.getItem(SAVED_LISTS_KEY),
      loadAllMajorListSymbols(),
    ]);
    const parsed: unknown = rawBefore ? JSON.parse(rawBefore) : [];
    const before = Array.isArray(parsed) ? parsed.map(migrateSavedList) : [];
    const conflict = findNewNumberMajorCollision(before, lists, mjSymbols);
    if (conflict) {
      throw new MajorNumberCollisionError(conflict.symbol, conflict.number, majorLocations(mjSymbols, conflict.symbol));
    }
  }
  await AsyncStorage.setItem(SAVED_LISTS_KEY, JSON.stringify(lists));
}


export async function saveStoredListOrders(
  orders: SavedListOrder[]
): Promise<void> {
  await AsyncStorage.setItem(
    SAVED_LIST_ORDERS_KEY,
    JSON.stringify(
      orders
    )
  );
}

export async function
loadStoredListOrders():
  Promise<SavedListOrder[]> {

  const storedData =
    await AsyncStorage.getItem(
      SAVED_LIST_ORDERS_KEY
    );

  if (!storedData) {
    return [];
  }

  const parsedData =
    JSON.parse(
      storedData
    );

  if (
    !Array.isArray(
      parsedData
    )
  ) {
    return [];
  }

  return parsedData;
}
