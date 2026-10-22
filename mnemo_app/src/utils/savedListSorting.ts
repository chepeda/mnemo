import type {
    SavedList,
    SavedListOrder,
    SavedListSortMode,
} from "../types/lists";


export function getSortedSavedLists(
  savedLists: SavedList[],
  savedListSortMode:
    SavedListSortMode,
  savedListOrders:
    SavedListOrder[]
): SavedList[] {
  const sortedLists = [
    ...savedLists,
  ];

  if (
    savedListSortMode ===
    "nameAsc"
  ) {
    return sortedLists.sort(
      (a, b) =>
        a.name.localeCompare(
          b.name,
          "de",
          {
            sensitivity: "base",
          }
        )
    );
  }

  if (
    savedListSortMode ===
    "nameDesc"
  ) {
    return sortedLists.sort(
      (a, b) =>
        b.name.localeCompare(
          a.name,
          "de",
          {
            sensitivity: "base",
          }
        )
    );
  }

  if (
    savedListSortMode ===
    "createdDesc"
  ) {
    return sortedLists.sort(
      (a, b) =>
        new Date(
          b.createdAt
        ).getTime() -
        new Date(
          a.createdAt
        ).getTime()
    );
  }

  if (
    savedListSortMode ===
    "createdAsc"
  ) {
    return sortedLists.sort(
      (a, b) =>
        new Date(
          a.createdAt
        ).getTime() -
        new Date(
          b.createdAt
        ).getTime()
    );
  }

  if (
    savedListSortMode.startsWith(
      "custom:"
    )
  ) {
    const orderId =
      savedListSortMode.replace(
        "custom:",
        ""
      );

    const savedOrder =
      savedListOrders.find(
        (order) =>
          order.id === orderId
      );

    if (!savedOrder) {
      return sortedLists;
    }

    const orderIndexes =
      new Map(
        savedOrder.listIds.map(
          (id, index) => [
            id,
            index,
          ]
        )
      );

    return sortedLists.sort(
      (a, b) => {
        const aIndex =
          orderIndexes.get(a.id);

        const bIndex =
          orderIndexes.get(b.id);

        if (
          aIndex === undefined &&
          bIndex === undefined
        ) {
          return 0;
        }

        if (
          aIndex === undefined
        ) {
          return 1;
        }

        if (
          bIndex === undefined
        ) {
          return -1;
        }

        return aIndex - bIndex;
      }
    );
  }

  return sortedLists;
}

export function moveListId(
  currentIds: string[],
  listId: string,
  direction: "up" | "down"
): string[] {
  const currentIndex =
    currentIds.indexOf(
      listId
    );

  if (currentIndex === -1) {
    return currentIds;
  }

  const targetIndex =
    direction === "up"
      ? currentIndex - 1
      : currentIndex + 1;

  if (
    targetIndex < 0 ||
    targetIndex >=
      currentIds.length
  ) {
    return currentIds;
  }

  const updatedIds = [
    ...currentIds,
  ];

  [
    updatedIds[currentIndex],
    updatedIds[targetIndex],
  ] = [
    updatedIds[targetIndex],
    updatedIds[currentIndex],
  ];

  return updatedIds;
}

export function upsertSavedListOrder(
  savedListOrders: SavedListOrder[],
  name: string,
  listIds: string[]
): {
  updatedOrders: SavedListOrder[];
  orderId: string;
} {
  const existingOrder =
    savedListOrders.find(
      (order) =>
        order.name
          .trim()
          .toLocaleLowerCase(
            "de-DE"
          ) ===
        name
          .trim()
          .toLocaleLowerCase(
            "de-DE"
          )
    );

  const orderId =
    existingOrder?.id ??
    Date.now().toString();

  const newOrder:
    SavedListOrder = {
      id: orderId,
      name: name.trim(),
      listIds: [
        ...listIds,
      ],
    };

  const updatedOrders =
    existingOrder
      ? savedListOrders.map(
          (order) =>
            order.id ===
            existingOrder.id
              ? newOrder
              : order
        )
      : [
          ...savedListOrders,
          newOrder,
        ];

  return {
    updatedOrders,
    orderId,
  };
}

export function removeListIdFromOrders(
  savedListOrders: SavedListOrder[],
  listId: string
): SavedListOrder[] {
  return savedListOrders.map(
    (order) => ({
      ...order,

      listIds:
        order.listIds.filter(
          (currentListId) =>
            currentListId !==
            listId
        ),
    })
  );
}