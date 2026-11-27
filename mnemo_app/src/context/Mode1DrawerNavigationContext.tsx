import { createContext, useCallback, useContext, useMemo, useRef, useState, type PropsWithChildren } from "react";
import type { ListSubtype, ListType } from "../types/lists";

type ListDestination = { listType: ListType; subtype: ListSubtype };
export type DrawerRequest = ListDestination & { id: number };

type Mode1DrawerNavigation = {
  active: ListDestination;
  request: DrawerRequest | null;
  requestList: (listType: ListType, subtype: ListSubtype) => void;
  setActiveList: (listType: ListType, subtype: ListSubtype) => void;
  finishRequest: (id: number) => void;
};

const Context = createContext<Mode1DrawerNavigation | null>(null);

export function Mode1DrawerNavigationProvider({ children }: PropsWithChildren) {
  const nextRequestId = useRef(0);
  const [active, setActive] = useState<ListDestination>({ listType: "numbers", subtype: "zeroToHundred" });
  const [request, setRequest] = useState<DrawerRequest | null>(null);

  const requestList = useCallback((listType: ListType, subtype: ListSubtype) => {
    setRequest({ id: ++nextRequestId.current, listType, subtype });
  }, []);

  const setActiveList = useCallback((listType: ListType, subtype: ListSubtype) => {
    setActive(current => current.listType === listType && current.subtype === subtype
      ? current : { listType, subtype });
  }, []);

  const finishRequest = useCallback((id: number) => {
    setRequest(current => current?.id === id ? null : current);
  }, []);

  const value = useMemo(() => ({ active, request, requestList, setActiveList, finishRequest }),
    [active, request, requestList, setActiveList, finishRequest]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useMode1DrawerNavigation() {
  const context = useContext(Context);
  if (!context) throw new Error("Mode1DrawerNavigationProvider is missing");
  return context;
}
