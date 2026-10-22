import AsyncStorage from "@react-native-async-storage/async-storage";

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
loadStoredLists():
  Promise<SavedList[]> {

  const storedData =
    await AsyncStorage.getItem(
      SAVED_LISTS_KEY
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

  const migratedLists =
    parsedData.map(
      (rawList: any) =>
        migrateSavedList(
          rawList
        )
    );

  await AsyncStorage.setItem(
    SAVED_LISTS_KEY,
    JSON.stringify(
      migratedLists
    )
  );

  return migratedLists;
}

export async function saveStoredLists(
  lists: SavedList[]
): Promise<void> {
  await AsyncStorage.setItem(
    SAVED_LISTS_KEY,
    JSON.stringify(
      lists
    )
  );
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